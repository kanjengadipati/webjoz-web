"use client";

import { Plus, X } from "lucide-react";
import FileUpload from "@/components/file-upload";
import { useI18n } from "@/lib/i18n/context";
import type { PaymentMethod, PaymentMethodType } from "@/components/templates/types";
import {
  PAYMENT_METHOD_ORDER,
  paymentMethodDefaultLabel,
  paymentMethodDetailPlaceholder,
  paymentMethodImageField,
  paymentMethodTypeLabel,
} from "@/lib/payment-methods";

const FIELD = "w-full px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

/** Centang jenis yang diterima. Melepas centang menyimpan isiannya (`enabled: false`). */
export function PaymentMethodsChecklist({ methods, onChange }: { methods: PaymentMethod[]; onChange: (next: PaymentMethod[]) => void }) {
  const { t, locale } = useI18n();
  const blank = (type: PaymentMethodType): PaymentMethod => ({ type, label: paymentMethodDefaultLabel(t, type), detail: "" });
  const patch = (idx: number, value: Partial<PaymentMethod>) => onChange(methods.map((m, i) => (i === idx ? { ...m, ...value } : m)));

  const toggle = (type: PaymentMethodType, checked: boolean) => {
    if (checked && !methods.some((m) => m.type === type)) return onChange([...methods, blank(type)]);
    onChange(methods.map((m) => (m.type === type ? { ...m, enabled: checked } : m)));
  };

  return (
    <div className="space-y-2">
      {PAYMENT_METHOD_ORDER.map((type) => {
        const entries = methods.map((m, idx) => ({ m, idx })).filter(({ m }) => m.type === type);
        const checked = entries.some(({ m }) => m.enabled !== false);
        const image = paymentMethodImageField(t, type);
        return (
          <div key={type} className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
              <input type="checkbox" className="size-4 accent-primary" checked={checked} onChange={(e) => toggle(type, e.target.checked)} />
              {paymentMethodTypeLabel(t, type)}
            </label>
            {checked && entries.map(({ m, idx }) => (
              <div key={idx} className="flex flex-col gap-2 pl-6">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={m.label ?? ""}
                    onChange={(e) => patch(idx, { label: e.target.value })}
                    placeholder={t("dashboard.sitesKatalog.methodLabelPlaceholder", "Nama metode (cth. Transfer Bank BCA)")}
                    className={FIELD}
                  />
                  {entries.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onChange(methods.filter((_, i) => i !== idx))}
                      className="shrink-0 rounded-lg border border-border p-2 text-muted-foreground hover:text-destructive cursor-pointer"
                      title={t("dashboard.sitesKatalog.methodRemove", "Hapus metode")}
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                {image ? (
                  <FileUpload
                    label={image.label}
                    value={m.image ?? ""}
                    onChange={(val) => patch(idx, { image: val })}
                    placeholder={image.placeholder}
                    maxWidth={800}
                    maxHeight={800}
                    quality={0.85}
                    previewSize="sm"
                    objectFit="contain"
                  />
                ) : (
                  <input
                    type="text"
                    value={m.detail ?? ""}
                    onChange={(e) => patch(idx, { detail: e.target.value })}
                    placeholder={paymentMethodDetailPlaceholder(t, type)}
                    className={FIELD}
                  />
                )}
              </div>
            ))}
            {checked && (type === "transfer" || type === "ewallet") && (
              <button type="button" onClick={() => onChange([...methods, blank(type)])} className="ml-6 inline-flex items-center gap-1 text-[11px] font-semibold text-primary cursor-pointer">
                <Plus className="size-3" /> {locale === "en" ? "Add another account" : "Tambah rekening lain"}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
