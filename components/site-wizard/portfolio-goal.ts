import { isPendingCvUrl } from "@/lib/pending-cv-url";
import type { PortfolioGoal, PortfolioOwnerDetails } from "./types";

export const PORTFOLIO_GOALS: PortfolioGoal[] = ["hire", "clients", "both"];

/**
 * Keyword hint for preselecting a chip only. It never overrides an explicit
 * user choice and never generates copy — the AI prompt receives the raw
 * owner facts instead.
 */
export function recommendPortfolioGoal(
  description: string,
  language: "id" | "en" = "id",
): PortfolioGoal | null {
  const text = (description || "").toLowerCase();
  if (!text.trim()) return null;

  const hire = language === "en"
    ? /(looking for (a )?(job|work|role)|open to (work|offers)|available for hire|seeking (a )?(job|role|position)|\bhiring\b|\brecruiter\b|\bresume\b|\bcv\b)/
    : /(cari (pekerjaan|kerja|lowongan)|mencari (kerja|pekerjaan)|siap kerja|tersedia untuk kerja|open to work|lamaran|\bresume\b|\bcv\b|rekruter)/;
  const clients = language === "en"
    ? /(available for (freelance|projects|work)|take (on )?(projects|clients)|accepting (projects|clients)|\bfreelance\b|\bclients?\b|consulting|project work|\border\b)/
    : /(terima (proyek|kerjaan|klien|order)|menerima (proyek|kerjaan|klien)|available for (freelance|project)|freelance|klien|konsultasi|proyek|pesanan)/;

  const wantsHire = hire.test(text);
  const wantsClients = clients.test(text);
  if (wantsHire && wantsClients) return "both";
  if (wantsHire) return "hire";
  if (wantsClients) return "clients";
  return null;
}

export function isIndividualWizard(args: {
  entity?: "individual" | "organization" | null;
  archetype?: string | null;
  businessType?: string | null;
}): boolean {
  // Organisasi tidak pernah mendapat bingkai portofolio/CV.
  if (args.entity === "organization") return false;
  return (
    args.entity === "individual" ||
    args.archetype === "portfolio_individual" ||
    args.businessType === "Portofolio"
  );
}

/** Snake_case payload consumed by the API's GenerateSiteRequest. */
export function portfolioPayload(details: PortfolioOwnerDetails, goal: PortfolioGoal) {
  const skills = details.ownerSkills.map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const rawCvUrl = details.cvUrl.trim();
  return {
    portfolio_goal: goal,
    cv_url: isPendingCvUrl(rawCvUrl) ? "" : rawCvUrl,
    cv_label: details.cvLabel.trim(),
    owner_role: details.ownerRole.trim(),
    owner_experience: details.ownerExperience.trim(),
    owner_skills: skills,
    owner_github: details.ownerGithub.trim(),
    owner_linkedin: details.ownerLinkedIn.trim(),
    owner_instagram: (details.ownerInstagram || "").trim(),
    owner_portfolio_url: (details.ownerPortfolioUrl || "").trim(),
  };
}
