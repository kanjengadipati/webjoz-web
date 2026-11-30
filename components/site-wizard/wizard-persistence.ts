import type { ChatStage, InferenceResult, Message, PortfolioGoal, PortfolioOwnerDetails, PreviewData } from "./types";
import type { ThemeOverrides } from "@/lib/theme-overrides";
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
  whatsapp: string;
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
  entitySource?: "user" | "inferred" | null;
  manualPicker?: boolean;
  selectedBidang?: string | null;
  suggestedIndustryId?: string;
  // Brand logo & palette
  brandLogoUrl?: string | null;
  brandLogoPalette?: Record<string, string> | null;
  brandLogoThemeMode?: "light" | "dark" | null;
  // Individual portfolio goal (wizard-only)
  portfolioGoal?: PortfolioGoal;
  portfolioDetails?: PortfolioOwnerDetails;
}

export interface WizardResumePreview {
  templateId?: string;
  content: Record<string, any>;
  designToken: Record<string, any>;
  baseDesignToken?: Record<string, any>;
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

const VALID_STAGES: ChatStage[] = ["name", "description", "type", "language", "mood", "portfolio-goal", "brand-logo", "done"];

const VALID_GOALS: PortfolioGoal[] = ["hire", "clients", "both"];

function sanitizePortfolioDetails(value: unknown): PortfolioOwnerDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const skills = Array.isArray(raw.ownerSkills) ? raw.ownerSkills.slice(0, 3) : [];
  return {
    cvUrl: text(raw.cvUrl),
    cvLabel: text(raw.cvLabel),
    ownerRole: text(raw.ownerRole),
    ownerExperience: text(raw.ownerExperience),
    ownerSkills: [text(skills[0]), text(skills[1]), text(skills[2])] as [string, string, string],
    ownerGithub: text(raw.ownerGithub),
    ownerLinkedIn: text(raw.ownerLinkedIn),
    ownerInstagram: text(raw.ownerInstagram),
    ownerPortfolioUrl: text(raw.ownerPortfolioUrl),
  };
}

function sanitizeMessages(messages: Message[]): Message[] {
  return Array.isArray(messages)
    ? messages.filter(
        (m) =>
          m &&
          typeof m.text === "string" &&
          (m.sender === "ai" || m.sender === "user") &&
          m.id !== "typing"
      )
    : [];
}

export function loadWizardSnapshot(): WizardResumeSnapshot | null {
  try {
    const raw = window.localStorage.getItem(WIZARD_RESUME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WizardResumeSnapshot;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.chat ||
      !VALID_STAGES.includes(parsed.chat.chatStage)
    ) {
      return null;
    }
    return {
      ...parsed,
      chat: {
        ...parsed.chat,
        messages: sanitizeMessages(parsed.chat.messages),
        portfolioGoal: VALID_GOALS.includes(parsed.chat.portfolioGoal as PortfolioGoal)
          ? (parsed.chat.portfolioGoal as PortfolioGoal)
          : undefined,
        portfolioDetails: sanitizePortfolioDetails(parsed.chat.portfolioDetails),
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
