/**
 * archetype-meta.ts — single frontend source for archetype metadata.
 *
 * The API (GET /ai/public/taxonomy/v2) returns `legacy_type`, `context_type`
 * and `entity` on every archetype. useTaxonomyV2 pushes that list here via
 * setArchetypeMeta(). All archetype → v1-type / → entity lookups in the wizard
 * go through the exported helpers, so adding a new archetype needs no frontend
 * change.
 *
 * FALLBACK mirrors api/internal/taxonomy/archetypes.go. It is used only on the
 * first render (before the taxonomy request resolves) and when the v2 endpoint
 * is unavailable. It deliberately has no imports so Node's TS stripper can
 * load it directly in the script tests.
 */

export interface ArchetypeMetaInput {
  id: string;
  /** Label in the request language (GET /ai/public/taxonomy/v2?lang=). */
  label?: string;
  legacy_type?: string;
  context_type?: string;
  entity?: string;
  default_sections?: string[];
  /** Wizard purposes under which this archetype is offered as a sub-chip. */
  purpose_groups?: string[];
  /** Chip order within a purpose (1 = first). */
  purpose_rank?: number;
}

/** One onboarding sub-chip, e.g. "Usaha → Makanan & Minuman" = food_venue. */
export interface ArchetypeChip {
  id: string;
  label: string;
}

export interface ArchetypeMeta {
  legacyType: string;
  contextType: string;
  entity: "" | "individual" | "organization";
  defaultSections: string[];
}

type EntityValue = "individual" | "organization" | null;

// Definition order matches taxonomy.Archetypes: it decides the canonical
// archetype for the many-to-one "Company Profile" legacy label.
const FALLBACK: Record<string, ArchetypeMeta> = {
  food_venue:           { legacyType: "Kuliner",             contextType: "Kuliner",             entity: "",             defaultSections: ["hero", "about", "benefits", "menu", "testimonials", "contact"] },
  retail_catalog:       { legacyType: "Toko",                contextType: "Toko",                entity: "",             defaultSections: ["hero", "about", "benefits", "catalog", "testimonials", "contact"] },
  booking_service:      { legacyType: "Layanan & Reservasi", contextType: "Layanan & Reservasi", entity: "",             defaultSections: ["hero", "about", "benefits", "catalog", "testimonials", "faq", "contact"] },
  portfolio_individual: { legacyType: "Portofolio",          contextType: "Portofolio",          entity: "individual",   defaultSections: ["hero", "about", "works", "testimonials", "contact"] },
  professional_firm:    { legacyType: "Kreatif & Profesional", contextType: "Kreatif & Profesional", entity: "organization", defaultSections: ["hero", "about", "benefits", "stats", "catalog", "works", "partners", "pricing", "testimonials", "faq", "contact"] },
  corporate_org:        { legacyType: "Company Profile",     contextType: "Company Profile",     entity: "organization", defaultSections: ["hero", "about", "benefits", "catalog", "testimonials", "faq", "cta", "contact"] },
  lodging:              { legacyType: "Company Profile",     contextType: "Lodging",             entity: "",             defaultSections: ["hero", "about", "benefits", "catalog", "gallery", "testimonials", "faq", "cta", "contact"] },
  institution_org:      { legacyType: "Company Profile",     contextType: "Institution",         entity: "organization", defaultSections: ["hero", "about", "benefits", "catalog", "testimonials", "faq", "cta", "contact"] },
  destination:          { legacyType: "Company Profile",     contextType: "Destination",         entity: "",             defaultSections: ["hero", "about", "benefits", "catalog", "gallery", "testimonials", "faq", "cta", "contact"] },
  software_product:     { legacyType: "Company Profile",     contextType: "Software Product",    entity: "",             defaultSections: ["hero", "about", "benefits", "stats", "catalog", "testimonials", "faq", "cta", "contact"] },
};

// Sub-chip metadata lives beside (not inside) ArchetypeMeta so the lookups above
// keep their shape. FALLBACK_CHIPS mirrors PurposeGroups/PurposeRank in
// api/internal/taxonomy/archetypes.go and is used only until /taxonomy/v2 loads.
interface ChipInfo {
  label: string;
  groups: string[];
  rank: number;
}
const FALLBACK_CHIPS: Record<string, ChipInfo> = {
  food_venue:      { label: "Makanan & Minuman", groups: ["business"], rank: 1 },
  retail_catalog:  { label: "Toko & Jualan",     groups: ["business"], rank: 2 },
  booking_service: { label: "Jasa & Booking",    groups: ["business"], rank: 3 },
  lodging:         { label: "Penginapan",        groups: ["business"], rank: 4 },
};

let byID: Record<string, ArchetypeMeta> = FALLBACK;
let chipByID: Record<string, ChipInfo> = FALLBACK_CHIPS;
let reverseByContext: Record<string, string> = {};
let reverseByLegacy: Record<string, string> = {};

function buildReverse(list: ArchetypeMetaInput[], meta: Record<string, ArchetypeMeta>) {
  const ctx: Record<string, string> = {};
  const legacy: Record<string, string> = {};
  for (const entry of list) {
    const m = meta[entry.id];
    if (!m) continue;
    // ContextType is 1:1 and wins over the many-to-one LegacyType. First entry
    // in list order is canonical (matches taxonomy.ArchetypeForLegacyType).
    if (m.contextType && !(m.contextType in ctx)) ctx[m.contextType] = entry.id;
    if (m.legacyType && !(m.legacyType in legacy)) legacy[m.legacyType] = entry.id;
  }
  reverseByContext = ctx;
  reverseByLegacy = legacy;
}

