/**
 * stats-strings.ts
 *
 * Typed dictionary untuk string statis UI, label, dan placeholder pada varian stats section.
 *
 * Pola penggunaan:
 *   import { statsStrings } from "./stats-strings";
 *   const L = statsStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface StatsStaticStrings {
  // Eyebrow fallbacks
  eyebrow: string;
  eyebrowPlaceholder: string;
  // Title fallbacks
  titlePlaceholder: string;
  titleSection: string;
  // Subtitle fallbacks
  subtitlePlaceholder: string;
  // Description/Label fallbacks
  descriptionPlaceholder: string;
  // Empty/fallback title
  emptyStateTitle: string;
  fallbackTitle: string;
}

const ID: StatsStaticStrings = {
  eyebrow: "Eyebrow...",
  eyebrowPlaceholder: "Eyebrow...",
  titlePlaceholder: "Judul section...",
  titleSection: "Pencapaian Terbaik Kami",
  subtitlePlaceholder: "Subjudul section...",
  descriptionPlaceholder: "Keterangan...",
  emptyStateTitle: "Pencapaian Terbaik Kami",
  fallbackTitle: "Pencapaian Terbaik Kami",
};

const EN: StatsStaticStrings = {
  eyebrow: "Eyebrow...",
  eyebrowPlaceholder: "Eyebrow...",
  titlePlaceholder: "Section title...",
  titleSection: "Our Best Achievements",
  subtitlePlaceholder: "Section subtitle...",
  descriptionPlaceholder: "Description...",
  emptyStateTitle: "Our Best Achievements",
  fallbackTitle: "Our Best Achievements",
};

export function statsStrings(language?: "id" | "en"): StatsStaticStrings {
  return language === "en" ? EN : ID;
}