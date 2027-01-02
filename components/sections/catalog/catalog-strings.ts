/**
 * catalog-strings.ts
 *
 * Typed dictionary for static UI labels and placeholders in catalog variants.
 */

export interface CatalogStaticStrings {
  eyebrowMenu: string;
  eyebrowProduct: string;
  searchMenuPlaceholder: string;
  searchProductsPlaceholder: string;
  deleteCategory: string;
  addItem: string;
  itemDescriptionPlaceholder: string;
  viewDetail: string;
  detailShort: string;
  upTo: string;
  guests: string;
  soldOut: string;
  from: string;
  badgePlaceholder: string;
  promoBadge: string;
  promoPriceLabel: string;
  priceLabel: string;
  imagePlaceholder: string;
  categoryPlaceholder: string;
  productNamePlaceholder: string;
  noProductsYet: string;
  stockPhotoNote: string;
  noMenuItemsYet: string;
  tablePhoto: string;
  tableMenuItem: string;
  tableName: string;
  tableCategory: string;
  tablePrice: string;
  tableAvailability: string;
  tableStock: string;
  tableOrder: string;
  tableAction: string;
  available: string;
  outOfStock: string;
  defaultItemDescription: string;
  emptySearch: (query: string) => string;
  featureLabel: (n: number) => string;
  categoryLabel: (n: number) => string;
}

const ID: CatalogStaticStrings = {
  eyebrowMenu: "Daftar Menu Pilihan",
  eyebrowProduct: "Koleksi Produk",
  searchMenuPlaceholder: "Cari menu atau tags...",
  searchProductsPlaceholder: "Cari produk...",
  deleteCategory: "Hapus Kategori",
  addItem: "Tambah Item",
  itemDescriptionPlaceholder: "Deskripsi produk...",
  viewDetail: "Lihat Detail",
  detailShort: "Lihat",
  upTo: "s/d",
  guests: "tamu",
  soldOut: "Habis",
  from: "Mulai dari",
  badgePlaceholder: "Badge",
  promoBadge: "Promo",
  promoPriceLabel: "+ Promo",
  priceLabel: "+ Harga",
  imagePlaceholder: "Klik untuk tambah foto produk",
  categoryPlaceholder: "Nama kategori",
  productNamePlaceholder: "Nama produk",
  noProductsYet: "Belum ada produk.",
  stockPhotoNote: "Sebagian foto hanya ilustrasi",
  noMenuItemsYet: "Belum ada item menu.",
  tablePhoto: "Foto",
  tableMenuItem: "Menu",
  tableName: "Nama",
  tableCategory: "Kategori",
  tablePrice: "Harga",
  tableAvailability: "Stok",
  tableStock: "Stok",
  tableOrder: "Pesan",
  tableAction: "Aksi",
  available: "Tersedia",
  outOfStock: "Habis",
  defaultItemDescription: "Deskripsi item",
  emptySearch: (query: string) => `Tidak ada item yang cocok dengan pencarian "${query}".`,
  featureLabel: (n: number) => `Fitur ${n}`,
  categoryLabel: (n: number) => `Kategori ${n}`,
};

const EN: CatalogStaticStrings = {
  eyebrowMenu: "Menu Selection",
  eyebrowProduct: "Product Collection",
  searchMenuPlaceholder: "Search menu or tags...",
  searchProductsPlaceholder: "Search products...",
  deleteCategory: "Delete Category",
  addItem: "Add Item",
  itemDescriptionPlaceholder: "Item description...",
  viewDetail: "View detail",
  detailShort: "Detail",
  upTo: "up to",
  guests: "guests",
  soldOut: "Sold Out",
  from: "From",
  badgePlaceholder: "Badge",
  promoBadge: "Promo",
  promoPriceLabel: "+ Price",
  priceLabel: "+ Price",
  imagePlaceholder: "Click to add product photo",
  categoryPlaceholder: "Category name",
  productNamePlaceholder: "Product name",
  noProductsYet: "No products yet.",
  stockPhotoNote: "Some photos are for illustration only",
  noMenuItemsYet: "No menu items yet.",
  tablePhoto: "Photo",
  tableMenuItem: "Menu Item",
  tableName: "Name",
  tableCategory: "Category",
  tablePrice: "Price",
  tableAvailability: "Availability",
  tableStock: "Stock",
  tableOrder: "Order",
  tableAction: "Action",
  available: "Available",
  outOfStock: "Out of stock",
  defaultItemDescription: "Item description",
  emptySearch: (query: string) => `No items match the search "${query}".`,
  featureLabel: (n: number) => `Feature ${n}`,
  categoryLabel: (n: number) => `Category ${n}`,
};

export function catalogStrings(language?: "id" | "en"): CatalogStaticStrings {
  return (language ?? "id") === "en" ? EN : ID;
}
