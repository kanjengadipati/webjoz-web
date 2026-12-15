/**
 * product-strings.ts
 *
 * Typed dictionary untuk string statis UI varian product/menu (cards, classic,
 * compact, tabs-by-category, masonry-flow, horizontal-swipe-carousel).
 */

export type ProductKind = "menu" | "product" | "service" | "lodging";

export interface ProductKindStrings {
  eyebrow: string;
  emptyItemName: string;
  capacityUnit: string;
}

export interface ProductStaticStrings {
  kind: Record<ProductKind, ProductKindStrings>;
  searchMenuLong: string;
  searchProductsLong: string;
  searchMenuShort: string;
  searchProductsShort: string;
  searchMenuInCategory: string;
  searchProductsInCategory: string;
  emptyMenuLabel: string;
  emptyProductLabel: string;
  noMatch: (label: string, query: string) => string;
  noItemsInCategory: string;
  deleteCategory: string;
  addMenu: string;
  addItem: string;
  addMenuItem: string;
  addProduct: string;
  inStock: string;
  soldOut: string;
  scrollLeft: string;
  scrollRight: string;
  clearSearch: string;
  slideLabel: (index: number) => string;
}

const ID: ProductStaticStrings = {
  kind: {
    menu: { eyebrow: "Pilihan Menu", emptyItemName: "Item menu", capacityUnit: "" },
    product: { eyebrow: "Koleksi Produk", emptyItemName: "Produk", capacityUnit: "" },
    service: { eyebrow: "Layanan Kami", emptyItemName: "Layanan", capacityUnit: "orang" },
    lodging: { eyebrow: "Pilihan Kamar", emptyItemName: "Kamar", capacityUnit: "tamu" },
  },
  searchMenuLong: "Cari menu, rasa, atau tags...",
  searchProductsLong: "Cari produk atau fasilitas...",
  searchMenuShort: "Cari menu...",
  searchProductsShort: "Cari produk...",
  searchMenuInCategory: "Cari menu di kategori ini...",
  searchProductsInCategory: "Cari produk di kategori ini...",
  emptyMenuLabel: "menu",
  emptyProductLabel: "produk",
  noMatch: (label: string, query: string) => `Tidak ada ${label} yang cocok dengan pencarian "${query}".`,
  noItemsInCategory: "Belum ada item di kategori ini.",
  deleteCategory: "Hapus Kategori",
  addMenu: "Tambah Menu",
  addItem: "Tambah Item",
  addMenuItem: "Tambah Menu",
  addProduct: "Tambah Produk",
  inStock: "Tersedia",
  soldOut: "Habis",
  scrollLeft: "Geser kiri",
  scrollRight: "Geser kanan",
  clearSearch: "Hapus pencarian",
  slideLabel: (index: number) => `Slide ${index}`,
};

const EN: ProductStaticStrings = {
  kind: {
    menu: { eyebrow: "Menu Selection", emptyItemName: "Menu item", capacityUnit: "" },
    product: { eyebrow: "Product Collection", emptyItemName: "Product", capacityUnit: "" },
    service: { eyebrow: "Our Services", emptyItemName: "Service", capacityUnit: "people" },
    lodging: { eyebrow: "Room Selection", emptyItemName: "Room", capacityUnit: "guests" },
  },
  searchMenuLong: "Search menu, flavor, or tags...",
  searchProductsLong: "Search products or amenities...",
  searchMenuShort: "Search menu...",
  searchProductsShort: "Search products...",
  searchMenuInCategory: "Search menu in this category...",
  searchProductsInCategory: "Search products in this category...",
  emptyMenuLabel: "menu item",
  emptyProductLabel: "product",
  noMatch: (label: string, query: string) => `No ${label} matches "${query}".`,
  noItemsInCategory: "No items in this category yet.",
  deleteCategory: "Delete Category",
  addMenu: "Add Menu",
  addItem: "Add Item",
  addMenuItem: "Add Menu Item",
  addProduct: "Add Product",
  inStock: "In Stock",
  soldOut: "Sold Out",
  scrollLeft: "Scroll left",
  scrollRight: "Scroll right",
  clearSearch: "Clear search",
  slideLabel: (index: number) => `Slide ${index}`,
};

export function productStrings(language?: "id" | "en"): ProductStaticStrings {
  return (language ?? "id") === "en" ? EN : ID;
}

export function productKindStrings(language: "id" | "en" | undefined, kind: ProductKind): ProductKindStrings {
  return productStrings(language).kind[kind];
}
