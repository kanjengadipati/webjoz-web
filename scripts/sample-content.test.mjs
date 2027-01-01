// Paritas aturan konten contoh dengan api (internal/modules/site/sample_content.go).
// Fixtures disalin dari api: internal/modules/site/testdata/sample_fixtures.json.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  listSamples, sampleKeys, confirmSample, removeSamples, stampSample, isSampleItem,
  rememberAutoValue, carryAutoSample, fingerprint, SAMPLE_KEY, itemizeExampleWorks, sampleTextMarks, withRealTestimonial, stampPlaceholderQuestion } from "../lib/sample-content.ts";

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
  const full = fixtures.find((f) => f.name === "unicode, arrays, nested menu").input;
  const entries = listSamples(full).filter((e) => e.section === "menu");
  const item = removeSamples(full.menu, entries).categories[0].items[0];
  assert.equal(item.name, "Nasi");
  assert.equal(item.price, undefined);
});

test("a label without digits is not treated as a sample price", () => {
  const item = stampSample("catalog.prices", { name: "Paket", price: "Rp 10.000" });
  const prev = { categories: [{ items: [item] }] };
  rememberAutoValue("Hubungi Kami");
  const labelled = { categories: [{ items: [{ ...item, price: "Hubungi Kami" }] }] };
  assert.deepEqual(sampleKeys({ catalog: carryAutoSample("catalog", prev, labelled) }), []);

  rememberAutoValue("Rp 20.000");
  const repriced = { categories: [{ items: [{ ...item, price: "Rp 20.000" }] }] };
  assert.deepEqual(sampleKeys({ catalog: carryAutoSample("catalog", prev, repriced) }), ["catalog.prices"]);
});

test("a stale marker on a non-price label is ignored", () => {
  const item = { name: "Paket", price: "Konsultasi Fitur" };
  item[SAMPLE_KEY] = fingerprint(item, ["name", "price"]);
  assert.deepEqual(sampleKeys({ catalog: { categories: [{ items: [item] }] } }), []);
});

test("AI rewrite or random photo keeps a sample a sample; typing does not", () => {
  const prev = { items: [stampSample("testimonials", { quote: "lama", name: "A", role: "B" })] };
  const edit = (quote) => ({ items: [{ ...prev.items[0], quote }] });
  rememberAutoValue("hasil AI");
  assert.equal(listSamples({ testimonials: carryAutoSample("testimonials", prev, edit("hasil AI")) }).length, 1);
  // Testimoni: kutipan saja belum cukup, nama juga harus diganti.
  const half = carryAutoSample("testimonials", prev, edit("ketikan pemilik"));
  assert.equal(listSamples({ testimonials: half }).length, 1);
  const full = carryAutoSample("testimonials", half, { items: [{ ...half.items[0], name: "Sari Dewi" }] });
  assert.equal(listSamples({ testimonials: full }).length, 0);

  const gallery = { items: [stampSample("gallery", { image_url: "a.jpg", caption: "" })] };
  rememberAutoValue("stok.jpg");
  const swapped = { items: [{ ...gallery.items[0], image_url: "stok.jpg", image_credit: { name: "x" } }] };
  // Dua pertanyaan terpisah: item contohnya, dan foto stoknya.
  assert.deepEqual(sampleKeys({ gallery: carryAutoSample("gallery", gallery, swapped) }), ["gallery", "gallery.photos"]);
});

test("AI rewrite of a sample field keeps it a sample; a real field stays real", () => {
  const prev = { badge_text: "Sejak 2010", _sample_fields: { badge_text: "x" } };
  const marked = { badge_text: "Sejak 2010", _sample_fields: { badge_text: fingerprint("Sejak 2010") } };
  rememberAutoValue("Berdiri sejak 2010");
  const next = carryAutoSample("hero", marked, { ...marked, badge_text: "Berdiri sejak 2010" });
  assert.deepEqual(sampleKeys({ hero: next }), ["hero.badge_text"]);
  assert.deepEqual(sampleKeys({ hero: carryAutoSample("hero", prev, { ...prev, badge_text: "Berdiri sejak 2010" }) }), []);
});

test("stock photo: new items are marked, caption edits keep it, confirm sticks", () => {
  rememberAutoValue("https://x/pool.jpg");
  const added = carryAutoSample("gallery", { items: [] }, { items: [{ image_url: "https://x/pool.jpg", caption: "" }] });
  assert.deepEqual(sampleKeys({ gallery: added }), ["gallery.photos"]);

  const captioned = carryAutoSample("gallery", added, { items: [{ ...added.items[0], caption: "Toko" }] });
  assert.deepEqual(sampleKeys({ gallery: captioned }), ["gallery.photos"]);

  const [entry] = listSamples({ gallery: captioned });
  const confirmed = confirmSample(captioned, entry);
  assert.deepEqual(sampleKeys({ gallery: carryAutoSample("gallery", captioned, confirmed) }), []);

  const own = { items: [{ ...added.items[0], image_url: "https://x/punyaku.jpg" }] };
  assert.deepEqual(sampleKeys({ gallery: carryAutoSample("gallery", added, own) }), []);
});

test("stock team photo hides only the photo", () => {
  rememberAutoValue("https://x/wajah-stok.jpg");
  const prev = { team_members: [{ name: "Rina", role: "Chef" }] };
  const next = carryAutoSample("about", prev, { team_members: [{ ...prev.team_members[0], photo_url: "https://x/wajah-stok.jpg" }] });
  const entries = listSamples({ about: next });
  assert.deepEqual(entries.map((e) => e.key), ["about.team_photos"]);
  const removed = removeSamples(next, entries).team_members[0];
  assert.equal(removed.name, "Rina");
  assert.equal(removed.photo_url, undefined);
});

