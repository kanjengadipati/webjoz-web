// Konten contoh: klaim yang ditulis sistem/AI dan belum tentu benar. Tampil di
// editor, tidak ikut terbit sampai pemilik mengubahnya atau menyatakannya benar.
//
// Cermin dari api: internal/modules/site/sample_content.go (di sana publish
// benar-benar ditegakkan). Aturan, urutan, dan sidik jari WAJIB identik;
// dijaga oleh scripts/sample-content.test.mjs memakai fixtures yang sama.
//
// Tanda = sidik jari isi, jadi mengedit isi otomatis membuatnya bukan contoh.

export const SAMPLE_KEY = "_sample";
export const SAMPLE_FIELDS_KEY = "_sample_fields";
/** Foto stok pada item; hanya menyidik fotonya, bukan nama/caption. */
export const SAMPLE_PHOTO_KEY = "_sample_photo";
/** Seluruh kartu adalah contoh; terpisah dari SAMPLE_KEY yang menyidik angkanya. */
export const SAMPLE_CARD_KEY = "_sample_card";
/** Klaim pada teks item katalog; satu tanda per field. */
const SAMPLE_BADGE_KEY = "_sample_badge";
const SAMPLE_DESC_KEY = "_sample_desc";
const SAMPLE_FEATURES_KEY = "_sample_features";
/** Isi asli contoh yang baru menjadi milik pemilik bila SEMUA field ini diganti (hanya web). */
export const SAMPLE_ORIG_KEY = "_sample_orig";

type Kind = "list" | "object" | "field";

interface SampleRule {
  key: string;
  section: string;
  kind: Kind;
  path: string[];
  hashed?: string[];
  /** Bila diisi, hanya field ini yang tidak terbit; item tetap tayang. */
  strip?: string[];
  /** Field yang memuat klaim (harga/angka) untuk aturan strip. */
  value?: string;
  /** Hanya nilai yang lolos klaim ini yang dianggap contoh (mis. ada digit). */
  claim?: (value: string) => boolean;
  /** Aturan foto stok; hashed[0] adalah field URL fotonya. */
  photo?: boolean;
  /** Pengganti SAMPLE_KEY bila unitnya sudah dipakai aturan lain. */
  mark?: string;
}

const PRICE_FIELDS = ["price", "price_amount", "price_display", "price_label", "price_note",
  "promo_price", "promo_price_amount", "promo_price_display", "discount_label", "badge", "variant_groups"];

const hasDigit = (s: string) => /\d/.test(s);

const list = (key: string, section: string, path: string[], hashed: string[], strip?: string[]): SampleRule =>
  ({ key, section, kind: "list", path, hashed, strip });
const object = (key: string, section: string, path: string[], hashed: string[]): SampleRule =>
  ({ key, section, kind: "object", path, hashed });
const field = (key: string, section: string, name: string): SampleRule =>
  ({ key, section, kind: "field", path: [name] });

