import { headerActionStrings, type HeaderActionLanguage } from "./header-strings";
import type { HeaderVariantProps } from "./types";

export type PortfolioGoal = "hire" | "clients" | "both" | "brand";

export type HeaderActionState = {
  kind: "contact" | "cv";
  href?: string;
  label: string;
  ariaLabel: string;
  /** Portofolio hire/both tanpa CV: editor menampilkan placeholder Tambah CV. */
  cvMissing?: boolean;
};

export function portfolioGoalOf(token: HeaderVariantProps["design_token"]): PortfolioGoal | null {
  return token?.layout?.portfolio_goal ?? null;
}

export function isIndividualPortfolio(token: HeaderVariantProps["design_token"]): boolean {
  return token?.layout?.entity === "individual" && portfolioGoalOf(token) !== null;
}

/**
 * Cloudinary: fl_attachment membuat tautan mengunduh, bukan membuka di tab.
 * Aset "raw" (hasil upload CV) tidak bisa ditransformasi, jadi URL-nya dipakai
 * apa adanya agar tautannya tidak berisiko rusak.
 */
export function cvDownloadUrl(url: string): string {
  if (!/cloudinary\.com/i.test(url) || url.includes("/raw/upload/")) return url;
  if (/\/upload\/[^/]*fl_attachment/.test(url)) return url;
  return url.replace("/upload/", "/upload/fl_attachment/");
}

function cvFormat(url: string, isEN: boolean): string {
  const s = headerActionStrings(isEN ? "en" : "id");
  const lower = url.toLowerCase();
  if (lower.includes(".pdf") || lower.includes("f_pdf")) return s.formatPdf;
  if (lower.includes(".docx") || lower.includes("f_docx")) return s.formatDocx;
  if (lower.includes(".doc") || lower.includes("f_doc")) return s.formatDoc;
  return s.formatGeneric;
}

export function portfolioHeaderAction(
  header: HeaderVariantProps["header"],
  token: HeaderVariantProps["design_token"],
  language?: HeaderActionLanguage,
): HeaderActionState {
  const isEN = language === "en";
  const s = headerActionStrings(language);
  const goal = portfolioGoalOf(token);
  const rawCv = (header?.cv_url || "").trim();
  const cvUrl = rawCv ? cvDownloadUrl(rawCv) : "";
  const cvLabel = (header?.cv_label || "").trim() || s.cvLabel;

  if (isIndividualPortfolio(token) && goal && (goal === "hire" || goal === "both") && cvUrl) {
    const format = cvFormat(rawCv, isEN);
    return {
      kind: "cv",
      href: cvUrl,
      label: cvLabel,
      ariaLabel: s.cvAria.replace("{format}", format),
    };
  }

  if (isIndividualPortfolio(token) && goal === "hire") {
    return {
      kind: "contact",
      label: header?.nav_cta_text || s.hireContactLabel,
      ariaLabel: s.hireContactAria,
      cvMissing: !cvUrl,
    };
  }

  if (isIndividualPortfolio(token) && goal === "both") {
    return {
      kind: "contact",
      label: header?.nav_cta_text || s.clientLabel,
      ariaLabel: s.clientAria.replace("{brand}", header?.brand_name || s.clientBrandFallback),
      cvMissing: !cvUrl,
    };
  }

  if (isIndividualPortfolio(token) && goal === "brand") {
    return {
      kind: "contact",
      label: header?.nav_cta_text || s.brandConnectLabel,
      ariaLabel: s.brandConnectAria,
    };
  }

  return {
    kind: "contact",
    label: header?.nav_cta_text || s.contactLabel,
    ariaLabel: s.contactAria.replace("{brand}", header?.brand_name || s.brandFallback),
  };
}
