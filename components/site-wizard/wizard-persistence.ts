import type { ChatStage, InferenceResult, Message, PortfolioGoal, PortfolioOwnerDetails, PreviewData, SitePurpose } from "./types";
import type { ThemeOverrides } from "@/lib/theme-overrides";
import type { LayoutAlternative } from "@/hooks/use-generate-stream";
import { sanitizeContentMedia } from "@/lib/materialize-content-media";

export const WIZARD_RESUME_KEY = "webjoz_wizard_resume_v1";
/** v2 persistence key — stores archetype + industry_id alongside v1 fields */
export const WIZARD_RESUME_KEY_V2 = "webjoz_wizard_resume_v2";

export interface WizardResumeChat {
  chatStage: ChatStage;
  messages: Message[];
  businessName: string;
  businessType: string;
  businessSubType: string;
  description: string;
  descriptionSource?: "user" | "ai" | "none";
  descriptionVariants?: Partial<Record<"id" | "en", string>>;
  /** Cache deskripsi AI per kunci (nama, kategori, entity) agar resume tak mengulang AI. */
  categoryCache?: Record<string, Partial<Record<"id" | "en", string>>>;
  whatsapp: string;
  /** Opsional: snapshot lama belum punya field ini. */
  email?: string;
  serviceArea: string;
  mood: string;
  siteLanguage: "id" | "en" | null;
  awaitingNameConfirm: boolean;
  inferenceResult: InferenceResult | null;
  typeWasInferred: boolean;
  // v2 fields (Tahap 4)
  archetype?: string;
  industryId?: string;
  industryCustom?: string;
  entity?: "individual" | "organization" | null;
  entitySource?: "user" | "purpose" | "inferred" | null;
  manualPicker?: boolean;
  selectedBidang?: string | null;
  suggestedIndustryId?: string;
  /** Archetype yang dipilih user lewat chip jenis usaha (petunjuk lunak, bukan hasil klasifikasi). */
  archetypeHint?: string;
  /** Pilihan "Toko Online" (true) / "Toko Retail" (false); kosong bila tidak ditanya. */
  onlineOnly?: boolean;
  // Brand logo & palette
  brandLogoUrl?: string | null;
  brandLogoPalette?: Record<string, string> | null;
  brandLogoThemeMode?: "light" | "dark" | null;
  // Purpose & enriched business details (wizard-only)
  sitePurpose?: SitePurpose | null;
  sellingPoints?: string[];
  tagline?: string;
  proof?: string;
  // Individual portfolio goal (wizard-only)
  portfolioGoal?: PortfolioGoal;
  portfolioDetails?: PortfolioOwnerDetails;
  /** User sudah menyimpan dialog profil (bukan sekadar prefill AI). */
  portfolioDetailsConfirmed?: boolean;
}

export interface WizardResumePreview {
  templateId?: string;
  content: Record<string, any>;
  designToken: Record<string, any>;
  baseDesignToken?: Record<string, any>;
  layoutAlternatives?: LayoutAlternative[];
  layoutBase?: {
    hero_style?: string;
    section_variants: Record<string, any>;
  } | null;
  /** Opsi "Coba rekomendasi lain" yang aktif (0 = Utama). Hanya bermakna untuk TEMPLATE_DYNAMIC. */
  layoutOptionIndex?: number;
  /** Foto hero asli sebelum varian profile-cutout mengosongkannya (agar bisa dipulihkan setelah resume). */
  baseHeroImage?: { image_url?: string; image_credit?: any } | null;
}

export interface WizardResumeTheme {
  applied: ThemeOverrides;
}

export interface WizardResumeSnapshot {
  version: 1;
  savedAt: number;
  businessName: string;
  chat: WizardResumeChat;
  preview?: WizardResumePreview;
  theme?: WizardResumeTheme;
}

const VALID_PURPOSES: SitePurpose[] = ["business", "company_profile", "institution", "personal", "other"];
const VALID_STAGES: ChatStage[] = ["name", "purpose", "personal-subgoal", "business-kind", "description", "type", "language", "mood", "brand-logo", "done"];

