export interface SiteWizardProps {
  mode: "public" | "dashboard";
  token: string | null;
  authReady?: boolean;
  tenantLoading?: boolean;
  activeTenantId: number | string | null;
  memberships?: { tenant: { id: number | string } }[];
  createTenant?: (name: string, slug: string, referralCode?: string) => Promise<{ id: number | string } | null>;
  /** Resolve a business-named workspace for a new site (reuse / rename placeholder / create). */
  resolveBusinessTenant?: (businessName: string) => Promise<number | null>;
  onNeedAuth?: () => void;
  initialBusinessType?: string;
  initialBusinessSubType?: string;
  /** Dari tautan landing (?for=store|portfolio|...): tujuan (dan jenis) sudah ditentukan. */
  initialPreset?: import("./presets").WizardPresetId | null;
  /** Design token yang dipilih user dari galeri landing page (starting point visual). */
  initialDesignToken?: Record<string, any>;
}

export type SitePurpose = "business" | "company_profile" | "institution" | "personal" | "other";

export type Message = {
  id: string;
  sender: "ai" | "user";
  text: string;
  widget?: "purpose-chips" | "personal-subgoal-chips" | "business-kind-chips" | "type-chips" | "inference-confirm" | "inference-confirm-card" | "subtype-chips" | "mood-chips" | "language-chips" | "name-confirm" | "portfolio-details" | "brand-logo";
  /** Mood value yang dipilih user — dipakai untuk render SVG icon di bubble */
  moodValue?: string;
  /** Nama icon lucide untuk bubble pilihan purpose/subgoal */
  purposeIcon?: string;
  isPreparing?: boolean;
  isEdited?: boolean;
  isRefined?: boolean;
  isAiResponse?: boolean;
  /** Bubble AI yang sedang diketik (animasi). Tidak pernah disimpan ke snapshot. */
  isTyping?: boolean;
};

export type PreviewData = {
  content: Record<string, any>;
  design_token: Record<string, any>;
  template_id?: string;
};

export type ChatStage = "name" | "purpose" | "personal-subgoal" | "business-kind" | "description" | "type" | "language" | "mood" | "brand-logo" | "done";

export type PortfolioGoal = "hire" | "clients" | "both" | "brand";

/** Wizard-only owner facts. They are explicit user input and survive claim guards. */
export type PortfolioOwnerDetails = {
  cvUrl: string;
  cvLabel: string;
  ownerRole: string;
  ownerExperience: string;
  ownerSkills: string[];
  ownerGithub: string;
  ownerLinkedIn: string;
  ownerInstagram: string;
  ownerPortfolioUrl: string;
  ownerProjects: { title: string; description: string }[];
};

export const DEFAULT_PORTFOLIO_OWNER_DETAILS: PortfolioOwnerDetails = {
  cvUrl: "",
  cvLabel: "",
  ownerRole: "",
  ownerExperience: "",
  ownerSkills: ["", "", ""],
  ownerGithub: "",
  ownerLinkedIn: "",
  ownerInstagram: "",
  ownerPortfolioUrl: "",
  ownerProjects: [],
};

export type InferenceConfidence = "high" | "medium" | "low";
export type InferenceResult = {
  type?: string;
  subType?: string;
  confidence: InferenceConfidence;
  // v2 fields — present when classify v2 returned archetype/industry_id
  industryId?: string;
  industryLabel?: string;
  alternatives?: string[];
};

export type PreviewState = "wireframe" | "loading" | "result";

export type PreviewDevice = "desktop" | "tablet" | "mobile";

export type BusinessTypeItem = {
  value: string;
  emoji: string;
  label: string;
  desc: string;
};

export type SubTypeItem = {
  value: string;
  emoji: string;
  label: string;
};

export type MoodItem = {
  value: string;
  emoji: string;
  label: string;
  labelEn?: string;
  desc: string;
  palette: [string, string, string]; // [bg, primary, accent]
  font: string;
  fontPreview?: string;
  suitableFor?: string;
  dark?: boolean;
};

// Batas input wizard (samakan dengan binding di API).
export const WIZARD_MAX_DESCRIPTION = 2000;
export const WIZARD_MAX_SHORT_TEXT = 120;
export const WIZARD_MAX_NAME = 50;
