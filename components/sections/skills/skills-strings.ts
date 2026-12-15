/**
 * skills-strings.ts
 *
 * Typed dictionary untuk string statis UI, label, dan placeholder pada varian skills section.
 *
 * Pola penggunaan:
 *   import { skillsStrings } from "./skills-strings";
 *   const L = skillsStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface SkillsStaticStrings {
  // Eyebrow fallbacks
  title: string;
  eyebrow: string;
  // Section labels
  sectionLabel: string;
  // Empty state
  emptyState: string;
  // Placeholder keys
  categoryNamePlaceholder: string;
  skillNamePlaceholder: string;
  // Level labels
  levelBeginner: string;
  levelIntermediate: string;
  levelExpert: string;
}

const ID: SkillsStaticStrings = {
  title: "Keahlian",
  eyebrow: "Keahlian",
  sectionLabel: "Keahlian",
  emptyState: "Belum ada keahlian yang ditambahkan. Buka editor sidebar untuk menambah kategori & skill.",
  categoryNamePlaceholder: "Nama Kategori...",
  skillNamePlaceholder: "Nama skill...",
  levelBeginner: "Pemula",
  levelIntermediate: "Menengah",
  levelExpert: "Mahir",
};

const EN: SkillsStaticStrings = {
  title: "Skills",
  eyebrow: "Skills",
  sectionLabel: "Skills",
  emptyState: "No skills added yet. Open the sidebar editor to add categories & skills.",
  categoryNamePlaceholder: "Category...",
  skillNamePlaceholder: "Skill...",
  levelBeginner: "Beginner",
  levelIntermediate: "Intermediate",
  levelExpert: "Expert",
};

export function skillsStrings(language?: "id" | "en"): SkillsStaticStrings {
  return language === "en" ? EN : ID;
}