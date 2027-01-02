"use client";

import { createContext, useContext } from "react";

export type ItemDetailVariant = "classic" | "bottom-sheet" | "gallery";

const ItemDetailVariantContext = createContext<ItemDetailVariant>("classic");

/** Varian popup detail item; nilai yang tidak dikenal jatuh ke klasik. */
export function toItemDetailVariant(value: unknown): ItemDetailVariant {
  return value === "bottom-sheet" || value === "gallery" ? value : "classic";
}

export function ItemDetailVariantProvider({ value, children }: { value: unknown; children: React.ReactNode }) {
  return (
    <ItemDetailVariantContext.Provider value={toItemDetailVariant(value)}>{children}</ItemDetailVariantContext.Provider>
  );
}

export const useItemDetailVariant = () => useContext(ItemDetailVariantContext);
