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
  // Collab grid specific
  collabTitlePlaceholder: string;
  collabDefaultTitle: string;
  collabRolePlaceholder: string;
  // Empty/fallback
  emptyStateTitle: string;
  eyebrowPlaceholder: string;
  titlePlaceholder: string;
  subtitlePlaceholder: string;
  categoryPlaceholder: string;
}

const ID: PartnersStaticStrings = {
  eyebrow: "Eyebrow...",
  title: "Judul Mitra...",
  subtitle: "Subjudul...",
  category: "Kategori...",
  brandCollaborations: "Kolaborasi Brand...",
  rolePlaceholder: "Peran...",
  collabTitlePlaceholder: "Label...",
  collabDefaultTitle: "Kolaborasi Brand...",
  collabRolePlaceholder: "Peran...",
  emptyStateTitle: "Kolaborasi Brand...",
  eyebrowPlaceholder: "Eyebrow...",
  titlePlaceholder: "Judul Mitra...",
  subtitlePlaceholder: "Subjudul...",
  categoryPlaceholder: "Kategori...",
};

const EN: PartnersStaticStrings = {
  eyebrow: "Eyebrow...",
  title: "Partner Title...",
  subtitle: "Subtitle...",
  category: "Category...",
  brandCollaborations: "Brand Collaborations...",
  rolePlaceholder: "Role...",
  collabTitlePlaceholder: "Label",
  collabDefaultTitle: "Brand Collaborations...",
  collabRolePlaceholder: "Role",
  emptyStateTitle: "Brand Collaborations...",
  eyebrowPlaceholder: "Eyebrow...",
  titlePlaceholder: "Partner Title...",
  subtitlePlaceholder: "Subtitle...",
  categoryPlaceholder: "Category...",
};

export function partnersStrings(language?: "id" | "en"): PartnersStaticStrings {
  return language === "en" ? EN : ID;
}