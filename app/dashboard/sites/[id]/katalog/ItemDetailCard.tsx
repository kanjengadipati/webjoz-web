"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";
import { CartProvider } from "@/components/cart";
import { ItemDetailStage } from "@/components/item-detail-preview";
import { toItemDetailVariant } from "@/components/item-detail-variant";
import { SECTION_VARIANT_OPTIONS } from "@/components/sections/variant-registry";
import { buildCssVars } from "@/components/templates/helpers";
import type { DesignToken } from "@/components/templates/types";
import { MOCK_SHOWCASE_DATA } from "@/app/dashboard/admin/section-showcase/mock-data";
import { getEnabledVariants } from "@/lib/design-assets-config";
import { useI18n } from "@/lib/i18n/context";

const PAGE_WIDTH = 1024;
const PAGE_HEIGHT = 640;

/** Pilihan bentuk popup detail item beserta pratinjaunya. */
export function ItemDetailCard({
  sectionKey,
  data,
  designToken,
  onChange,
  disabled,
}: {
  sectionKey: "catalog" | "menu";
  data: any;
  designToken: any;
  onChange: (variant: string) => void;
  disabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const current = toItemDetailVariant(designToken?.layout?.section_variants?.item_detail);
  const enabled = getEnabledVariants("item_detail", SECTION_VARIANT_OPTIONS.item_detail.map((o) => o.value));
  const options = SECTION_VARIANT_OPTIONS.item_detail.filter((o) => enabled.includes(o.value) || o.value === current);

  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => setScale(frame.clientWidth / PAGE_WIDTH));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const own = data?.categories?.flatMap((c: any) => c.items ?? [])[0];
  const item = own ?? (MOCK_SHOWCASE_DATA as any)[sectionKey].categories[0].items[0];
  const token = (designToken ?? {}) as DesignToken;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card px-5 py-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">{tr("Popup detail item", "Item detail popup")}</h2>
          <p className="text-xs text-muted-foreground">
            {tr("Muncul saat pembeli membuka satu item. Disimpan sebagai draf.", "Shown when a buyer opens an item. Saved as a draft.")}
          </p>
        </div>
        <div ref={frameRef} className="overflow-hidden rounded-xl border border-border/80" style={{ height: PAGE_HEIGHT * scale }}>
          <div
            inert
            aria-hidden
            data-site-theme={token.theme_mode ?? "light"}
            style={{
              ...(buildCssVars(token) as React.CSSProperties),
              width: PAGE_WIDTH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              background: "var(--dt-bg, #ffffff)",
              fontFamily: "var(--dt-body-font, sans-serif)",
            }}
          >
            <CartProvider waPhone="" previewMode>
              <ItemDetailStage
                variant={current}
                item={item}
                kind={sectionKey === "menu" ? "menu" : "product"}
                language={locale === "en" ? "en" : "id"}
              />
            </CartProvider>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {own
            ? tr("Pratinjau dengan item pertama Anda.", "Preview with your first item.")
            : tr("Contoh dengan data dummy, karena belum ada item.", "Sample data, because there are no items yet.")}
        </p>
      </div>
      <div className="w-full shrink-0 space-y-2 sm:w-64">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            aria-pressed={current === opt.value}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`w-full rounded-xl border p-3 text-left cursor-pointer disabled:opacity-60 ${current === opt.value ? "border-primary bg-primary/10" : "border-border hover:bg-muted/60"}`}
          >
            <span className="block text-sm font-semibold">{t(`dashboard.sitesEditor.${opt.labelKey}`, opt.label)}</span>
            <span className="block text-xs text-muted-foreground">
              {t(`dashboard.sitesEditor.${opt.descriptionKey}`, opt.description)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
