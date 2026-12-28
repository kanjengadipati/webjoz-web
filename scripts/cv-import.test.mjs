import { test } from "node:test";
import assert from "node:assert/strict";
import { cvCandidates, cvUpdates } from "../lib/cv-import.ts";
import { stampSample } from "../lib/sample-content.ts";

const detail = {
  experiences: [{ period: "2021", title: "Engineer", company: "PT A", description: "" }],
  projects: [{ title: "Toko", description: "", year: "2024", url: "" }],
  skills: ["Go", "go", "React"],
};
const update = (updates, section, key) => updates.find((u) => u.section === section && u.key === key);

test("existing entries and duplicates are not offered again", () => {
  const content = {
    about: { milestones: [{ title: "Engineer", company: "PT A" }] },
    skills: { groups: [{ name: "x", items: [{ label: "React" }] }] },
  };
  assert.deepEqual(cvCandidates(content, detail).map((c) => c.label), ["Toko · 2024", "Go"]);
});

test("owner entries are kept and system samples are replaced", () => {
  const sample = stampSample("about.milestones", { year: "2026", title: "Contoh", description: "" });
  const content = {
    about: { milestones: [sample, { title: "Intern", company: "PT B" }] },
    works: { _is_example: true, items: [{ title: "Contoh" }] },
  };
  const updates = cvUpdates(content, cvCandidates(content, detail), "id");
  assert.deepEqual(update(updates, "about", "milestones").value.map((m) => m.title), ["Intern", "Engineer"]);
  assert.deepEqual(update(updates, "works", "items").value.map((w) => w.title), ["Toko"]);
  assert.equal(update(updates, "works", "_is_example").value, undefined);
  assert.deepEqual(update(updates, "skills", "groups").value[0].items.map((i) => i.label), ["Go", "React"]);
});

test("nothing selected changes nothing", () => {
  assert.deepEqual(cvUpdates({}, [], "en"), []);
});
