import test from "node:test";
import assert from "node:assert/strict";
import { isBlobUrl, isPendingMediaRef, pendingMediaId } from "../lib/media-url.ts";
import { mapLimit } from "../lib/map-limit.ts";

test("isBlobUrl: blob URL nyata dikenali, teks biasa tidak", () => {
  assert.equal(isBlobUrl("blob:https://webjoz.com/3b1f9c1e-1f5a-4a5e-9f2d-0a1b2c3d4e5f"), true);
  assert.equal(isBlobUrl("blob:http://localhost:3000/abc"), true);
  assert.equal(isBlobUrl("blob:null/3b1f9c1e-1f5a-4a5e-9f2d-0a1b2c3d4e5f"), true);
  assert.equal(isBlobUrl("blob: struktur data biner"), false); // teks pengguna
  assert.equal(isBlobUrl("blob:"), false);
  assert.equal(isBlobUrl("https://x.com/a.jpg"), false);
  assert.equal(isBlobUrl(42), false);
  assert.equal(isBlobUrl("blob:" + "a".repeat(3000)), false);
});

test("isPendingMediaRef: hanya sentinel yang valid", () => {
  const uuid = "3b1f9c1e-1f5a-4a5e-9f2d-0a1b2c3d4e5f";
  assert.equal(isPendingMediaRef(`pending-media:${uuid}`), true);
  assert.equal(isPendingMediaRef("pending-media:lx3k2a-9fk2j3h1"), true); // fallback makeId()
  assert.equal(isPendingMediaRef("pending-media: halo dunia"), false);
  assert.equal(isPendingMediaRef("pending-media:"), false);
  assert.equal(pendingMediaId(`pending-media:${uuid}`), uuid);
});

test("mapLimit: batas konkurensi dan urutan hasil terjaga", async () => {
  let running = 0, peak = 0;
  const out = await mapLimit([5, 1, 4, 2, 3, 6], 3, async (n) => {
    running++; peak = Math.max(peak, running);
    await new Promise((r) => setTimeout(r, n * 5));
    running--;
    return n * 10;
  });
  assert.deepEqual(out, [50, 10, 40, 20, 30, 60]);
  assert.ok(peak <= 3 && peak >= 2, `peak=${peak}`);
});

test("mapLimit: daftar kosong dan limit > jumlah item", async () => {
  assert.deepEqual(await mapLimit([], 3, async (x) => x), []);
  assert.deepEqual(await mapLimit([1, 2], 10, async (x) => x + 1), [2, 3]);
});

test("mapLimit: error menolak dan tidak menelan kegagalan", async () => {
  await assert.rejects(mapLimit([1, 2, 3], 2, async (n) => { if (n === 2) throw new Error("x"); return n; }), /x/);
});
