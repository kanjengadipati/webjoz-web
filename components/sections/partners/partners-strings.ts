/**
 * partners-strings.ts
 *
 * Typed dictionary untuk string statis UI, label, dan placeholder pada varian partners section.
 *
 * Pola penggunaan:
 *   import { partnersStrings } from "./partners-strings";
 *   const L = partnersStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface PartnersStaticStrings {
  // Eyebrow fallbacks
  eyebrow: string;
  title: string;
  // Subtitle fallbacks
  subtitle: string;
  // Category fallback
  category: string;
  // Featured collaborations
  brandCollaborations: string;
  rolePlaceholder: string;
  // Empty/fallback
  emptyStateTitle: string;
}

const ID: PartnersStaticStrings = {
  eyebrow: "Eyebrow...",
  title: "Judul Mitra...",
  subtitle: "Subjudul...",
  category: "Kategori...",
  brandCollaborations: "Kolaborasi Brand...",
  rolePlaceholder: "Peran...",
  emptyStateTitle: "Kolaborasi Brand...",
};

const EN: PartnersStaticStrings = {
  eyebrow: "Eyebrow...",
  title: "Partner Title...",
  subtitle: "Subtitle...",
  category: "Category...",
  brandCollaborations: "Brand Collaborations...",
  rolePlaceholder: "Role...",
  emptyStateTitle: "Brand Collaborations...",
};

export function partnersStrings(language?: "id" | "en"): PartnersStaticStrings {
  return language === "en" ? EN : ID;
}