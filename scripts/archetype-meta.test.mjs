// archetype-meta.test.mjs — proves the frontend reads archetype metadata from
// the API payload instead of hardcoding it. A brand-new archetype must be fully
// usable after setArchetypeMeta() without any TS edit.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setArchetypeMeta,
  archetypeMeta,
  archetypeToLegacyType,
  archetypeForLegacyType,
  entityOfArchetype,
  isIndividualArchetype,
  fallbackArchetypeForEntity,
} from "../components/site-wizard/archetype-meta.ts";

test("fallback covers the existing 10 archetypes (pre-fetch render)", () => {
  assert.equal(archetypeToLegacyType("food_venue"), "Kuliner");
  assert.equal(archetypeToLegacyType("software_product"), "Company Profile");
  // Canonical reverse mapping mirrors taxonomy.ArchetypeForLegacyType.
  assert.equal(archetypeForLegacyType("Company Profile"), "corporate_org");
  assert.equal(archetypeForLegacyType("Lodging"), "lodging");
  assert.equal(entityOfArchetype("portfolio_individual"), "individual");
  assert.equal(entityOfArchetype("professional_firm"), "organization");
  assert.equal(entityOfArchetype("food_venue"), null);
  assert.equal(fallbackArchetypeForEntity("individual"), "portfolio_individual");
  assert.equal(fallbackArchetypeForEntity(null), "booking_service");
});

test("API metadata drives every lookup, including a brand-new archetype", () => {
  setArchetypeMeta([
    { id: "food_venue", legacy_type: "Kuliner", context_type: "Kuliner", entity: "" },
    {
      id: "brand_new_arch",
      legacy_type: "Company Profile",
      context_type: "Brand New Context",
      entity: "individual",
    },
  ]);

  assert.deepEqual(archetypeMeta("brand_new_arch"), {
    legacyType: "Company Profile",
    contextType: "Brand New Context",
    entity: "individual",
    defaultSections: [],
  });
  assert.equal(archetypeToLegacyType("brand_new_arch"), "Company Profile");
  assert.equal(archetypeForLegacyType("Brand New Context"), "brand_new_arch");
  assert.equal(entityOfArchetype("brand_new_arch"), "individual");
  assert.equal(isIndividualArchetype("brand_new_arch"), true);
  // Existing entry still resolves from the payload.
  assert.equal(archetypeToLegacyType("food_venue"), "Kuliner");
});

test("legacy_type is many-to-one; context wins on reverse lookup", () => {
  setArchetypeMeta([
    { id: "corporate_org", legacy_type: "Company Profile", context_type: "Company Profile", entity: "organization" },
    { id: "new_org", legacy_type: "Company Profile", context_type: "New Org", entity: "organization" },
  ]);
  assert.equal(archetypeForLegacyType("Company Profile"), "corporate_org");
  assert.equal(archetypeForLegacyType("New Org"), "new_org");
});

test("null/empty payload restores the fallback", () => {
  setArchetypeMeta([]);
  assert.equal(archetypeMeta("brand_new_arch").legacyType, "");
  assert.equal(archetypeToLegacyType("portfolio_individual"), "Portofolio");
});

test("fallback chips: Usaha offers four archetypes in rank order (pre-fetch render)", async () => {
  const { archetypeChipsForPurpose, isKnownArchetype } = await import("../components/site-wizard/archetype-meta.ts");
  setArchetypeMeta(null);
  assert.deepEqual(
    archetypeChipsForPurpose("business").map((c) => c.id),
    ["food_venue", "retail_catalog", "booking_service", "lodging"],
  );
  assert.deepEqual(archetypeChipsForPurpose("institution"), []);
  assert.deepEqual(archetypeChipsForPurpose("company_profile"), []);
  assert.deepEqual(archetypeChipsForPurpose(null), []);
  assert.equal(isKnownArchetype("food_venue"), true);
  assert.equal(isKnownArchetype("nope"), false);
  assert.equal(isKnownArchetype("__proto__"), false);
});

test("API purpose_groups/purpose_rank drive chips: reorder, add, and remove without a TS edit", async () => {
  const { archetypeChipsForPurpose } = await import("../components/site-wizard/archetype-meta.ts");
  setArchetypeMeta([
    { id: "retail_catalog", label: "Shop", legacy_type: "Toko", purpose_groups: ["business"], purpose_rank: 1 },
    { id: "food_venue", label: "Food", legacy_type: "Kuliner", purpose_groups: ["business"], purpose_rank: 2 },
    // Listed by the API without purpose_groups => no longer a chip, even though FALLBACK_CHIPS has it.
    { id: "lodging", label: "Stay", legacy_type: "Company Profile", context_type: "Lodging" },
    { id: "brand_new_arch", label: "Brand New", legacy_type: "Company Profile", context_type: "Brand New Context", purpose_groups: ["business", "company_profile"], purpose_rank: 3 },
  ]);
  assert.deepEqual(archetypeChipsForPurpose("business"), [
    { id: "retail_catalog", label: "Shop" },
    { id: "food_venue", label: "Food" },
    { id: "brand_new_arch", label: "Brand New" },
  ]);
  assert.deepEqual(archetypeChipsForPurpose("company_profile").map((c) => c.id), ["brand_new_arch"]);
  setArchetypeMeta(null);
});

test("an older API build without purpose_groups keeps the fallback chips", async () => {
  const { archetypeChipsForPurpose } = await import("../components/site-wizard/archetype-meta.ts");
  setArchetypeMeta([
    { id: "food_venue", legacy_type: "Kuliner", context_type: "Kuliner" },
    { id: "retail_catalog", legacy_type: "Toko", context_type: "Toko" },
  ]);
  assert.deepEqual(
    archetypeChipsForPurpose("business").map((c) => c.id),
    ["food_venue", "retail_catalog", "booking_service", "lodging"],
  );
  setArchetypeMeta(null);
});
