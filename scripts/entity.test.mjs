import { test } from "node:test";
import assert from "node:assert/strict";
import {
  entityFromArchetype, nextEntityFromArchetype, toggleUserEntity,
  groupsForEntity, groupsForArchetype, industrySelection, groupIdOfIndustry, industriesForEntity, buildSubTypeChips,
} from "../components/site-wizard/entity.ts";

const groups = [
  { id: "tech", industries: [
    { id: "tech.cloud", archetype: "professional_firm", rank: 2 },
    { id: "creator.developer", archetype: "portfolio_individual", rank: 1 },
    { id: "tech.saas", archetype: "corporate_org", rank: 3 } ] },
  { id: "food", industries: [{ id: "food.cafe", archetype: "corporate_org", rank: 1 }] },
  { id: "creative", industries: [{ id: "creator.photographer", archetype: "portfolio_individual", rank: 1 }] },
];

test("entityFromArchetype", () => {
  assert.equal(entityFromArchetype("portfolio_individual"), "individual");
  assert.equal(entityFromArchetype("professional_firm"), "organization");
  assert.equal(entityFromArchetype("food_venue"), null);
  assert.equal(entityFromArchetype(undefined), null);
});

test("entitas turunan ikut berubah saat industri/archetype berganti (bug basi)", () => {
  let s = { value: null, source: null };
  s = nextEntityFromArchetype(s, "professional_firm");
  assert.deepEqual(s, { value: "organization", source: "inferred" });
  s = nextEntityFromArchetype(s, "portfolio_individual");
  assert.deepEqual(s, { value: "individual", source: "inferred" });
});

test("pilihan eksplisit pengguna tidak ditimpa", () => {
  let s = toggleUserEntity({ value: null, source: null }, "individual");
  s = nextEntityFromArchetype(s, "professional_firm");
  assert.deepEqual(s, { value: "individual", source: "user" });
  s = toggleUserEntity(s, "individual");
  assert.deepEqual(s, { value: null, source: null });
});

test("archetype tak dikenal tidak mengubah state", () => {
  const s = { value: "organization", source: "inferred" };
  assert.equal(nextEntityFromArchetype(s, "food_venue"), s);
});

test("groupsForEntity diturunkan dari katalog", () => {
  assert.deepEqual(groupsForEntity(groups, "individual").map((g) => g.id), ["tech", "creative"]);
  assert.deepEqual(groupsForEntity(groups, "organization").map((g) => g.id), ["tech", "food"]);
  assert.equal(groupsForEntity(groups, null).length, 3);
});

test("groupsForEntity: bidang saran AI (keepGroupId) tidak pernah disembunyikan", () => {
  assert.deepEqual(groupsForEntity(groups, "organization", "creative").map((g) => g.id), ["tech", "food", "creative"]);
  assert.deepEqual(groupsForEntity(groups, "organization", "tidak-ada").map((g) => g.id), ["tech", "food"]);
});

test("groupIdOfIndustry", () => {
  assert.equal(groupIdOfIndustry(groups, "creator.photographer"), "creative");
  assert.equal(groupIdOfIndustry(groups, "nope"), null);
  assert.equal(groupIdOfIndustry(groups, ""), null);
  assert.equal(groupIdOfIndustry(groups, undefined), null);
});

test("industriesForEntity: cocok entitas lebih dulu, sisanya tetap tersedia (urut rank)", () => {
  assert.deepEqual(
    industriesForEntity(groups[0], "individual").items.map((i) => i.id),
    ["creator.developer", "tech.cloud", "tech.saas"],
  );
  assert.deepEqual(
    industriesForEntity(groups[0], "organization").items.map((i) => i.id),
    ["tech.cloud", "tech.saas", "creator.developer"],
  );
  assert.equal(industriesForEntity(groups[0], "organization").fallback, false);
});

test("industriesForEntity: kosong => fallback daftar penuh + penanda", () => {
  const r = industriesForEntity(groups[1], "individual");
  assert.equal(r.fallback, true);
  assert.deepEqual(r.items.map((i) => i.id), ["food.cafe"]);
});

test("buildSubTypeChips: bidangId with entity", () => {
  const r = buildSubTypeChips({
    groups,
    bidangId: "tech",
    entity: "individual",
    lang: "id",
  });
  assert.equal(r.fallback, false);
  assert.deepEqual(r.items.map((i) => i.value), ["creator.developer", "tech.cloud", "tech.saas"]);
});

