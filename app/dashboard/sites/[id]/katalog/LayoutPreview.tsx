"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CartProvider } from "@/components/cart";
import CatalogSection from "@/components/sections/catalog";
import MenuSection from "@/components/sections/menu";
import { ProductKindProvider } from "@/components/sections/product/kind-config";
import { buildCssVars, loadGoogleFont } from "@/components/templates/helpers";
import type { DesignToken } from "@/components/templates/types";
import { MOCK_SHOWCASE_DATA } from "@/app/dashboard/admin/section-showcase/mock-data";
import { useI18n } from "@/lib/i18n/context";

/** Lebar halaman yang ditiru; hasilnya diperkecil agar muat di kolom pratinjau. */
const PAGE_WIDTH = 1024;

/** Pratinjau varian dengan produk seller, atau data contoh bila belum ada produk. */
export function LayoutPreview({
  sectionKey,
  data,
  designToken,
}: {
  sectionKey: "catalog" | "menu";
  data: any;
  designToken: DesignToken;
}) {
  const { locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    const page = pageRef.current;
    if (!frame || !page) return;
    const observer = new ResizeObserver(() => {
      const next = frame.clientWidth / PAGE_WIDTH;
      setScale(next);
      setHeight(page.offsetHeight * next);
    });
    observer.observe(frame);
    observer.observe(page);
    return () => observer.disconnect();
  }, []);

  const { heading_font, body_font } = designToken.typography ?? {};
  useEffect(() => {
    loadGoogleFont(heading_font, body_font);
  }, [heading_font, body_font]);

  const cssVars = useMemo(() => buildCssVars(designToken), [designToken]);
  const hasItems = Boolean(data?.categories?.some((c: any) => c.items?.length));
  const content: any = hasItems ? data : MOCK_SHOWCASE_DATA[sectionKey];

  return (
    <figure className="space-y-1.5">
      {/* Bisa digulir, tapi isinya tidak bisa diklik. */}
      <div
        ref={frameRef}
        tabIndex={0}
        aria-label={tr("Pratinjau tampilan", "Layout preview")}
        className="h-96 overflow-y-auto overflow-x-hidden rounded-xl border border-border/80"
      >
        <div style={{ height }} className="overflow-hidden">
          <div
            ref={pageRef}
            inert
            data-site-theme={designToken.theme_mode ?? "light"}
            style={{
              ...(cssVars as React.CSSProperties),
              width: PAGE_WIDTH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              background: "var(--dt-bg, #ffffff)",
              color: "var(--dt-text, #1e293b)",
              fontFamily: "var(--dt-body-font, sans-serif)",
            }}
          >
            <CartProvider waPhone="" brandName="preview" previewMode>
              {sectionKey === "menu" ? (
                <MenuSection menu={content} design_token={designToken} language={locale === "en" ? "en" : "id"} />
              ) : (
                <ProductKindProvider kind="product">
                  <CatalogSection catalog={content} design_token={designToken} language={locale === "en" ? "en" : "id"} />
                </ProductKindProvider>
              )}
            </CartProvider>
          </div>
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {hasItems
          ? tr("Pratinjau dengan produk Anda.", "Preview with your products.")
          : tr("Contoh dengan data dummy, karena belum ada produk.", "Sample data, because there are no products yet.")}
      </figcaption>
    </figure>
  );
}
