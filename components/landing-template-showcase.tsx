"use client";

import React, { useRef, useEffect, useState } from "react";
import { TEMPLATE_REGISTRY } from "@/lib/template-registry";
import { TEMPLATE_DEFAULT_DESIGN_TOKENS } from "@/lib/template-defaults";
import { SHOWCASE_ITEMS, TEMPLATE_PREFILL_MAP, sampleIndicesForBusinessType } from "@/lib/landing-showcase-data";
import { fetchDesignTokenLibrary, type DesignTokenLibraryItem } from "@/lib/design-token-library";
import { scoreDesignToken } from "@/lib/design-token-score";
import { useI18n } from "@/lib/i18n/context";
import type { DesignToken } from "@/lib/template-registry";

const DYNAMIC_SHOWCASE_TOKEN: DesignToken = {
  palette: {
    primary: "#7C3AED",
    accent: "#A78BFA",
    background: "#0F0A1E",
    surface: "#1A1330",
    text: "#F5F3FF",
  },
  typography: {
    heading_font: "Inter",
    body_font: "Inter",
    heading_weight: "700",
    heading_size_hero: "3rem",
  },
  layout: {
    hero_style: "centered",
    corner_radius: "soft",
    section_spacing: "normal",
    section_order: ["hero", "benefits", "about", "testimonials", "cta", "faq", "contact"],
  },
  mood: "professional",
};

export function getDesignToken(templateId: string): DesignToken {
  if (templateId === "TEMPLATE_DYNAMIC") return DYNAMIC_SHOWCASE_TOKEN;
  return (TEMPLATE_DEFAULT_DESIGN_TOKENS[templateId] || TEMPLATE_DEFAULT_DESIGN_TOKENS.TEMPLATE_DYNAMIC)!;
}

