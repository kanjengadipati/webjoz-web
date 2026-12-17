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
  },
  "store-physical": {
    showcaseGroup: "kuliner_toko",
    purpose: "business",
    archetype: "retail_catalog",
    businessType: "Toko",
    onlineOnly: false,
    introId: "Siap, kita buat website untuk toko Anda.",
    introEn: "Great, let's build a website for your shop.",
  },
  portfolio: {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "both",
    introId: "Siap, kita buat portofolio Anda.",
    introEn: "Great, let's build your portfolio.",
  },
  "portfolio-hire": {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "hire",
    introId: "Siap, kita buat portofolio untuk melamar kerja.",
    introEn: "Great, let's build a portfolio to land a job.",
  },
  "portfolio-clients": {
    showcaseGroup: "kreatif_pro",
    purpose: "personal",
    goal: "clients",
    introId: "Siap, kita buat portofolio untuk menjaring klien.",
    introEn: "Great, let's build a portfolio to win clients.",
  },
  company: {
    showcaseGroup: "bisnis_institusi",
    purpose: "company_profile",
    introId: "Siap, kita buat profil perusahaan Anda.",
    introEn: "Great, let's build your company profile.",
  },
  institution: {
    showcaseGroup: "bisnis_institusi",
    purpose: "institution",
    introId: "Siap, kita buat website untuk instansi Anda.",
    introEn: "Great, let's build your organization's website.",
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
