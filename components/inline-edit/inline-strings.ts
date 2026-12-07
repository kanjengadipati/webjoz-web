/**
 * Kamus teks UI untuk folder `components/inline-edit`.
 * `scripts/check-section-localization.mjs` hanya memindai `components/sections`,
 * jadi teks di folder ini dijaga manual di sini. `satisfies` memastikan setiap
 * entri punya versi ID dan EN.
 */
type Entry = { id: string; en: string };

const dict = {
  aiRewriteFailed: { id: "AI gagal menulis ulang teks.", en: "AI could not rewrite this text." },
  clickToUpload: { id: "Klik untuk unggah", en: "Click to upload" },
  randomPhoto: { id: "Acak", en: "Random" },
  randomPhotoTip: { id: "Foto stok acak", en: "Random stock photo" },
  changeRandomTip: { id: "Ganti foto stok acak", en: "Change random stock photo" },
  enterUrl: { id: "Masukkan tautan URL foto", en: "Enter photo URL" },
  enterUrlQuick: { id: "Masukkan Link URL Foto", en: "Enter Photo URL" },
  saveUrl: { id: "Simpan URL", en: "Save URL" },
  cancel: { id: "Batal", en: "Cancel" },
  urlPlaceholder: { id: "https://... (URL gambar)", en: "https://... (image URL)" },
  invalidImageUrl: {
    id: "Gunakan URL gambar https:// yang valid.",
    en: "Use a valid https:// image URL.",
  },
  changeIcon: { id: "Ganti ikon", en: "Change icon" },
  searchIcon: { id: "Cari ikon...", en: "Search icon..." },
  editEmbedUrl: { id: "Edit URL embed", en: "Edit embed URL" },
  editUrl: { id: "Ubah URL", en: "Edit URL" },
  save: { id: "Simpan", en: "Save" },
  invalidUrl: {
    id: "URL tidak valid. Gunakan alamat http:// atau https://.",
    en: "Invalid URL. Use an http:// or https:// address.",
  },
  editSocialLinks: { id: "Edit link sosial", en: "Edit social links" },
  socialLinks: { id: "Link Sosial", en: "Social Links" },
  add: { id: "Tambah", en: "Add" },
  remove: { id: "Hapus", en: "Remove" },
  dragToReorder: { id: "Geser untuk mengurutkan", en: "Drag to reorder" },
  moveUp: { id: "Pindah ke atas", en: "Move up" },
  moveDown: { id: "Pindah ke bawah", en: "Move down" },
  duplicateItem: { id: "Duplikat item", en: "Duplicate item" },
  deleteItem: { id: "Hapus item", en: "Delete item" },
} satisfies Record<string, Entry>;

export type InlineStringKey = keyof typeof dict;

export const inlineStrings = (locale?: string) => {
  const lang: "id" | "en" = locale?.toLowerCase().startsWith("en") ? "en" : "id";
  return (key: InlineStringKey): string => dict[key][lang];
};
