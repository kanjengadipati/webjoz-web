import { request } from "@/lib/api/client";

export async function suggestSubdomains(businessName: string) {
  return request<{ suggestions: string[] }>("/ai/public/suggest-subdomains", {
    method: "POST",
    body: JSON.stringify({ business_name: businessName }),
  });
}

export type ProcessBusinessDescriptionResult = {
  refined_texts?: Partial<Record<"id" | "en", string>>;
  refined_text: string;
  type?: string;
  sub_type?: string;
  type_id?: string;
  sub_type_id?: string;
  confidence?: "high" | "medium" | "low";
  // v2 fields (Tahap 2 BE backfills these alongside v1)
  archetype?: string;
  industry_id?: string;
  industry_custom?: string;
  group?: string;
  alternatives?: string[];
  // needs_choice: true when FE should show picker instead of auto-confirming
  needs_choice?: boolean;
  suggested_industry_id?: string;
  // Server-first routing decision ("confirm" | "suggest" | "pick")
  next_step?: "confirm" | "suggest" | "pick";
  entity?: "individual" | "organization";
  location?: string;
  owner_role?: string;
  owner_experience?: string;
  owner_skills?: string[];
};

export async function processBusinessDescription(
  rawText: string,
  businessName?: string,
  language?: string,
  opts?: { purpose?: string; entity?: string; archetypeHint?: string; mode?: "category" | "translate"; category?: string }
) {
  // Normalize locale to 2-char ISO code: "id-ID" → "id", "en-US" → "en"
  const lang = (language || "id").split(/[-_]/)[0].toLowerCase();
  return request<ProcessBusinessDescriptionResult>("/ai/public/process-business-description", {
    method: "POST",
    body: JSON.stringify({
      raw_text: rawText,
      business_name: businessName || "",
      language: lang,
      ...(opts?.purpose ? { purpose: opts.purpose } : {}),
      ...(opts?.entity ? { entity: opts.entity } : {}),
      ...(opts?.archetypeHint ? { archetype_hint: opts.archetypeHint } : {}),
      ...(opts?.mode ? { mode: opts.mode } : {}),
      ...(opts?.category ? { category: opts.category } : {}),
    }),
  });
}

export type ParseCvResult = {
  owner_role: string;
  owner_experience: string;
  owner_skills: string[];
  owner_github: string;
  owner_linkedin: string;
  owner_instagram: string;
  owner_portfolio_url: string;
} & import("@/lib/cv-import").CvDetail;

/**
 * Ekstrak data profil portofolio dari file CV PDF (base64) atau URL PDF publik.
 */
export async function parsePortfolioCv(params: {
  fileBase64?: string;
  cvUrl?: string;
  language?: string;
  /** Minta juga pengalaman, pendidikan, sertifikasi, proyek, dan semua skill. */
  detail?: boolean;
}): Promise<ParseCvResult> {
  const lang = (params.language || "id").split(/[-_]/)[0].toLowerCase();
  const res = await request<ParseCvResult>("/ai/public/parse-cv", {
    method: "POST",
    body: JSON.stringify({
      file_base64: params.fileBase64 || "",
      cv_url: params.cvUrl || "",
      language: lang,
      detail: params.detail || false,
    }),
  });
  return res.data;
}

// Backwards compatibility alias
export const refineTranscript = (transcript: string, businessName?: string, language?: string) =>
  processBusinessDescription(transcript, businessName, language);

// Re-export taxonomy API and types from dedicated module
export {
  fetchTaxonomy,
  fetchTaxonomy as getTaxonomy,
  fetchTaxonomyV2,
  resolveTaxonomy,
} from "./taxonomy";
export type {
  TaxonomyResponse,
  TaxonomyType,
  TaxonomySubType,
  ResolvedTaxonomy,
  TaxonomyV2Response,
  TaxonomyV2Group,
  TaxonomyV2Industry,
  TaxonomyV2Archetype,
} from "./taxonomy";
