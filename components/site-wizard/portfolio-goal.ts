import { isPendingCvUrl } from "@/lib/pending-cv-url";
import type { PortfolioGoal, PortfolioOwnerDetails } from "./types";

export const PORTFOLIO_GOALS: PortfolioGoal[] = ["hire", "clients", "both", "brand"];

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
  // Diperiksa terakhir agar saran hire/clients yang sudah ada tidak berubah.
  if (/(personal brand(ing)?|content creator|kreator konten|public speaker|pembicara|penulis|\bauthor\b|\bwriter\b|politisi|politician)/.test(text)) {
    return "brand";
  }
  return null;
}

const COMMERCIAL_ARCHETYPES = new Set([
  "food_venue",
  "retail_catalog",
  "booking_service",
  "corporate_org",
  "lodging",
]);

const COMMERCIAL_BUSINESS_TYPES = new Set([
  "Kuliner",
  "Toko",
  "Layanan & Reservasi",
  "Company Profile",
  "culinary",
  "store",
  "service",
  "corporate",
]);

export function isIndividualWizard(args: {
  entity?: "individual" | "organization" | null;
  archetype?: string | null;
  businessType?: string | null;
}): boolean {
  // 1. Organisasi tidak pernah mendapat bingkai portofolio/CV.
  if (args.entity === "organization") return false;
  // 2. Archetype portofolio eksplisit selalu true.
  if (args.archetype === "portfolio_individual") return true;
  // 3. Archetype komersial tidak mendapat bingkai portofolio/CV meski entitas perorangan.
  if (args.archetype && COMMERCIAL_ARCHETYPES.has(args.archetype)) return false;
  // 4. Fallback bila archetype belum terisi: cek businessType komersial.
  if (!args.archetype && args.businessType && COMMERCIAL_BUSINESS_TYPES.has(args.businessType)) {
    return false;
  }
  return args.entity === "individual" || args.businessType === "Portofolio";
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
    owner_projects: (details.ownerProjects ?? [])
      .map((p) => ({ title: p.title.trim(), description: p.description.trim() }))
      .filter((p) => p.title)
      .slice(0, 3),
    owner_github: details.ownerGithub.trim(),
    owner_linkedin: details.ownerLinkedIn.trim(),
    owner_instagram: (details.ownerInstagram || "").trim(),
    owner_portfolio_url: (details.ownerPortfolioUrl || "").trim(),
  };
}
