"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, PackageSearch, Truck } from "lucide-react";
import { API_BASE_URL } from "@/lib/config";

interface PublicOrder {
  order_no: string;
  items: Array<{ name?: string; qty?: number; quantity?: number; price_display?: string | null }>;
  subtotal?: number | null;
  status: string;
  payment_status?: string;
  courier?: string;
  tracking_number?: string;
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

const fmtIDR = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export default function TrackOrderPage() {
  const params = useParams();
  const orderNo = decodeURIComponent(String(params?.orderNo ?? "")).trim();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "notfound" | "error">("loading");

  useEffect(() => {
    if (!orderNo) {
      setState("notfound");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(orderNo)}`);
        if (cancelled) return;
        if (res.status === 404) return setState("notfound");
        if (!res.ok) return setState("error");
        const body = await res.json();
        setOrder(body?.data ?? null);
        setState(body?.data ? "ok" : "notfound");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderNo]);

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
            <p className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm font-semibold text-rose-700">Pesanan dibatalkan.</p>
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
            {!cancelled && (payStatus === "unpaid" || payStatus === "proof_submitted") && (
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
              <div className="mt-3 flex justify-between border-t pt-2 font-bold"><span>Total</span><span>{fmtIDR(order.subtotal)}</span></div>
            )}
          </div>
          <p className="text-xs opacity-50">Diperbarui {new Date(order.updated_at).toLocaleString("id-ID")}</p>
        </div>
      )}
    </main>
  );
}
