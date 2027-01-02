import { request } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/lib/types";

export interface TaxonomySubType {
  id: string;
  value: string;
  label: string;
  label_id: string;
  label_en: string;
  region?: string;
}

export interface TaxonomyType {
  id: string;
  value: string;
  label: string;
  label_id: string;
  label_en: string;
  desc: string;
  desc_id: string;
  desc_en: string;
  sub_types: TaxonomySubType[];
}

export interface TaxonomyResponse {
  lang: string;
  region: string;
  types: TaxonomyType[];
}

export interface ResolvedTaxonomy {
  type: string;
  sub_type: string;
  type_id: string;
  sub_type_id: string;
  type_label_id: string;
  type_label_en: string;
  sub_type_label_id: string;
  sub_type_label_en: string;
  region: string;
  type_known: boolean;
  sub_type_known: boolean;
  prompt_type_label: string;
  prompt_sub_type_label: string;
  prompt_label: string;
}

// ── v2 taxonomy types (Tahap 4) ───────────────────────────────────────────────

/** One industry entry from the v2 catalog. */
export interface TaxonomyV2Industry {
  id: string;
  /** Default archetype. */
  archetype: string;
  /**
   * Only for industries that serve both owner types (e.g. interior design):
   * owner entity → archetype. Entity belongs to the site owner, not the industry.
   */
  archetype_by_entity?: Partial<Record<"individual" | "organization", string>>;
  label: string;
  label_id: string;
  label_en: string;
  emoji?: string;
  rank: number;
  regions: string[];
  /** Mood slugs to badge as "Disarankan", best first (max 3). */
  recommended_moods?: string[];
  /** Industry-specific section list overriding archetype defaults. */
  sections_override?: string[];
  /** Preview-only metadata (e.g. suggested contact social links). */
  preview?: { contact_links?: string[]; works_title?: string; works_item_label?: string };
  /** Only present when ?include=aliases */
  aliases_id?: string[];
  aliases_en?: string[];
}

/** One Bidang (group) from the v2 catalog. */
export interface TaxonomyV2Group {
  id: string;
  label: string;
  label_id: string;
  label_en: string;
  emoji?: string;
  industries: TaxonomyV2Industry[];
}

/** One archetype entry from the v2 catalog. */
export interface TaxonomyV2Archetype {
  id: string;
  label: string;
  label_id: string;
  label_en: string;
  /** Nearest v1 business type (many-to-one) for the compat adaptor. */
  legacy_type: string;
  /** 1:1 v1 content-context label; wins over legacy_type on reverse lookup. */
  context_type?: string;
  /** "individual" | "organization" | "" — omitted by older API builds. */
  entity?: string;
  /** Fallback recommended moods when no industry is chosen yet. */
  recommended_moods?: string[];
  /** Canonical sections generated for this archetype. */
  default_sections?: string[];
  /** Wizard purposes under which the archetype is a sub-chip, e.g. ["business"]. */
  purpose_groups?: string[];
  /** Chip order within a purpose (1 = first). */
  purpose_rank?: number;
}

/** Full v2 taxonomy response from GET /ai/public/taxonomy/v2 */
export interface TaxonomyV2Response {
  version: 2;
  lang: string;
  groups: TaxonomyV2Group[];
  archetypes: TaxonomyV2Archetype[];
}

export async function fetchTaxonomy(
  lang: "id" | "en" = "id",
  region?: string
): Promise<TaxonomyResponse> {
  const params = new URLSearchParams({ lang });
  if (region) params.set("region", region);
  const resp = await request<TaxonomyResponse>(`/ai/public/taxonomy?${params.toString()}`);
  return resp.data;
}

export async function resolveTaxonomy(
  businessType: string,
  businessSubType: string,
  lang: "id" | "en" = "id"
): Promise<ResolvedTaxonomy> {
  const payload = {
    business_type: businessType,
    business_sub_type: businessSubType,
    language: lang,
  };
  const resp = await request<ResolvedTaxonomy>("/ai/public/resolve-taxonomy", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return resp.data;
}

/**
 * Fetch the v2 taxonomy grouped by Bidang (sector).
 * Falls back gracefully — returns null on error so callers can fall back to v1.
 */
export async function fetchTaxonomyV2(
  lang: "id" | "en" = "id",
  region?: string,
  includeAliases?: boolean
): Promise<TaxonomyV2Response | null> {
  try {
    const params = new URLSearchParams({ lang });
    if (region) params.set("region", region);
    if (includeAliases) params.set("include", "aliases");
    const resp = await request<TaxonomyV2Response>(`/ai/public/taxonomy/v2?${params.toString()}`);
    return resp.data ?? null;
  } catch {
    return null;
  }
}