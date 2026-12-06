import test from "node:test";
import assert from "node:assert/strict";
import { mergeInboxTestimonials as merge } from "../lib/merge-testimonials.ts";
import { stampSample } from "../lib/sample-content.ts";

const t = (quote, inbox_id) => ({ quote, name: "A", role: "B", ...(inbox_id && { inbox_id }) });
const doc = (...items) => ({ hero: { headline: "x" }, testimonials: { title: "T", items } });

test("keeps a testimonial that arrived while the editor was open, and my edits", () => {
  const out = merge(doc(t("lama")), doc(t("lama diedit")), doc(t("lama"), t("baru", "sub-1")));
  assert.deepEqual(out.testimonials.items.map((i) => i.quote), ["lama diedit", "baru"]);
});

test("a testimonial the owner deleted stays deleted", () => {
  const base = doc(t("masuk", "sub-1"));
  const mine = doc();
  assert.equal(merge(base, mine, base), mine);
});

test("no duplicates, and the incoming one replaces samples", () => {
  const sample = stampSample("testimonials", t("contoh"));
  const theirs = doc(t("baru", "sub-2"));
  const once = merge(doc(sample), doc(sample), theirs);
  assert.deepEqual(once.testimonials.items.map((i) => i.quote), ["baru"]);
  assert.equal(merge(doc(sample), once, theirs), once);
});

test("works when my content has no testimonials section", () => {
  assert.equal(merge({}, {}, doc(t("baru", "sub-3"))).testimonials.items.length, 1);
});
