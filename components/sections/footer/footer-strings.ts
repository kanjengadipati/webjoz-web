/**
 * footer-strings.ts
 *
 * Typed dictionary untuk placeholder statis pada seluruh varian footer.
 * Mengikuti pola benefits-strings.ts: compiler menolak bila salah satu
 * bahasa (ID/EN) kehilangan kunci.
 *
 * Pola penggunaan:
 *   import { footerStrings } from "./footer-strings";
 *   const L = footerStrings(language);
 *   <InlineText placeholder={L.taglinePlaceholder} ... />
 */

export interface FooterStaticStrings {
  taglinePlaceholder: string;
  addressPlaceholder: string;
  openingHoursPlaceholder: string;
  /** Akhiran baris hak cipta bawaan (mis. "© 2026 Brand. Hak cipta dilindungi."). */
  copyrightSuffix: string;
}

const ID: FooterStaticStrings = {
  taglinePlaceholder: "Tambah tagline...",
  addressPlaceholder: "Tambah alamat bisnis...",
  openingHoursPlaceholder: "Tambah jam operasional...",
  copyrightSuffix: "Hak cipta dilindungi.",
};

const EN: FooterStaticStrings = {
  taglinePlaceholder: "Add tagline...",
  addressPlaceholder: "Add address / location...",
  openingHoursPlaceholder: "Add opening hours...",
  copyrightSuffix: "All rights reserved.",
};

export function footerStrings(language?: string): FooterStaticStrings {
  return language === "en" ? EN : ID;
}
