/**
 * about-strings.ts
 *
 * Typed dictionary untuk string statis UI, label, placeholder, dan milestones
 * pada varian about section.
 *
 * Pola penggunaan:
 *   import { aboutStrings } from "./about-strings";
 *   const L = aboutStrings(language);
 *   <InlineText placeholder={L.titlePlaceholder} ... />
 */

export interface AboutStaticStrings {
  // Eyebrow fallbacks
  eyebrowBenefits: string;
  eyebrowHowItWorks: string;
  eyebrowTitle: string;
  bentoEyebrow: string;

  // Title fallbacks
  titlePlaceholder: string;
  titleSection: string;

  // Subtitle fallbacks
  subtitlePlaceholder: string;

  // Item placeholders
  itemTitlePlaceholder: string;
  itemDescriptionPlaceholder: string;

  // About item image alt
  aboutImageAlt: string;

  // Milestone placeholders
  milestoneTitle: string;
  milestoneDescription: string;
  milestoneYear: string;
  addMilestone: string;

  // About CTA labels
  learnMore: string;
  contactUs: string;

  // Bento benefit placeholders
  bentoBenefitTitlePlaceholder: string;
  bentoBenefitDescPlaceholder: string;

  // About sample content (kept as default values for the editor)
  newMilestoneTitle: string;
  newMilestoneDescription: string;
}

const ID: AboutStaticStrings = {
  // Eyebrow fallbacks
  eyebrowBenefits: "Mengenal Kami",
  eyebrowHowItWorks: "Cara Kerja",
  eyebrowTitle: "Tentang Kami",

  // Title fallbacks
  titlePlaceholder: "Judul...",
  titleSection: "Perjalanan Kami",

  // Subtitle fallbacks
  subtitlePlaceholder: "",

  // Item placeholders
  itemTitlePlaceholder: "Judul keunggulan...",
  itemDescriptionPlaceholder: "Deskripsi keunggulan...",

  // Milestone placeholders
  milestoneTitle: "Pencapaian Baru",
  milestoneDescription: "Deskripsi pencapaian atau momen penting.",
  milestoneYear: "Tahun...",
  addMilestone: "Tambah Milestone",
  contactUs: "Hubungi Kami",

  // About sample content
  newMilestoneTitle: "Pencapaian Baru",
  learnMore: "Pelajari Lebih Lanjut",
  newMilestoneDescription: "Deskripsi pencapaian atau momen penting.",
  bentoEyebrow: "Bentara Kami",
};

const EN: AboutStaticStrings = {
  // Eyebrow fallbacks
  eyebrowBenefits: "About Us",
  eyebrowHowItWorks: "How It Works",
  eyebrowTitle: "About",

  // Title fallbacks
  titlePlaceholder: "Title...",
  titleSection: "Our Journey",

  // Subtitle fallbacks
  subtitlePlaceholder: "",

  // Item placeholders
  itemTitlePlaceholder: "Benefit title...",
  itemDescriptionPlaceholder: "Benefit description...",

  // Milestone placeholders
  milestoneTitle: "New Milestone",
  milestoneDescription: "New milestone description.",
  milestoneYear: "Year...",
  addMilestone: "Add Milestone",

  // About sample content
  newMilestoneTitle: "New Milestone",
  bentoEyebrow: "Bento eyebrow",
  newMilestoneDescription: "New milestone description.",
};

export function aboutStrings(language?: "id" | "en"): AboutStaticStrings {
  return language === "en" ? EN : ID;
}