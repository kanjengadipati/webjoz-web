import test from "node:test";
import assert from "node:assert/strict";
import { searchCatalog } from "../lib/catalog-search.ts";

const cats = [
  { name: "Rumah", items: [{ id: "a", name: "Desk Organizer" }, { id: "b", name: "Lampu", sku: "LMP-1" }] },
  { name: "Dapur", items: [{ name: "Mug", description: "keramik putih" }] },
];

test("kosong berarti tidak mencari", () => assert.equal(searchCatalog(cats, "  "), null));
test("nama, SKU, dan deskripsi", () => {
  assert.deepEqual([...searchCatalog(cats, "ORGAN").items], ["a"]);
  assert.deepEqual([...searchCatalog(cats, "lmp").items], ["b"]);
  assert.deepEqual([...searchCatalog(cats, "keramik").items], ["1-0"]);
});
test("nama kategori menampilkan semua isinya", () => assert.deepEqual([...searchCatalog(cats, "rumah").items], ["a", "b"]));
test("tidak ketemu", () => assert.equal(searchCatalog(cats, "zzz").cats.size, 0));
