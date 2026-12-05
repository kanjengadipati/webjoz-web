import { 
  Layout, User, Award, HelpCircle, Mail, BookOpen, Globe, UtensilsCrossed, ShoppingBag, Star, Camera, MessageCircle, TrendingUp, Handshake, CreditCard, Briefcase, Sparkles, Loader2, Wrench
} from "lucide-react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { AUTO_HIDEABLE_SECTIONS, isSectionEmpty } from "@/lib/section-status";

export const stripRegeneratedMarkers = (value: any): any => {
  if (typeof value === "string") {
    return value.replace(/\s*\(Regenerated\)/gi, "").replace(/\s{2,}/g, " ").trim();
  }
  if (Array.isArray(value)) {
    return value.map(stripRegeneratedMarkers);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, stripRegeneratedMarkers(item)])
    );
  }
  return value;
};

export const BODY_SECTION_KEYS = ["hero", "about", "benefits", "stats", "skills", "testimonials", "menu", "catalog", "gallery", "works", "partners", "pricing", "blog", "cta", "faq", "contact"];
export const EDITOR_SECTION_KEYS = ["header", ...BODY_SECTION_KEYS, "footer", "seo", "floating"];

// Sections that are only shown in the sidebar when content actually has that key.
// "faq" is here because the AI recommendation logic may prune it for certain business types
// (e.g. coffee shops, restaurants). If the backend didn't generate faq, we don't show the tab.
export const OPTIONAL_SECTION_KEYS = ["menu", "catalog", "stats", "skills", "partners", "pricing", "testimonials", "gallery", "works", "blog", "faq"];

export const SECTION_META: Record<string, { label: string; labelEn: string; icon: any }> = {
  header:       { label: "Header", labelEn: "Header", icon: Layout },
  hero:         { label: "Hero", labelEn: "Hero", icon: Layout },
  "hero-effect":{ label: "Efek Visual", labelEn: "Visual Effect", icon: Sparkles },
  about:        { label: "Tentang", labelEn: "About", icon: User },
  benefits:     { label: "Keunggulan", labelEn: "Benefits", icon: Award },
  stats:        { label: "Statistik", labelEn: "Stats", icon: TrendingUp },
  skills:       { label: "Keahlian", labelEn: "Skills", icon: Wrench },
  testimonials: { label: "Testimoni", labelEn: "Testimonials", icon: Star },
  menu:         { label: "Menu", labelEn: "Menu", icon: UtensilsCrossed },
  catalog:      { label: "Katalog", labelEn: "Catalog", icon: ShoppingBag },
  gallery:      { label: "Galeri", labelEn: "Gallery", icon: Camera },
  works:        { label: "Portofolio", labelEn: "Portfolio", icon: Briefcase },
  partners:     { label: "Mitra / Klien", labelEn: "Partners / Clients", icon: Handshake },
  pricing:      { label: "Paket & Harga", labelEn: "Plans & Pricing", icon: CreditCard },
  blog:         { label: "Blog", labelEn: "Blog", icon: BookOpen },
  faq:          { label: "FAQ", labelEn: "FAQ", icon: HelpCircle },
  cta:          { label: "CTA", labelEn: "CTA", icon: SparkleIcon },
  contact:      { label: "Kontak", labelEn: "Contact", icon: Mail },
  footer:       { label: "Footer", labelEn: "Footer", icon: BookOpen },
  payments:     { label: "Pembayaran", labelEn: "Payments", icon: CreditCard },
  seo:          { label: "SEO", labelEn: "SEO", icon: Globe },
  preloader:    { label: "Preloader Halaman", labelEn: "Page Preloader", icon: Loader2 },
  floating:     { label: "Tombol Aksi", labelEn: "Action Button", icon: MessageCircle },
};

