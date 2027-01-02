"use client";

import { useRef, useState } from "react";
import { Card, CardContent, Switch } from "webjoz-ui";
import { useContentSave } from "@/lib/use-content-save";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { ContentLoadError, SaveStatusControls } from "@/components/save-status";
import { PaymentMethodsChecklist } from "@/components/payment-methods-checklist";
import { PaymentMethodsNote } from "@/components/payment-methods-note";
import { paymentBlockTitle } from "@/lib/payment-methods";
import type { PaymentConfig } from "@/components/templates/types";

const FIELD = "w-full px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

/** Pembayaran & pengiriman yang dilihat pembeli di keranjang; tersimpan otomatis ke draf situs. */
export function StorePaymentsCard({ siteId, token, tenantId, paid }: { siteId: number; token: string | null | undefined; tenantId: number | null | undefined; paid: boolean }) {
  const { t, locale } = useI18n();
  const { pushToast } = useToast();
  const [payments, setPayments] = useState<PaymentConfig>({});
  const ref = useRef<PaymentConfig>({});
  const { queue, status, loadState, reload } = useContentSave(
    siteId,
    token,
    tenantId,
    (content) => {
      ref.current = (content.payments ?? {}) as PaymentConfig;
      setPayments(ref.current);
    },
    (err) => pushToast((err instanceof Error && err.message) || t("dashboard.sitesKatalog.saveFailed", "Gagal menyimpan perubahan."), "error"),
  );
  const update = (patch: Partial<PaymentConfig>) => {
    ref.current = { ...ref.current, ...patch };
    setPayments(ref.current);
    queue.set("payments", ref.current);
  };

  if (loadState === "failed") return <ContentLoadError onRetry={() => void reload()} />;
  if (loadState === "loading") return null;

  return (
    <Card id="payments" className="scroll-mt-24 border-border/40 shadow-sm">
      <CardContent className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{t("dashboard.sitesKatalog.paymentTitle", "Metode Pembayaran & Pengiriman")}</h2>
          <SaveStatusControls status={status} onSave={() => void queue.flush()} onReload={() => void reload()} />
        </div>
        {(payments as { _is_example?: boolean })._is_example && (
          <p className="text-xs text-amber-600">
            {locale === "en" ? "This is still sample content. Replace it with your own." : "Isi saat ini masih contoh bawaan. Ganti dengan data toko Anda."}
          </p>
        )}
        <label className="flex items-center justify-between gap-3 text-xs font-semibold text-foreground">
          {t("dashboard.sitesKatalog.paymentsVisibleLabel", "Tampilkan blok pembayaran & pengiriman")}
          <Switch size="sm" checked={payments.show !== false} onCheckedChange={(show) => update({ show })} />
        </label>
        <label className="block space-y-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {t("dashboard.sitesKatalog.paymentTitleLabel", "Judul Header")}
          <input type="text" value={payments.title ?? paymentBlockTitle(t)} onChange={(e) => update({ title: e.target.value })} className={FIELD} />
        </label>
        <PaymentMethodsNote paid={paid} siteId={siteId} />
        <PaymentMethodsChecklist methods={payments.methods ?? []} onChange={(methods) => update({ methods })} />
        <label className="block space-y-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {t("dashboard.sitesKatalog.shippingTitle", "Info Pengiriman")}
          <textarea rows={2} value={payments.shipping_note ?? ""} onChange={(e) => update({ shipping_note: e.target.value })} placeholder={t("dashboard.sitesKatalog.shippingNotePlaceholder", "cth. Ongkir menyesuaikan lokasi. Estimasi 1–3 hari kerja.")} className={`${FIELD} resize-none font-normal normal-case`} />
        </label>
        <label className="block space-y-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {t("dashboard.sitesKatalog.returnPolicy", "Kebijakan Retur")}
          <textarea rows={2} value={payments.return_policy ?? ""} onChange={(e) => update({ return_policy: e.target.value })} placeholder={t("dashboard.sitesKatalog.returnPolicyPlaceholder", "cth. Barang dapat dikembalikan/ditukar dalam 7 hari. Hubungi kami lewat WhatsApp.")} className={`${FIELD} resize-none font-normal normal-case`} />
        </label>
      </CardContent>
    </Card>
  );
}
