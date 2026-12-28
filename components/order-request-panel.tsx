"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { API_BASE_URL } from "@/lib/config";

export interface RequestableOrder {
  order_no: string;
  status: string;
  payment_status?: string;
  request_type?: string;
  request_at?: string | null;
  request_handled?: boolean;
}

/** Mirrors the server rule (order.canRequest): cancel before shipping, return after a paid shipment. */
export function requestKindFor(o: RequestableOrder): "cancel" | "return" | null {
  const pay = o.payment_status || "unpaid";
  if (["new", "confirmed", "processing"].includes(o.status) && pay !== "refunded") return "cancel";
  if (["shipped", "done"].includes(o.status) && pay === "paid") return "return";
  return null;
}

const MIN_REASON = 3;
const MAX_REASON = 500;

/**
 * Buyer-facing cancel/return request on the tracking page. It only sends the
 * request to the seller; nothing changes until the seller acts.
 */
export function OrderRequestPanel({
  order,
  onUpdated,
}: {
  order: RequestableOrder;
  onUpdated: (o: any) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (order.request_at) {
    const label = order.request_type === "return" ? "retur" : "pembatalan";
    return (
      <div className="rounded-xl border p-4 text-sm">
        <div className="font-semibold">Permintaan {label} terkirim</div>
        <p className="mt-1 text-xs opacity-70">
          {order.request_handled
            ? "Penjual sudah menangani permintaan ini. Lihat status pesanan di atas atau hubungi penjual."
            : "Menunggu keputusan penjual. Status pesanan tidak berubah sampai penjual menanggapi."}
        </p>
      </div>
    );
  }

  const kind = requestKindFor(order);
  if (!kind) return null;
  const noun = kind === "return" ? "retur" : "pembatalan";

  const submit = async () => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/public/orders/${encodeURIComponent(order.order_no)}/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: kind, reason: reason.trim() }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.message || "Permintaan tidak bisa dikirim. Coba lagi atau hubungi penjual.");
        return;
      }
      if (body?.data) onUpdated(body.data);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border p-4 text-sm">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold underline underline-offset-2">
          Ajukan {noun}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs opacity-70">
            Tulis alasan {noun}. Penjual akan memutuskan; pesanan tidak berubah otomatis.
          </p>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={MAX_REASON}
            rows={3}
            placeholder={kind === "return" ? "Mis. barang rusak / tidak sesuai pesanan" : "Mis. salah pesan, ingin ganti produk"}
            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={sending || reason.trim().length < MIN_REASON}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
            >
              {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Kirim permintaan
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-xs opacity-70 underline underline-offset-2">
              Batal
            </button>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
