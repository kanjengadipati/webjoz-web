import React from "react";
import { productStrings, type ProductKind as ProductKindString } from "./product-strings";

// KIND_CONFIG — single source of truth for per-kind behaviour of the menu/catalog
// section. Replaces scattered `sectionKey === "menu"/"catalog"` branching.
export type ProductKind = ProductKindString;

export interface KindConfig {
  label: string;
  emptyItemName: (isEN: boolean) => string;
  defaultFeatures: (isEN: boolean) => string[];
  showCapacity: boolean;
  showFeatures: boolean;
  showTags: boolean;
  showDeliveryPlatforms: boolean;
  ctaMode: "cart" | "booking" | "inquiry";
  capacityUnit: (isEN: boolean) => string;
}

export const KIND_CONFIG: Record<ProductKind, KindConfig> = {
  menu: {
    label: "Menu",
    emptyItemName: (isEN) => productStrings(isEN ? "en" : "id").kind.menu.emptyItemName,
    defaultFeatures: () => [],
    showCapacity: false,
    showFeatures: false,
    showTags: true,
    showDeliveryPlatforms: true,
    ctaMode: "cart",
    capacityUnit: (isEN) => productStrings(isEN ? "en" : "id").kind.menu.capacityUnit,
  },
  product: {
    label: "Catalog",
    emptyItemName: (isEN) => productStrings(isEN ? "en" : "id").kind.product.emptyItemName,
    defaultFeatures: () => [],
    showCapacity: false,
    showFeatures: true,
    showTags: false,
    showDeliveryPlatforms: false,
    ctaMode: "cart",
    capacityUnit: (isEN) => productStrings(isEN ? "en" : "id").kind.product.capacityUnit,
  },
  service: {
    label: "Service",
    emptyItemName: (isEN) => productStrings(isEN ? "en" : "id").kind.service.emptyItemName,
    defaultFeatures: () => [],
    showCapacity: false,
    showFeatures: true,
    showTags: false,
    showDeliveryPlatforms: false,
    ctaMode: "inquiry",
    capacityUnit: (isEN) => productStrings(isEN ? "en" : "id").kind.service.capacityUnit,
  },
  lodging: {
    label: "Lodging",
    emptyItemName: (isEN) => productStrings(isEN ? "en" : "id").kind.lodging.emptyItemName,
    defaultFeatures: () => [],
    showCapacity: true,
    showFeatures: true,
    showTags: false,
    showDeliveryPlatforms: false,
    ctaMode: "booking",
    capacityUnit: (isEN) => productStrings(isEN ? "en" : "id").kind.lodging.capacityUnit,
  },
};

export function resolveKind(data: { kind?: ProductKind } | null | undefined, fallback: ProductKind = "product"): ProductKind {
  const k = data?.kind;
  return k && k in KIND_CONFIG ? k : fallback;
}

const ProductKindContext = React.createContext<ProductKind>("product");

export function ProductKindProvider({ kind, children }: { kind: ProductKind; children: React.ReactNode }) {
  return React.createElement(ProductKindContext.Provider, { value: kind }, children);
}

export function useProductKind(): ProductKind {
  return React.useContext(ProductKindContext);
}