export const AI_SUGGESTIONS: Record<string, string[]> = {
  header:       ["Buat brand terasa lebih premium", "CTA nav lebih jelas untuk WhatsApp", "Ringkas nama brand agar mudah diingat"],
  hero:         ["Buat hero lebih emosional dan menggugah", "Tekankan masalah utama pelanggan", "Buat CTA lebih spesifik dan mendesak"],
  about:        ["Jadikan cerita bisnis lebih hangat", "Tambahkan detail konkret: tahun, lokasi, bahan", "Buat narasi lebih personal dan manusiawi"],
  benefits:     ["Ubah benefit menjadi hasil nyata", "Tambahkan angka/stat jika memungkinkan", "Buat tiap poin lebih singkat dan tajam"],
  stats:        ["Tonjolkan angka pencapaian tertinggi", "Buat label metrik lebih meyakinkan", "Sesuaikan angka dengan skala bisnis"],
  skills:       ["Tambahkan teknologi/tools terbaru yang Anda kuasai", "Kelompokkan skill berdasarkan domain (Frontend, Backend, Design)", "Fokuskan pada keahlian inti yang relevan dengan klien"],
  testimonials: ["Buat kutipan lebih spesifik dan believable", "Tambahkan detail nyata di setiap testimoni", "Variasikan profil pemberi testimoni"],
  menu:         ["Buat nama menu lebih menggugah selera", "Tambahkan deskripsi yang membuat lapar", "Perbarui harga semua item menu"],
  catalog:      ["Buat nama produk lebih menarik", "Tambahkan badge Best Seller untuk produk terlaris", "Perbarui harga dan deskripsi produk"],
  gallery:      ["Tambahkan foto suasana dan interior", "Gunakan foto asli untuk membangun kepercayaan", "Pilih foto dengan pencahayaan yang baik"],
  works:        ["Tonjolkan proyek terbaik di urutan pertama", "Tuliskan hasil nyata di deskripsi proyek", "Lengkapi link proyek untuk kredibilitas"],
  partners:     ["Tambahkan brand mitra ternama", "Tuliskan kategori partner yang relevan", "Urutkan mitra paling bergengsi di awal"],
  pricing:      ["Beri badge Populer pada paket terbaik", "Perjelas daftar fitur di tiap paket", "Buat CTA tiap tier lebih persuasif"],
  faq:          ["Jawab keberatan sebelum membeli", "Buat jawaban lebih ramah dan meyakinkan", "Tambahkan info harga atau proses pemesanan"],
  cta:          ["Buat CTA lebih kuat untuk konversi", "Tulis headline yang menutup keraguan", "Tambahkan trust signal yang mengurangi friction"],
  contact:      ["Lengkapi kontak agar lebih terpercaya", "Buat instruksi kunjungan lebih jelas", "Tulis kontak dengan nada ramah"],
  footer:       ["Buat tagline footer lebih memorable", "Ringkas copyright dan tagline", "Samakan tone footer dengan brand"],
  payments:     ["Tawarkan metode pembayaran yang paling sering dipakai pelanggan", "Tulis estimasi pengiriman yang jelas dan meyakinkan", "Buat kebijakan retur ringkas dan ramah"],
  seo:          ["Buat title SEO lebih menjual", "Masukkan kota dan layanan utama", "Buat meta description lebih klik-worthy", "Generate keywords SEO", "Saran OG type dan Twitter card"],
  "hero-effect":["Buat efek visual lebih dramatis", "Tambahkan parallax halus pada latar", "Percepat transisi antar elemen visual"],
  blog:         ["Buat judul artikel lebih irresistible", "Tulis opening yang langsung menahan perhatian", "Ringkas isi agar mudah dipindai"],
  floating:     ["Buat label tombol aksi lebih jelas", "Tambahkan kata urgency agar lebih sering diklik", "Sesuaikan warna tombol dengan brand"],
  preloader:    ["Buat teks loading lebih ramah", "Selaraskan preloader dengan identitas brand", "Persingkat durasi agar tidak mengganggu pengunjung"],
};

