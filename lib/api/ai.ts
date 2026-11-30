import { request } from "@/lib/api/client";

export async function suggestSubdomains(businessName: string) {
  return request<{ suggestions: string[] }>("/ai/public/suggest-subdomains", {
    method: "POST",
    body: JSON.stringify({ business_name: businessName }),
  });
}

export type ProcessBusinessDescriptionResult = {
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
  entity?: "individual" | "organization";
  location?: string;
};

export async function processBusinessDescription(rawText: string, businessName?: string, language?: string) {
  // Normalize locale to 2-char ISO code: "id-ID" → "id", "en-US" → "en"
  const lang = (language || "id").split(/[-_]/)[0].toLowerCase();
  return request<ProcessBusinessDescriptionResult>("/ai/public/process-business-description", {
    method: "POST",
    body: JSON.stringify({
      raw_text: rawText,
      business_name: businessName || "",
      language: lang,
    }),
  });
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
