import test from "node:test";
import assert from "node:assert/strict";
import { acquireLock, refreshLock, releaseLock, SAVE_LOCK_TTL_MS } from "../lib/save-lock.ts";

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
};

test("kunci kosong bisa diambil", () => {
  const s = mem();
  assert.equal(acquireLock(s, "k", 1000), true);
});

test("kunci yang masih segar menolak proses kedua", () => {
  const s = mem();
  acquireLock(s, "k", 1000);
  assert.equal(acquireLock(s, "k", 1000 + SAVE_LOCK_TTL_MS - 1), false);
});

test("kunci yatim (lewat TTL) diambil alih", () => {
  const s = mem();
  acquireLock(s, "k", 1000);
  assert.equal(acquireLock(s, "k", 1000 + SAVE_LOCK_TTL_MS), true);
});

test("refresh memperpanjang umur kunci", () => {
  const s = mem();
  acquireLock(s, "k", 0);
  refreshLock(s, "k", 50_000);
  assert.equal(acquireLock(s, "k", 100_000), false);
  assert.equal(acquireLock(s, "k", 50_000 + SAVE_LOCK_TTL_MS), true);
});

test("release membebaskan kunci; nilai sampah dianggap tidak ada", () => {
  const s = mem();
  acquireLock(s, "k", 0);
  releaseLock(s, "k");
  assert.equal(acquireLock(s, "k", 1), true);
  s.setItem("k", "1"); // format lama ("1") = stempel 1 ms → sudah lewat TTL
  assert.equal(acquireLock(s, "k", SAVE_LOCK_TTL_MS + 5), true);
});