export function TemplatePreview({
  templateId,
  content,
  designToken,
  scaleBase = 1280,
  scrollable = false,
}: {
  templateId: string;
  content: any;
  designToken: DesignToken;
  scaleBase?: number;
  scrollable?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.2);
  const [innerHeight, setInnerHeight] = useState(0);
  // isReady: true setelah ResizeObserver pertama kali mengukur tinggi konten
  // (artinya TemplateComponent sudah selesai layout di DOM)
  const [isReady, setIsReady] = useState(false);
  const TemplateComponent = TEMPLATE_REGISTRY.find((t) => t.id === templateId)?.component;

  useEffect(() => {
    // Reset skeleton setiap kali templateId / content berubah
    setIsReady(false);
    const el = containerRef.current;
    if (!el || !TemplateComponent) return;
    const update = () => {
      const s = el.offsetWidth / scaleBase;
      if (s > 0) setScale(s);
      if (innerRef.current) {
        const h = innerRef.current.offsetHeight;
        if (scrollable) setInnerHeight(h);
        // Anggap "ready" begitu konten punya tinggi yang masuk akal (> 100px)
        if (h > 100) setIsReady(true);
      }
    };
    const obs = new ResizeObserver(update);
    obs.observe(el);
    if (innerRef.current) obs.observe(innerRef.current);
    update();
    return () => obs.disconnect();
  }, [TemplateComponent, scaleBase, scrollable]);

  if (!TemplateComponent) return null;

  return (
    <div
      ref={containerRef}
      className={`relative w-full bg-white ${scrollable ? "overflow-visible" : "h-full overflow-hidden"}`}
      style={
        scrollable
          ? {
              height: isReady ? Math.round(innerHeight * scale) : undefined,
              minHeight: !isReady ? 420 : undefined,
            }
          : undefined
      }
    >
      {/* Skeleton shimmer — muncul saat template belum selesai di-layout */}
      {!isReady && (
        <div className="absolute inset-0 z-10 bg-white overflow-hidden">
          {/* Navbar skeleton */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="h-5 w-24 rounded bg-gray-200 animate-pulse" />
            <div className="flex gap-3">
              <div className="h-3 w-12 rounded bg-gray-100 animate-pulse" />
              <div className="h-3 w-12 rounded bg-gray-100 animate-pulse" />
              <div className="h-3 w-12 rounded bg-gray-100 animate-pulse" />
            </div>
            <div className="h-7 w-20 rounded-full bg-gray-200 animate-pulse" />
          </div>
          {/* Hero skeleton */}
          <div className="flex flex-col items-center gap-4 px-6 pt-10 pb-6">
            <div className="h-3 w-20 rounded-full bg-gray-200 animate-pulse" />
            <div className="h-8 w-3/4 rounded bg-gray-200 animate-pulse" />
            <div className="h-8 w-1/2 rounded bg-gray-200 animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-1/2 rounded bg-gray-100 animate-pulse" />
            <div className="flex gap-3 mt-2">
              <div className="h-9 w-28 rounded-full bg-gray-300 animate-pulse" />
              <div className="h-9 w-24 rounded-full bg-gray-100 animate-pulse" />
            </div>
          </div>
          {/* Image placeholder */}
          <div className="mx-6 h-40 rounded-xl bg-gray-100 animate-pulse" />
          {/* Cards row skeleton */}
          <div className="flex gap-3 mx-6 mt-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex-1 h-24 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        </div>
      )}

      <div
        ref={innerRef}
        style={{
          width: scaleBase,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
          pointerEvents: "none",
          userSelect: "none",
          // Sembunyikan konten mentah sampai sudah ter-scale dengan benar
          opacity: isReady ? 1 : 0,
          transition: "opacity 0.25s ease",
        }}
      >
        <TemplateComponent content={content} design_token={designToken} isEditorMode={false} />
      </div>
    </div>
  );
}

/* ── Gallery item ───────────────────────────────────────────────────────── */
type ShowcaseItem = (typeof SHOWCASE_ITEMS)[number];
type GalleryItem = DesignTokenLibraryItem & { sample: ShowcaseItem };

// Max jumlah token library yang boleh memakai warna primer yang sama dalam
// satu galeri. Library sering berisi banyak token berpalet mirip (e.g. hasil
// bulk critique), jadi di-dedupe per klaster warna supaya kartu tidak tampak
// identik; sisa slot diisi default statis per-template yang memang variatif.
const SHOWCASE_MAX_PER_COLOR = 2;

function byAesthetic(a: DesignTokenLibraryItem, b: DesignTokenLibraryItem) {
  return (
    (b.aesthetic_score ?? -1) - (a.aesthetic_score ?? -1) ||
    (b.score ?? 0) - (a.score ?? 0)
  );
}

// Pilih pool token dari library yang warnanya beragam: klaster berdasarkan
// warna primer, ambil paling banyak `maxPerCluster` dari tiap klaster, dan
// round-robin antar klaster supaya kartu paling depan juga beragam.
function pickDiverseLibraryTokens(
  tokens: DesignTokenLibraryItem[],
  maxPerCluster = SHOWCASE_MAX_PER_COLOR
): DesignTokenLibraryItem[] {
  const ordered = [...tokens].sort(byAesthetic);
  const clusters = new Map<string, DesignTokenLibraryItem[]>();
  for (const t of ordered) {
    const color = (t.design_token?.palette?.primary || "none").toLowerCase();
    const arr = clusters.get(color) ?? [];
    arr.push(t);
    clusters.set(color, arr);
  }
  const pool: DesignTokenLibraryItem[] = [];
  for (let round = 0; round < maxPerCluster; round++) {
    for (const arr of clusters.values()) {
      const t = arr[round];
      if (t) pool.push(t);
    }
  }
  return pool;
}

// Kurasi statis: tampilkan semua SHOWCARE_ITEMS, warnai dengan token dari
// library yang sudah di-sebar warnanya. Tiap token dipasangkan ke contoh
// website yang bisnisnya paling cocok (via sampleIndicesForBusinessType) supaya
// warna tidak menempel ke template yang salah. Sisa contoh memakai token default
// per-template yang bervariasi.
function buildCuratedGalleryItems(tokens: DesignTokenLibraryItem[]): GalleryItem[] {
  const pool = pickDiverseLibraryTokens(tokens);
  const used = new Set<number>();
  const items: GalleryItem[] = [];

  function itemFor(s: ShowcaseItem, token?: DesignTokenLibraryItem): GalleryItem {
    const preferred = TEMPLATE_PREFILL_MAP[s.templateId]?.businessSubType || s.businessType;
    const dt = token?.design_token || getDesignToken(s.templateId);
    return {
      id: items.length + 1,
      source_template_id: s.templateId,
      business_type: preferred,
      mood: dt.mood ?? "",
      design_token: dt,
      score: scoreDesignToken(dt).total,
      aesthetic_score: token?.aesthetic_score ?? null,
      created_at: token?.created_at ?? "",
      sample: s,
    };
  }

  // 1) Pasangkan setiap token ke contoh bisnis paling cocok (prioritas 1: rules,
  //    sisa token yang tidak ada rules match di-skip — warnanya tetap tersedia
  //    sebagai default per contoh). Greedy menghindari contoh ganda.
  for (const token of pool) {
    const candidates = sampleIndicesForBusinessType(token.business_type);
    const match = candidates.find((j) => !used.has(j));
    if (match === undefined) continue;
    used.add(match);
    items.push(itemFor(SHOWCASE_ITEMS[match], token));
  }

  // 2) Sisa contoh yang belum terpasangi token memakai token default statis
  //    per-template (tetap bervariasi karena setiap template punya palet beda).
  for (let i = 0; i < SHOWCASE_ITEMS.length; i++) {
    if (used.has(i)) continue;
    items.push(itemFor(SHOWCASE_ITEMS[i]));
  }

  // Urutan kurasi disengaja: Premium & Eksklusif (elegant) dan Bold & Tegas (bold)
  // ditaruh di paling depan karena tampilannya paling menarik, lalu sisa template
  // lain, dan Minimalis & Editorial selalu paling belakang (polos, kurang nendang
  // untuk jadi kesan pertama).
  function frontPriority(item: GalleryItem): number {
    return item.sample.templateId === "TEMPLATE_ELEGANT" || item.sample.templateId === "TEMPLATE_BOLD"
      ? 0
      : item.sample.templateId === "TEMPLATE_MINIMALIST"
        ? 2
        : 1;
  }

  return items.sort(
    (a, b) => frontPriority(a) - frontPriority(b) || byAesthetic(a, b)
  );
}

function galleryScore(item: GalleryItem): number {
  return item.score ?? scoreDesignToken(item.design_token).total;
}

// Badge kategori: untuk sample template khusus (bukan AI dynamic) tampilkan
// kategori template-nya, untuk AI dynamic tampilkan jenis bisnis aslinya.
function badgeLabel(item: GalleryItem): string {
  if (item.sample.templateId === "TEMPLATE_DYNAMIC") return item.business_type;
  return TEMPLATE_REGISTRY.find((t) => t.id === item.sample.templateId)?.category || item.business_type;
}

/* ── Preview Modal ──────────────────────────────────────────────────────── */
function PreviewModal({
  item,
  onClose,
  onStart,
  t,
}: {
  item: GalleryItem;
  onClose: () => void;
  onStart: (item: GalleryItem) => void;
  t: (key: string, fallback?: string) => string;
}) {
  const templateDef = TEMPLATE_REGISTRY.find((td) => td.id === item.sample.templateId);
  const token = item.design_token;

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    // Prevent body scroll
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ animation: "backdropIn 0.2s ease both" }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative z-10 flex flex-col lg:flex-row w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden border border-white/15 bg-[#0d0e12] shadow-[0_40px_120px_rgba(0,0,0,0.8)]"
        style={{ animation: "modalIn 0.25s cubic-bezier(0.34,1.4,0.64,1) both" }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-all"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>

        {/* ── Preview area (scrollable) ── */}
        <div className="flex-1 overflow-y-auto bg-white min-h-[320px] lg:min-h-0 relative">
          <TemplatePreview
            templateId={item.sample.templateId}
            content={item.sample.content}
            designToken={token}
            scaleBase={1280}
            scrollable
          />
        </div>

        {/* ── Sidebar info ── */}
        <div className="w-full lg:w-72 shrink-0 flex flex-col p-6 gap-5 border-t lg:border-t-0 lg:border-l border-white/10">
          {/* Header */}
          <div>
            {templateDef?.category && (
              <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider">
                {templateDef.category}
              </span>
            )}
            <h3 className="text-lg font-bold text-white mt-1 leading-snug">
              {item.sample.businessName}
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              {item.business_type} · {item.mood}
            </p>
          </div>

          {/* Tags */}
          {templateDef?.tags && templateDef.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {templateDef.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="text-[11px] bg-white/[0.06] border border-white/10 text-slate-300 px-2.5 py-1 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Features */}
          <div className="space-y-2">
            {[
              "Desain profesional siap pakai",
              "SEO teroptimasi",
              "Mobile responsive",
              "Domain sendiri",
            ].map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm text-slate-300">
                <span className="h-4 w-4 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center shrink-0">
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1.5 4l2 2 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                {f}
              </div>
            ))}
          </div>

          <div className="flex-1" />

          {/* CTA */}
          <div className="space-y-2">
            <button
              onClick={() => { onStart(item); onClose(); }}
              className="w-full rounded-full bg-white hover:bg-white/90 text-black font-bold text-sm py-3 transition-all active:scale-95 shadow-md"
            >
              {t("landing.showcaseCreate", "Buat Website Ini")} →
            </button>
            <button
              onClick={onClose}
              className="w-full rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white font-medium text-sm py-2.5 transition-all"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.94) translateY(12px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
      `}</style>
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────────────────── */
export function LandingTemplateShowcase({ onStart }: { onStart: (item: GalleryItem) => void }) {
  const { t } = useI18n();
  const [items, setItems] = useState<GalleryItem[] | null>(null);
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const cat = new URLSearchParams(window.location.search).get("category")?.toLowerCase();
    if (cat === "portfolio" || cat === "company") {
      setActiveCategory(cat);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Fetch pool besar, API sudah mengurutkan aesthetic_score DESC → ambil
    // 30 terbaiknya untuk mewarnai kartu. Selama pool belum terisi oleh bulk
    // critique, sisanya diisi token ber-score tinggi sebagai fallback.
    fetchDesignTokenLibrary(100).then((raw) => {
      if (cancelled) return;
      const maxItems = typeof window !== "undefined" && window.innerWidth < 640 ? 6 : 30;
      setItems(buildCuratedGalleryItems(raw.length > maxItems ? raw.slice(0, maxItems) : raw));
    });
    return () => { cancelled = true; };
  }, []);

  function ShowcaseCard({
    item,
    height = "h-48",
    showLabel = true,
  }: {
    item: GalleryItem;
    height?: string;
    showLabel?: boolean;
  }) {
    return (
      <div
        className="group relative rounded-2xl border border-border bg-card overflow-hidden transition-all duration-300 hover:border-border hover:shadow-xl hover:-translate-y-0.5 cursor-pointer dark:border-white/10 dark:bg-[#111318]"
        onClick={() => setSelected(item)}
      >
        {/* Eye icon on hover */}
        <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-1.5 border border-border">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-white">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/>
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
            </svg>
            <span className="text-[10px] font-semibold text-white">Lihat Preview</span>
          </div>
        </div>

        {/* Template preview */}
        <div className={`relative ${height} overflow-hidden bg-white`}>
          <TemplatePreview
            templateId={item.sample.templateId}
            content={item.sample.content}
            designToken={item.design_token}
          />
          {/* Category badge */}
          <div className="absolute top-2.5 left-2.5 z-10">
            <span className="text-[10px] font-semibold bg-black/60 backdrop-blur-sm text-white/80 border border-border px-2 py-0.5 rounded-full">
              {badgeLabel(item)}
            </span>
          </div>
          {/* Bottom fade */}
          <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-card dark:from-[#111318] to-transparent pointer-events-none" />
        </div>

        {/* Info bar */}
        {showLabel && (
          <div className="px-3.5 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground dark:text-white truncate leading-tight">
                {item.sample.businessName}
              </p>
              <p className="text-[11px] text-muted-foreground dark:text-slate-400 truncate mt-0.5">
                {item.business_type}
              </p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onStart(item); }}
              className="shrink-0 rounded-full bg-primary text-primary-foreground dark:bg-white dark:text-black px-3.5 py-1.5 text-[11px] font-bold transition-all hover:bg-primary/90 dark:hover:bg-slate-100 active:scale-95"
            >
              {t("landing.showcaseCreate")}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (items === null) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse" aria-hidden>
        <div className="sm:col-span-2 lg:col-span-1 rounded-2xl bg-muted/50 border border-border/60 dark:border-white/10 h-72 sm:h-80 lg:h-[340px]" />
        <div className="sm:col-span-2 grid grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl bg-muted/50 border border-border/60 dark:border-white/10 h-36 sm:h-40" />
          ))}
        </div>
      </div>
    );
  }

  const displayItems = (() => {
    if (!items || activeCategory === "all") return items;
    const kw =
      activeCategory === "portfolio"
        ? /portofolio|portfolio|fotograf|desain|design|arsitek|kreator|freelance|personal/i
        : /perusahaan|company|konsultan|konstruksi|logistik|studio|agensi|agency|properti|jasa/i;
    const filtered = items.filter(
      (it) => kw.test(it.business_type) || kw.test(it.sample.businessName)
    );
    return filtered.length > 0 ? filtered : items;
  })();

  const featured = displayItems![0];
  const secondary = displayItems!.slice(1, 5);
  const rest = displayItems!.slice(5);

  return (
    <>
      <div className="space-y-4">
        {/* ── Hero gallery: 1 large + 2×2 small ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Featured card */}
          <div className="sm:col-span-2 lg:col-span-1 flex flex-col">
            <div
              className="group relative rounded-2xl border border-border bg-card dark:border-white/10 dark:bg-[#111318] overflow-hidden transition-all duration-300 hover:border-border hover:shadow-xl cursor-pointer flex-1"
              onClick={() => setSelected(featured)}
            >
              {/* Eye icon */}
              <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <div className="bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-1.5 border border-border">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-white">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  <span className="text-[10px] font-semibold text-white">Lihat Preview</span>
                </div>
              </div>

              <div className="relative h-72 sm:h-80 lg:h-[340px] overflow-hidden bg-white">
                <TemplatePreview
                  templateId={featured.sample.templateId}
                  content={featured.sample.content}
                  designToken={featured.design_token}
                />
                <div className="absolute top-2.5 left-2.5 z-10">
                  <span className="text-[10px] font-semibold bg-black/60 backdrop-blur-sm text-white/80 border border-border px-2 py-0.5 rounded-full">
                    {badgeLabel(featured)}
                  </span>
                </div>
                <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-card dark:from-[#111318] to-transparent pointer-events-none" />
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base font-bold text-foreground dark:text-white truncate">{featured.sample.businessName}</p>
                  <p className="text-[11px] text-muted-foreground dark:text-slate-400 truncate mt-0.5">
                    {featured.business_type}
                  </p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onStart(featured); }}
                  className="shrink-0 rounded-full bg-primary text-primary-foreground dark:bg-white dark:text-black px-4 py-1.5 text-xs font-bold transition-all hover:bg-primary/90 dark:hover:bg-slate-100 active:scale-95"
                >
                  {t("landing.showcaseCreate")}
                </button>
              </div>
            </div>
          </div>

          {/* 2×2 smaller cards */}
          <div className="sm:col-span-2 grid grid-cols-2 gap-4">
            {secondary.map((item) => (
              <ShowcaseCard key={item.id} item={item} height="h-36 sm:h-40" />
            ))}
          </div>
        </div>

        {/* ── Extra cards revealed by Load More ── */}
        {rest.length > 0 && (
          <div
            className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 overflow-hidden transition-all duration-500 ease-in-out"
            style={{
              maxHeight: showAll ? `${rest.length * 220}px` : "0px",
              opacity: showAll ? 1 : 0,
              transform: showAll ? "translateY(0)" : "translateY(12px)",
            }}
          >
            {rest.map((item) => (
              <ShowcaseCard key={item.id} item={item} height="h-32 sm:h-36" />
            ))}
          </div>
        )}

        {/* ── Load More CTA ── */}
        {!showAll && rest.length > 0 && (
          <div className="text-center pt-2">
            <button
              onClick={() => setShowAll(true)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-foreground hover:text-foreground/80 transition-all border border-border bg-muted/60 hover:bg-muted px-5 py-2.5 rounded-full group"
            >
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                className="transition-transform group-hover:translate-y-0.5"
              >
                <path d="M12 5v14M5 12l7 7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {t("landing.templatesViewMore", "Lihat lebih banyak contoh website")}
              <span className="text-muted-foreground">+{rest.length}</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Preview Modal ── */}
      {selected && (
        <PreviewModal
          item={selected}
          onClose={() => setSelected(null)}
          onStart={onStart}
          t={t}
        />
      )}
    </>
  );
}