const VALID_GOALS: PortfolioGoal[] = ["hire", "clients", "both", "brand"];

function sanitizePortfolioDetails(value: unknown): PortfolioOwnerDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const skills = Array.isArray(raw.ownerSkills)
    ? raw.ownerSkills.slice(0, 8).map(text)
    : ["", "", ""];
  return {
    cvUrl: text(raw.cvUrl),
    cvLabel: text(raw.cvLabel),
    ownerRole: text(raw.ownerRole),
    ownerExperience: text(raw.ownerExperience),
    ownerSkills: skills,
    ownerGithub: text(raw.ownerGithub),
    ownerLinkedIn: text(raw.ownerLinkedIn),
    ownerInstagram: text(raw.ownerInstagram),
    ownerPortfolioUrl: text(raw.ownerPortfolioUrl),
    ownerProjects: (Array.isArray(raw.ownerProjects) ? raw.ownerProjects : []).slice(0, 3).map((p) => ({
      title: text((p as { title?: unknown } | null)?.title),
      description: text((p as { description?: unknown } | null)?.description),
    })),
  };
}

function sanitizeMessages(messages: Message[]): Message[] {
  return Array.isArray(messages)
    ? messages.filter(
        (m) =>
          m &&
          typeof m.text === "string" &&
          (m.sender === "ai" || m.sender === "user") &&
          m.id !== "typing" &&
          !m.isTyping
      )
    : [];
}

function sanitizeDescriptionVariants(value: unknown): Partial<Record<"id" | "en", string>> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const out: Partial<Record<"id" | "en", string>> = {};
  for (const lang of ["id", "en"] as const) {
    const text = (value as Record<string, unknown>)[lang];
    if (typeof text === "string" && text.trim()) out[lang] = text;
  }
  return Object.keys(out).length ? out : undefined;
}

function sanitizeCategoryCache(value: unknown): Record<string, Partial<Record<"id" | "en", string>>> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const out: Record<string, Partial<Record<"id" | "en", string>>> = {};
  for (const [key, variants] of Object.entries(value as Record<string, unknown>).slice(0, 50)) {
    const clean = sanitizeDescriptionVariants(variants);
    if (clean?.id && clean?.en) out[key] = clean;
  }
  return Object.keys(out).length ? out : undefined;
}

export function loadWizardSnapshot(): WizardResumeSnapshot | null {
  try {
    const raw = window.localStorage.getItem(WIZARD_RESUME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WizardResumeSnapshot;
    const SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
    if (typeof parsed?.savedAt === "number" && Date.now() - parsed.savedAt > SNAPSHOT_MAX_AGE_MS) {
      window.localStorage.removeItem(WIZARD_RESUME_KEY);
      return null;
    }
    // Backward-compat: old snapshots may still have the removed portfolio-goal
    // stage. Normalize before validation so those snapshots remain resumable.
    const rawStage = parsed?.chat?.chatStage as string | undefined;
    const chatStage = (rawStage === "portfolio-goal" ? "type" : rawStage) as ChatStage | undefined;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.chat ||
      !chatStage ||
      !VALID_STAGES.includes(chatStage)
    ) {
      return null;
    }
    return {
      ...parsed,
      chat: {
        ...parsed.chat,
        messages: sanitizeMessages(parsed.chat.messages),
        descriptionVariants: sanitizeDescriptionVariants(parsed.chat.descriptionVariants),
        categoryCache: sanitizeCategoryCache(parsed.chat.categoryCache),
        chatStage,
        sitePurpose: VALID_PURPOSES.includes(parsed.chat.sitePurpose as SitePurpose)
          ? (parsed.chat.sitePurpose as SitePurpose)
          : undefined,
        archetypeHint: typeof parsed.chat.archetypeHint === "string" && parsed.chat.archetypeHint.trim()
          ? parsed.chat.archetypeHint.trim()
          : undefined,
        onlineOnly: typeof parsed.chat.onlineOnly === "boolean" ? parsed.chat.onlineOnly : undefined,
        portfolioGoal: VALID_GOALS.includes(parsed.chat.portfolioGoal as PortfolioGoal)
          ? (parsed.chat.portfolioGoal as PortfolioGoal)
          : undefined,
        portfolioDetails: sanitizePortfolioDetails(parsed.chat.portfolioDetails),
        portfolioDetailsConfirmed: parsed.chat.portfolioDetailsConfirmed === true,
        sellingPoints: Array.isArray(parsed.chat.sellingPoints) ? (parsed.chat.sellingPoints as string[]).filter((s) => typeof s === "string") : undefined,
        tagline: typeof parsed.chat.tagline === "string" ? parsed.chat.tagline : undefined,
        email: typeof parsed.chat.email === "string" ? parsed.chat.email : undefined,
        proof: typeof parsed.chat.proof === "string" ? parsed.chat.proof : undefined,
      },
      preview: parsed.preview && parsed.preview.content ? parsed.preview : undefined,
      theme: parsed.theme?.applied ? { applied: parsed.theme.applied } : undefined,
    };
  } catch {
    return null;
  }
}

