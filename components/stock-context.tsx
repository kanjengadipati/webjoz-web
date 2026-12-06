"use client";

import { createContext, useContext } from "react";
import type { StockMap } from "@/lib/stock";

export interface StockContextValue {
  stock: StockMap;
  /** qty = number sets the tracked quantity; null stops tracking (unlimited). */
  setItemStock: (itemId: string, qty: number | null) => Promise<void>;
}

/** Provided only on the seller katalog page; absent elsewhere (hides the input). */
export const StockContext = createContext<StockContextValue | null>(null);

export function useStock() {
  return useContext(StockContext);
}
