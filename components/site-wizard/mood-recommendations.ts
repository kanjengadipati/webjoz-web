/**
 * mood-recommendations.ts — which moods the wizard badges as "Disarankan".
 *
 * Source of truth is the API (GET /ai/public/taxonomy/v2): every industry and
 * archetype carries `recommended_moods` (best first, max 3). useTaxonomyV2
 * pushes the payload here via setMoodRecommendations().
 *
 * Advisory only: every mood stays selectable; the badge and ordering just
 * guide the choice. Before the payload loads (or when the endpoint fails)
 * nothing is recommended and the chips render exactly as before.
 *
 * No imports, so Node's TS stripper can load it in script tests.
 */

interface WithMoods {
  id: string;
  recommended_moods?: string[];
}

export interface MoodRecommendationInput {
  groups?: Array<{ industries?: WithMoods[] }>;
  archetypes?: WithMoods[];
}

const NONE: string[] = [];
let byIndustry: Record<string, string[]> = {};
let byArchetype: Record<string, string[]> = {};

function clean(list?: string[]): string[] {
  return Array.isArray(list) ? list.filter((m) => typeof m === "string" && m) : [];
}

/** Called by useTaxonomyV2 whenever the v2 taxonomy (re)loads. Ignores empty/failed loads. */
export function setMoodRecommendations(resp?: MoodRecommendationInput | null): void {
  if (!resp) return;
  const ind: Record<string, string[]> = {};
  for (const g of resp.groups ?? []) {
    for (const i of g.industries ?? []) {
      const moods = clean(i.recommended_moods);
      if (moods.length) ind[i.id] = moods;
    }
  }
  const arch: Record<string, string[]> = {};
  for (const a of resp.archetypes ?? []) {
    const moods = clean(a.recommended_moods);
    if (moods.length) arch[a.id] = moods;
  }
  if (Object.keys(ind).length || Object.keys(arch).length) {
    byIndustry = ind;
    byArchetype = arch;
  }
}

/** Recommended mood slugs, best first. Industry wins; archetype is the fallback. */
export function getRecommendedMoods(industryId?: string, archetype?: string): string[] {
  if (industryId && byIndustry[industryId]) return byIndustry[industryId];
  if (archetype && byArchetype[archetype]) return byArchetype[archetype];
  return NONE;
}

/** Recommended moods first (in recommendation order), the rest keep their original order. */
export function sortMoodsByRecommendation<T extends { value: string }>(
  moods: T[],
  recommended: string[],
): T[] {
  if (!recommended.length) return moods;
  const rank = (v: string) => {
    const i = recommended.indexOf(v);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return moods
    .map((m, idx) => ({ m, idx }))
    .sort((a, b) => rank(a.m.value) - rank(b.m.value) || a.idx - b.idx)
    .map((x) => x.m);
}