export const AI_SUGGESTIONS_EN: Record<string, string[]> = {
  header:       ["Make the brand feel more premium", "Make the nav CTA clearer for WhatsApp", "Shorten the brand name so it's easy to remember"],
  hero:         ["Make the hero more emotional and evocative", "Emphasize the customer's main problem", "Make the CTA more specific and urgent"],
  about:        ["Make the business story warmer", "Add concrete details: year, location, materials", "Make the narrative more personal and human"],
  benefits:     ["Turn benefits into real outcomes", "Add numbers/stats where possible", "Make each point shorter and sharper"],
  stats:        ["Highlight the most impressive metrics", "Make stat labels more compelling", "Scale stats to match business level"],
  testimonials: ["Make quotes more specific and believable", "Add real detail to every testimonial", "Vary the profile of testimonial givers"],
  menu:         ["Make menu names more appetizing", "Add descriptions that make people hungry", "Update the price of all menu items"],
  catalog:      ["Make product names more appealing", "Add a Best Seller badge for top products", "Update product prices and descriptions"],
  gallery:      ["Add ambiance and interior photos", "Use real photos to build trust", "Choose photos with good lighting"],
  works:        ["Highlight the best projects first", "Write real results in project descriptions", "Add project links for credibility"],
  partners:     ["Add notable partner brands", "Include relevant partner categories", "Put top prestigious brands first"],
  pricing:      ["Add a Popular badge to the best tier", "Clarify features included in each plan", "Make plan CTA buttons more persuasive"],
  faq:          ["Answer objections before purchase", "Make answers friendlier and more reassuring", "Add pricing or ordering process info"],
  cta:          ["Make the CTA stronger for conversion", "Write a headline that closes doubts", "Add trust signals that reduce friction"],
  contact:      ["Complete contact info to look more trustworthy", "Make visiting instructions clearer", "Write contact copy in a friendly tone"],
  footer:       ["Make the footer tagline more memorable", "Tighten the copyright and tagline", "Match the footer tone with the brand"],
  payments:     ["Offer the payment methods your customers use most", "Write a clear, reassuring shipping estimate", "Keep the return policy short and friendly"],
  seo:          ["Make the SEO title more selling", "Include city and main service", "Make the meta description more click-worthy", "Generate SEO keywords", "Suggest OG type and Twitter card"],
  "hero-effect":["Make the visual effect more dramatic", "Add a subtle parallax to the background", "Speed up the transition between visual elements"],
  blog:         ["Make the article title more irresistible", "Write an opening that holds attention right away", "Tighten the body so it is easy to skim"],
  floating:     ["Make the action button label clearer", "Add urgency so it gets more clicks", "Match the button colour to the brand"],
  preloader:    ["Make the loading text friendlier", "Match the preloader to the brand identity", "Shorten the duration so it doesn't annoy visitors"],
};

export const getSectionLabel = (section: string, locale?: string): string => {
  const meta = SECTION_META[section];
  if (!meta) return section;
  return locale?.toLowerCase() === "en" ? meta.labelEn : meta.label;
};

export const getAiSuggestions = (locale: string | undefined, section: string): string[] => {
  const isEn = locale?.toLowerCase() === "en";
  const map = isEn ? AI_SUGGESTIONS_EN : AI_SUGGESTIONS;
  return map[section] ?? [];
};

export const getOrderedSections = (designToken: any, content?: any, hiddenByAdmin: string[] = []) => {
  const adminHidden = new Set(hiddenByAdmin);
  const tokenOrder = Array.isArray(designToken?.layout?.section_order)
    ? designToken.layout.section_order.filter((key: string) => BODY_SECTION_KEYS.includes(key) && !adminHidden.has(key))
    : [];
  // Include optional sections (menu/catalog) only when content actually has them
  // and they are not hidden by the superadmin
  const availableBodyKeys = BODY_SECTION_KEYS.filter((key) => {
    if (adminHidden.has(key)) return false;
    if (OPTIONAL_SECTION_KEYS.includes(key)) {
      return content ? !!content[key] : tokenOrder.includes(key);
    }
    return true;
  });
  const bodyOrder = [...tokenOrder, ...availableBodyKeys.filter((key) => !tokenOrder.includes(key))];
  return ["header", ...bodyOrder, "footer", "seo", "preloader", "floating"].filter((key) => !adminHidden.has(key));
};

