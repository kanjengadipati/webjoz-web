import type { DesignToken, ItemVariantGroup } from "./types";

function resolveCssColor(color: string): string {
  const c = (color || "").trim();
  const m = c.match(/^var\(\s*(--[^,)]+)(?:\s*,\s*([^)]+))?\)$/i);
  if (m) {
    if (typeof window !== "undefined") {
      const resolved = window
        .getComputedStyle(document.documentElement)
        .getPropertyValue(m[1].trim());
      const val = (resolved || m[2] || "").trim();
      if (val) return val;
      return c;
    }
    return m[2] ? m[2].trim() : c;
  }
  return c;
}

// ── WCAG contrast-safe muted color ───────────────────────────────────────────
// --dt-text-muted lama dihitung via color-mix persentase TETAP (text 55–60%
// ke arah bg). Itu tidak memvalidasi kontras: campuran yang tadinya lolos
// (mis. 21:1) bisa jatuh di bawah 4.5:1 setelah didilusi. Backend hanya
// menjamin --dt-text terhadap --dt-bg/--dt-surface MURNI, bukan varian
// turunannya. Jadi cari persentase blend TERBESAR (paling mendekati preferensi
// desain) yang tetap ≥4.5:1 terhadap KEDUA latar (bg dan surface), karena
// --dt-text-muted dipakai di dua konteks (langsung di atas page, dan di dalam
// kartu surface). 

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const c = resolveCssColor(hex).replace("#", "").trim();
  if (c.length === 3 && /^[0-9a-f]{3}$/i.test(c)) {
    return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  }
  if (c.length >= 6 && /^[0-9a-f]{6}/i.test(c)) {
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }
  return null; // bukan hex (mis. var() belum ter-resolve saat SSR / color-mix) — jangan blokir
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const srgb = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hexA: string, hexB: string): number {
  const a = hexToRgbTuple(hexA);
  const b = hexToRgbTuple(hexB);
  if (!a || !b) return 21; // tidak bisa di-resolve — anggap aman
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

function mixHex(hexA: string, hexB: string, pctA: number): string {
  const a = hexToRgbTuple(hexA);
  const b = hexToRgbTuple(hexB);
  if (!a || !b) return hexA;
  const mix = a.map((v, i) => Math.round(v * pctA + b[i] * (1 - pctA)));
  return `#${mix.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

// resolveSafeMutedColor: mulai dari persentase preferensi desain (dark 60% /
// light 55% text — konsisten dengan intent lama), lalu naik bertahap sampai
// kontras 4.5:1 terhadap bg DAN surface terpenuhi. Return pure text kalau
// tidak ada yang lolos (text sudah pasti paling kontras & divalidasi backend).
function resolveSafeMutedColor(text: string, bg: string, surface: string, preferredPct: number): string {
  for (let pct = preferredPct; pct <= 0.95; pct += 0.05) {
    const candidate = mixHex(text, bg, pct);
    if (contrastRatio(candidate, bg) >= 4.5 && contrastRatio(candidate, surface) >= 4.5) {
      return candidate;
    }
  }
  return text;
}

// ensureMinContrast: geser warna brand ke arah `target` (putih/hitam) sampai
// kontras terhadap latar >= min. Dipakai HANYA untuk state turunan (inversi
// terang↔gelap) yang tidak pernah divalidasi backend. Warna non-hex dibiarkan.
function ensureMinContrast(color: string, bgHex: string, min: number, target: "#ffffff" | "#000000"): string {
  if (!hexToRgbTuple(color) || !hexToRgbTuple(bgHex)) return color;
  if (contrastRatio(color, bgHex) >= min) return color;
  for (let keep = 0.9; keep >= 0; keep -= 0.1) {
    const candidate = mixHex(color, target, keep);
    if (contrastRatio(candidate, bgHex) >= min) return candidate;
  }
  return target;
}

export function isColorDark(color: string): boolean {
  const c = resolveCssColor(color);

  // hex 3: #rgb
  const hex3 = c.match(/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (hex3) {
    const r = parseInt(hex3[1] + hex3[1], 16);
    const g = parseInt(hex3[2] + hex3[2], 16);
    const b = parseInt(hex3[3] + hex3[3], 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 128;
  }

  // hex 6: #rrggbb  or  hex 8: #rrggbbaa (ignore alpha)
  const hex6 = c.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
  if (hex6) {
    const r = parseInt(hex6[1], 16);
    const g = parseInt(hex6[2], 16);
    const b = parseInt(hex6[3], 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 128;
  }

  // rgb / rgba: rgb(r, g, b)
  const rgb = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    const r = parseInt(rgb[1]);
    const g = parseInt(rgb[2]);
    const b = parseInt(rgb[3]);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 128;
  }

  // hsl / hsla: hsl(h, s%, l%)  — use lightness < 40% as dark heuristic
  const hsl = c.match(/^hsla?\(\s*[\d.]+\s*,\s*[\d.]+%?\s*,\s*([\d.]+)%/i);
  if (hsl) {
    return parseFloat(hsl[1]) < 40;
  }

  // oklch(L C H) — L ranges 0–1; < 0.4 is dark
  const oklch = c.match(/^oklch\(\s*([\d.]+)/i);
  if (oklch) {
    return parseFloat(oklch[1]) < 0.4;
  }

  // Unknown format → assume light (non-dark) to keep white text readable
  return false;
}

/** Pick a readable avatar-initial color for a given background color. */
export function avatarTextColor(background: string): string {
  return isColorDark(background) ? "#ffffff" : "#111827";
}

/** Compute readable foreground text color for primary background (handles bright/dark contrast). */
export function computePrimaryFg(primaryColor?: string): string {
  if (!primaryColor) return "#ffffff";
  return isColorDark(primaryColor) ? "#ffffff" : "#1e293b";
}

const heroSizeMap: Record<string, string> = {
  "sm": "2.25rem",
  "md": "2.5rem",
  "lg": "2.75rem",
  "xl": "3rem",
  "2xl": "3.25rem",
  "3xl": "3.5rem",
  "4xl": "3.75rem",
  "5xl": "4.25rem",
  "6xl": "4.75rem",
  "7xl": "5.25rem",
  "8xl": "6rem",
  "9xl": "7rem",
};

/**
 * Tema EFEKTIF situs hasil generate ("light" | "dark"), identik dengan yang
 * dirender buildCssVars: theme_mode eksplisit menang; kalau kosong, ikut
 * luminance palette.background. Dipakai untuk atribut `data-site-theme` di
 * root template (varian Tailwind `sdark:`), tombol toggle, wireframe, dsb.
 * JANGAN pakai class `.dark` platform untuk menentukan tema situs.
 */
export function resolveSiteTheme(dt: DesignToken | null | undefined): "light" | "dark" {
  const mode = dt?.theme_mode;
  if (mode === "dark" || mode === "light") return mode;
  return isColorDark(dt?.palette?.background ?? "#F8F9FF") ? "dark" : "light";
}

export function resolveHeroFontSize(size?: string | null): string {
  if (!size) return "3.75rem";
  const trimmed = size.trim().toLowerCase();
  if (heroSizeMap[trimmed]) return heroSizeMap[trimmed];
  if (/^[0-9.]+$/.test(trimmed)) {
    return `${trimmed}rem`;
  }
  if (/^[0-9.]+(rem|px|em|vw|cqw|%)$/.test(trimmed)) {
    return trimmed;
  }
  return "3.75rem";
}

export function buildCssVars(dt: DesignToken | null | undefined): Record<string, string> {
  const p = dt?.palette;
  const ty = dt?.typography;
  const la = dt?.layout;

  const spacingMap: Record<string, string> = {
    compact: "4rem",
    normal: "5rem",
    relaxed: "7rem",
  };
  const radiusMap: Record<string, string> = {
    sharp: "0px",
    soft: "8px",
    rounded: "20px",
  };

  const rawBg = p?.background ?? "#F8F9FF";
  const rawText = p?.text ?? "#1e293b";
  const isRawBgDark = isColorDark(rawBg);
  const themeMode = dt?.theme_mode; // undefined = auto-detect, 'light'/'dark' = forced

  // Surface bawaan palette (dipakai jalur auto-detect DAN jalur "sudah gelap"
  // saat theme_mode=dark) supaya toggle terang→gelap kembali persis ke tampilan awal.
  const paletteSurface = (bgColor: string): string => {
    const bgIsDark = isColorDark(bgColor);
    const raw = p?.surface ?? (bgIsDark ? "#1F2937" : "#FFFFFF");
    if (raw.toLowerCase() === bgColor.toLowerCase()) {
      return bgIsDark
        ? "color-mix(in srgb, var(--dt-bg) 92%, white)"
        : "color-mix(in srgb, var(--dt-bg) 96%, black)";
    }
    return raw;
  };

  // Normalise: light mode → light bg/dark text, dark mode → dark bg/light text
  let bg: string;
  let text: string;
  let surfaceVal: string;
  let primaryColor: string;
  let accentColor: string;
  // Warna brand turunan (hasil inversi) tidak pernah divalidasi backend:
  //  - "lighten": dark mode dari palet terang / dark_palette (perilaku lama)
  //  - "darken" : light mode dari palet yang aslinya gelap (inversi)
  let adapt: "lighten" | "darken" | null = null;

  if (themeMode === 'dark') {
    // Prefer a dedicated dark_palette when the AI provided one.
    const dp = dt?.dark_palette;
    if (dp?.background && dp?.text) {
      // Dark palette explicitly designed for dark mode — use as-is.
      bg         = dp.background;
      text       = dp.text;
      surfaceVal = dp.surface ?? "color-mix(in srgb, var(--dt-bg) 92%, white)";
      primaryColor = dp.primary ?? p?.primary ?? "#4F46E5";
      accentColor  = dp.accent  ?? p?.accent  ?? "#7C3AED";
      adapt = "lighten";
    } else if (isRawBgDark) {
      // Palet sudah gelap: render seperti auto-detect (surface palet, tanpa
      // lighten) agar light → dark kembali ke tampilan awal situs.
      bg = rawBg;
      text = rawText;
      surfaceVal = paletteSurface(bg);
      primaryColor = p?.primary ?? "#4F46E5";
      accentColor  = p?.accent  ?? "#7C3AED";
    } else {
      // Fall back to swapping light palette colors.
      bg = rawText;
      text = rawBg;
      surfaceVal = "color-mix(in srgb, var(--dt-bg) 92%, white)";
      primaryColor = p?.primary ?? "#4F46E5";
      accentColor  = p?.accent  ?? "#7C3AED";
      adapt = "lighten";
    }
  } else if (themeMode === 'light') {
    bg = isRawBgDark ? rawText : rawBg;
    text = isRawBgDark ? rawBg : rawText;
    surfaceVal = "color-mix(in srgb, var(--dt-bg) 96%, black)";
    primaryColor = p?.primary ?? "#4F46E5";
    accentColor  = p?.accent  ?? "#7C3AED";
    if (isRawBgDark) adapt = "darken";
  } else {
    // Auto-detect — original behaviour
    bg = rawBg;
    text = rawText;
    surfaceVal = paletteSurface(bg);
    primaryColor = p?.primary ?? "#4F46E5";
    accentColor  = p?.accent  ?? "#7C3AED";
  }

  const isDarkBg = isColorDark(bg);
  const borderVal = isDarkBg
    ? "color-mix(in srgb, var(--dt-bg) 85%, white)"
    : "color-mix(in srgb, var(--dt-bg) 88%, black)";

  const isPrimaryDark = isColorDark(primaryColor);
  const isAccentDark = isColorDark(accentColor);

  // Dark mode: terangkan primary/accent yang terlalu gelap untuk latar gelap.
  // Light-from-dark: gelapkan primary/accent yang terlalu terang untuk latar terang.
  // Keduanya lalu dijaga ≥3:1 (WCAG non-text) terhadap latar efektif.
  const adaptBrand = (hex: string, wasDark: boolean): string => {
    if (adapt === "lighten") {
      const lifted = wasDark ? mixHex(hex, "#ffffff", 0.7) : hex;
      return ensureMinContrast(lifted, bg, 3, "#ffffff");
    }
    if (adapt === "darken") return ensureMinContrast(hex, bg, 3, "#000000");
    return hex;
  };

  const effPrimary = adaptBrand(primaryColor, isPrimaryDark);
  const effAccent = adaptBrand(accentColor, isAccentDark);

  // Kalau warna primary berubah karena adaptasi, foreground dipilih dari
  // kontras sebenarnya terhadap warna efektif (bukan tebakan dari warna asli).
  const primaryAdapted = effPrimary.toLowerCase() !== primaryColor.toLowerCase();
  const fgOn = (hex: string) =>
    contrastRatio("#ffffff", hex) >= contrastRatio("#1e293b", hex) ? "#ffffff" : "#1e293b";
  const primaryFg = primaryAdapted ? fgOn(effPrimary) : (isPrimaryDark ? "#ffffff" : "#1e293b");
  const ctaText = primaryFg;
  const ctaBtnBg = "#ffffff";
  const ctaBtnText = isPrimaryDark ? primaryColor : "#1e293b";

  if (typeof document !== "undefined") {
    loadGoogleFont(ty?.heading_font, ty?.body_font, ty?.heading_font_url, ty?.body_font_url);
  }

  return {
    "--dt-primary": effPrimary,
    "--dt-primary-foreground": primaryFg,
    "--dt-cta-text": ctaText,
    "--dt-cta-btn-bg": ctaBtnBg,
    "--dt-cta-btn-text": ctaBtnText,
    "--dt-accent": effAccent,
    "--dt-bg": bg,
    "--dt-surface": surfaceVal,
    "--dt-border": borderVal,
    "--dt-text": text,
    // Muted harus GARANSI kontras ≥4.5:1 terhadap --dt-bg maupun --dt-surface
    // (dipakai di dua konteks). Cari blend terbesar yang aman; kalau warna
    // dasar tidak sampai 4.5:1, kembalikan --dt-text murni (paling kontras).
    "--dt-text-muted": resolveSafeMutedColor(text, bg, surfaceVal, isDarkBg ? 0.6 : 0.55),
    "--dt-heading-font": `'${ty?.heading_font ?? "Inter"}', sans-serif`,
    "--dt-body-font": `'${ty?.body_font ?? "Inter"}', sans-serif`,
    "--dt-heading-weight": ty?.heading_weight ?? "700",
    "--dt-hero-size": resolveHeroFontSize(ty?.heading_size_hero),
    "--dt-heading-style": ty?.heading_style ?? "normal",
    "--dt-heading-transform": ty?.heading_transform ?? "none",
    "--dt-heading-tracking": ty?.heading_tracking ?? "normal",
    "--dt-spacing": spacingMap[la?.section_spacing ?? "normal"] ?? "5rem",
    "--dt-radius": radiusMap[la?.corner_radius ?? "soft"] ?? "8px",
    "--dt-radius-lg": la?.corner_radius === "sharp" ? "0px" : la?.corner_radius === "rounded" ? "32px" : "16px",
    // Soft tints / hover shade — for fixed (non-Dynamic) templates that want to
    // recolor light backgrounds, badges, and hover states using the AI palette
    // without fighting contrast. Mixed toward --dt-bg so they always sit
    // naturally on the page regardless of light/dark palette.
    "--dt-primary-soft": "color-mix(in srgb, var(--dt-primary) 10%, var(--dt-bg))",
    "--dt-primary-soft-strong": "color-mix(in srgb, var(--dt-primary) 20%, var(--dt-bg))",
    "--dt-primary-hover": isPrimaryDark
      ? "color-mix(in srgb, var(--dt-primary) 85%, white)"
      : "color-mix(in srgb, var(--dt-primary) 85%, black)",
    "--dt-accent-soft": "color-mix(in srgb, var(--dt-accent) 10%, var(--dt-bg))",
  };
}

/**
 * Computes the cheapest possible total price for an item that has variant
 * groups, given its base price amount. Returns null when the item has no
 * priced variants (so callers can keep showing the plain base price).
 *
 * "Cheapest" = base + the smallest price_delta in each group, respecting the
 * group's minimum selection count (single groups force one option; multiple
 * groups only add a delta when they are required/min > 0).
 */
export function minVariantPriceAmount(
  baseAmount: number | null | undefined,
  groups?: ItemVariantGroup[] | null,
): number | null {
  const relevant = (groups || []).filter((g) => g && Array.isArray(g.options) && g.options.length > 0);
  if (relevant.length === 0) return null;

  const base = typeof baseAmount === "number" && baseAmount > 0 ? baseAmount : 0;
  let total = base;
  let hasPricedDelta = false;

  for (const g of relevant) {
    const availableOptions = g.options.filter((o) => o.is_available !== false);
    if (availableOptions.length === 0) continue;

    const minSelect =
      g.type === "single"
        ? (g.required === true ? 1 : 0)
        : Math.max(0, Math.min(g.min ?? (g.required ? 1 : 0), g.max ?? availableOptions.length, availableOptions.length));
    const deltas = availableOptions.map((o) => o.price_delta ?? 0).sort((a, b) => a - b);
    let delta = 0;
    for (let i = 0; i < minSelect && i < deltas.length; i++) delta += deltas[i];
    if (delta !== 0) hasPricedDelta = true;
    total += delta;
  }

  if (!hasPricedDelta && total <= base) return null;
  return total;
}

export const headingVars: Record<string, string> = {
  fontFamily: "var(--dt-heading-font)",
  fontStyle: "var(--dt-heading-style)",
  textTransform: "var(--dt-heading-transform)",
  letterSpacing: "var(--dt-heading-tracking)",
};

export const sectionTitleStyle: Record<string, string> = {
  ...headingVars,
  fontWeight: "var(--dt-heading-weight)",
  fontFamily: "var(--dt-heading-font)",
};

/** Sanitize a CSS font-family name: strip dangerous chars, limit length. */
export function safeFamily(name: string): string {
  return name.replace(/[^\p{L}\p{N}\s\-_.]/gu, "").trim().slice(0, 60);
}

/** Validate and sanitize a font URL. Returns null if unsafe. */
export function safeFontUrl(url: string): string | null {
  if (url.startsWith("data:")) {
    return /^data:font\/(woff2|woff|ttf|otf);base64,[A-Za-z0-9+/=]+$/.test(url) ? url : null;
  }
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    return u.href.replace(/['"()\\]/g, (c) => "%" + c.charCodeAt(0).toString(16));
  } catch {
    return null;
  }
}

/** Returns a fingerprint of a URL for cache-busting dedup. */
export function fontFingerprint(s: string): string {
  return `${s.length}:${s.slice(-32)}`;
}

/** Returns true if the font is actually loaded in the browser (times out after timeoutMs). */
export async function verifyFontLoaded(family: string, timeoutMs = 4000): Promise<boolean> {
  if (typeof document === "undefined" || !("fonts" in document)) return true;
  const spec = `16px "${family.replace(/["\\]/g, "")}"`;
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), timeoutMs));
  const load = document.fonts
    .load(spec)
    .then((faces) => faces.length > 0 && document.fonts.check(spec))
    .catch(() => false);
  return Promise.race([load, timeout]);
}

