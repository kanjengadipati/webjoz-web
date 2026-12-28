"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { CreditCard, Loader2, PackageSearch, Truck } from "lucide-react";
import { API_BASE_URL } from "@/lib/config";
import { OrderRequestPanel } from "@/components/order-request-panel";

interface PublicOrder {
  order_no: string;
  items: Array<{ name?: string; qty?: number; quantity?: number; price_display?: string | null }>;
  subtotal?: number | null;
  shipping_fee?: number | null;
  total?: number | null;
  shipping_pending?: boolean;
  status: string;
  payment_status?: string;
  courier?: string;
  tracking_number?: string;
  request_type?: string;
  request_at?: string | null;
  request_handled?: boolean;
  created_at: string;
  updated_at: string;
}

const STEPS = [
  { key: "new", label: "Pesanan diterima" },
  { key: "confirmed", label: "Dikonfirmasi penjual" },
  { key: "processing", label: "Sedang diproses" },
  { key: "shipped", label: "Dikirim" },
  { key: "done", label: "Selesai" },
] as const;

interface PaymentOptions {
  gateway_enabled: boolean;
  payable: boolean;
}

// Midtrans payment pages live on these hosts. The redirect URL comes from our
// API, but it is still checked before navigating the buyer away.
function isMidtransUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && (u.hostname === "midtrans.com" || u.hostname.endsWith(".midtrans.com"));
  } catch {
    return false;
  }
}

const POLL_MS = 4000;
const POLL_MAX = 30; // about 2 minutes after returning from Midtrans

