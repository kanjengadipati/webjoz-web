import type { PortfolioGoal, SitePurpose } from "./types";

/**
 * Entry-point presets: a landing page can open the wizard with the purpose
 * (and kind) already decided, so those questions are skipped.
 * URL: /create?for=<id>. Add a purpose = add one entry here (and a landing page).
 */
export interface WizardPreset {
  purpose: SitePurpose;
  /** Business kind (archetype id) for the "business" purpose. */
  archetype?: string;
  /** Online (true) / physical (false) for retail_catalog. */
  onlineOnly?: boolean;
  /** Legacy business type (BUSINESS_TYPES value) the classifier still uses as a hint. */
  businessType?: string;
  /** Focus for the "personal" purpose. */
  goal?: PortfolioGoal;
  /** Inspiration panel: showcase group (lib/showcase-archetypes) to put first. */
  showcaseGroup?: string;
  introId: string;
  introEn: string;
  /**
   * First message of the chat: one short sentence, then the name question
   * (the greeting chips sit after the first sentence, so keep exactly two sentences).
   */
  opening: { id: string; en: string };
  /** Example names shown as the placeholder of the first question (name field). */
  namePlaceholders: { id: readonly string[]; en: readonly string[] };
}

export const WIZARD_PRESETS = {
  store: {
    showcaseGroup: "kuliner_toko",
    purpose: "business",
    archetype: "retail_catalog",
    businessType: "Toko",
    onlineOnly: true,
    introId: "Siap, kita buat toko online Anda.",
    introEn: "Great, let's build your online store.",
    opening: {
      id: "Mari buat toko online Anda. Apa nama toko Anda?",
      en: "Let's build your online store. What's your store's name?",
    },
    namePlaceholders: {
      id: ["Cth: Kopi Kenanga (Toko Kopi)", "Cth: Batik Sekar Jagad (Toko Batik)", "Cth: Rumah Snack Bu Rina (Camilan)", "Cth: Nara Skincare (Kecantikan)"],
      en: ["e.g. Amber Roasters (Coffee Shop)", "e.g. Sekar Batik House (Batik Store)", "e.g. Rina's Snack House (Snacks)", "e.g. Nara Skincare (Beauty)"],
    },
  },
  "store-physical": {
    showcaseGroup: "kuliner_toko",
    purpose: "business",
    archetype: "retail_catalog",
    businessType: "Toko",
    onlineOnly: false,
    introId: "Siap, kita buat website untuk toko Anda.",
    introEn: "Great, let's build a website for your shop.",
    opening: {
      id: "Mari buat website untuk toko Anda. Apa nama toko Anda?",
      en: "Let's build a website for your shop. What's your shop's name?",
    },
    namePlaceholders: {
      id: ["Cth: Toko Bangunan Sumber Jaya (Toko Bangunan)", "Cth: Gadget Corner Jogja (Toko Gadget)", "Cth: Toko Roti Melati (Toko Roti)", "Cth: Apotek Sehat Sentosa (Apotek)"],
      en: ["e.g. Sumber Jaya Hardware (Hardware Store)", "e.g. Gadget Corner (Electronics Shop)", "e.g. Melati Bakery (Bakery)", "e.g. Sehat Sentosa Pharmacy (Pharmacy)"],
    },
  },
  portfolio: {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "both",
    introId: "Siap, kita buat portofolio Anda.",
    introEn: "Great, let's build your portfolio.",
    opening: {
      id: "Mari buat portofolio Anda. Siapa nama Anda?",
      en: "Let's build your portfolio. What's your name?",
    },
    namePlaceholders: {
      id: ["Cth: Dimas Pratama (Desainer UI/UX)", "Cth: Rina Anggraini (Fotografer)", "Cth: Bagas Wicaksono (Software Engineer)", "Cth: Alya Putri (Ilustrator)"],
      en: ["e.g. Alex Morgan (UI/UX Designer)", "e.g. Maya Chen (Photographer)", "e.g. Daniel Reyes (Software Engineer)", "e.g. Sofia Lindqvist (Illustrator)"],
    },
  },
  "portfolio-hire": {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "hire",
    introId: "Siap, kita buat portofolio untuk melamar kerja.",
    introEn: "Great, let's build a portfolio to land a job.",
    opening: {
      id: "Mari buat portofolio untuk melamar kerja. Siapa nama Anda?",
      en: "Let's build a portfolio to land a job. What's your name?",
    },
    namePlaceholders: {
      id: ["Cth: Bagas Wicaksono (Software Engineer)", "Cth: Rina Anggraini (Digital Marketer)", "Cth: Dimas Pratama (Data Analyst)", "Cth: Alya Putri (UI/UX Designer)"],
      en: ["e.g. Daniel Reyes (Software Engineer)", "e.g. Maya Chen (Digital Marketer)", "e.g. Alex Morgan (Data Analyst)", "e.g. Sofia Lindqvist (UI/UX Designer)"],
    },
  },
  "portfolio-clients": {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "clients",
    introId: "Siap, kita buat portofolio untuk menjaring klien.",
    introEn: "Great, let's build a portfolio to win clients.",
    opening: {
      id: "Mari buat portofolio untuk menjaring klien. Siapa nama Anda?",
      en: "Let's build a portfolio to win clients. What's your name?",
    },
    namePlaceholders: {
      id: ["Cth: Dimas Pratama (Fotografer Pernikahan)", "Cth: Studio Lensa Kreatif (Videografer)", "Cth: Alya Putri (Desainer Grafis Lepas)", "Cth: Rina Anggraini (Penulis Konten)"],
      en: ["e.g. Maya Chen (Wedding Photographer)", "e.g. Lumina Studio (Videographer)", "e.g. Sofia Lindqvist (Freelance Graphic Designer)", "e.g. Alex Morgan (Content Writer)"],
    },
  },
  company: {
    showcaseGroup: "bisnis_institusi",
    purpose: "company_profile",
    introId: "Siap, kita buat profil perusahaan Anda.",
    introEn: "Great, let's build your company profile.",
    opening: {
      id: "Mari buat profil perusahaan Anda. Apa nama perusahaan Anda?",
      en: "Let's build your company profile. What's your company's name?",
    },
    namePlaceholders: {
      id: ["Cth: CV Jaya Bangun Persada (Kontraktor)", "Cth: PT Nusantara Logistik (Logistik)", "Cth: Teknologi Cakra Digital (Software House)", "Cth: PT Sinar Agro Mandiri (Agribisnis)"],
      en: ["e.g. Apex Construction Co (Contractor)", "e.g. Nusantara Logistics (Logistics)", "e.g. Cakra Digital (Software House)", "e.g. Sinar Agro Group (Agribusiness)"],
    },
  },
  institution: {
    showcaseGroup: "bisnis_institusi",
    purpose: "institution",
    introId: "Siap, kita buat website untuk instansi Anda.",
    introEn: "Great, let's build your organization's website.",
    opening: {
      id: "Mari buat website untuk instansi Anda. Apa nama instansi Anda?",
      en: "Let's build your organization's website. What's its name?",
    },
    namePlaceholders: {
      id: ["Cth: Yayasan Cahaya Ilmu (Yayasan Pendidikan)", "Cth: SMK Negeri 2 Yogyakarta (Sekolah)", "Cth: Karang Taruna Sinar Muda (Komunitas)", "Cth: Pelatihan Kerja Mandiri (Lembaga Kursus)"],
      en: ["e.g. Bright Future Foundation (Education Foundation)", "e.g. Riverside Vocational School (School)", "e.g. Youth Forum Yogyakarta (Community)", "e.g. Skills Academy (Training Center)"],
    },
  },
} as const satisfies Record<string, WizardPreset>;

export type WizardPresetId = keyof typeof WIZARD_PRESETS;

export function isPresetId(v: string | null | undefined): v is WizardPresetId {
  return !!v && Object.prototype.hasOwnProperty.call(WIZARD_PRESETS, v);
}

/** `?for=` wins; `?kind=online` is the legacy link from the first store entry point. */
export function presetFromSearch(get: (key: string) => string | null): WizardPresetId | null {
  const f = get("for");
  if (isPresetId(f)) return f;
  if (get("kind") === "online") return "store";
  return null;
}