/** Parse Google Fonts URL to extract the font family name. */
export function parseGoogleFontsUrl(href: string): { family: string } | null {
  try {
    const u = new URL(href);
    if (u.hostname !== "fonts.googleapis.com") return null;
    const first = u.searchParams.getAll("family")[0];
    if (!first) return null;
    return { family: first.split(":")[0].replace(/\+/g, " ").trim() };
  } catch {
    return null;
  }
}

export function loadCustomFont(fontFamily: string, fontUrl: string, targetDoc?: Document) {
  const doc = targetDoc || (typeof document !== "undefined" ? document : undefined);
  if (!doc || !fontFamily || !fontUrl) return;

  const family = safeFamily(fontFamily);
  if (!family) return;

  const safeId = `dt-custom-font-${family.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
  const existing = doc.getElementById(safeId);
  const fp = fontFingerprint(fontUrl);
  if (existing) {
    if (existing.getAttribute("data-src") === fp) return;
    existing.remove();
  }

  // 1. Link stylesheet (hanya Google Fonts yang diizinkan sesuai CSP)
  if (Boolean(parseGoogleFontsUrl(fontUrl))) {
    const link = doc.createElement("link");
    link.id = safeId;
    link.rel = "stylesheet";
    link.href = fontUrl;
    link.setAttribute("data-src", fp);
    doc.head.appendChild(link);
    return;
  }

  const url = safeFontUrl(fontUrl);
  if (!url) return;

  // 2. Binary font (.woff2, .woff, .ttf, .otf, atau data URI)
  const style = doc.createElement("style");
  style.id = safeId;
  style.setAttribute("data-src", fp);
  let format = "";
  if (url.includes(".woff2") || url.startsWith("data:font/woff2") || url.startsWith("data:application/font-woff2")) {
    format = "woff2";
  } else if (url.includes(".woff") || url.startsWith("data:font/woff")) {
    format = "woff";
  } else if (url.includes(".ttf") || url.startsWith("data:font/ttf") || url.startsWith("data:font/truetype")) {
    format = "truetype";
  } else if (url.includes(".otf") || url.startsWith("data:font/otf") || url.startsWith("data:font/opentype")) {
    format = "opentype";
  }
  const formatClause = format ? ` format('${format}')` : "";
  style.textContent = `
    @font-face {
      font-family: '${family}';
      src: url('${url}')${formatClause};
      font-display: swap;
      font-weight: 100 900;
    }
  `;
  doc.head.appendChild(style);
}

export function loadGoogleFont(
  headingFont?: string,
  bodyFont?: string,
  headingFontUrl?: string,
  bodyFontUrl?: string,
  targetDoc?: Document
) {
  const doc = targetDoc || (typeof document !== "undefined" ? document : undefined);
  if (!doc) return;

  // Muat custom font URL terlebih dahulu jika tersedia
  if (headingFont && headingFontUrl) {
    loadCustomFont(headingFont, headingFontUrl, doc);
  }
  if (bodyFont && bodyFontUrl) {
    loadCustomFont(bodyFont, bodyFontUrl, doc);
  }

  // Muat dari Google Fonts hanya jika font tersebut tidak memiliki custom URL
  const googleFonts = [
    !headingFontUrl ? headingFont : undefined,
    !bodyFontUrl ? bodyFont : undefined,
  ].filter(Boolean);

  if (!googleFonts.length) return;
  const famStr = googleFonts.map((f) => f!.replace(/ /g, "+")).join("&family=");
  const id = `dt-font-${famStr}`;
  if (doc.getElementById(id)) return;
  const link = doc.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${famStr}:wght@400;500;600;700;800&display=swap`;
  doc.head.appendChild(link);
}

