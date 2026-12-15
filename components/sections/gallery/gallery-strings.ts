/**
 * gallery-strings.ts
 *
 * Typed dictionary untuk string statis UI, label, placeholder, dan caption pada varian gallery section.
 *
 * Pola penggunaan:
 *   import { galleryStrings } from "./gallery-strings";
 *   const L = galleryStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface GalleryStaticStrings {
  // Navigation & control
  prev: string;
  next: string;
  close: string;
  // Photo management
  addImage: string;
  addCaption: string;
  addNarasi: string;
  replaceRandom: string;
  // Credits & info
  photoCredit: string;
  photoCreditPlaceholder: string;
  urlPlaceholder: string;
  // Media types
  video: string;
  // Preview
  previewImage: string;
  // Slide counter placeholder
  slideCounter: string;
  // Empty/fallback
  emptyStateTitle: string;
  // Additional gallery strings
  galleryImage: string;
  addCaptionPlaceholder: string;
  previous: string;
  slideLabel: string;
  videoDialog: string;
}

const ID: GalleryStaticStrings = {
  prev: "Sebelumnya",
  next: "Berikutnya",
  close: "Tutup",
  galleryImage: "Gallery image",
  addCaptionPlaceholder: "Tambah caption...",
  previous: "Sebelumnya",
  slideLabel: "Slide ${idx+1} of ${n}",
  videoDialog: "Video player",
  addImage: "Unggah",
  addCaption: "Tambah caption...",
  addNarasi: "Tambah narasi...",
  replaceRandom: "Ganti foto acak (Unsplash)",
  photoCredit: "Credit: ...",
  photoCreditPlaceholder: "https://... (URL foto)",
  urlPlaceholder: "Masukkan URL foto",
  video: "Video",
  previewImage: "Preview gambar",
  slideCounter: "Slide ${idx+1} of ${n}",
  emptyStateTitle: "Gallery image",
}

const EN: GalleryStaticStrings = {
  prev: "Previous",
  next: "Next",
  close: "Close",
  galleryImage: "Gallery image",
  addCaptionPlaceholder: "Add caption...",
  previous: "Previous",
  slideLabel: "Slide ${idx+1} of ${n}",
  videoDialog: "Video player",
  addImage: "Upload",
  addCaption: "Add caption...",
  addNarasi: "Add narrative...",
  replaceRandom: "Replace with random photo (Unsplash)",
  photoCredit: "Credit: ...",
  photoCreditPlaceholder: "https://... (photo URL)",
  urlPlaceholder: "Enter photo URL",
  video: "Video",
  previewImage: "Preview image",
  slideCounter: "Slide ${idx+1} of ${n}",
  emptyStateTitle: "Gallery image",
}

export function galleryStrings(language?: "id" | "en"): GalleryStaticStrings {
  return language === "en" ? EN : ID;
}
