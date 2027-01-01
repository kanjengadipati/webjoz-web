"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Lightbulb, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/lib/i18n/context";
import {
  useMockupShowcaseSites,
  useAllRealSitesData,
  siteHost,
  resolveSiteArchetype,
} from "@/lib/mockup-showcase-sites";
import { ARCHETYPE_GROUPS, archetypeGroup } from "@/lib/showcase-archetypes";

interface ExampleThumbnailCardProps {
  onSeeAll: () => void;
  onSelectTab?: (groupKey: string) => void;
  onDismiss?: () => void;
  /** Showcase group to show first and highlight (from a landing-page preset). */
  focusGroup?: string;
}

const GROUP_ASSETS: Record<
  string,
  {
    icon: string;
    thumbnail: string;
    headline: { id: string; en: string };
    cta: { id: string; en: string };
  }
> = {
  jualan: {
    icon: "/inspiration/icon_kuliner.png",
    thumbnail: "/inspiration/thumbnail_kuliner_resto.png",
    headline: { id: "Jualan\nJadi Lebih\nMudah", en: "Selling\nMade\nEasy" },
    cta: { id: "Lihat Produk", en: "View Products" },
  },
  jasa: {
    icon: "/inspiration/icon_jasa_reservasi.png",
    thumbnail: "/inspiration/thumbnail_jasa_bookly.png",
    headline: { id: "Pesan\nLayanan\nLebih Mudah", en: "Book Your\nService\nEasily" },
    cta: { id: "Pesan Sekarang", en: "Book Now" },
  },
  portofolio: {
    icon: "/inspiration/icon_kreatif_pro.png",
    thumbnail: "/inspiration/thumbnail_kreatif_studio.png",
    headline: { id: "Tunjukkan\nKaryamu", en: "Show Your\nWork" },
    cta: { id: "Lihat Karya", en: "View Work" },
  },
  organisasi: {
    icon: "/inspiration/icon_bisnis_institusi.png",
    thumbnail: "/inspiration/thumbnail_bizcorp.png",
    headline: { id: "Bersama\nMembangun\nMasa Depan", en: "Building\nthe Future\nTogether" },
    cta: { id: "Pelajari", en: "Learn More" },
  },
};

