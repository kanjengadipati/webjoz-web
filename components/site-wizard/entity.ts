import {
  entityOfArchetype,
  isIndividualArchetype,
} from "./archetype-meta.ts";

export type Entity = "individual" | "organization" | null;
export type EntitySource = "user" | "inferred" | null;

export interface EntityState {
  value: Entity;
  source: EntitySource;
}

export interface IndustryLite {
  id: string;
  archetype?: string;
  rank?: number;
}

export interface GroupLite<I extends IndustryLite = IndustryLite> {
  id: string;
  industries: I[];
}

/** Entity comes from the archetype metadata returned by /taxonomy/v2. */
export function entityFromArchetype(archetype?: string | null): Entity {
  return entityOfArchetype(archetype);
}

/**
 * Entitas hasil klasifikasi/pilihan industri hanya menimpa nilai yang
 * diturunkan otomatis. Pilihan eksplisit pengguna (source "user") tidak
 * pernah ditimpa. Archetype tak dikenal tidak mengubah apa pun.
 */
export function nextEntityFromArchetype(state: EntityState, archetype?: string | null): EntityState {
  if (state.source === "user") return state;
  const inferred = entityFromArchetype(archetype);
  if (!inferred) return state;
  return { value: inferred, source: "inferred" };
}

/** Pilihan eksplisit pengguna; mengetuk nilai yang sama lagi = batal (null). */
export function toggleUserEntity(state: EntityState, picked: "individual" | "organization"): EntityState {
  if (state.source === "user" && state.value === picked) return { value: null, source: null };
  return { value: picked, source: "user" };
}

const isIndividual = (i: IndustryLite) => isIndividualArchetype(i.archetype);

/** Id bidang yang memuat industri tertentu, atau null bila tidak ditemukan. */
export function groupIdOfIndustry(groups: GroupLite[], industryId?: string | null): string | null {
  if (!industryId) return null;
  return groups.find((g) => g.industries.some((i) => i.id === industryId))?.id ?? null;
}

/**
 * Bidang yang punya setidaknya satu industri untuk entitas itu (diturunkan dari katalog, bukan daftar manual).
 * `keepGroupId` (bidang tempat saran AI berada) tidak pernah disembunyikan, supaya saran AI tetap terjangkau.
 */
export function groupsForEntity<G extends GroupLite>(groups: G[], entity: Entity, keepGroupId?: string | null): G[] {
  if (!entity) return groups;
  return groups.filter(
    (g) =>
      g.id === keepGroupId ||
      g.industries.some((i) => (entity === "individual" ? isIndividual(i) : !isIndividual(i))),
  );
}

export interface IndustryChoice<I extends IndustryLite> {
  items: I[];
  /** true bila tidak ada industri untuk entitas itu dan daftar penuh dikembalikan. */
  fallback: boolean;
}

/**
 * Urutkan industri: yang cocok dengan entitas lebih dulu, sisanya tetap tersedia
 * (tidak disembunyikan). Entitas hanya memengaruhi urutan, bukan ketersediaan —
 * satu bidang seperti interior bisa dimiliki perorangan maupun perusahaan.
 */
function rankForEntity<I extends IndustryLite>(list: I[], entity: Entity): IndustryChoice<I> {
  const sortRank = (a: I, b: I) => (a.rank ?? 99) - (b.rank ?? 99);
  const sorted = [...list].sort(sortRank);
  if (!entity) return { items: sorted, fallback: false };
  const isMatch = (i: I) => (entity === "individual" ? isIndividual(i) : !isIndividual(i));
  const matched = sorted.filter(isMatch);
  const rest = sorted.filter((i) => !isMatch(i));
  return { items: [...matched, ...rest], fallback: matched.length === 0 };
}

export function industriesForEntity<I extends IndustryLite>(group: GroupLite<I>, entity: Entity): IndustryChoice<I> {
  return rankForEntity(group.industries, entity);
}

export interface SubTypeChipItem {
  value: string;
  label: string;
  emoji?: string;
  kind?: "v1" | "v2";
  archetype?: string;
}

export function buildSubTypeChips(args: {
  groups?: GroupLite[] | null;
  bidangId: string | null;
  entity: Entity;
  archetypeIndustries?: IndustryLite[];
  hintId?: string;
  lang: "id" | "en";
}): { items: SubTypeChipItem[]; fallback: boolean } {
  const { groups, bidangId, entity, archetypeIndustries, hintId, lang } = args;

  const toChip = (i: IndustryLite): SubTypeChipItem => {
    const anyI = i as any;
    const label = (lang === "en" ? (anyI.label_en || anyI.label) : (anyI.label_id || anyI.label)) || i.id;
    return {
      value: i.id,
      label,
      emoji: anyI.emoji ?? "🏷️",
      kind: "v2",
      archetype: i.archetype,
    };
  };

  const prioritizeHint = (list: SubTypeChipItem[]): SubTypeChipItem[] => {
    if (!hintId) return list;
    return [
      ...list.filter((s) => s.value === hintId),
      ...list.filter((s) => s.value !== hintId),
    ];
  };

  if (bidangId && groups) {
    const grp = groups.find((g) => g.id === bidangId);
    if (grp) {
      const choice = industriesForEntity(grp, entity);
      const items = prioritizeHint(choice.items.map(toChip));
      return { items, fallback: choice.fallback };
    }
  }

  if (archetypeIndustries && archetypeIndustries.length > 0) {
    const choice = rankForEntity(archetypeIndustries, entity);
    return { items: prioritizeHint(choice.items.map(toChip)), fallback: choice.fallback };
  }

  return { items: [], fallback: false };
}