export function getSectionVariant(dt: any, secKey: string): string | undefined {
  if (secKey === "hero") {
    return (dt?.layout?.section_variants?.hero as string | undefined) || dt?.layout?.hero_style || "centered";
  }
  return (dt?.layout?.section_variants as any)?.[secKey];
}

export function filterEmptySections(sectionOrder: string[], content: any, isEditorMode?: boolean): string[] {
  if (!content) return sectionOrder;
  return sectionOrder.filter((key) => {
    if (key === "faq") return (content.faq?.items?.length ?? 0) > 0;
    if (key === "testimonials") {
      if ((content.testimonials?.items?.length ?? 0) === 0) return false;
      // Example testimonials stay visible in the editor (badged), only hidden publicly.
      if (content.testimonials?._is_example === true && !isEditorMode) return false;
      return true;
    }
    if (key === "gallery") return (content.gallery?.items?.length ?? 0) > 0;
    if (key === "works") {
      if ((content.works?.items?.length ?? 0) === 0) return false;
      // WorksSection merender null untuk contoh di publik; menu dan CTA harus ikut.
      return !(content.works?._is_example === true && !isEditorMode);
    }
    if (key === "menu") return (content.menu?.categories?.length ?? 0) > 0;
    if (key === "catalog") return (content.catalog?.categories?.length ?? 0) > 0;
    if (key === "stats") {
      if ((content.stats?.items?.length ?? 0) === 0) return false;
      return !(content.stats?._is_example === true && !isEditorMode);
    }
    if (key === "partners") {
      if ((content.partners?.items?.length ?? 0) === 0) return false;
      return !(content.partners?._is_example === true && !isEditorMode);
    }
    if (key === "pricing") {
      if ((content.pricing?.plans?.length ?? 0) === 0) return false;
      return !(content.pricing?._is_example === true && !isEditorMode);
    }
    if (key === "skills") {
      if ((content.skills?.categories?.length ?? 0) === 0 && (content.skills?.groups?.length ?? 0) === 0) return false;
      // Sama seperti works: contoh tidak tampil di publik, jadi menunya juga tidak.
      return !(content.skills?._is_example === true && !isEditorMode);
    }
    if (key === "blog") return (content.blog?.posts?.length ?? 0) > 0;
    return true;
  });
}


/**
 * Publik saja: tombol "#works" diarahkan ke kontak bila section Portofolio tidak
 * tampil, supaya tidak ada tombol yang tidak menuju ke mana pun.
 */
export function retargetWorksLinks<T extends Record<string, any>>(data: T, language?: string): T {
  const contact = language === "en" ? "Get in touch" : "Hubungi";
  const out: Record<string, any> = { ...data };
  for (const [url, label] of [["cta_url", "cta_text"], ["button_url", "button_text"]] as const) {
    if (out[url] === "#works") {
      out[url] = "#contact";
      out[label] = contact;
    }
  }
  if (out.cta_secondary_url === "#works") {
    out.cta_secondary_url = "";
    out.cta_secondary_text = "";
  }
  return out as T;
}

/** Urutan section tanpa yang disembunyikan (design_token.layout.hidden_sections). Dipakai untuk menu nav header. */
export function withoutHidden(
  order: string[],
  dt: { layout?: { hidden_sections?: string[] } } | null | undefined,
): string[] {
  const hidden = dt?.layout?.hidden_sections ?? [];
  return order.filter((k) => !hidden.includes(k));
}
