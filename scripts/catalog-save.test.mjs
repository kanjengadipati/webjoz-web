import test from "node:test";
import assert from "node:assert/strict";
import { createContentSaveQueue } from "../lib/content-save-queue.ts";
import { amountFromDisplay, displayFromAmount, priceMismatch } from "../lib/price-sync.ts";

function fakeServer(content) {
  const server = { content, version: 1, puts: 0, fail: false };
  server.load = async () => ({ content: structuredClone(server.content), version: server.version });
  server.put = async (next, base) => {
    server.puts++;
    if (server.fail) throw new Error("offline");
    if (base !== server.version) throw Object.assign(new Error("conflict"), { code: "ERR_CONTENT_CONFLICT" });
    server.content = structuredClone(next);
    server.version++;
    return server.load();
  };
  return server;
}

async function setup(content = { catalog: 1, payments: 1, header: 1 }) {
  const server = fakeServer(content);
  const statuses = [];
  const queue = createContentSaveQueue({ load: server.load, put: server.put, delayMs: 10_000, onStatus: (s) => statuses.push(s) });
  await queue.reload();
  return { server, queue, statuses };
}

test("katalog dan pembayaran tersimpan bersama", async () => {
  const { server, queue } = await setup();
  queue.set("catalog", 2);
  queue.set("payments", 2);
  assert.equal(await queue.flush(), true);
  assert.deepEqual(server.content, { catalog: 2, payments: 2, header: 1 });
  assert.equal(server.puts, 1);
});

test("perubahan bagian lain dari sesi lain tidak tertimpa", async () => {
  const { server, queue } = await setup();
  server.content.header = 9;
  server.version++;
  queue.set("catalog", 2);
  assert.equal(await queue.flush(), true);
  assert.deepEqual(server.content, { catalog: 2, payments: 1, header: 9 });
});

test("bagian yang sama diubah sesi lain: konflik, tidak menimpa", async () => {
  const { server, queue, statuses } = await setup();
  server.content.catalog = 9;
  server.version++;
  queue.set("catalog", 2);
  assert.equal(await queue.flush(), false);
  assert.equal(server.content.catalog, 9);
  assert.equal(statuses.at(-1), "conflict");
  await queue.reload();
  assert.equal(queue.hasUnsaved(), false);
});

test("gagal simpan tetap tercatat dan bisa dicoba lagi", async () => {
  const { server, queue, statuses } = await setup();
  server.fail = true;
  queue.set("catalog", 2);
  assert.equal(await queue.flush(), false);
  assert.equal(statuses.at(-1), "error");
  assert.equal(queue.hasUnsaved(), true);
  server.fail = false;
  assert.equal(await queue.flush(), true);
  assert.equal(server.content.catalog, 2);
});

test("edit selama request berjalan ikut tersimpan", async () => {
  const { server, queue } = await setup();
  queue.set("catalog", 2);
  const first = queue.flush();
  await Promise.resolve();
  queue.set("catalog", 3);
  await first;
  await queue.flush();
  assert.equal(server.content.catalog, 3);
});

test("tanpa data awal tidak ada yang dikirim", async () => {
  const server = fakeServer({});
  const queue = createContentSaveQueue({ load: server.load, put: server.put });
  queue.set("catalog", 2);
  assert.equal(await queue.flush(), false);
  assert.equal(server.puts, 0);
});

test("sinkronisasi harga", () => {
  assert.equal(amountFromDisplay("Rp 30.000", 25000), 30000);
  assert.equal(amountFromDisplay("Mulai dari Rp 30.000", 25000), 25000);
  assert.equal(amountFromDisplay("", 25000), null);
  assert.equal(displayFromAmount("Rp 25.000", 25000, 30000), "Rp 30.000");
  assert.equal(displayFromAmount("Mulai Rp 25.000", 25000, 30000), "Mulai Rp 25.000");
  assert.equal(priceMismatch("Mulai Rp 25.000", 30000), true);
  assert.equal(priceMismatch("Rp 25.000 / 2 jam", 25000), false);
  assert.equal(priceMismatch("Hubungi kami", null), false);
});

// ─── Penulisan di luar PUT konten (varian tampilan) ─────────────────────────
{

  const make = () => {
    const puts = [];
    let version = 1;
    const queue = createContentSaveQueue({
      load: async () => ({ content: { catalog: {} }, version }),
      put: async (content, base) => {
        puts.push(base);
        return { content, version: ++version };
      },
    });
    return { queue, puts, bump: () => ++version };
  };

  test("external: simpan ketikan dulu, lalu pakai versi terbaru", async () => {
    const { queue, puts, bump } = make();
    await queue.reload();
    queue.set("catalog", { a: 1 });
    let used;
    await queue.external(async (base) => {
      used = base;
      return { content: { catalog: { a: 1 } }, version: bump() };
    });
    assert.deepEqual(puts, [1]);
    assert.equal(used, 2);
    assert.equal(queue.version(), 3);
  });

  test("external: ketikan selama request tersimpan dengan versi baru", async () => {
    const { queue, puts, bump } = make();
    await queue.reload();
    await queue.external(async () => {
      queue.set("payments", { b: 2 });
      return { content: { catalog: {} }, version: bump() };
    });
    assert.equal(await queue.flush(), true);
    assert.deepEqual(puts, [2]);
  });

  test("external: konflik menghentikan antrean, error lain tidak", async () => {
    const { queue } = make();
    await queue.reload();
    await assert.rejects(queue.external(async () => Promise.reject(new Error("offline"))));
    queue.set("catalog", { a: 1 });
    assert.equal(await queue.flush(), true);
    await assert.rejects(
      queue.external(async () => Promise.reject(Object.assign(new Error("x"), { code: "ERR_CONTENT_CONFLICT" }))),
    );
    queue.set("catalog", { a: 2 });
    assert.equal(await queue.flush(), false);
  });
}
