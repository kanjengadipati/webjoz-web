/**
 * menu-strings.ts
 *
 * Typed dictionary for static UI labels and placeholders in menu variants.
 */

export interface MenuStaticStrings {
  menuSelection: string;
  menuList: string;
  deleteCategory: string;
  addItem: string;
  soldOut: string;
  itemSingular: string;
  itemPlural: string;
  searchPlaceholder: string;
  from: string;
  itemDescriptionPlaceholder: string;
  viewDetail: string;
  detailShort: string;
  promo: string;
  orderOnline: string;
  defaultItemDescription: string;
  emptySearch: (query: string) => string;
  categoryLabel: (n: number) => string;
}

const ID: MenuStaticStrings = {
  menuSelection: "Pilihan Menu",
  menuList: "Daftar Menu",
  deleteCategory: "Hapus Kategori",
  addItem: "Tambah Item",
  soldOut: "Habis",
  itemSingular: "item",
  itemPlural: "item",
  searchPlaceholder: "Cari menu...",
  from: "Mulai dari",
  itemDescriptionPlaceholder: "Deskripsi menu...",
  viewDetail: "Lihat Detail",
  detailShort: "Lihat",
  promo: "Promo",
  orderOnline: "Order Online",
  defaultItemDescription: "Deskripsi item",
  emptySearch: (query: string) => `Tidak ada menu yang cocok dengan pencarian "${query}".`,
  categoryLabel: (n: number) => `Kategori ${n}`,
};

const EN: MenuStaticStrings = {
  menuSelection: "Menu Selection",
  menuList: "Menu List",
  deleteCategory: "Delete Category",
  addItem: "Add Item",
  soldOut: "Sold Out",
  itemSingular: "item",
  itemPlural: "items",
  searchPlaceholder: "Search menu...",
  from: "From",
  itemDescriptionPlaceholder: "Item description...",
  viewDetail: "View detail",
  detailShort: "Detail",
  promo: "Promo",
  orderOnline: "Order Online",
  defaultItemDescription: "Item description",
  emptySearch: (query: string) => `No menu items match "${query}".`,
  categoryLabel: (n: number) => `Category ${n}`,
};

export function menuStrings(language?: "id" | "en"): MenuStaticStrings {
  return (language ?? "id") === "en" ? EN : ID;
}