const fmtIDR = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export default function TrackOrderPage() {
  const params = useParams();
  const orderNo = decodeURIComponent(String(params?.orderNo ?? "")).trim();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "notfound" | "error">("loading");

  const [options, setOptions] = useState<PaymentOptions | null>(null);

  const fetchOrder = useCallback(async (): Promise<PublicOrder | null | "notfound" | "error"> => {
    try {
      const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(orderNo)}`, { cache: "no-store" });
      if (res.status === 404) return "notfound";
      if (!res.ok) return "error";
      const body = await res.json();
      return body?.data ?? "notfound";
    } catch {
      return "error";
    }
  }, [orderNo]);

  const fetchOptions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(orderNo)}/payment-options`, { cache: "no-store" });
      if (!res.ok) return setOptions(null);
      const body = await res.json();
      setOptions(body?.data ?? null);
    } catch {
      setOptions(null);
    }
  }, [orderNo]);

  useEffect(() => {
    if (!orderNo) {
      setState("notfound");
      return;
    }
    let cancelled = false;
    (async () => {
      const r = await fetchOrder();
      if (cancelled) return;
      if (r === "notfound" || r === "error") return setState(r);
      setOrder(r);
      setState("ok");
      void fetchOptions();
    })();
    return () => {
      cancelled = true;
    };
  }, [orderNo, fetchOrder, fetchOptions]);

  // Coming back from Midtrans (?order_id=...&transaction_status=...) the webhook
  // may land a few seconds after the redirect, so poll until the order settles.
  // Read once on the client; the page body only renders after the order has
  // loaded, so there is no server/client markup to mismatch.
  const [returned] = useState(() => {
    if (typeof window === "undefined") return false;
    const q = new URLSearchParams(window.location.search);
    return q.has("transaction_status") || q.has("order_id");
  });
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const pollCount = useRef(0);

  const settled = order?.payment_status === "paid" || order?.payment_status === "refunded" || order?.status === "cancelled";
  useEffect(() => {
    if (!returned || state !== "ok" || settled || pollTimedOut) return;
    const id = window.setInterval(async () => {
      pollCount.current += 1;
      const r = await fetchOrder();
      if (r && r !== "notfound" && r !== "error") setOrder(r);
      if (pollCount.current >= POLL_MAX) {
        setPollTimedOut(true);
        void fetchOptions();
      }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [returned, state, settled, pollTimedOut, fetchOrder, fetchOptions]);

  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState<string | null>(null);

  const payNow = async () => {
    if (!order || paying) return;
    setPaying(true);
    setPayMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(order.order_no)}/pay`, { method: "POST" });
      const body = await res.json().catch(() => null);
      const url: string | undefined = body?.data?.redirect_url;
      if (!res.ok || !url) {
        setPayMsg(body?.message || "Gagal membuat pembayaran. Coba lagi.");
        // The order may have been cancelled or paid meanwhile; refresh the view.
        const r = await fetchOrder();
        if (r && r !== "notfound" && r !== "error") setOrder(r);
        void fetchOptions();
        return;
      }
      if (!isMidtransUrl(url)) {
        setPayMsg("Alamat pembayaran tidak valid. Hubungi penjual.");
        return;
      }
      window.location.assign(url);
    } catch {
      setPayMsg("Gagal membuat pembayaran. Coba lagi.");
    } finally {
      setPaying(false);
    }
  };

  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [proofMsg, setProofMsg] = useState<string | null>(null);

  const submitProof = async () => {
    if (!order || submitting) return;
    setSubmitting(true);
    setProofMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(order.order_no)}/payment-proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setProofMsg(body?.message || "Gagal mengirim. Coba lagi.");
        return;
      }
      setOrder(body?.data ?? order);
      setReference("");
      setProofMsg("Terima kasih. Penjual akan memverifikasi pembayaran Anda.");
    } catch {
      setProofMsg("Gagal mengirim. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancelled = order?.status === "cancelled";
  const payStatus = order?.payment_status || "unpaid";
  const PAY_LABEL: Record<string, string> = {
    unpaid: "Belum dibayar",
    proof_submitted: "Menunggu verifikasi penjual",
    paid: "Lunas",
    refunded: "Dikembalikan",
  };
  const currentIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <PackageSearch className="h-5 w-5" /> Lacak Pesanan
      </h1>
      <p className="mt-1 text-sm opacity-60 break-all">{orderNo}</p>

      {state === "loading" && (
        <div className="mt-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
      )}
      {state === "notfound" && (
        <p className="mt-8 rounded-xl border p-4 text-sm">Pesanan tidak ditemukan. Periksa kembali nomor pesanan Anda.</p>
      )}
      {state === "error" && (
        <p className="mt-8 rounded-xl border p-4 text-sm">Gagal memuat status pesanan. Coba lagi beberapa saat lagi.</p>
      )}

      {state === "ok" && order && (
        <div className="mt-6 space-y-5">
          {cancelled ? (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">
              <p className="font-semibold">Pesanan dibatalkan.</p>
              {payStatus === "paid" && <p className="mt-1">Pembayaran Anda sudah tercatat. Hubungi penjual untuk pengembalian dana.</p>}
              {payStatus === "proof_submitted" && (
                <p className="mt-1">Klaim transfer Anda belum diverifikasi penjual dalam 24 jam, sehingga pesanan dibatalkan otomatis. Jika Anda sudah transfer, hubungi penjual dengan bukti transfer.</p>
              )}
              {payStatus !== "paid" && payStatus !== "refunded" && payStatus !== "proof_submitted" && (
                <p className="mt-1">Jika waktu pembayaran (2 jam) habis, pesanan dibatalkan otomatis. Silakan pesan kembali.</p>
              )}
            </div>
          ) : (
            <ol className="space-y-3">
              {STEPS.map((s, i) => {
                const reached = i <= currentIdx;
                return (
                  <li key={s.key} className="flex items-center gap-3 text-sm">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${reached ? "bg-emerald-500" : "bg-gray-300"}`} />
                    <span className={reached ? "font-semibold" : "opacity-50"}>{s.label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="rounded-xl border p-4 text-sm">
            <div className="mb-1 text-xs opacity-60">Pembayaran</div>
            <div className="font-semibold">{PAY_LABEL[payStatus] ?? payStatus}</div>
            {returned && !settled && !pollTimedOut && (
              <p className="mt-2 flex items-center gap-2 text-xs opacity-80">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memverifikasi pembayaran Anda...
              </p>
            )}
            {returned && !settled && pollTimedOut && (
              <p className="mt-2 text-xs opacity-80">
                Pembayaran belum terkonfirmasi. Jika Anda sudah membayar, status akan diperbarui otomatis dalam beberapa menit; muat ulang halaman ini nanti.
              </p>
            )}
            {payStatus === "paid" && !cancelled && <p className="mt-2 text-xs opacity-80">Terima kasih, pembayaran Anda sudah diterima.</p>}
            {!cancelled && options?.payable && (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={payNow}
                  disabled={paying}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {paying ? "Membuka pembayaran..." : "Bayar sekarang"}
                </button>
                <p className="text-xs opacity-60">Pembayaran berlaku 2 jam. Setelah itu pesanan dibatalkan otomatis.</p>
                {payMsg && <p className="text-xs text-rose-600">{payMsg}</p>}
              </div>
            )}
            {!cancelled && !options?.payable && (payStatus === "unpaid" || payStatus === "proof_submitted") && (
              <div className="mt-3 space-y-2">
                <p className="text-xs opacity-70">Sudah transfer? Kirim nama pengirim atau referensi transfer agar penjual bisa memverifikasi.</p>
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  maxLength={200}
                  placeholder="Nama pengirim / referensi transfer"
                  className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={submitProof}
                  disabled={submitting || reference.trim().length < 3}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {submitting ? "Mengirim..." : "Saya sudah bayar"}
                </button>
                {proofMsg && <p className="text-xs">{proofMsg}</p>}
              </div>
            )}
          </div>

          {(order.courier || order.tracking_number) && (
            <div className="rounded-xl border p-4 text-sm">
              <div className="mb-1 flex items-center gap-1.5 text-xs opacity-60"><Truck className="h-3.5 w-3.5" /> Pengiriman</div>
              {order.courier && <div className="font-semibold">{order.courier}</div>}
              {order.tracking_number && <div className="select-all break-all">Resi: {order.tracking_number}</div>}
            </div>
          )}

          <OrderRequestPanel order={order} onUpdated={(o) => setOrder(o)} />

          <div className="rounded-xl border p-4 text-sm">
            <div className="mb-2 text-xs opacity-60">Item</div>
            <ul className="space-y-1">
              {order.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>{it.name ?? "Item"}</span>
                  <span className="opacity-70">x{it.qty ?? it.quantity ?? 1}</span>
                </li>
              ))}
            </ul>
            {typeof order.subtotal === "number" && (
              <div className="mt-3 space-y-1 border-t pt-2">
                <div className="flex justify-between"><span>Subtotal</span><span>{fmtIDR(order.subtotal)}</span></div>
                {order.shipping_pending ? (
                  <div className="flex justify-between opacity-70"><span>Ongkos kirim</span><span>Menunggu penjual</span></div>
                ) : (
                  typeof order.shipping_fee === "number" && (
                    <div className="flex justify-between"><span>Ongkos kirim</span><span>{order.shipping_fee > 0 ? fmtIDR(order.shipping_fee) : "Gratis"}</span></div>
                  )
                )}
                {typeof order.total === "number" && (
                  <div className="flex justify-between font-bold"><span>Total</span><span>{fmtIDR(order.total)}</span></div>
                )}
              </div>
            )}
            {order.shipping_pending && order.status !== "cancelled" && (
              <p className="mt-2 text-xs opacity-70">Penjual akan menghitung ongkos kirim dulu. Tombol bayar muncul setelah total final.</p>
            )}
          </div>
          <p className="text-xs opacity-50">Diperbarui {new Date(order.updated_at).toLocaleString("id-ID")}</p>
        </div>
      )}
    </main>
  );
}
