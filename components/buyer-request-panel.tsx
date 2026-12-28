"use client";

import { AlertTriangle, Loader2 } from "lucide-react";

export interface BuyerRequestFields {
  buyer_request_type?: string;
  buyer_request_reason?: string;
  buyer_request_at?: string | null;
  buyer_request_handled_at?: string | null;
  status?: string;
  payment_status?: string;
}

/** True while the buyer's request still waits for the seller. */
export function hasOpenBuyerRequest(o: BuyerRequestFields): boolean {
  // Sama dengan order.RequestOpen di server.
  const answered = o.payment_status === "refunded" || (o.buyer_request_type === "cancel" && o.status === "cancelled");
  return !!o.buyer_request_at && !o.buyer_request_handled_at && !answered;
}

/**
 * Seller view of a buyer's cancel/return request. The request changes nothing by
 * itself: the seller cancels, refunds or declines with the normal actions, then
 * marks it handled here.
 */
export function BuyerRequestPanel({
  order,
  locale,
  saving,
  onHandle,
}: {
  order: BuyerRequestFields;
  locale: string;
  saving: boolean;
  onHandle: () => void;
}) {
  if (!order.buyer_request_at) return null;
  const en = locale === "en";
  const isReturn = order.buyer_request_type === "return";
  const open = hasOpenBuyerRequest(order);
  const title = isReturn
    ? en ? "Buyer asked to return this order" : "Pembeli meminta retur pesanan ini"
    : en ? "Buyer asked to cancel this order" : "Pembeli meminta pembatalan pesanan ini";
  const when = new Date(order.buyer_request_at).toLocaleString(en ? "en-GB" : "id-ID", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div
      className={`rounded-xl border p-3 text-sm ${
        open ? "border-amber-300 bg-amber-50 text-amber-900" : "border-border bg-muted/30 text-muted-foreground"
      }`}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="text-xs opacity-80">{when}</p>
          {order.buyer_request_reason ? (
            <p className="mt-1.5 whitespace-pre-wrap break-words">&ldquo;{order.buyer_request_reason}&rdquo;</p>
          ) : null}
          {open ? (
            <>
              <p className="mt-2 text-xs">
                {en
                  ? "This does not change the order. Cancel or refund it below if you agree, or contact the buyer, then mark it handled."
                  : "Permintaan ini tidak mengubah pesanan. Batalkan atau refund di bawah bila setuju, atau hubungi pembeli, lalu tandai selesai."}
              </p>
              <button
                type="button"
                onClick={onHandle}
                disabled={saving}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {en ? "Mark as handled" : "Tandai sudah ditangani"}
              </button>
            </>
          ) : (
            <p className="mt-1.5 text-xs">{en ? "Marked as handled." : "Sudah ditandai ditangani."}</p>
          )}
        </div>
      </div>
    </div>
  );
}