export const cloneData = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const PLACEHOLDER_SUBSTRINGS = [
  "placeholder", "lorem", "loremflickr.com", "picsum.photos",
  "email@domain.com", "you@mail.com", "08xx", "08123456789", "https://...",
];
// Kata generik: hanya placeholder bila isi field *hanya* kata itu / diawali penanda contoh.
const PLACEHOLDER_EXACT = new Set(["contoh", "cth.", "alamat", "address", "example"]);
const PLACEHOLDER_PREFIX_RE = /^(contoh|cth\.?|example|e\.g\.)(\s|:|$)/i;
const URL_KEYS = ["cta_url", "button_url"];
const VALID_URL_RE = /^(https?:\/\/|\/|#|mailto:|tel:|whatsapp:)/i; // "/kontak" relatif kini valid

export const isPlaceholderValue = (value: any, key = "") => {
  if (typeof value !== "string") return false;
  const raw = value.trim();
  const normalized = raw.toLowerCase();
  if (!normalized) return true;
  if (URL_KEYS.includes(key) && !VALID_URL_RE.test(raw)) return true;
  if (PLACEHOLDER_EXACT.has(normalized)) return true;
  if (PLACEHOLDER_PREFIX_RE.test(raw)) return true;
  return PLACEHOLDER_SUBSTRINGS.some((needle) => normalized.includes(needle));
};

export type QualityField = { path: string; label: string; value: any; required?: boolean };

export const buildQualityFields = (content: any, locale?: string): QualityField[] => {
  const en = (locale || "").toLowerCase().startsWith("en");
  const L = (id: string, enText: string) => (en ? enText : id);
  const fields: QualityField[] = [
    { path: "header.brand_name", label: L("Nama brand", "Brand name"), value: content?.header?.brand_name, required: true },
    { path: "header.nav_cta_text", label: L("CTA navigasi", "Nav CTA"), value: content?.header?.nav_cta_text, required: true },
    { path: "hero.headline", label: L("Headline hero", "Hero headline"), value: content?.hero?.headline, required: true },
    { path: "hero.subheadline", label: L("Subheadline hero", "Hero subheadline"), value: content?.hero?.subheadline, required: true },
    { path: "hero.cta_text", label: L("Teks CTA hero", "Hero CTA text"), value: content?.hero?.cta_text, required: true },
    { path: "hero.cta_url", label: L("URL CTA hero", "Hero CTA URL"), value: content?.hero?.cta_url, required: true },
    { path: "about.title", label: L("Judul tentang", "About title"), value: content?.about?.title, required: true },
    { path: "about.body", label: L("Deskripsi tentang", "About description"), value: content?.about?.body, required: true },
    { path: "benefits.title", label: L("Judul benefit", "Benefits title"), value: content?.benefits?.title, required: true },
    { path: "cta.headline", label: L("Headline CTA", "CTA headline"), value: content?.cta?.headline, required: true },
    { path: "cta.button_text", label: L("Teks tombol CTA", "CTA button text"), value: content?.cta?.button_text, required: true },
    { path: "cta.button_url", label: L("URL tombol CTA", "CTA button URL"), value: content?.cta?.button_url, required: true },
    { path: "contact.title", label: L("Judul kontak", "Contact title"), value: content?.contact?.title, required: true },
    { path: "contact.phone", label: L("Nomor WhatsApp", "WhatsApp number"), value: content?.contact?.phone },
    // address and email are optional — never flag them
    { path: "seo.title", label: "SEO title", value: content?.seo?.title },
    { path: "seo.description", label: "SEO description", value: content?.seo?.description },
  ];

  (content?.benefits?.items || []).forEach((item: any, idx: number) => {
    fields.push({ path: `benefits.items.${idx}.title`, label: `${L("Benefit", "Benefit")} #${idx + 1}`, value: item?.title, required: true });
    fields.push({ path: `benefits.items.${idx}.description`, label: L(`Deskripsi benefit #${idx + 1}`, `Benefit description #${idx + 1}`), value: item?.description, required: true });
  });
  (content?.faq?.items || []).forEach((item: any, idx: number) => {
    fields.push({ path: `faq.items.${idx}.question`, label: L(`Pertanyaan FAQ #${idx + 1}`, `FAQ question #${idx + 1}`), value: item?.question, required: true });
    fields.push({ path: `faq.items.${idx}.answer`, label: L(`Jawaban FAQ #${idx + 1}`, `FAQ answer #${idx + 1}`), value: item?.answer, required: true });
  });
  (content?.works?.items || []).forEach((item: any, idx: number) => {
    fields.push({ path: `works.items.${idx}.title`, label: L(`Proyek #${idx + 1}`, `Project #${idx + 1}`), value: item?.title, required: true });
    fields.push({ path: `works.items.${idx}.description`, label: L(`Deskripsi proyek #${idx + 1}`, `Project description #${idx + 1}`), value: item?.description });
    fields.push({ path: `works.items.${idx}.image_url`, label: L(`Gambar proyek #${idx + 1}`, `Project image #${idx + 1}`), value: item?.image_url });
  });
  return fields;
};

const isBadQualityField = (field: QualityField) => {
  if (!field.required && (!field.value || field.value === "")) return false;
  if (!field.required && typeof field.value !== "string") return false;
  const parts = field.path.split(".");
  return isPlaceholderValue(field.value, parts[parts.length - 1]);
};

export const collectQualityIssues = (content: any, locale?: string) => {
  const fields = buildQualityFields(content, locale);
  const issues = fields.filter(isBadQualityField);
  const score = fields.length ? Math.max(0, Math.round(((fields.length - issues.length) / fields.length) * 100)) : 100;
  return { score, issues };
};

/** Returns issues that belong to a specific section (e.g. "hero", "about"). */
export const getSectionQualityIssues = (content: any, section: string, locale?: string) =>
  collectQualityIssues(content, locale).issues.filter((issue) => issue.path.startsWith(section + "."));

/** Returns quality score (0-100) for a specific section only. */
export const getSectionScore = (content: any, section: string): number => {
  const fields = buildQualityFields(content).filter((f) => f.path.startsWith(section + "."));
  if (!fields.length) return 100;
  const bad = fields.filter(isBadQualityField).length;
  return Math.max(0, Math.round(((fields.length - bad) / fields.length) * 100));
};

export const summarizeDiff = (before: any, after: any) => {
  const rows: Array<{ label: string; before: string; after: string }> = [];
  const isPrimitive = (v: any) => v == null || ["string", "number", "boolean"].includes(typeof v);
  const walk = (oldVal: any, newVal: any, path: string[] = []) => {
    if (rows.length >= 8) return;
    if (isPrimitive(oldVal) && isPrimitive(newVal)) {
      const beforeStr = String(oldVal ?? "");
      const afterStr = String(newVal ?? "");
      if (beforeStr !== afterStr) rows.push({ label: path.join(" > "), before: beforeStr, after: afterStr });
      return;
    }
    if (Array.isArray(oldVal) || Array.isArray(newVal)) {
      const max = Math.max(oldVal?.length || 0, newVal?.length || 0);
      for (let i = 0; i < max; i += 1) walk(oldVal?.[i], newVal?.[i], [...path, `#${i + 1}`]);
      return;
    }
    if (oldVal && newVal && typeof oldVal === "object" && typeof newVal === "object") {
      const keys = Array.from(new Set([...Object.keys(oldVal), ...Object.keys(newVal)]));
      keys.forEach((key) => walk(oldVal[key], newVal[key], [...path, key]));
    }
  };
  walk(before, after);
  return rows;
};

export const deepEqual = (a: any, b: any): boolean => {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !deepEqual(a[key], b[key])) return false;
  }
  return true;
};

export const isDesignTokenEqual = (a: any, b: any) => {
  if (!a || !b) return false;
  return deepEqual(a, b);
};

/**
 * Returns section keys that should be automatically hidden on first editor
 * load because their content arrays are empty (no items / no categories).
 *
 * Only adds keys that are not already present in existingHidden so we don't
 * overwrite deliberate user choices. The user can reveal any hidden section
 * by clicking the eye icon in the section sidebar.
 *
 * NOTE: We intentionally do NOT auto-hide based on section_order alone.
 * If a user explicitly reveals a section and adds content, it must survive
 * reloads even if the AI's section_order doesn't list it.
 * The section_order is already enforced by:
 *   - Template sectionOrder computation (starts from AI's recommendation)
 *   - filterEmptySections() which hides empty sections on the live site
 */
export const getAutoHiddenSections = (
  content: any,
  existingHidden: string[] = [],
): string[] =>
  AUTO_HIDEABLE_SECTIONS.filter((key) => !existingHidden.includes(key) && isSectionEmpty(content, key));

