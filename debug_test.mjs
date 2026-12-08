import test from "node:test";
import assert from "node:assert/strict";
import { inferArchetypeFromText } from "./lib/showcase-archetypes.ts";

test("debug inference", () => {
  const cases = [
    ["Online Fashion Shop", "retail_catalog"],
    ["Online Store", "retail_catalog"],
    ["Kopi Jozz Jogja", "food_venue"],
    ["Yayasan Pendidikan Nusantara", "institution_org"],
    ["CV Jaya Bangun Persada konstruksi", "corporate_org"],
    ["Klinik Gigi Smile", "booking_service"],
  ];
  
  for (const [input, expected] of cases) {
    const actual = inferArchetypeFromText(input);
    console.log(`${input}: actual="${actual}", expected="${expected}"`);
    assert.equal(actual, expected, `Failed for ${input}`);
  }
});