test("karya contoh baru milik pemilik setelah judulnya diganti", () => {
  const section = itemizeExampleWorks({ _is_example: true, items: [
    { title: "Kedai Senja", description: "d1", image_url: "https://x/1.jpg" },
    { title: "Toko Pagi", description: "d2", image_url: "https://x/2.jpg" },
  ] });
  assert.equal(section._is_example, undefined);
  assert.equal(listSamples({ works: section }).length, 2);
  const edit = (patch) => carryAutoSample("works", section, { ...section, items: [{ ...section.items[0], ...patch }, section.items[1]] });
  assert.equal(listSamples({ works: edit({ description: "ceritaku" }) }).length, 2);
  assert.equal(listSamples({ works: edit({ image_url: "https://x/milikku.jpg" }) }).length, 2);
  assert.equal(listSamples({ works: edit({ title: "Proyek saya" }) }).length, 1);
  const moved = carryAutoSample("works", section, { ...section, items: [section.items[1], section.items[0]] });
  assert.equal(listSamples({ works: moved }).length, 2);
});

test("harga contoh tetap contoh sampai harganya diganti", () => {
  const section = { categories: [{ name: "Kopi", items: [stampSample("menu.prices", { name: "Latte", price: "20000" })] }] };
  const edit = (patch) => carryAutoSample("menu", section, { categories: [{ name: "Kopi", items: [{ ...section.categories[0].items[0], ...patch }] }] });
  assert.equal(listSamples({ menu: edit({ name: "Kopi Susu" }) }).length, 1);
  assert.equal(listSamples({ menu: edit({ price: "22000" }) }).length, 0);
  assert.deepEqual([...sampleTextMarks({ menu: section })], ["menu:categories.0.items.0.price"]);
});

test("testimoni asli menggantikan semua contoh", () => {
  const real = { name: "Budi", quote: "Mantap", role: "" };
  const sample = stampSample("testimonials", { name: "Contoh", quote: "Bagus", role: "Klien" });
  assert.deepEqual(withRealTestimonial({ _is_example: true, items: [{ name: "x", quote: "y" }] }, { name: "Sari Dewi", quote: " Enak " }).map((i) => [i.name, i.quote, i.avatar_initials]), [["Sari Dewi", "Enak", "SD"]]);
  const items = withRealTestimonial({ items: [sample, real] }, { name: "Ani", quote: "Cepat" });
  assert.deepEqual(items.map((i) => i.name), ["Budi", "Ani"]);
  assert.equal(listSamples({ testimonials: { items } }).length, 0);
});

test("menambah, menghapus, atau menggeser keahlian tidak membebaskan contoh lain", () => {
  const group = { name: "Desain", items: [{ label: "Figma" }, { label: "UI" }] };
  const prev = { groups: [{ ...group, _sample: fingerprint(group, ["name", "items"]) }] };
  const edit = (items) => carryAutoSample("skills", prev, { groups: [{ ...prev.groups[0], items }] });
  const count = (skills) => listSamples({ skills }).length;
  assert.equal(count(edit([...group.items, { label: "Go" }])), 2);
  assert.equal(count(edit([group.items[1]])), 1);
  assert.equal(count(edit([group.items[1], group.items[0]])), 2);
  assert.equal(count(edit([{ label: "Sketch" }, group.items[1]])), 1);
  const next = edit([...group.items, { label: "Go" }]);
  assert.deepEqual(removeSamples(next, listSamples({ skills: next })).groups[0].items, [{ label: "Go" }]);
  assert.deepEqual(removeSamples(edit(group.items), listSamples({ skills: edit(group.items) })).groups, []);
});

test("mengunggah logo menjadikan partner contoh milik pemilik", () => {
  const item = stampSample("partners", { name: "Nama partner", category: "" });
  const next = carryAutoSample("partners", { items: [item] }, { items: [{ ...item, logo_url: "https://x/logo.png" }] });
  assert.equal(listSamples({ partners: next }).length, 0);
  assert.equal(next.items[0].name, "");
});

test("a half-edited testimonial stays unpublishable, in any field order", () => {
  const start = { items: [stampSample("testimonials", { quote: "contoh", name: "Klien", role: "R", avatar_initials: "KL" })] };
  const put = (prev, patch) => carryAutoSample("testimonials", prev, { items: [{ ...prev.items[0], ...patch }] });
  const named = put(start, { name: "Sari Dewi" });
  assert.equal(named.items[0].avatar_initials, "SD");
  assert.equal(listSamples({ testimonials: put(named, { role: "Pembeli" }) }).length, 1);
  assert.equal(listSamples({ testimonials: put(named, { quote: "" }) }).length, 1);
  assert.equal(listSamples({ testimonials: put(named, { quote: "contoh" }) }).length, 1);
  const done = put(named, { quote: "Enak sekali" });
  assert.equal(listSamples({ testimonials: done }).length, 0);
  assert.equal(done.items[0]._sample_orig, undefined);
});

test("a new placeholder question needs both texts; an AI claim only needs one", () => {
  const added = { items: [stampPlaceholderQuestion({ question: "Tanya?", answer: "Jawab di sini" })] };
  const put = (prev, patch) => carryAutoSample("faq", prev, { items: [{ ...prev.items[0], ...patch }] });
  const asked = put(added, { question: "Buka jam berapa?" });
  assert.equal(listSamples({ faq: asked }).length, 1);
  assert.equal(listSamples({ faq: put(asked, { answer: "Jam 8" }) }).length, 0);

  const claim = { items: [stampSample("faq.claims", { question: "Garansi?", answer: "Ada 1 tahun" })] };
  assert.equal(listSamples({ faq: put(claim, { answer: "Tidak ada" }) }).length, 0);
});