buildReverse(
  Object.entries(FALLBACK).map(([id, m]) => ({
    id,
    legacy_type: m.legacyType,
    context_type: m.contextType,
    entity: m.entity,
  })),
  FALLBACK,
);

/** Called by useTaxonomyV2 whenever the archetype list (re)loads. */
export function setArchetypeMeta(list?: ArchetypeMetaInput[] | null): void {
  if (!Array.isArray(list) || list.length === 0) {
    byID = FALLBACK;
    chipByID = FALLBACK_CHIPS;
    buildReverse(
      Object.entries(FALLBACK).map(([id, m]) => ({
        id,
        legacy_type: m.legacyType,
        context_type: m.contextType,
        entity: m.entity,
      })),
      FALLBACK,
    );
    return;
  }

  const next: Record<string, ArchetypeMeta> = { ...FALLBACK };
  for (const entry of list) {
    if (!entry || !entry.id) continue;
    const fallback = FALLBACK[entry.id];
    next[entry.id] = {
      legacyType: entry.legacy_type || fallback?.legacyType || "",
      contextType: entry.context_type || fallback?.contextType || "",
      entity: (entry.entity as ArchetypeMeta["entity"]) || fallback?.entity || "",
      defaultSections: Array.isArray(entry.default_sections) && entry.default_sections.length > 0
        ? entry.default_sections
        : (fallback?.defaultSections ?? []),
    };
  }
  byID = next;
  buildReverse(list, next);

  // The API is authoritative for chips: an archetype it lists without
  // purpose_groups is NOT a chip, even if FALLBACK_CHIPS has it. An older API
  // build that omits the field on every archetype keeps the fallback chips.
  const apiHasChips = list.some((e) => e && Array.isArray(e.purpose_groups));
  if (!apiHasChips) {
    chipByID = FALLBACK_CHIPS;
    return;
  }
  const chips: Record<string, ChipInfo> = {};
  for (const entry of list) {
    if (!entry || !entry.id || !Array.isArray(entry.purpose_groups) || entry.purpose_groups.length === 0) continue;
    chips[entry.id] = {
      label: entry.label || FALLBACK_CHIPS[entry.id]?.label || entry.id,
      groups: entry.purpose_groups.filter((g) => typeof g === "string"),
      rank: typeof entry.purpose_rank === "number" && entry.purpose_rank > 0 ? entry.purpose_rank : 999,
    };
  }
  chipByID = chips;
}

/** Metadata for an archetype ID. Unknown IDs return an empty record. */
export function archetypeMeta(id?: string | null): ArchetypeMeta {
  if (!id) return { legacyType: "", contextType: "", entity: "", defaultSections: [] };
  return byID[id] ?? { legacyType: "", contextType: "", entity: "", defaultSections: [] };
}

/** Canonical default sections for an archetype ID. */
export function archetypeDefaultSections(id?: string | null): string[] {
  return archetypeMeta(id).defaultSections;
}

/** archetype → nearest v1 business type (backward compat). */
export function archetypeToLegacyType(arch?: string | null): string {
  return archetypeMeta(arch).legacyType;
}

/** v1 business type / context label → canonical archetype. */
export function archetypeForLegacyType(label?: string | null): string {
  if (!label) return "";
  return reverseByContext[label] || reverseByLegacy[label] || "";
}

/** archetype → entity, or null when there is no signal. */
export function entityOfArchetype(arch?: string | null): EntityValue {
  const entity = archetypeMeta(arch).entity;
  return entity === "individual" || entity === "organization" ? entity : null;
}

/** True for archetypes whose sites belong to one individual. */
export function isIndividualArchetype(arch?: string | null): boolean {
  return archetypeMeta(arch).entity === "individual";
}

/**
 * Default archetype when only an entity is known (pre-classification fallback).
 * This is a wizard policy, not archetype metadata, so a new archetype never
 * changes it.
 */
export function fallbackArchetypeForEntity(entity: EntityValue): string {
  return entity === "individual" ? "portfolio_individual" : "booking_service";
}

/** Default v1 type matching fallbackArchetypeForEntity. */
export function fallbackTypeForEntity(entity: EntityValue): string {
  return entity === "individual" ? "Portofolio" : "Layanan & Reservasi";
}

/**
 * Archetypes offered as sub-chips under a wizard purpose (e.g. "business"),
 * best first. Driven by the API (purpose_groups / purpose_rank), so a new chip
 * needs no frontend change. Returns [] for purposes without sub-chips.
 */
export function archetypeChipsForPurpose(purpose?: string | null): ArchetypeChip[] {
  if (!purpose) return [];
  return Object.entries(chipByID)
    .filter(([, info]) => info.groups.includes(purpose))
    .sort((a, b) => a[1].rank - b[1].rank || a[0].localeCompare(b[0]))
    .map(([id, info]) => ({ id, label: info.label }));
}

/** True when `id` is a known archetype (guards persisted / client-side hints). */
export function isKnownArchetype(id?: string | null): boolean {
  return !!id && Object.prototype.hasOwnProperty.call(byID, id);
}
