"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { CreditCard, Loader2, PackageSearch, Truck } from "lucide-react";
import { API_BASE_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n/context";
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

type Lang = "id" | "en";

const TXT = {
  id: {
    title: "Lacak Pesanan",
    notFound: "Pesanan tidak ditemukan. Periksa kembali nomor pesanan Anda.",
    loadError: "Gagal memuat status pesanan. Coba lagi beberapa saat lagi.",
    cancelled: "Pesanan dibatalkan.",
    cancelledPaid: "Pembayaran Anda sudah tercatat. Hubungi penjual untuk pengembalian dana.",
    cancelledProof: "Klaim transfer Anda belum diverifikasi penjual dalam 24 jam, sehingga pesanan dibatalkan otomatis. Jika Anda sudah transfer, hubungi penjual dengan bukti transfer.",
    cancelledUnpaid: "Jika waktu pembayaran (2 jam) habis, pesanan dibatalkan otomatis. Silakan pesan kembali.",
    payment: "Pembayaran",
    verifying: "Memverifikasi pembayaran Anda...",
    pollTimedOut: "Pembayaran belum terkonfirmasi. Jika Anda sudah membayar, status akan diperbarui otomatis dalam beberapa menit; muat ulang halaman ini nanti.",
    thanksPaid: "Terima kasih, pembayaran Anda sudah diterima.",
    payNow: "Bayar sekarang",
    opening: "Membuka pembayaran...",
    payWindow: "Pembayaran berlaku 2 jam. Setelah itu pesanan dibatalkan otomatis.",
    paidAlready: "Sudah transfer? Kirim nama pengirim atau referensi transfer agar penjual bisa memverifikasi.",
    refPlaceholder: "Nama pengirim / referensi transfer",
    iPaid: "Saya sudah bayar",
    sending: "Mengirim...",
    shipping: "Pengiriman",
    receipt: "Resi",
    items: "Item",
    subtotal: "Subtotal",
    shippingFee: "Ongkos kirim",
    waitingSeller: "Menunggu penjual",
    free: "Gratis",
    total: "Total",
    shippingPendingNote: "Penjual akan menghitung ongkos kirim dulu. Tombol bayar muncul setelah total final.",
    updated: "Diperbarui",
    payFailed: "Gagal membuat pembayaran. Coba lagi.",
    badPayUrl: "Alamat pembayaran tidak valid. Hubungi penjual.",
    sendFailed: "Gagal mengirim. Coba lagi.",
    proofThanks: "Terima kasih. Penjual akan memverifikasi pembayaran Anda.",
    steps: ["Pesanan diterima", "Dikonfirmasi penjual", "Sedang diproses", "Dikirim", "Selesai"],
    pay: { unpaid: "Belum dibayar", proof_submitted: "Menunggu verifikasi penjual", paid: "Lunas", refunded: "Dikembalikan" } as Record<string, string>,
    locale: "id-ID",
  },
  en: {
    title: "Track Order",
    notFound: "Order not found. Please check your order number.",
    loadError: "Could not load the order status. Please try again in a moment.",
    cancelled: "This order was cancelled.",
    cancelledPaid: "Your payment is recorded. Contact the seller for a refund.",
    cancelledProof: "The seller did not verify your transfer claim within 24 hours, so the order was cancelled automatically. If you already transferred, contact the seller with your proof of transfer.",
    cancelledUnpaid: "If the payment window (2 hours) runs out, the order is cancelled automatically. Please order again.",
    payment: "Payment",
    verifying: "Verifying your payment...",
    pollTimedOut: "Payment is not confirmed yet. If you already paid, the status updates automatically within a few minutes; reload this page later.",
    thanksPaid: "Thank you, your payment has been received.",
    payNow: "Pay now",
    opening: "Opening payment...",
    payWindow: "Payment is valid for 2 hours. After that the order is cancelled automatically.",
    paidAlready: "Already transferred? Send the sender name or transfer reference so the seller can verify it.",
    refPlaceholder: "Sender name / transfer reference",
    iPaid: "I have paid",
    sending: "Sending...",
    shipping: "Shipping",
    receipt: "Tracking no.",
    items: "Items",
    subtotal: "Subtotal",
    shippingFee: "Shipping fee",
    waitingSeller: "Waiting for seller",
    free: "Free",
    total: "Total",
    shippingPendingNote: "The seller will calculate the shipping fee first. The pay button appears once the total is final.",
    updated: "Updated",
    payFailed: "Could not create the payment. Please try again.",
    badPayUrl: "Invalid payment address. Contact the seller.",
    sendFailed: "Could not send. Please try again.",
    proofThanks: "Thank you. The seller will verify your payment.",
    steps: ["Order received", "Confirmed by seller", "Being processed", "Shipped", "Completed"],
    pay: { unpaid: "Unpaid", proof_submitted: "Awaiting seller verification", paid: "Paid", refunded: "Refunded" } as Record<string, string>,
    locale: "en-GB",
  },
} as const;

const STEP_KEYS = ["new", "confirmed", "processing", "shipped", "done"] as const;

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
  const { locale } = useI18n();
  // Links from emails and the storefront carry ?lang=en|id; otherwise the visitor's UI language.
  const [lang, setLang] = useState<Lang>(locale === "en" ? "en" : "id");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "en" || q === "id") setLang(q);
  }, []);
  const T = TXT[lang];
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
        setPayMsg(body?.message || T.payFailed);
        // The order may have been cancelled or paid meanwhile; refresh the view.
        const r = await fetchOrder();
        if (r && r !== "notfound" && r !== "error") setOrder(r);
        void fetchOptions();
        return;
      }
      if (!isMidtransUrl(url)) {
        setPayMsg(T.badPayUrl);
        return;
      }
      window.location.assign(url);
    } catch {
      setPayMsg(T.payFailed);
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
        setProofMsg(body?.message || T.sendFailed);
        return;
      }
      setOrder(body?.data ?? order);
      setReference("");
      setProofMsg(T.proofThanks);
    } catch {
      setProofMsg(T.sendFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const cancelled = order?.status === "cancelled";
  const payStatus = order?.payment_status || "unpaid";
  const currentIdx = order ? STEP_KEYS.findIndex((k) => k === order.status) : -1;

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <PackageSearch className="h-5 w-5" /> {T.title}
      </h1>
      <p className="mt-1 text-sm opacity-60 break-all">{orderNo}</p>

      {state === "loading" && (
        <div className="mt-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
      )}
      {state === "notfound" && (
        <p className="mt-8 rounded-xl border p-4 text-sm">{T.notFound}</p>
      )}
      {state === "error" && (
        <p className="mt-8 rounded-xl border p-4 text-sm">{T.loadError}</p>
      )}

      {state === "ok" && order && (
        <div className="mt-6 space-y-5">
          {cancelled ? (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">
              <p className="font-semibold">{T.cancelled}</p>
              {payStatus === "paid" && <p className="mt-1">{T.cancelledPaid}</p>}
              {payStatus === "proof_submitted" && (
                <p className="mt-1">{T.cancelledProof}</p>
              )}
              {payStatus !== "paid" && payStatus !== "refunded" && payStatus !== "proof_submitted" && (
                <p className="mt-1">{T.cancelledUnpaid}</p>
              )}
            </div>
          ) : (
            <ol className="space-y-3">
              {STEP_KEYS.map((key, i) => {
                const reached = i <= currentIdx;
                return (
                  <li key={key} className="flex items-center gap-3 text-sm">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${reached ? "bg-emerald-500" : "bg-gray-300"}`} />
                    <span className={reached ? "font-semibold" : "opacity-50"}>{T.steps[i]}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="rounded-xl border p-4 text-sm">
            <div className="mb-1 text-xs opacity-60">{T.payment}</div>
            <div className="font-semibold">{T.pay[payStatus] ?? payStatus}</div>
            {returned && !settled && !pollTimedOut && (
              <p className="mt-2 flex items-center gap-2 text-xs opacity-80">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {T.verifying}
              </p>
            )}
            {returned && !settled && pollTimedOut && (
              <p className="mt-2 text-xs opacity-80">
                {T.pollTimedOut}
              </p>
            )}
            {payStatus === "paid" && !cancelled && <p className="mt-2 text-xs opacity-80">{T.thanksPaid}</p>}
            {!cancelled && options?.payable && (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={payNow}
                  disabled={paying}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {paying ? T.opening : T.payNow}
                </button>
                <p className="text-xs opacity-60">{T.payWindow}</p>
                {payMsg && <p className="text-xs text-rose-600">{payMsg}</p>}
              </div>
            )}
            {!cancelled && !options?.payable && (payStatus === "unpaid" || payStatus === "proof_submitted") && (
              <div className="mt-3 space-y-2">
                <p className="text-xs opacity-70">{T.paidAlready}</p>
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  maxLength={200}
                  placeholder={T.refPlaceholder}
                  className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={submitProof}
                  disabled={submitting || reference.trim().length < 3}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {submitting ? T.sending : T.iPaid}
                </button>
                {proofMsg && <p className="text-xs">{proofMsg}</p>}
              </div>
            )}
          </div>

          {(order.courier || order.tracking_number) && (
            <div className="rounded-xl border p-4 text-sm">
              <div className="mb-1 flex items-center gap-1.5 text-xs opacity-60"><Truck className="h-3.5 w-3.5" /> {T.shipping}</div>
              {order.courier && <div className="font-semibold">{order.courier}</div>}
              {order.tracking_number && <div className="select-all break-all">{T.receipt}: {order.tracking_number}</div>}
            </div>
          )}

          <OrderRequestPanel order={order} lang={lang} onUpdated={(o) => setOrder(o)} />

          <div className="rounded-xl border p-4 text-sm">
            <div className="mb-2 text-xs opacity-60">{T.items}</div>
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
                <div className="flex justify-between"><span>{T.subtotal}</span><span>{fmtIDR(order.subtotal)}</span></div>
                {order.shipping_pending ? (
                  <div className="flex justify-between opacity-70"><span>{T.shippingFee}</span><span>{T.waitingSeller}</span></div>
                ) : (
                  typeof order.shipping_fee === "number" && (
                    <div className="flex justify-between"><span>{T.shippingFee}</span><span>{order.shipping_fee > 0 ? fmtIDR(order.shipping_fee) : T.free}</span></div>
                  )
                )}
                {typeof order.total === "number" && (
                  <div className="flex justify-between font-bold"><span>{T.total}</span><span>{fmtIDR(order.total)}</span></div>
                )}
              </div>
            )}
            {order.shipping_pending && order.status !== "cancelled" && (
              <p className="mt-2 text-xs opacity-70">{T.shippingPendingNote}</p>
            )}
          </div>
          <p className="text-xs opacity-50">{T.updated} {new Date(order.updated_at).toLocaleString(T.locale)}</p>
        </div>
      )}
    </main>
  );
}