export const SAMPLE_RULES: SampleRule[] = [
  list("testimonials", "testimonials", ["items"], ["quote", "name", "role"]),
  list("stats", "stats", ["items"], ["value", "label"]),
  list("partners", "partners", ["items"], ["name", "category"]),
  list("pricing", "pricing", ["plans"], ["name", "price", "description", "features"]),
  list("works", "works", ["items"], ["title", "description", "image_url"]),
  // Per keahlian; tandanya `_example_label` (label asli, bukan sidik jari).
  { ...list("skills", "skills", ["groups", "*", "items"], ["label"]), mark: "_example_label" },
  list("gallery", "gallery", ["items"], ["image_url", "caption"]),
  object("payments", "payments", [], ["title", "methods", "shipping_note", "return_policy"]),
  list("about.milestones", "about", ["milestones"], ["year", "title", "description"]),
  list("about.team_members", "about", ["team_members"], ["name", "role"]),
  object("about.highlight_stats", "about", ["highlight_stat_1"], ["value", "label"]),
  object("about.highlight_stats", "about", ["highlight_stat_2"], ["value", "label"]),
  object("about.highlight_stats", "about", ["highlight_stat_3"], ["value", "label"]),
  field("cta.trust_signal", "cta", "trust_signal"),
  list("hero.stats", "hero", ["stats"], ["value", "label"]),
  object("hero.accessory", "hero", ["accessory"], ["type", "label", "value"]),
  field("hero.badge_text", "hero", "badge_text"),
  field("hero.opening_hours", "hero", "opening_hours"),
  field("contact.opening_hours", "contact", "opening_hours"),
  // Harus sebelum benefits.stats: penghapusan berjalan dari belakang.
  { ...list("benefits.claims", "benefits", ["items"], ["title", "description"]), mark: SAMPLE_CARD_KEY },
  object("benefits.comparison", "benefits", ["comparison"], ["column_a_label", "column_b_label", "rows"]),
  list("faq.claims", "faq", ["items"], ["question", "answer"]),
  list("benefits.stats", "benefits", ["items"], ["stat", "stat_label"], ["stat", "stat_label"]),
  { ...list("menu.prices", "menu", ["categories", "*", "items"], ["name", "price"], PRICE_FIELDS), value: "price", claim: hasDigit },
  { ...list("catalog.prices", "catalog", ["categories", "*", "items"], ["name", "price"], PRICE_FIELDS), value: "price", claim: hasDigit },
  { ...list("catalog.badge_claims", "catalog", ["categories", "*", "items"], ["badge"], ["badge"]), value: "badge", mark: SAMPLE_BADGE_KEY },
  { ...list("catalog.desc_claims", "catalog", ["categories", "*", "items"], ["description"], ["description"]), value: "description", mark: SAMPLE_DESC_KEY },
  { ...list("catalog.feature_claims", "catalog", ["categories", "*", "items"], ["features"], ["features"]), value: "features", mark: SAMPLE_FEATURES_KEY },
  { ...list("gallery.photos", "gallery", ["items"], ["image_url"]), photo: true },
  { ...list("works.photos", "works", ["items"], ["image_url"]), photo: true },
  { ...list("about.team_photos", "about", ["team_members"], ["photo_url"], ["photo_url", "photo_credit"]), photo: true },
];

type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

