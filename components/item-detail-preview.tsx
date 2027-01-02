"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { ItemDetailVariantProvider } from "@/components/item-detail-variant";
import { ProductKindProvider } from "@/components/sections/product/kind-config";
import { ProductQuickView } from "@/components/templates/shared";

/** Popup detail item dalam keadaan terbuka, di dalam induknya. Butuh CartProvider di atasnya. */
export function ItemDetailStage({
  variant,
  item,
  kind,
  language,
}: {
  variant: unknown;
  item: any;
  kind: "product" | "menu";
  language: "id" | "en";
}) {
  return (
    <ItemDetailVariantProvider value={variant}>
      <ProductKindProvider kind={kind}>
        <div className="relative h-[640px] w-full overflow-hidden">
          <ProductQuickView open contained onClose={() => {}} item={item} language={language} />
        </div>
      </ProductKindProvider>
    </ItemDetailVariantProvider>
  );
}