export function ExampleThumbnailCard({
  onSeeAll,
  onSelectTab,
  onDismiss,
  focusGroup,
}: ExampleThumbnailCardProps) {
  const { t, isIndonesian } = useI18n();
  const reduceMotion = useReducedMotion();
  // Curated by admin/superadmin: published sites only (GET /public/showcase-sites)
  const { sites: effectiveSites } = useMockupShowcaseSites();

  const realSitesData = useAllRealSitesData(effectiveSites);

  // Up to 4 thumbnails, strictly 1 representative site per unique parent group.
  // `index` is the position in the full list (what onSelectTab expects).
  const displaySites = useMemo(() => {
    const indexed = effectiveSites.map((site, index) => ({
      site,
      index,
      archetype: resolveSiteArchetype(site, realSitesData[siteHost(site.url)]),
    }));
    const picked: typeof indexed = [];
    const seen = new Set<string>();
    for (const it of indexed) {
      if (picked.length >= 4) break;
      const group = archetypeGroup(it.archetype);
      if (seen.has(group.key)) continue;
      seen.add(group.key);
      picked.push(it);
    }
    // Sort by canonical ARCHETYPE_GROUPS order so cards match modal tab order
    const groupOrder = new Map(ARCHETYPE_GROUPS.map((g, i) => [g.key, i]));
    const rank = (key: string) => (key === focusGroup ? -1 : groupOrder.get(key) ?? 99);
    picked.sort((a, b) => rank(archetypeGroup(a.archetype).key) - rank(archetypeGroup(b.archetype).key));
    return picked;
  }, [effectiveSites, realSitesData, focusGroup]);

  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [expanded]);

  if (displaySites.length === 0) return null;

  return (
    <motion.div
      ref={containerRef}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduceMotion ? { duration: 0.12 } : { type: "spring", stiffness: 360, damping: 28 }}
      className={`relative transition-all duration-200 ${
        expanded
          ? "rounded-2xl border border-white/12 px-3 py-2.5 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.06]"
          : "rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/20 px-3 py-2"
      }`}
      style={expanded ? { background: "rgba(20, 23, 30, 0.94)" } : undefined}
    >
      {/* Compact toggle header row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex flex-1 items-center gap-2.5 min-w-0 text-left cursor-pointer group focus:outline-none"
        >
          <motion.span
            className="shrink-0 inline-flex items-center justify-center"
            animate={
              reduceMotion
                ? undefined
                : {
                    scale: [1, 1.25, 1],
                    opacity: [0.7, 1, 0.7],
                    filter: [
                      "drop-shadow(0 0 0px rgba(255,255,255,0))",
                      "drop-shadow(0 0 10px rgba(255,255,255,0.95))",
                      "drop-shadow(0 0 0px rgba(255,255,255,0))",
                    ],
                  }
            }
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Lightbulb className="w-4 h-4 text-white transition-opacity" />
          </motion.span>
          <span className="text-xs font-semibold text-white truncate flex-1">
            {t("dashboard.wizard.exampleCardTitle", isIndonesian ? "Contoh website siap pakai" : "Ready-made website examples")}
          </span>
          {!expanded && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] group-hover:bg-white/12 px-2 py-0.5 text-[10.5px] font-semibold text-white/80 group-hover:text-white transition-colors whitespace-nowrap">
              {effectiveSites.length} {isIndonesian ? "contoh" : "examples"}
              <ChevronRight className="w-3 h-3" />
            </span>
          )}
        </button>
        {expanded && (
          <div className="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSeeAll}
              className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] hover:bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white/80 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {t("dashboard.wizard.exampleCardSeeAll", isIndonesian ? "Lihat semua" : "See all")}
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label={isIndonesian ? "Tutup" : "Close"}
              title={isIndonesian ? "Tutup" : "Close"}
              className="w-6 h-6 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/10 text-white/60 hover:text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          </div>
        )}
      </div>

      {/* Expandable portrait 1-row grid */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="thumbnail-grid"
            initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0, marginTop: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1, marginTop: 10 }}
            exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0, marginTop: 0 }}
            transition={reduceMotion ? { duration: 0.12 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div
              className="grid gap-1.5 p-1"
              style={{
                gridTemplateColumns: `repeat(${displaySites.length}, minmax(0, 1fr))`,
              }}
            >
        {displaySites.map(({ site, index: idx, archetype }) => {
          const group = archetypeGroup(archetype);
          const groupLabel = isIndonesian ? group.shortId : group.shortEn;
          const asset = GROUP_ASSETS[group.key] ?? GROUP_ASSETS.organisasi;
          const isFocused = focusGroup === group.key;

          return (
            <motion.button
              key={site.url || idx}
              type="button"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.22, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => (onSelectTab ? onSelectTab(group.key) : onSeeAll())}
              className={`group flex flex-col overflow-hidden rounded-2xl p-0 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none cursor-pointer ${
                isFocused
                  ? "bg-[#1a1f2b] border border-sky-400/70 ring-1 ring-sky-400/40 shadow-[0_0_18px_rgba(56,189,248,0.2)]"
                  : "bg-[#181a20] hover:bg-[#1e2129] border border-white/[0.08] hover:border-white/25"
              }`}
            >
              {/* Top group bar: circular icon + group label */}
              <div className="flex items-center gap-1 px-1.5 pt-2 pb-1.5 min-h-[34px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.icon}
                  alt=""
                  className="w-5 h-5 rounded-full object-cover shrink-0 bg-white/10 border border-white/15"
                />
                <span className="flex-1 min-w-0 text-[9.5px] font-semibold text-white/95 leading-[1.2] tracking-tight line-clamp-2">
                  {groupLabel}
                </span>
              </div>

              {/* Portrait thumbnail artwork with overlaid mini hero text + CTA */}
              <div className="relative mx-[1px] mb-[1px] rounded-xl aspect-[4/5] overflow-hidden bg-[#eceef2]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.thumbnail}
                  alt={groupLabel}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  loading="lazy"
                />
                <div className="absolute inset-0 p-2 flex flex-col gap-1.5 pointer-events-none">
                  {/* Mini navbar */}
                  <div className="flex items-center justify-between shrink-0">
                    <span className="inline-flex items-center gap-0.5">
                      <span className="w-1 h-1 rounded-full bg-slate-900/70" />
                      <span className="text-[6px] sm:text-[7px] font-bold text-slate-800/70 tracking-tight">Webjoz</span>
                    </span>
                    <span className="w-2 h-0.5 rounded-full bg-slate-900/25" />
                  </div>

                  {/* Headline & CTA */}
                  <div>
                    <p className="text-[8.5px] sm:text-[10px] font-extrabold text-slate-900 leading-[1.1] tracking-tight whitespace-pre-line">
                      {isIndonesian ? asset.headline.id : asset.headline.en}
                    </p>
                    <span className="inline-flex items-center max-w-full whitespace-nowrap rounded-full bg-slate-950 text-white text-[5.5px] sm:text-[6.5px] font-bold px-1.5 py-0.5 shadow-xs">
                      {isIndonesian ? asset.cta.id : asset.cta.en}
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
