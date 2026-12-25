import {
  entityOfArchetype,
} from "./archetype-meta.ts";

export type Entity = "individual" | "organization" | null;
/**
 * "user" = toggle manual di picker; "purpose" = dari pilihan "website untuk apa".
 * Keduanya tidak boleh ditimpa inferensi AI.
 */
export type EntitySource = "user" | "purpose" | "inferred" | null;

export function isEntityLocked(source: EntitySource): boolean {
  return source === "user" || source === "purpose";
}

export interface EntityState {
  value: Entity;
  source: EntitySource;
}

export interface IndustryLite {
  id: string;
  archetype?: string;
  /**
   * Hanya ada untuk industri yang melayani dua jenis pemilik (mis. desain interior:
   * freelancer = portofolio, PT = firma). Kunci = entitas pemilik, nilai = archetype.
   * `archetype` di atas adalah nilai default.
   */
  archetype_by_entity?: Partial<Record<"individual" | "organization", string>>;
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
  if (isEntityLocked(state.source)) return state;
  const inferred = entityFromArchetype(archetype);
  if (!inferred) return state;
  return { value: inferred, source: "inferred" };
}

/** Pilihan eksplisit pengguna; mengetuk nilai yang sama lagi = batal (null). */
export function toggleUserEntity(state: EntityState, picked: "individual" | "organization"): EntityState {
  if (state.source === "user" && state.value === picked) return { value: null, source: null };
  return { value: picked, source: "user" };
}

/**
 * Entitas adalah atribut pemilik situs, bukan industri. Industri dengan
 * `archetype_by_entity` cocok untuk setiap pemilik yang terdaftar; industri lain
 * mengikuti entitas dari archetype-nya.
 */
export function industryMatchesEntity(i: IndustryLite, entity: Entity): boolean {
  if (!entity) return true;
  const map = i.archetype_by_entity;
  if (map && Object.keys(map).length > 0) return Boolean(map[entity]);
  // Archetype netral (jasa, retail, kuliner, dll.) bisa dimiliki siapa saja.
  const owner = entityFromArchetype(i.archetype);
  return !owner || owner === entity;
}

/** Apakah industri melayani archetype ini (default atau salah satu archetype per entitas). */
export function industryHasArchetype(i: IndustryLite, archetype?: string | null): boolean {
  if (!archetype) return false;
  return i.archetype === archetype || Object.values(i.archetype_by_entity ?? {}).includes(archetype);
}

/** Archetype yang dipakai industri untuk pemilik tertentu (default bila tak ada pemetaan). */
export function archetypeForEntity(i: IndustryLite, entity: Entity): string | undefined {
  return (entity && i.archetype_by_entity?.[entity]) || i.archetype;
}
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
      g.industries.some((i) => industryMatchesEntity(i, entity)),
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
  const isMatch = (i: I) => industryMatchesEntity(i, entity);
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
      // Archetype mengikuti pemilik: PT interior → firma, freelancer → portofolio.
      archetype: archetypeForEntity(i, entity),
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



/**
 * Bagi bidang menurut relevansinya dengan archetype: `primary` (≥ minCount industri,
 * terbanyak dulu) tampil langsung, `rest` lewat "Lihat semua bidang".
 * Bidang saran AI (`keepGroupId`) tidak pernah disembunyikan.
 */
export function groupsForArchetype<G extends GroupLite>(
  groups: G[],
  archetype?: string | null,
  keepGroupId?: string | null,
  minCount = 3,
): { primary: G[]; rest: G[] } {
  const scored = groups.map((g) => ({
    g,
    n: g.industries.filter((i) => industryHasArchetype(i, archetype)).length,
  }));
  const isPrimary = (x: { g: G; n: number }) => x.n >= minCount || x.g.id === keepGroupId;
  const primary = scored.filter(isPrimary).sort((a, b) => b.n - a.n).map((x) => x.g);
  // Tanpa bidang yang cukup relevan, jangan persempit apa pun.
  if (!scored.some((x) => x.n >= minCount)) return { primary: groups, rest: [] };
  return { primary, rest: scored.filter((x) => !isPrimary(x)).map((x) => x.g) };
}

/** Semua yang harus ikut berubah saat satu industri dipilih. null bila id tidak dikenal. */
export function industrySelection(
  groups: GroupLite[] | null | undefined,
  id: string,
  entity: Entity,
  lang: "id" | "en",
): { id: string; archetype: string; label: string } | null {
  const entry: any = groups?.flatMap((g) => g.industries).find((i) => i.id === id);
  if (!entry) return null;
  const label = (lang === "en" ? entry.label_en || entry.label_id : entry.label_id || entry.label_en) || entry.label || id;
  return { id, archetype: archetypeForEntity(entry, entity) ?? "", label };
}
