// Paritas aturan konten contoh dengan api (internal/modules/site/sample_content.go).
// Fixtures disalin dari api: internal/modules/site/testdata/sample_fixtures.json.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  listSamples, sampleKeys, confirmSample, removeSamples, stampSample, isSampleItem,
} from "../lib/sample-content.ts";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures/sample_fixtures.json", import.meta.url), "utf8"));

for (const f of fixtures.filter((x) => !x.name.startsWith("legacy"))) {
  test(`parity: ${f.name}`, () => assert.deepEqual(sampleKeys(f.input), f.keys));
}

test("editing an item unmarks only that item", () => {
  const a = stampSample("stats", { value: "100+", label: "Klien" });
  const b = stampSample("stats", { value: "5", label: "Cabang" });
  assert.equal(listSamples({ stats: { items: [{ ...a, value: "12" }, b] } }).length, 1);
  assert.equal(isSampleItem("stats", a), true);
});

test("confirm keeps the value, remove drops it", () => {
  const content = {
    stats: { items: [stampSample("stats", { value: "1", label: "a" }), { value: "2", label: "b" }, stampSample("stats", { value: "3", label: "c" })] },
  };
  const entries = listSamples(content);
  const confirmed = confirmSample(content.stats, entries[0]);
  assert.equal(confirmed.items[0].value, "1");
  assert.equal(listSamples({ stats: confirmed }).length, 1);
  assert.deepEqual(removeSamples(content.stats, entries).items.map((i) => i.value), ["2"]);
});

test("removing a sample price keeps the menu item", () => {
  const full = fixtures.at(-1).input;
  const entries = listSamples(full).filter((e) => e.section === "menu");
  const item = removeSamples(full.menu, entries).categories[0].items[0];
  assert.equal(item.name, "Nasi");
  assert.equal(item.price, undefined);
});