// Daftar whitespace sama dengan strings.Fields di Go.
const SPACES = /[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/;

function canonical(v: unknown): string {
  if (typeof v === "string") return v.split(SPACES).filter(Boolean).join(" ");
  if (Array.isArray(v)) return v.map(canonical).filter(Boolean).join("\x1f");
  if (isObj(v)) {
    return Object.keys(v)
      .filter((k) => k !== "id" && !k.startsWith("_"))
      .sort()
      .map((k) => [k, canonical(v[k])])
      .filter(([, c]) => c)
      .map(([k, c]) => `${k}\x1e${c}`)
      .join("\x1d");
  }
  return "";
}

/** FNV-1a 32-bit atas byte UTF-8; "" bila tidak ada isi yang bisa disidik. */
export function fingerprint(value: unknown, hashed?: string[]): string {
  let target = value;
  if (hashed) {
    if (!isObj(value)) return "";
    const sub: Obj = {};
    for (const f of hashed) sub[f] = value[f];
    if (canonical(sub)) target = sub;
  }
  const c = canonical(target);
  if (!c) return "";
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(c)) {
    h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const markKey = (rule: SampleRule) => (rule.photo ? SAMPLE_PHOTO_KEY : (rule.mark ?? SAMPLE_KEY));

const SKILL_KEY = "_example_label";
const trimmed = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const unitPrint = (rule: SampleRule, unit: Obj) =>
  rule.mark === SKILL_KEY ? trimmed(unit.label) : rule.photo ? fingerprint(unit[rule.hashed![0]]) : fingerprint(unit, rule.hashed);

const isSampleUnit = (rule: SampleRule, unit: unknown): boolean => {
  if (!isObj(unit)) return false;
  if (rule.value && rule.claim && !rule.claim(canonical(unit[rule.value]))) return false;
  if (rule.mark === SKILL_KEY) {
    return !!trimmed(unit[SKILL_KEY]) && trimmed(unit[SKILL_KEY]).toLowerCase() === trimmed(unit.label).toLowerCase();
  }
  return !!unit[markKey(rule)] && unit[markKey(rule)] === unitPrint(rule, unit);
};

const isSampleFieldValue = (section: Obj, name: string): boolean => {
  const mark = section[SAMPLE_FIELDS_KEY]?.[name];
  return !!mark && mark === fingerprint(section[name]);
};

/** true bila item daftar milik aturan `key` masih berupa contoh. */
export function isSampleItem(key: string, item: unknown): boolean {
  return SAMPLE_RULES.some((r) => r.key === key && isSampleUnit(r, item));
}

/** Tandai item bawaan editor (mis. "+ Tambah") sebagai contoh. */
export function stampSample<T extends object>(key: string, item: T): T {
  const rule = SAMPLE_RULES.find((r) => r.key === key);
  const mark = rule ? unitPrint(rule, item as Obj) : "";
  return rule && mark ? { ...item, [markKey(rule)]: mark } : item;
}

export interface SampleEntry {
  id: string;
  key: string;
  section: string;
  /** Lokasi unit di dalam section ([] = section itu sendiri). */
  path: (string | number)[];
  preview: string;
}

function previewOf(rule: SampleRule, unit: unknown): string {
  if (typeof unit === "string") return unit;
  if (!isObj(unit)) return "";
  if (rule.strip && !rule.photo) {
    const claimed = rule.key === "benefits.stats" ? unit.stat : unit[rule.value ?? "price"];
    return [unit.name ?? unit.title, Array.isArray(claimed) ? claimed.join(", ") : claimed].filter(Boolean).join(" · ");
  }
  const pick = ["quote", "value", "name", "title", "caption", "label", "year", "shipping_note"]
    .map((k) => unit[k])
    .filter((v) => typeof v === "string" && v.trim());
  return pick.slice(0, 2).join(" · ");
}

export function listSamples(content: Obj | null | undefined): SampleEntry[] {
  const out: SampleEntry[] = [];
  for (const rule of SAMPLE_RULES) {
    let sec = content?.[rule.section];
    if (!isObj(sec)) continue;
    if (rule.mark === SKILL_KEY) sec = itemizeSkillGroups(sec, sec);
    const add = (path: (string | number)[], unit: unknown) =>
      out.push({
        id: `${rule.key}:${path.join(".")}`,
        key: rule.key,
        section: rule.section,
        path,
        preview: previewOf(rule, unit),
      });

    if (rule.kind === "field") {
      if (isSampleFieldValue(sec, rule.path[0])) add([rule.path[0]], sec[rule.path[0]]);
    } else if (rule.kind === "object") {
      const unit = rule.path.length ? sec[rule.path[0]] : sec;
      if (isSampleUnit(rule, unit)) add([...rule.path], unit);
    } else if (rule.path.length === 1) {
      (Array.isArray(sec[rule.path[0]]) ? sec[rule.path[0]] : []).forEach((item: unknown, i: number) => {
        if (isSampleUnit(rule, item)) add([rule.path[0], i], item);
      });
    } else {
      const [outer, , inner] = rule.path;
      (Array.isArray(sec[outer]) ? sec[outer] : []).forEach((cat: Obj, c: number) => {
        (Array.isArray(cat?.[inner]) ? cat[inner] : []).forEach((item: unknown, i: number) => {
          if (isSampleUnit(rule, item)) add([outer, c, inner, i], item);
        });
      });
    }
  }
  return out;
}

export function sampleKeys(content: Obj | null | undefined): string[] {
  return [...new Set(listSamples(content).map((e) => e.key))];
}

/** Salin sepanjang path lalu jalankan `change` pada induk elemen terakhir. */
function editAt(root: any, path: (string | number)[], change: (parent: any, last: any) => void): any {
  const copy = Array.isArray(root) ? [...root] : { ...root };
  if (path.length === 1) change(copy, path[0]);
  else copy[path[0] as any] = editAt(copy[path[0] as any], path.slice(1), change);
  return copy;
}

const ruleFor = (entry: SampleEntry) =>
  SAMPLE_RULES.find((r) => r.key === entry.key && (r.kind !== "object" || r.path[0] === entry.path[0]))!;

/** "Sudah benar": lepas tanda, isi tidak berubah. Mengembalikan section baru. */
export function confirmSample(section: Obj, entry: SampleEntry): Obj {
  if (entry.key === "skills") section = itemizeSkillGroups(section, section);
  if (ruleFor(entry).kind === "field") {
    const marks = { ...section[SAMPLE_FIELDS_KEY] };
    delete marks[entry.path[0]];
    return { ...section, [SAMPLE_FIELDS_KEY]: Object.keys(marks).length ? marks : undefined };
  }
  if (!entry.path.length) return { ...section, [SAMPLE_KEY]: undefined };
  return editAt(section, entry.path, (parent, last) => {
    const unit = { ...parent[last] };
    delete unit[markKey(ruleFor(entry))];
    parent[last] = unit;
  });
}

/**
 * Hapus isi contoh. Untuk beberapa entri sekaligus gunakan removeSamples agar
 * indeks daftar tidak bergeser.
 */
function removeSample(section: Obj, entry: SampleEntry): Obj {
  const rule = ruleFor(entry);
  // Tanda sengaja dibiarkan: bila pemilik undo, isinya tetap dikenali contoh.
  if (rule.kind === "field") {
    return { ...section, [entry.path[0]]: "" };
  }
  if (!entry.path.length) {
    const next: Obj = { ...section, [SAMPLE_KEY]: undefined };
    for (const f of rule.hashed ?? []) next[f] = undefined;
    return next;
  }
  return editAt(section, entry.path, (parent, last) => {
    if (rule.strip) {
      const unit = { ...parent[last] };
      delete unit[markKey(rule)];
      for (const f of rule.strip) delete unit[f];
      parent[last] = unit;
    } else if (Array.isArray(parent)) {
      parent.splice(last as number, 1);
    } else {
      parent[last] = null;
    }
  });
}

export function removeSamples(section: Obj, entries: SampleEntry[]): Obj {
  // Dari belakang: menghapus indeks besar dulu tidak menggeser indeks lain.
  if (entries.some((e) => e.key === "skills")) section = itemizeSkillGroups(section, section);
  const out = [...entries].reverse().reduce(removeSample, section);
  if (!entries.some((e) => e.key === "skills")) return out;
  // Grup keahlian yang jadi kosong ikut dibuang.
  return { ...out, groups: (out.groups ?? []).filter((g: Obj) => g?.items?.length) };
}

/** Kunci terjemahan nama tiap jenis contoh (dipakai panel editor & modal publish). */
export const SAMPLE_LABEL_KEYS: Record<string, string> = Object.fromEntries(
  Object.entries({
    testimonials: "Testimonials",
    stats: "Stats",
    partners: "Partners",
    pricing: "Pricing",
    works: "Works",
    skills: "Skills",
    gallery: "Gallery",
    payments: "Payments",
    "about.milestones": "Milestones",
    "about.team_members": "TeamMembers",
    "about.highlight_stats": "HighlightStats",
    "cta.trust_signal": "TrustSignal",
    "hero.stats": "HeroStats",
    "hero.accessory": "HeroAccessory",
    "hero.badge_text": "HeroBadge",
    "hero.opening_hours": "HeroHours",
    "contact.opening_hours": "ContactHours",
    "benefits.stats": "BenefitStats",
    "benefits.claims": "BenefitClaims",
    "benefits.comparison": "BenefitComparison",
    "faq.claims": "FaqClaims",
    "menu.prices": "MenuPrices",
    "catalog.prices": "CatalogPrices",
    "catalog.badge_claims": "CatalogBadges",
    "catalog.desc_claims": "CatalogDescriptions",
    "catalog.feature_claims": "CatalogFeatures",
    "gallery.photos": "GalleryPhotos",
    "works.photos": "WorksPhotos",
    "about.team_photos": "TeamPhotos",
  }).map(([key, name]) => [key, `dashboard.sites.publishExample${name}`]),
);

// ─── Isi otomatis (tulis ulang AI, foto stok acak) ─────────────────────────
// Mengganti contoh dengan hasil otomatis bukan berarti pemilik mengisinya.

const autoValues = new Set<string>();
const MAX_AUTO_VALUES = 500;

/** Catat nilai buatan sistem sebelum diterapkan ke konten. */
export function rememberAutoValue(value: string): void {
  const v = value.trim();
  if (!v) return;
  autoValues.delete(v); // jadikan paling baru
  autoValues.add(v);
  if (autoValues.size > MAX_AUTO_VALUES) {
    const oldest = autoValues.values().next().value;
    if (oldest !== undefined) autoValues.delete(oldest);
  }
}

const isAutoValue = (v: unknown): boolean => typeof v === "string" && autoValues.has(v.trim());

function changedLeaves(before: any, after: any): unknown[] {
  if (before === after) return [];
  if (after && typeof after === "object") {
    return Object.keys(after)
      .filter((k) => !k.startsWith("_"))
      .flatMap((k) => changedLeaves(before?.[k], after[k]));
  }
  return [after];
}

/**
 * Dipanggil di setiap perubahan konten: unit yang tadinya contoh dan hanya
 * berubah karena isi otomatis ditandai contoh lagi.
 */
export function carryAutoSample(section: string, prev: Obj, next: Obj): Obj {
  if (section === "skills") {
    next = itemizeSkillGroups(prev, next);
    prev = itemizeSkillGroups(prev, prev);
  }
  let out = keepExamplePrices(section, prev, keepUntitledWorks(section, prev, next));
  for (const entry of listSamples({ [section]: prev })) {
    const rule = ruleFor(entry);
    if (rule.kind === "field") {
      const name = entry.path[0] as string;
      if (next[name] !== prev[name] && isAutoValue(next[name])) {
        out = { ...out, [SAMPLE_FIELDS_KEY]: { ...out[SAMPLE_FIELDS_KEY], [name]: fingerprint(next[name]) } };
      }
      continue;
    }
    const before = entry.path.reduce<any>((node, key) => node?.[key], prev);
    const after = entry.path.reduce<any>((node, key) => node?.[key], next);
    if (before === after || !isObj(before) || !isObj(after)) continue;
    const changed = (rule.hashed ?? []).flatMap((f) => changedLeaves(before[f], after[f]));
    if (!changed.length || !changed.every(isAutoValue)) continue;
    if (rule.value && rule.claim && !rule.claim(canonical(after[rule.value]))) continue;
    const mark = unitPrint(rule, after);
    out = entry.path.length
      ? editAt(out, entry.path, (parent, last) => {
          parent[last] = { ...parent[last], [markKey(rule)]: mark };
        })
      : { ...out, [SAMPLE_KEY]: mark };
  }
  return markStockPhotos(section, prev, claimLogoPartners(section, prev, keepHalfEdited(section, prev, out)));
}

/**
 * Testimoni contoh baru menjadi milik pemilik setelah kutipan DAN namanya diganti,
 * agar ucapan atau nama karangan tidak ikut terbit. Pertanyaan baru dari tombol
 * tambah (bertanda `_sample_orig`) begitu juga untuk pertanyaan dan jawabannya.
 * Selama belum, tandanya disidik ulang sehingga publish di API tetap menahannya.
 */
const BOTH_FIELDS: Record<string, { key: string; fields: string[]; all: boolean }> = {
  testimonials: { key: "testimonials", fields: ["quote", "name"], all: true },
  faq: { key: "faq.claims", fields: ["question", "answer"], all: false },
};

const originalsOf = (item: Obj, fields: string[]): Obj =>
  Object.fromEntries(fields.map((f) => [f, canonical(item[f])]));

const initialsOf = (name: unknown) =>
  trimmed(name).split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");

function keepHalfEdited(section: string, prev: Obj, next: Obj): Obj {
  const cfg = BOTH_FIELDS[section];
  if (!cfg || !Array.isArray(next.items) || !Array.isArray(prev.items)) return next;
  const samples = prev.items.filter((item: unknown) => isSampleItem(cfg.key, item)) as Obj[];
  if (!samples.length) return next;
  let changed = false;
  const items = next.items.map((item: unknown) => {
    if (!isObj(item) || !item[SAMPLE_KEY] || isSampleItem(cfg.key, item)) return item;
    const before = samples.find((s) => s[SAMPLE_KEY] === item[SAMPLE_KEY]);
    if (!before || (!cfg.all && !before[SAMPLE_ORIG_KEY])) return item;
    changed = true;
    const orig: Obj = before[SAMPLE_ORIG_KEY] ?? originalsOf(before, cfg.fields);
    const out: Obj = { ...item };
    if (section === "testimonials" && canonical(item.name) !== canonical(before.name) && initialsOf(item.name)) {
      out.avatar_initials = initialsOf(item.name);
    }
    if (cfg.fields.every((f) => canonical(out[f]) && canonical(out[f]) !== orig[f])) {
      delete out[SAMPLE_KEY];
      delete out[SAMPLE_ORIG_KEY];
      return out;
    }
    return stampSample(cfg.key, { ...out, [SAMPLE_ORIG_KEY]: orig });
  });
  return changed ? { ...next, items } : next;
}

/** Item baru dari tombol tambah: tidak terbit sampai pertanyaan dan jawabannya diisi. */
export function stampPlaceholderQuestion<T extends object>(item: T): T {
  return stampSample("faq.claims", { ...item, [SAMPLE_ORIG_KEY]: originalsOf(item as Obj, BOTH_FIELDS.faq.fields) });
}

/**
 * Karya contoh baru menjadi milik pemilik setelah judulnya diganti: mengubah
 * deskripsi atau foto saja tidak boleh ikut menerbitkan judul karangan.
 * Item dicocokkan lewat tanda lamanya, jadi aman saat urutan berubah.
 */
function keepUntitledWorks(section: string, prev: Obj, next: Obj): Obj {
  if (section !== "works" || !Array.isArray(next.items) || !Array.isArray(prev.items)) return next;
  const samples = prev.items.filter((item: unknown) => isSampleItem("works", item)) as Obj[];
  if (!samples.length) return next;
  let changed = false;
  const items = next.items.map((item: unknown) => {
    if (!isObj(item) || !item[SAMPLE_KEY] || isSampleItem("works", item)) return item;
    const untouched = samples.some(
      (s) => s[SAMPLE_KEY] === item[SAMPLE_KEY] && canonical(s.title) === canonical(item.title),
    );
    if (!untouched) return item;
    changed = true;
    return stampSample("works", item);
  });
  return changed ? { ...next, items } : next;
}

/**
 * Tanda lama "seluruh grup keahlian contoh" menjadi tanda per keahlian, sama
 * seperti di API. `before` adalah isi sebelum diedit: keahlian yang sudah ada di
 * grup contoh tetap contoh walau grupnya baru ditambah, dikurangi, atau digeser.
 */
function itemizeSkillGroups(before: Obj, section: Obj): Obj {
  if (!Array.isArray(section.groups)) return section;
  const marked = new Map<string, Set<string>>();
  for (const g of Array.isArray(before.groups) ? before.groups : []) {
    if (g?.[SAMPLE_KEY] && g[SAMPLE_KEY] === fingerprint(g, ["name", "items"])) {
      marked.set(g[SAMPLE_KEY], new Set((g.items ?? []).map((i: Obj) => trimmed(i?.label))));
    }
  }
  if (!section.groups.some((g: Obj) => g?.[SAMPLE_KEY])) return section;
  return {
    ...section,
    groups: section.groups.map((g: Obj) => {
      if (!g?.[SAMPLE_KEY]) return g;
      const { [SAMPLE_KEY]: mark, ...rest } = g;
      const labels = marked.get(mark as string);
      return {
        ...rest,
        items: (g.items ?? []).map((i: Obj) => (labels?.has(trimmed(i.label)) ? { ...i, [SKILL_KEY]: trimmed(i.label) } : i)),
      };
    }),
  };
}

const PARTNER_PLACEHOLDERS = new Set(["nama partner", "partner name"]);

/**
 * Partner contoh menjadi milik pemilik setelah ia mengunggah logonya. Nama
 * karangan "Nama partner" dikosongkan agar tidak ikut terbit.
 */
function claimLogoPartners(section: string, prev: Obj, next: Obj): Obj {
  if (section !== "partners" || !Array.isArray(next.items)) return next;
  const known = new Set((Array.isArray(prev.items) ? prev.items : []).map((i: Obj) => i?.logo_url));
  let changed = false;
  const items = next.items.map((item: unknown) => {
    if (!isObj(item) || !item[SAMPLE_KEY] || !trimmed(item.logo_url)) return item;
    if (known.has(item.logo_url) || isAutoValue(item.logo_url)) return item;
    changed = true;
    const rest: Obj = { ...item };
    delete rest[SAMPLE_KEY];
    return PARTNER_PLACEHOLDERS.has(trimmed(rest.name).toLowerCase()) ? { ...rest, name: "" } : rest;
  });
  return changed ? { ...next, items } : next;
}

/**
 * Harga contoh tetap contoh sampai harganya diganti: mengubah nama item saja
 * tidak boleh ikut menerbitkan harga karangan.
 */
function keepExamplePrices(section: string, prev: Obj, next: Obj): Obj {
  const key = section === "menu" ? "menu.prices" : section === "catalog" ? "catalog.prices" : "";
  if (!key || !Array.isArray(next.categories) || !Array.isArray(prev.categories)) return next;
  const items = (s: Obj): Obj[] => s.categories.flatMap((c: Obj) => (Array.isArray(c?.items) ? c.items : []));
  const samples = items(prev).filter((item) => isSampleItem(key, item));
  if (!samples.length) return next;
  let changed = false;
  const categories = next.categories.map((cat: Obj) => {
    if (!Array.isArray(cat?.items)) return cat;
    return {
      ...cat,
      items: cat.items.map((item: unknown) => {
        if (!isObj(item) || !item[SAMPLE_KEY] || isSampleItem(key, item)) return item;
        const samePrice = samples.some(
          (s) => s[SAMPLE_KEY] === item[SAMPLE_KEY] && canonical(s.price) === canonical(item.price),
        );
        if (!samePrice) return item;
        changed = true;
        return stampSample(key, item);
      }),
    };
  });
  return changed ? { ...next, categories } : next;
}

/** Field teks yang diberi chip "Contoh" di kanvas, berbentuk "section:path.field". */
export function sampleTextMarks(content: Obj | null | undefined): Set<string> {
  const fieldOf: Record<string, string> = { testimonials: "name", "faq.claims": "question", "menu.prices": "price", "catalog.prices": "price" };
  return new Set(
    listSamples(content)
      .filter((e) => fieldOf[e.key])
      .map((e) => `${e.section}:${e.path.join(".")}.${fieldOf[e.key]}`),
  );
}

/**
 * Format lama `works._is_example` (seluruh section contoh) menjadi tanda per
 * item, sama seperti NormalizeSampleMarkers di API. Dipakai preview wizard agar
 * satu karya yang diedit tidak ikut membebaskan atau menahan yang lain.
 */
export function itemizeExampleWorks<T extends Obj>(section: T): T {
  return itemizeExample("works", section);
}

/** Sama untuk daftar lain yang bisa diedit per item (karya, testimoni). */
export function itemizeExample<T extends Obj>(name: string, section: T): T {
  if (name !== "works" && name !== "testimonials") return section;
  if (section._is_example !== true || !Array.isArray(section.items) || !section.items.length) return section;
  const { _is_example, ...rest } = section;
  void _is_example;
  return { ...rest, items: section.items.map((item: Obj) => stampSample(name, item)) } as unknown as T;
}

/** Foto yang baru berubah menjadi foto stok ditandai, di item baru maupun lama. */
function markStockPhotos(section: string, prev: Obj, next: Obj): Obj {
  let out = next;
  for (const rule of SAMPLE_RULES) {
    if (!rule.photo || rule.section !== section) continue;
    const [listName] = rule.path as string[];
    const url = rule.hashed![0];
    const items = out[listName];
    if (!Array.isArray(items)) continue;
    // URL yang sudah ada sebelumnya tidak dinilai lagi, sehingga "Sudah benar" bertahan.
    const known = new Set((Array.isArray(prev[listName]) ? prev[listName] : []).map((i: Obj) => i?.[url]));
    const marked = items.map((item: Obj) =>
      isObj(item) && !known.has(item[url]) && isAutoValue(item[url])
        ? { ...item, [SAMPLE_PHOTO_KEY]: fingerprint(item[url]) }
        : item,
    );
    if (marked.some((item: Obj, i: number) => item !== items[i])) out = { ...out, [listName]: marked };
  }
  return out;
}

/**
 * Daftar testimoni setelah pemilik menambah yang asli: semua contoh keluar,
 * testimoni asli yang sudah ada tetap.
 */
export function withRealTestimonial(section: unknown, input: { name: string; quote: string; role?: string }): Record<string, unknown>[] {
  const s = (section ?? {}) as { _is_example?: boolean; items?: Record<string, unknown>[] };
  // Contoh yang sudah diganti sebagian disimpan: itu ketikan pemilik.
  const kept = s._is_example ? [] : (s.items ?? []).filter((item) => !isSampleItem("testimonials", item) || !!item[SAMPLE_ORIG_KEY]);
  const name = input.name.trim();
  return [...kept, {
    name,
    quote: input.quote.trim(),
    role: input.role?.trim() ?? "",
    avatar_initials: name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join(""),
    avatar_color: "var(--dt-primary)",
  }];
}