export function saveWizardSnapshot(snapshot: WizardResumeSnapshot): void {
  try {
    window.localStorage.setItem(WIZARD_RESUME_KEY, JSON.stringify(snapshot));
  } catch (e) {
    console.warn("[wizard] saveWizardSnapshot failed (quota)", e);
  }
}

export function clearWizardSnapshot(): void {
  try {
    window.localStorage.removeItem(WIZARD_RESUME_KEY);
  } catch {
    /* ignore */
  }
}

export function snapshotHasProgress(snapshot: WizardResumeSnapshot | null): boolean {
  if (!snapshot) return false;
  return (
    Boolean(snapshot.businessName) ||
    snapshot.chat.messages.length > 1 ||
    Boolean(snapshot.preview)
  );
}

export const WIZARD_PENDING_UPGRADE_KEY = "webjoz_pending_upgrade_site";

export interface PendingUpgradeSiteDraft {
  businessName: string;
  businessType: string;
  businessSubType?: string;
  description?: string;
  whatsapp?: string;
  serviceArea?: string;
  mood?: string;
  templateId?: string;
  previewContent?: Record<string, any>;
  previewDesignToken?: Record<string, any>;
  /** Peta blob-URL → URL asli (IndexedDB) agar media draft selamat sampai sukses upgrade. */
  previewMediaOriginals?: Record<string, string>;
  language?: string;
  logoUrl?: string | null;
  purpose?: string;
  businessArchetype?: string;
  /** Tenant yang kena batas paket; upgrade dan simpan harus ke tenant yang sama. */
  tenantId?: number | string;
  savedAt: number;
}

export function savePendingUpgradeDraft(draft: PendingUpgradeSiteDraft): void {
  try {
    window.localStorage.setItem(WIZARD_PENDING_UPGRADE_KEY, JSON.stringify(draft));
  } catch {}
}

export function loadPendingUpgradeDraft(): PendingUpgradeSiteDraft | null {
  try {
    const raw = window.localStorage.getItem(WIZARD_PENDING_UPGRADE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingUpgradeSiteDraft;
  } catch {
    return null;
  }
}

export function clearPendingUpgradeDraft(): void {
  try {
    window.localStorage.removeItem(WIZARD_PENDING_UPGRADE_KEY);
  } catch {}
}


export function toResumePreview(
  preview: PreviewData,
  baseToken?: Record<string, any> | null
): WizardResumePreview {
  return {
    templateId: preview.template_id,
    // Strip blob URL (preview lokal) supaya draft tidak menyimpan URL yang
    // mati setelah reload. Teks & desain tetap selamat.
    content: sanitizeContentMedia(preview.content),
    designToken: preview.design_token,
    ...(baseToken ? { baseDesignToken: baseToken } : {}),
  };
}
