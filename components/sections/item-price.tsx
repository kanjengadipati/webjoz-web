"use client";
import React from "react";
import { InlineText } from "../templates/shared";
import { formatPriceWithAmount } from "@/lib/utils";

type PricedItem = {
  price?: string | null;
  price_display?: string | null;
  price_amount?: number | null;
  promo_price_display?: string | null;
  promo_price_amount?: number | null;
};

type ItemPriceProps = Pick<
  React.ComponentProps<typeof InlineText>,
  "section" | "onUpdateField" | "isEditorMode" | "isSelected" | "collapseSheetForInlineEdit" | "onEditingStateChange"
> & {
  item: PricedItem;
  /** Contoh: "categories.0.items.1" */
  pathBase: string;
  className?: string;
  style?: React.CSSProperties;
};

// Harga kartu harus sama dengan yang ditagih keranjang: aturan promo di sini
// mengikuti AddToCartButton (promo valid hanya bila lebih murah dari harga normal).
export function ItemPrice({ item, pathBase, className, style, ...editor }: ItemPriceProps) {
  const normal = item.price_display || item.price || "";
  const promoAmount = item.promo_price_amount;
  const hasPromo =
    typeof promoAmount === "number" && promoAmount > 0 &&
    (typeof item.price_amount !== "number" || item.price_amount <= 0 || promoAmount < item.price_amount);

  const normalField = (fieldClass?: string, fieldStyle?: React.CSSProperties) => (
    <InlineText {...editor} fieldKey={`${pathBase}.price`} value={normal} as="span" className={fieldClass} style={fieldStyle} />
  );

  if (!hasPromo) return normalField(className, style);

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <InlineText
        {...editor}
        fieldKey={`${pathBase}.promo_price_display`}
        value={item.promo_price_display || formatPriceWithAmount(promoAmount, normal)}
        as="span"
        className={className}
        style={style}
      />
      {normalField("text-xs line-through whitespace-nowrap", { color: "var(--dt-text-muted)" })}
    </span>
  );
}
