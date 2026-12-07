import test from "node:test";
import assert from "node:assert/strict";
import { emptyEditHistory, pushEdit, popEdit } from "../lib/edit-history.ts";

test("edit teks beruntun pada field yang sama digabung jadi satu langkah", () => {
  let h = emptyEditHistory();
  h = pushEdit(h, "A", "hero.headline", 0);
  h = pushEdit(h, "B", "hero.headline", 300);
  h = pushEdit(h, "C", "hero.headline", 900); // jendela diperpanjang oleh edit sebelumnya
  assert.deepEqual(h.past, ["A"]);
});

test("field berbeda atau jeda panjang membuat langkah baru", () => {
  let h = emptyEditHistory();
  h = pushEdit(h, "A", "hero.headline", 0);
  h = pushEdit(h, "B", "hero.subheadline", 100);
  h = pushEdit(h, "C", "hero.subheadline", 2000);
  assert.deepEqual(h.past, ["C", "B", "A"]);
});

test("edit struktural tidak pernah digabung, kecuali dalam satu aksi (<50ms)", () => {
  let h = emptyEditHistory();
  h = pushEdit(h, "A", "benefits.items", 0, { structural: true });
  h = pushEdit(h, "B", "benefits.items", 10, { structural: true }); // satu aksi
  h = pushEdit(h, "C", "benefits.items", 400, { structural: true }); // aksi baru
  assert.deepEqual(h.past, ["C", "A"]);
});

test("batas jumlah langkah", () => {
  let h = emptyEditHistory();
  for (let i = 0; i < 30; i++) h = pushEdit(h, `S${i}`, `k${i}`, i * 5000, { max: 20 });
  assert.equal(h.past.length, 20);
  assert.equal(h.past[0], "S29");
});

test("undo mengembalikan snapshot terakhir lalu mengosongkan jendela penggabungan", () => {
  let h = emptyEditHistory();
  h = pushEdit(h, "A", "x", 0);
  h = pushEdit(h, "B", "y", 5000);
  const r = popEdit(h);
  assert.equal(r.snapshot, "B");
  assert.deepEqual(r.history.past, ["A"]);
  assert.equal(r.history.lastKey, null);
  assert.equal(popEdit(emptyEditHistory()).snapshot, undefined);
});

test("beberapa updateField dalam satu aksi (snapshot identik) menjadi satu langkah", () => {
  const snap = { content: "sama" };
  let h = emptyEditHistory();
  h = pushEdit(h, snap, "hero.image_url", 0);
  h = pushEdit(h, snap, "hero.image_credit", 1, { structural: true });
  h = pushEdit(h, snap, "hero.image_position", 2);
  assert.equal(h.past.length, 1);
});
