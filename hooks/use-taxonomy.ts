"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { fetchTaxonomy, TaxonomyResponse, TaxonomyType, TaxonomySubType } from "@/lib/api/taxonomy";
import { BUSINESS_TYPES, SUB_TYPES } from "@/components/site-wizard/constants";

export interface BusinessTypeItem {
  value: string;
  label: string;
  emoji?: string;
  desc?: string;
}

export interface SubTypeItem {
  value: string;
  label: string;
  emoji: string;
}

export function useTaxonomy(lang: "id" | "en" = "id", region?: string) {
  const [taxonomy, setTaxonomy] = useState<TaxonomyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTaxonomy(lang, region);
      setTaxonomy(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load taxonomy");
    } finally {
      setLoading(false);
    }
  }, [lang, region]);

  useEffect(() => {
    load();
  }, [load]);

  const businessTypes = useMemo((): BusinessTypeItem[] => {
    if (!taxonomy || !Array.isArray(taxonomy.types) || taxonomy.types.length === 0) {
      return BUSINESS_TYPES;
    }
    return taxonomy.types.map((t) => {
      const fb = BUSINESS_TYPES.find((b) => b.value === t.value);
      return {
        value: t.value,
        label: t.label || fb?.label || t.value,
        emoji: fb?.emoji || "✨",
        desc: t.desc || fb?.desc || "",
      };
    });
  }, [taxonomy]);

  const subTypes = useMemo((): Record<string, SubTypeItem[]> => {
    if (!taxonomy || !Array.isArray(taxonomy.types) || taxonomy.types.length === 0) {
      return SUB_TYPES;
    }
    const result: Record<string, SubTypeItem[]> = { ...SUB_TYPES };
    for (const t of taxonomy.types) {
      const fbList = SUB_TYPES[t.value] ?? [];
      result[t.value] = t.sub_types.map((s) => {
        const fbSub = fbList.find((sub) => sub.value === s.value);
        return {
          value: s.value,
          label: s.label || fbSub?.label || s.value,
          emoji: fbSub?.emoji || "🏷️",
        };
      });
    }
    return result;
  }, [taxonomy]);

  const getType = useCallback(
    (typeId: string): TaxonomyType | undefined => {
      return taxonomy?.types.find((t) => t.id === typeId || t.value === typeId);
    },
    [taxonomy]
  );

  const getSubType = useCallback(
    (typeId: string, subTypeId: string): TaxonomySubType | undefined => {
      const type = getType(typeId);
      return type?.sub_types.find((s) => s.id === subTypeId || s.value === subTypeId);
    },
    [getType]
  );

  const getTypeLabel = useCallback(
    (typeId: string): string => {
      const type = getType(typeId);
      return type?.label || type?.value || typeId;
    },
    [getType]
  );

  const getSubTypeLabel = useCallback(
    (typeId: string, subTypeId: string): string => {
      const sub = getSubType(typeId, subTypeId);
      return sub?.label || sub?.value || subTypeId;
    },
    [getSubType]
  );

  const getAllSubTypes = useCallback(
    (typeId: string): TaxonomySubType[] => {
      const type = getType(typeId);
      return type?.sub_types || [];
    },
    [getType]
  );

  return {
    taxonomy,
    loading,
    error,
    reload: load,
    businessTypes,
    subTypes,
    getType,
    getSubType,
    getTypeLabel,
    getSubTypeLabel,
    getAllSubTypes,
    types: taxonomy?.types || [],
  };
}

export function useTaxonomyFlat(lang: "id" | "en" = "id", region?: string) {
  const { taxonomy, loading, error, reload } = useTaxonomy(lang, region);

  const flat = useMemo(() => {
    if (!taxonomy) return [];
    const result: Array<{
      typeId: string;
      typeValue: string;
      typeLabel: string;
      subTypeId: string;
      subTypeValue: string;
      subTypeLabel: string;
      region?: string;
    }> = [];
    for (const t of taxonomy.types) {
      for (const s of t.sub_types) {
        result.push({
          typeId: t.id,
          typeValue: t.value,
          typeLabel: t.label,
          subTypeId: s.id,
          subTypeValue: s.value,
          subTypeLabel: s.label,
          region: s.region,
        });
      }
    }
    return result;
  }, [taxonomy]);

  return { flat, loading, error, reload, taxonomy };
}

// ── v2 taxonomy hook (Tahap 4) ─────────────────────────────────────────────

import { fetchTaxonomyV2, TaxonomyV2Response, TaxonomyV2Industry } from "@/lib/api/taxonomy";
import { setArchetypeMeta } from "@/components/site-wizard/archetype-meta";
import { setMoodRecommendations } from "@/components/site-wizard/mood-recommendations";

/**
 * useTaxonomyV2 fetches the v2 catalog grouped by Bidang (sector).
 * Falls back gracefully to null when the endpoint is unavailable (BE Tahap 1+).
 */
export function useTaxonomyV2(lang: "id" | "en" = "id", region?: string) {
  const [data, setData] = useState<TaxonomyV2Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isCancelled?: () => boolean) => {
    setLoading(true);
    setError(null);
    const retryDelays = [800, 2000];
    try {
      let resp = await fetchTaxonomyV2(lang, region);
      for (let i = 0; !resp && i < retryDelays.length; i++) {
        await new Promise((r) => setTimeout(r, retryDelays[i]));
        if (isCancelled?.()) return;
        resp = await fetchTaxonomyV2(lang, region);
      }
      if (isCancelled?.()) return;
      // Publish archetype metadata to the wizard helpers here (not during
      // render): a render-phase write to module state is an impure side effect
      // and, with several hook instances, a still-loading instance would reset
      // the metadata another instance already loaded. On failure we keep
      // whatever is current (bundled fallback or an earlier successful load).
      if (resp) {
        setArchetypeMeta(resp.archetypes);
        setMoodRecommendations(resp);
      } else {
        setError("Failed to load v2 taxonomy");
      }
      setData(resp);
    } catch (err) {
      if (isCancelled?.()) return;
      setError(err instanceof Error ? err.message : "Failed to load v2 taxonomy");
      setData(null);
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  }, [lang, region]);

  useEffect(() => {
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  /** Find an industry entry by stable ID. O(n) — use only in non-hot paths. */
  const getIndustry = useCallback(
    (industryId: string): TaxonomyV2Industry | undefined => {
      if (!data) return undefined;
      for (const group of data.groups) {
        const found = group.industries.find((i) => i.id === industryId);
        if (found) return found;
      }
      return undefined;
    },
    [data]
  );

  /** Get a human-readable label for an industry_id in the current lang. */
  const getIndustryLabel = useCallback(
    (industryId: string): string => {
      const industry = getIndustry(industryId);
      if (!industry) return industryId;
      return lang === "en" ? (industry.label_en || industry.label) : (industry.label_id || industry.label);
    },
    [getIndustry, lang]
  );

  return { data, loading, error, reload: load, getIndustry, getIndustryLabel };
}