test("buildSubTypeChips: industri perorangan saran AI tetap muncul paling depan untuk entitas organisasi", () => {
  const creative = [{ id: "creative", industries: [
    { id: "creative.branding", archetype: "professional_firm", rank: 1 },
    { id: "creative.drone", archetype: "professional_firm", rank: 2 },
    { id: "creator.architect_interior", archetype: "portfolio_individual", rank: 5 },
  ] }];
  const r = buildSubTypeChips({
    groups: creative, bidangId: "creative", entity: "organization",
    hintId: "creator.architect_interior", lang: "id",
  });
  assert.deepEqual(r.items.map((i) => i.value), ["creator.architect_interior", "creative.branding", "creative.drone"]);
  const noHint = buildSubTypeChips({ groups: creative, bidangId: "creative", entity: "organization", lang: "id" });
  assert.deepEqual(noHint.items.map((i) => i.value), ["creative.branding", "creative.drone", "creator.architect_interior"]);
});

test("buildSubTypeChips: bidangId with fallback and hintId", () => {
  const r = buildSubTypeChips({
    groups,
    bidangId: "food",
    entity: "individual",
    hintId: "food.cafe",
    lang: "en",
  });
  assert.equal(r.fallback, true);
  assert.equal(r.items[0].value, "food.cafe");
});

test("entitas null (turunan AI) tidak menyaring: semua bidang dan industri tampil", () => {
  assert.equal(groupsForEntity(groups, null).length, 3);
  assert.equal(industriesForEntity(groups[0], null).items.length, 3);
  assert.equal(industriesForEntity(groups[0], null).fallback, false);
});



// ── Entitas = atribut pemilik, bukan industri (archetype_by_entity) ─────────────
import { industryMatchesEntity, archetypeForEntity, industryHasArchetype } from "../components/site-wizard/entity.ts";

const interior = {
  id: "creator.architect_interior",
  archetype: "portfolio_individual",
  archetype_by_entity: { individual: "portfolio_individual", organization: "professional_firm" },
  rank: 5,
};
const photographer = { id: "creator.photographer", archetype: "portfolio_individual", rank: 3 };
const branding = { id: "creative.branding", archetype: "professional_firm", rank: 1 };

test("industryMatchesEntity: industri dua-pemilik cocok untuk keduanya", () => {
  assert.equal(industryMatchesEntity(interior, "individual"), true);
  assert.equal(industryMatchesEntity(interior, "organization"), true);
  assert.equal(industryMatchesEntity(interior, null), true);
  assert.equal(industryMatchesEntity(photographer, "organization"), false);
  assert.equal(industryMatchesEntity(branding, "individual"), false);
});

test("archetypeForEntity: archetype mengikuti pemilik", () => {
  assert.equal(archetypeForEntity(interior, "organization"), "professional_firm");
  assert.equal(archetypeForEntity(interior, "individual"), "portfolio_individual");
  assert.equal(archetypeForEntity(interior, null), "portfolio_individual");
  assert.equal(archetypeForEntity(photographer, "organization"), "portfolio_individual");
});

test("industryHasArchetype: default atau archetype per entitas", () => {
  assert.equal(industryHasArchetype(interior, "professional_firm"), true);
  assert.equal(industryHasArchetype(interior, "portfolio_individual"), true);
  assert.equal(industryHasArchetype(interior, "food_venue"), false);
  assert.equal(industryHasArchetype(photographer, "professional_firm"), false);
  assert.equal(industryHasArchetype(photographer, ""), false);
});

test("kasus 'Dekorasi Interior': pemilik organisasi melihat interior di antara yang cocok, dengan archetype firma", () => {
  const creative = [{ id: "creative", industries: [branding, photographer, interior,
    { id: "creative.drone", archetype: "professional_firm", rank: 2 }] }];
  const r = buildSubTypeChips({ groups: creative, bidangId: "creative", entity: "organization", lang: "id" });
  // cocok entitas (termasuk interior) dulu, perorangan murni terakhir
  assert.deepEqual(r.items.map((i) => i.value),
    ["creative.branding", "creative.drone", "creator.architect_interior", "creator.photographer"]);
  const chip = r.items.find((i) => i.value === "creator.architect_interior");
  assert.equal(chip.archetype, "professional_firm");
  const solo = buildSubTypeChips({ groups: creative, bidangId: "creative", entity: "individual", lang: "id" });
  assert.equal(solo.items.find((i) => i.value === "creator.architect_interior").archetype, "portfolio_individual");
});

test("groupsForEntity: bidang dengan industri dua-pemilik tampil untuk kedua entitas", () => {
  const gs = [{ id: "creative", industries: [interior] }, { id: "food", industries: [{ id: "food.cafe", archetype: "corporate_org" }] }];
  assert.deepEqual(groupsForEntity(gs, "organization").map((g) => g.id), ["creative", "food"]);
  assert.deepEqual(groupsForEntity(gs, "individual").map((g) => g.id), ["creative"]);
});

