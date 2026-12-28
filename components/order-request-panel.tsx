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

const TXT = {
  id: {
    cancel: "pembatalan",
    ret: "retur",
    sentTitle: (k: string) => `Permintaan ${k} terkirim`,
    handled: "Penjual sudah menangani permintaan ini. Lihat status pesanan di atas atau hubungi penjual.",
    waiting: "Menunggu keputusan penjual. Status pesanan tidak berubah sampai penjual menanggapi.",
    ask: (k: string) => `Ajukan ${k}`,
    intro: (k: string) => `Tulis alasan ${k}. Penjual akan memutuskan; pesanan tidak berubah otomatis.`,
    phCancel: "Mis. salah pesan, ingin ganti produk",
    phReturn: "Mis. barang rusak / tidak sesuai pesanan",
    send: "Kirim permintaan",
    cancelBtn: "Batal",
    failed: "Permintaan tidak bisa dikirim. Coba lagi atau hubungi penjual.",
    network: "Koneksi bermasalah. Coba lagi.",
  },
  en: {
    cancel: "cancellation",
    ret: "return",
    sentTitle: (k: string) => `${k.charAt(0).toUpperCase()}${k.slice(1)} request sent`,
    handled: "The seller has handled this request. See the order status above or contact the seller.",
    waiting: "Waiting for the seller's decision. The order does not change until the seller responds.",
    ask: (k: string) => `Request ${k}`,
    intro: (k: string) => `Tell the seller why you want a ${k}. The seller decides; the order does not change automatically.`,
    phCancel: "e.g. ordered by mistake, want a different product",
    phReturn: "e.g. item is damaged / not as ordered",
    send: "Send request",
    cancelBtn: "Cancel",
    failed: "Could not send the request. Try again or contact the seller.",
    network: "Connection problem. Please try again.",
  },
} as const;

const MIN_REASON = 3;
const MAX_REASON = 500;

/**
 * Buyer-facing cancel/return request on the tracking page. It only sends the
 * request to the seller; nothing changes until the seller acts.
 */
export function OrderRequestPanel({
  order,
  lang = "id",
  onUpdated,
}: {
  order: RequestableOrder;
  lang?: "id" | "en";
  onUpdated: (o: any) => void;
}) {
  const T = TXT[lang];
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kind = requestKindFor(order);
  // Setelah permintaan dijawab, jenis yang lain masih boleh diajukan.
  const canAskAgain = !!order.request_handled && !!kind && kind !== order.request_type;

  if (order.request_at && !canAskAgain) {
    const label = order.request_type === "return" ? T.ret : T.cancel;
    return (
      <div className="rounded-xl border p-4 text-sm">
        <div className="font-semibold">{T.sentTitle(label)}</div>
        <p className="mt-1 text-xs opacity-70">
          {order.request_handled ? T.handled : T.waiting}
        </p>
      </div>
    );
  }

  if (!kind) return null;
  const noun = kind === "return" ? T.ret : T.cancel;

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
        setError(body?.message || T.failed);
        return;
      }
      if (body?.data) onUpdated(body.data);
    } catch {
      setError(T.network);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border p-4 text-sm">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold underline underline-offset-2">
          {T.ask(noun)}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs opacity-70">{T.intro(noun)}</p>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={MAX_REASON}
            rows={3}
            placeholder={kind === "return" ? T.phReturn : T.phCancel}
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
              {T.send}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-xs opacity-70 underline underline-offset-2">
              {T.cancelBtn}
            </button>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
