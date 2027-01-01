"use client";

import { useState } from "react";
import { Card, CardContent } from "webjoz-ui";
import { CartProvider, type CartItem } from "@/components/cart";
import { SitePreviewButton } from "@/components/site-preview-button";
import { SECTION_VARIANT_OPTIONS } from "@/components/sections/variant-registry";
import { buildCssVars } from "@/components/templates/helpers";
import type { DesignToken, PaymentConfig } from "@/components/templates/types";
import { useToast } from "@/components/toast-provider";
import { useAuthToken } from "@/lib/auth-store";
import { useI18n } from "@/lib/i18n/context";
import { useActiveTenant } from "@/lib/tenant-store";
import { useContentSave } from "@/lib/use-content-save";
import { PortfolioPublishButton as SitePublishButton } from "../portfolio/PortfolioPublishButton";

/** Ukuran layar yang ditiru; diperkecil dengan zoom lewat transform. */
const SCREEN = { width: 800, height: 600, scale: 0.45 };

/** Isi keranjang contoh: dua produk pertama seller, atau data dummy. */
function demoCart(content: any, isEn: boolean): CartItem[] {
  const own = (content?.catalog?.categories ?? content?.menu?.categories ?? [])
    .flatMap((c: any) => (c.items ?? []).map((item: any) => ({ ...item, category: c.name })))
    .slice(0, 2);
  const list = own.length
    ? own
    : [
        { name: isEn ? "Sample product A" : "Contoh produk A", price: "Rp 75.000", price_amount: 75000 },
        { name: isEn ? "Sample product B" : "Contoh produk B", price: "Rp 120.000", price_amount: 120000 },
      ];
  return list.map((item: any, i: number) => ({
    id: `demo-${i}`,
    name: item.name ?? "",
    price: item.price_display || item.price || "",
    price_display: item.price_display,
    price_amount: item.price_amount,
    category: item.category ?? (isEn ? "Products" : "Produk"),
    qty: 1,
  }));
}

/** Pilihan tampilan keranjang belanja, tanpa perlu membuka Editor. */
export function CartLayoutCard({ siteId }: { siteId: number }) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  const [designToken, setDesignToken] = useState<DesignToken | null>(null);
  const [content, setContent] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const { queue, status, loadState, reload, saveNow, setSectionVariant, hasUnpublished, markPublished } = useContentSave(
    siteId,
    token,
    activeTenantId,
    (loaded, data) => {
      setContent(loaded);
      setDesignToken((data.design_token ?? null) as DesignToken | null);
    },
    () => pushToast(tr("Gagal menyimpan tampilan keranjang.", "Could not save the cart layout."), "error"),
  );

  const current = String(designToken?.layout?.section_variants?.cart ?? "popover");

  const choose = async (variant: string) => {
    if (variant === current || saving) return;
    setSaving(true);
    try {
      setDesignToken((await setSectionVariant("cart", variant)) as DesignToken | null);
      pushToast(tr("Tampilan disimpan ke draf.", "Layout saved to draft."), "success");
    } catch {
      pushToast(tr("Tampilan belum tersimpan. Muat ulang lalu pilih lagi.", "Layout was not saved. Reload and choose again."), "error");
      void reload();
    } finally {
      setSaving(false);
    }
  };

  if (loadState === "loading") return null;

  return (
    <Card className="border-border/40 shadow-sm">
      <CardContent className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold">{tr("Tampilan keranjang", "Cart layout")}</h2>
            <p className="text-xs text-muted-foreground">
              {tr("Disimpan sebagai draf. Terbitkan agar dilihat pembeli.", "Saved as a draft. Publish so buyers see it.")}
            </p>
          </div>
          {loadState !== "failed" && (
            <div className="flex items-center gap-2">
              <SitePreviewButton siteId={siteId} saveNow={saveNow} disabled={status === "conflict"} />
              <SitePublishButton
                siteId={siteId}
                content={queue.getContent()}
                saveNow={saveNow}
                onConflict={() => void reload()}
                disabled={status === "conflict" || saving}
                unpublished={hasUnpublished}
                onPublished={markPublished}
              />
            </div>
          )}
        </div>

        {loadState === "failed" ? (
          <button type="button" onClick={() => void reload()} className="text-sm text-primary underline cursor-pointer">
            {tr("Gagal memuat. Coba lagi", "Failed to load. Try again")}
          </button>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div
              inert
              aria-hidden
              className="shrink-0 overflow-hidden rounded-xl border border-border/80"
              style={{ width: SCREEN.width * SCREEN.scale, height: SCREEN.height * SCREEN.scale }}
            >
              {/* transform membuat panel "fixed" menempel pada layar tiruan ini. */}
              <div
                className="relative"
                style={{
                  ...((designToken ? buildCssVars(designToken) : {}) as React.CSSProperties),
                  width: SCREEN.width,
                  height: SCREEN.height,
                  transform: `scale(${SCREEN.scale})`,
                  transformOrigin: "top left",
                  background: "var(--dt-bg, #ffffff)",
                }}
              >
                <div className="grid grid-cols-3 gap-4 p-6">
                  {Array.from({ length: 9 }, (_, i) => (
                    <div key={i} className="h-40 rounded-xl bg-slate-400/20" />
                  ))}
                </div>
                <CartProvider
                  key={current}
                  waPhone=""
                  previewMode
                  variant={current}
                  demoItems={demoCart(content, locale === "en")}
                  primaryColor={designToken?.palette?.primary}
                  language={locale === "en" ? "en" : "id"}
                  payments={content.payments as PaymentConfig | undefined}
                >
                  {null}
                </CartProvider>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              {SECTION_VARIANT_OPTIONS.cart.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={current === opt.value}
                  disabled={saving || status === "conflict"}
                  onClick={() => void choose(opt.value)}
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
        )}
      </CardContent>
    </Card>
  );
}
