/**
 * cta-strings.ts
 *
 * Typed dictionary untuk string statis UI, tombol, dan placeholder pada varian cta section.
 *
 * Pola penggunaan:
 *   import { ctaStrings } from "./cta-strings";
 *   const L = ctaStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface CtaStaticStrings {
  // Button fallback values
  contactButton: string;
  // Placeholder fallback values
  contactPlaceholder: string;
}

const ID: CtaStaticStrings = {
  contactButton: "Hubungi Kami",
  contactPlaceholder: "",
};

const EN: CtaStaticStrings = {
  contactButton: "Contact Us",
  contactPlaceholder: "",
};

export function ctaStrings(language?: "id" | "en"): CtaStaticStrings {
  return language === "en" ? EN : ID;
}