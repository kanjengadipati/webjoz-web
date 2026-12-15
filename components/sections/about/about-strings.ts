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
  eyebrowDefault: string;
  // Title fallbacks
  titlePlaceholder: string;
  titleSection: string;
  // Subtitle fallbacks
  subtitlePlaceholder: string;
  // Item placeholders
  itemTitlePlaceholder: string;
  itemDescriptionPlaceholder: string;
  aboutImageAlt: string;
  aboutImageAltShort: string;
  // Milestone placeholders
  milestoneTitle: string;
  milestoneDescription: string;
  milestoneYear: string;
  milestoneTitlePlaceholder: string;
  milestoneDescriptionPlaceholder: string;
  addLabelPlaceholder: string;
  addTimelineMilestone: string;
  journeyEyebrow: string;
  // Brand manifesto specific
  manifestoCta: string;
  manifestoEyebrow: string;
  // Founder spotlight specific
  founderFallback: string;
  founderRolePlaceholder: string;
  fullProfile: string;
  directConnect: string;
  // Milestone showcase specific
  yearPlaceholder: string;
  addMilestone: string;
  // Team grid specific
  teamEyebrow: string;
  addTeamMember: string;
  // About CTA labels
  learnMore: string;
  contactUs: string;
  downloadCv: string;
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
  bentoEyebrow: "Bentara Kami",
  eyebrowDefault: "Eyebrow...",

  // Title fallbacks
  titlePlaceholder: "Judul...",
  titleSection: "Perjalanan Kami",

  // Subtitle fallbacks
  subtitlePlaceholder: "",

  // Item placeholders
  itemTitlePlaceholder: "Judul keunggulan...",
  itemDescriptionPlaceholder: "Deskripsi keunggulan...",
  aboutImageAlt: "Tentang Kami",
  aboutImageAltShort: "About",

  // Milestone placeholders
  milestoneTitle: "Pencapaian Baru",
  milestoneDescription: "Deskripsi pencapaian atau momen penting.",
  milestoneYear: "Tahun...",
  milestoneTitlePlaceholder: "Judul pencapaian...",
  milestoneDescriptionPlaceholder: "Deskripsi pencapaian...",
  addLabelPlaceholder: "Tambah label...",
  addTimelineMilestone: "Tambah milestone...",
  journeyEyebrow: "Perjalanan Kami",

  // Brand manifesto specific
  manifestoCta: "Lebih Lanjut",
  manifestoEyebrow: "Tentang Kami",

  // Founder spotlight specific
  founderFallback: "Founder & Pemilik",
  founderRolePlaceholder: "Founder & CEO",
  fullProfile: "Profil Lengkap",
  directConnect: "Terhubung Langsung",

  // Milestone showcase specific
  yearPlaceholder: "Tahun...",
  addMilestone: "Tambah Milestone",

  // Team grid specific
  teamEyebrow: "Tim Kami",
  addTeamMember: "Tambah Anggota",

  // About CTA labels
  learnMore: "Pelajari Lebih Lanjut",
  contactUs: "Hubungi Kami",
  downloadCv: "Unduh CV / Resume",

  // Bento benefit placeholders
  bentoBenefitTitlePlaceholder: "Judul keunggulan...",
  bentoBenefitDescPlaceholder: "Deskripsi keunggulan...",

  // About sample content
  newMilestoneTitle: "Pencapaian Baru",
  newMilestoneDescription: "Deskripsi pencapaian atau momen penting.",
}


const EN: AboutStaticStrings = {
  // Eyebrow fallbacks
  eyebrowBenefits: "About Us",
  eyebrowHowItWorks: "How It Works",
  eyebrowTitle: "About",
  bentoEyebrow: "Bento eyebrow",
  eyebrowDefault: "Eyebrow...",

  // Title fallbacks
  titlePlaceholder: "Title...",
  titleSection: "Our Journey",

  // Subtitle fallbacks
  subtitlePlaceholder: "",

  // Item placeholders
  itemTitlePlaceholder: "Benefit title...",
  itemDescriptionPlaceholder: "Benefit description...",
  aboutImageAlt: "About image",
  aboutImageAltShort: "About",

  // Milestone placeholders
  milestoneTitle: "New Milestone",
  milestoneDescription: "New milestone description.",
  milestoneYear: "Year...",
  milestoneTitlePlaceholder: "Project title...",
  milestoneDescriptionPlaceholder: "Brief project description...",
  addLabelPlaceholder: "Add label...",
  addTimelineMilestone: "Add milestone...",
  journeyEyebrow: "Our Journey",

  // Brand manifesto specific
  manifestoCta: "Learn More",
  manifestoEyebrow: "About",

  // Founder spotlight specific
  founderFallback: "Founder & Owner",
  founderRolePlaceholder: "Founder & CEO",
  fullProfile: "Full Profile",
  directConnect: "Connect Directly",

  // Milestone showcase specific
  yearPlaceholder: "Year...",
  addMilestone: "Add Milestone",

  // Team grid specific
  teamEyebrow: "Skills",
  addTeamMember: "Add Team Member",

  // About CTA labels
  learnMore: "Learn More",
  contactUs: "Contact Us",
  downloadCv: "Download CV / Resume",

  // Bento benefit placeholders
  bentoBenefitTitlePlaceholder: "Benefit title...",
  bentoBenefitDescPlaceholder: "Benefit description...",

  // About sample content
  newMilestoneTitle: "New Milestone",
  newMilestoneDescription: "New milestone description.",
}

export function aboutStrings(language?: "id" | "en"): AboutStaticStrings {
  return language === "en" ? EN : ID;
}
