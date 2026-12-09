// business-kind.test.mjs — description prompt per archetype chosen in the
// "Usaha → jenis usaha" onboarding step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { descriptionPromptForArchetype, pickFieldPromptForPurpose } from "../components/site-wizard/business-kind.ts";

test("each Usaha chip archetype has its own prompt with an i18n key and a fallback", () => {
  for (const id of ["food_venue", "retail_catalog", "booking_service", "lodging"]) {
    const p = descriptionPromptForArchetype(id);
    assert.ok(p, `${id} has a prompt`);
    assert.match(p.key, /^dashboard\.wizard\.descriptionPrompt[A-Za-z]+$/);
    assert.ok(p.fallback.length > 20);
  }
});

test("prompts differ per archetype so the question matches the business", () => {
  const texts = new Set(
    ["food_venue", "retail_catalog", "booking_service", "lodging"].map((id) => descriptionPromptForArchetype(id).fallback),
  );
  assert.equal(texts.size, 4);
});

test("no hint, unknown, or prototype keys fall back to the generic prompt (null)", () => {
  assert.equal(descriptionPromptForArchetype(""), null);
  assert.equal(descriptionPromptForArchetype(null), null);
  assert.equal(descriptionPromptForArchetype(undefined), null);
  assert.equal(descriptionPromptForArchetype("corporate_org"), null);
  assert.equal(descriptionPromptForArchetype("__proto__"), null);
  assert.equal(descriptionPromptForArchetype("constructor"), null);
});

test("manual picker prompt: one question per purpose, single line", async () => {
  const { pickFieldPromptForPurpose } = await import("../components/site-wizard/business-kind.ts");
  const lead = "Agar kontennya sesuai, mari tentukan bidangnya.";
  const keys = new Set();
  for (const purpose of ["business", "company_profile", "institution", "other", "personal", null, undefined]) {
    const p = pickFieldPromptForPurpose(purpose);
    assert.ok(p.fallback.startsWith(`${lead} `), `${purpose} lead line`);
    assert.ok(!p.fallback.includes("\n"), `${purpose} must be a single line`);
    assert.match(p.key, /^dashboard\.wizard\.pickFieldPrompt(Business|Company|Institution|Other)$/);
    keys.add(p.key);
  }
  assert.equal(keys.size, 4);
  assert.match(pickFieldPromptForPurpose("business").fallback, /Usaha Anda bergerak di bidang apa\?$/);
  assert.match(pickFieldPromptForPurpose("company_profile").fallback, /Perusahaan Anda bergerak di bidang apa\?$/);
  assert.match(pickFieldPromptForPurpose("institution").fallback, /Instansi Anda menangani bidang apa\?$/);
});
