// business-kind.test.mjs — description prompt per archetype chosen in the
// "Usaha → jenis usaha" onboarding step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { descriptionPromptForArchetype } from "../components/site-wizard/business-kind.ts";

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
