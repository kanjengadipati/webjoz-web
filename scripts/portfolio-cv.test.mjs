import { test } from "node:test";
import assert from "node:assert/strict";
import { cvEditTarget, resolveCv, withSharedCv } from "../lib/portfolio-cv.ts";

const portfolio = { layout: { entity: "individual", portfolio_goal: "hire" } };
const business = { layout: { entity: "organization" } };

test("header wins; about and contact are legacy fallbacks", () => {
  assert.equal(resolveCv({ header: { cv_url: "h" }, about: { cv_url: "a" } }).url, "h");
  assert.deepEqual(resolveCv({ header: {}, about: { cv_url: "a", cv_label: "CV lama" } }), { url: "a", label: "CV lama" });
  assert.equal(resolveCv({ contact: { cv_url: "c" } }).url, "c");
});

test("portfolio sites share one CV without mutating saved content", () => {
  const content = { header: {}, about: { cv_url: "a" }, contact: { title: "x" } };
  const view = withSharedCv(content, portfolio, "en");
  for (const key of ["header", "about", "contact"]) {
    assert.equal(view[key].cv_url, "a");
    assert.equal(view[key].cv_label, "Download CV");
  }
  assert.deepEqual(content, { header: {}, about: { cv_url: "a" }, contact: { title: "x" } });
});

test("other sites, and portfolios without a CV, are untouched", () => {
  const content = { header: {}, about: { cv_url: "a", cv_label: "Profil" } };
  assert.equal(withSharedCv(content, business), content);
  const empty = { header: {}, about: { cv_label: "Selengkapnya" } };
  assert.equal(withSharedCv(empty, portfolio), empty);
});

test("inline CV label edits go to header only when a CV is shared", () => {
  assert.equal(cvEditTarget("about", "cv_label", { header: { cv_url: "h" } }, portfolio), "header");
  assert.equal(cvEditTarget("about", "cv_label", { header: {} }, portfolio), "about");
  assert.equal(cvEditTarget("about", "title", { header: { cv_url: "h" } }, portfolio), "about");
  assert.equal(cvEditTarget("about", "cv_label", { header: { cv_url: "h" } }, business), "about");
});
