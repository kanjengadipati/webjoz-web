import test from "node:test";
import assert from "node:assert/strict";
import {
  ARCHETYPE_GROUPS,
  ARCHETYPE_ORDER,
  MOCKUP_CHIP_GROUPS,
  applyArchetypeGroups,
  archetypeGroup,
  archetypeChipWindow,
  archetypeToCategoryIndex,
  inferArchetypeFromText,
} from "../lib/showcase-archetypes.ts";

test("chip window always contains the selected archetype", () => {
  for (const id of ARCHETYPE_ORDER) {
    const w = archetypeChipWindow(id, 4);
    assert.equal(w.length, 4);
    assert.ok(w.includes(id), `${id} missing from ${w}`);
  }
});

test("unknown archetype falls back to the first window", () => {
  assert.deepEqual(archetypeChipWindow("nope", 3), ARCHETYPE_ORDER.slice(0, 3));
});

test("every archetype maps onto one of the 3 skeleton layouts", () => {
  for (const id of ARCHETYPE_ORDER) assert.ok([0, 1, 2].includes(archetypeToCategoryIndex(id)));
  assert.equal(archetypeToCategoryIndex("food_venue"), 0);
  assert.equal(archetypeToCategoryIndex("retail_catalog"), 2);
  assert.equal(archetypeToCategoryIndex("lodging"), 1);
});

test("keyword inference covers the new archetypes", () => {
  assert.equal(inferArchetypeFromText("Kopi Jozz Jogja"), "food_venue");
  assert.equal(inferArchetypeFromText("Online Fashion Shop"), "retail_catalog");
  assert.equal(inferArchetypeFromText("Villa Merapi homestay"), "lodging");
  assert.equal(inferArchetypeFromText("Wisata Pantai Parangtritis"), "destination");
  assert.equal(inferArchetypeFromText("Yayasan Pendidikan Nusantara"), "institution_org");
  assert.equal(inferArchetypeFromText("Heriyadi software engineer portfolio"), "software_product");
  assert.equal(inferArchetypeFromText("CV Jaya Bangun Persada konstruksi"), "corporate_org");
  assert.equal(inferArchetypeFromText("Klinik Gigi Smile"), "booking_service");
});

test("every archetype belongs to exactly one display group", () => {
  const all = ARCHETYPE_GROUPS.flatMap((g) => g.archetypes);
  assert.deepEqual([...all].sort(), [...ARCHETYPE_ORDER].sort());
});

test("API display_group overrides the fallback and keeps chips in sync", () => {
  applyArchetypeGroups([{ id: "software_product", display_group: "jasa" }, { id: "lodging" }]);
  assert.equal(archetypeGroup("software_product").key, "jasa");
  assert.equal(archetypeGroup("lodging").key, "jasa");
  assert.ok(MOCKUP_CHIP_GROUPS.find((g) => g.key === "jasa").archetypes.includes("software_product"));
  applyArchetypeGroups([{ id: "software_product", display_group: "organisasi" }]);
  assert.equal(archetypeGroup("software_product").key, "organisasi");
});