test("kontrak picker: untuk setiap (bidang, entitas) semua industri aktif tetap terjangkau", () => {
  const sample = [{ id: "mix", industries: [
    { id: "a", archetype: "portfolio_individual", rank: 1 },
    { id: "b", archetype: "professional_firm", rank: 2 },
    { id: "c", archetype: "food_venue", rank: 3 },
    { id: "d", archetype: "portfolio_individual", archetype_by_entity: { individual: "portfolio_individual", organization: "professional_firm" }, rank: 4 },
  ] }];
  for (const entity of [null, "individual", "organization"]) {
    const r = buildSubTypeChips({ groups: sample, bidangId: "mix", entity, lang: "id" });
    assert.deepEqual([...r.items.map((i) => i.value)].sort(), ["a", "b", "c", "d"], `entitas ${entity}`);
  }
});

const svc = (id, n) => ({ id, industries: Array.from({ length: n }, (_, k) => ({ id: `${id}.${k}`, archetype: "booking_service" })) });
const bidang = [svc("food", 0), svc("biz", 3), svc("fashion", 1), svc("health", 5)];
const ids = (list) => list.map((g) => g.id);

test("groupsForArchetype: bidang relevan dulu, sisanya tetap terjangkau", () => {
  const r = groupsForArchetype(bidang, "booking_service");
  assert.deepEqual(ids(r.primary), ["health", "biz"]);
  assert.deepEqual(ids(r.rest), ["food", "fashion"]);
});

test("groupsForArchetype: bidang saran AI tidak disembunyikan", () => {
  assert.deepEqual(ids(groupsForArchetype(bidang, "booking_service", "fashion").primary), ["health", "biz", "fashion"]);
});

test("groupsForArchetype: tanpa sinyal, daftar tidak dipersempit", () => {
  assert.equal(groupsForArchetype(bidang, "lodging", "food").primary.length, 4);
  assert.equal(groupsForArchetype(bidang, "").primary.length, 4);
});

test("industrySelection: archetype mengikuti pemilik, label bukan id", () => {
  const g = [{ id: "home", industries: [{ id: "home.interior", label_id: "Desain Interior", archetype: "professional_firm",
    archetype_by_entity: { individual: "portfolio_individual", organization: "professional_firm" } }] }];
  assert.deepEqual(industrySelection(g, "home.interior", "individual", "id"),
    { id: "home.interior", archetype: "portfolio_individual", label: "Desain Interior" });
  assert.equal(industrySelection(g, "home.interior", null, "id").archetype, "professional_firm");
  assert.equal(industrySelection(g, "tidak.ada", null, "id"), null);
});

test("archetype netral cocok untuk perorangan maupun organisasi", () => {
  const gs = [{ id: "beauty", industries: [{ id: "beauty.barber", archetype: "booking_service" }] },
    { id: "biz", industries: [{ id: "biz.firm", archetype: "professional_firm" }] }];
  assert.deepEqual(groupsForEntity(gs, "individual").map((g) => g.id), ["beauty"]);
  assert.deepEqual(groupsForEntity(gs, "organization").map((g) => g.id), ["beauty", "biz"]);
});
+test("groupsForArchetype: archetype kecil (portofolio) dipersempit dengan ambang 1", () => {
  const folio = [svc("food", 0), svc("creative", 9), svc("tech", 3), svc("event", 1), svc("auto", 0)]
    .map((g) => ({ ...g, industries: g.industries.map((i) => ({ ...i, archetype: g.id === "food" || g.id === "auto" ? "retail_catalog" : "portfolio_individual" })) }));
  const r = groupsForArchetype(folio, "portfolio_individual", null, 1);
  assert.deepEqual(ids(r.primary), ["creative", "tech", "event"]);
  assert.deepEqual(ids(r.rest), ["food", "auto"]);
});
+test("industrySelection: archetype mengikuti pemilik, label bukan id", () => {
  const g = [{ id: "home", industries: [{ id: "home.interior", label_id: "Desain Interior", archetype: "professional_firm",
    archetype_by_entity: { individual: "portfolio_individual", organization: "professional_firm" } }] }];
  assert.deepEqual(industrySelection(g, "home.interior", "individual", "id"),
    { id: "home.interior", archetype: "portfolio_individual", label: "Desain Interior" });
  assert.equal(industrySelection(g, "tidak.ada", null, "id"), null);
});
