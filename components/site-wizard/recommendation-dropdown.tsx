"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, X } from "lucide-react";
import { SparkleGenAI } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { getHeroMeta } from "@/components/sections/hero/meta";
import type { DesignToken } from "@/components/templates/types";
import type { LayoutOptionItem } from "./use-wizard-preview";
import { TEMPLATE_NAMES } from "./constants";

interface RecommendationDropdownProps {
  options: LayoutOptionItem[];
  activeIndex: number;
  designToken?: DesignToken | null;
  /** Hero image URL from previewData.content.hero.image_url */
  heroImageUrl?: string | null;
  /** Business name shown in thumbnail */
  siteName?: string | null;
  onSelect: (index: number) => void;
  onOpenChange?: (open: boolean) => void;
}

// ─── Token helpers ───────────────────────────────────────────────────────────

function resolveTokens(designToken?: DesignToken | null, opt?: LayoutOptionItem) {
  const isDark = (opt?.themeModeOverride ?? designToken?.theme_mode) === "dark";
  const basePalette = opt?.paletteOverride
    ? opt.paletteOverride
    : isDark && designToken?.dark_palette?.background
      ? designToken.dark_palette
      : designToken?.palette;

  const bg = basePalette?.background || (isDark ? "#0f172a" : "#f8fafc");
  const primary = basePalette?.primary || "#6366f1";
  const text = basePalette?.text || (isDark ? "#f8fafc" : "#0f172a");
  const radiusMode = designToken?.layout?.corner_radius || "soft";
  const radius = radiusMode === "sharp" ? "0px" : radiusMode === "rounded" ? "10px" : "5px";

  return { bg, primary, text, radius, isDark };
}

// ─── Mini thumbnail ───────────────────────────────────────────────────────────

/**
 * Renders a mini ~88×72px card that mimics the hero layout using the REAL hero
 * image + site name, palette-tinted per option.
 */
function HeroRealThumb({
  heroStyle,
  siteName,
  heroImageUrl,
  designToken,
  opt,
}: {
  heroStyle: string;
  siteName?: string | null;
  heroImageUrl?: string | null;
  designToken?: DesignToken | null;
  opt?: LayoutOptionItem;
}) {
  const tk = resolveTokens(designToken, opt);
  const meta = getHeroMeta(heroStyle);
  const layout = meta?.wireframeLayout || "split";
  const name = siteName || "Site";
  const hasImg = !!heroImageUrl;

  const nameEl = (
    <span
      className="text-[7px] font-bold leading-tight block line-clamp-2"
      style={{ color: tk.text, lineHeight: 1.2 }}
    >
      {name}
    </span>
  );
  const accentBar = (
    <div
      className="h-[2px] w-5 rounded-full mt-0.5"
      style={{ background: tk.primary }}
    />
  );

  // ── Layouts ────────────────────────────────────────────────────────────────

  // profile-cutout: text left, circle avatar right
  if (heroStyle === "profile-cutout") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden flex items-end justify-between gap-1 p-1.5 border border-white/10"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="flex-1 flex flex-col justify-end gap-0.5">
          {nameEl}
          {accentBar}
        </div>
        {/* avatar circle */}
        <div
          className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 mb-0.5 border-2"
          style={{ borderColor: tk.primary }}
        >
          {hasImg ? (
            <Image src={heroImageUrl!} alt="" fill sizes="36px" className="object-cover" unoptimized />
          ) : (
            <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 40%, ${tk.bg})` }} />
          )}
        </div>
      </div>
    );
  }

  // centered / minimal: subtle full-bleed background photo (opacity ~0.16) + centered text & CTA bar
  if (layout === "centered") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden relative flex flex-col items-center justify-center p-1.5 border border-white/10 text-center"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        {hasImg && (
          <Image
            src={heroImageUrl!}
            alt=""
            fill
            sizes="88px"
            className="object-cover opacity-[0.16] pointer-events-none"
            unoptimized
          />
        )}
        <div className="relative z-10 flex flex-col items-center">
          <span
            className="text-[7px] font-bold leading-tight block line-clamp-2 text-center"
            style={{ color: tk.text, lineHeight: 1.2 }}
          >
            {name}
          </span>
          <div
            className="h-[3px] w-6 rounded-full mt-1"
            style={{ background: tk.primary }}
          />
        </div>
      </div>
    );
  }

  // full-bleed: image fills entirely, text overlay at bottom
  if (layout === "full-bleed") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden relative flex items-end border border-white/10"
        style={{ borderRadius: tk.radius }}
      >
        {hasImg ? (
          <Image src={heroImageUrl!} alt="" fill sizes="88px" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${tk.primary}80, ${tk.bg})` }} />
        )}
        {/* gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <div className="relative p-1.5">
          <span
            className="text-[7px] font-bold leading-tight block line-clamp-2 text-white"
            style={{ lineHeight: 1.2 }}
          >
            {name}
          </span>
          {accentBar}
        </div>
      </div>
    );
  }

  // bento: 2-col grid rata — panel info kiri + foto kanan
  if (layout === "bento") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden grid grid-cols-2 gap-0.5 p-0.5 border border-white/10"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="flex flex-col justify-end p-1 gap-0.5" style={{ background: `color-mix(in srgb, ${tk.primary} 10%, ${tk.bg})`, borderRadius: tk.radius }}>
          {nameEl}
          {accentBar}
        </div>
        <div className="relative overflow-hidden" style={{ borderRadius: tk.radius }}>
          {hasImg ? (
            <Image src={heroImageUrl!} alt="" fill sizes="44px" className="object-cover" unoptimized />
          ) : (
            <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 30%, ${tk.bg})` }} />
          )}
        </div>
      </div>
    );
  }

  // mosaic: 1 panel besar atas + 2 panel kecil bawah (asimetris)
  if (layout === "mosaic") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden flex flex-col gap-0.5 p-0.5 border border-white/10"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        {/* panel besar atas */}
        <div className="relative flex-1 overflow-hidden" style={{ borderRadius: tk.radius }}>
          {hasImg ? (
            <Image src={heroImageUrl!} alt="" fill sizes="88px" className="object-cover" unoptimized />
          ) : (
            <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 30%, ${tk.bg})` }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-0.5 left-1">
            <span className="text-[6px] font-bold text-white line-clamp-1">{name}</span>
          </div>
        </div>
        {/* dua panel kecil bawah */}
        <div className="flex gap-0.5 h-[22px]">
          <div className="relative flex-1 overflow-hidden" style={{ borderRadius: tk.radius, background: `color-mix(in srgb, ${tk.primary} 20%, ${tk.bg})` }}>
            {hasImg && <Image src={heroImageUrl!} alt="" fill sizes="40px" className="object-cover opacity-70" unoptimized />}
          </div>
          <div className="relative w-[28px] overflow-hidden" style={{ borderRadius: tk.radius, background: `color-mix(in srgb, ${tk.primary} 40%, ${tk.bg})` }}>
            <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 15%, ${tk.bg})` }} />
          </div>
        </div>
      </div>
    );
  }

  // layers: stacked card effect
  if (layout === "layers") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden relative border border-white/10"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        {/* back card */}
        <div
          className="absolute inset-2 translate-x-1 translate-y-1 overflow-hidden"
          style={{ background: `color-mix(in srgb, ${tk.primary} 20%, ${tk.bg})`, borderRadius: tk.radius }}
        />
        {/* front card */}
        <div
          className="absolute inset-2 overflow-hidden flex flex-col"
          style={{ background: tk.bg, borderRadius: tk.radius, border: `1px solid ${tk.primary}50` }}
        >
          <div className="relative flex-1 overflow-hidden">
            {hasImg && <Image src={heroImageUrl!} alt="" fill sizes="72px" className="object-cover" unoptimized />}
          </div>
          <div className="p-0.5">
            {nameEl}
            {accentBar}
          </div>
        </div>
      </div>
    );
  }

  // carousel: foto penuh dengan strip indikator dots di bawah
  if (layout === "carousel") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden relative flex items-end border border-white/10"
        style={{ borderRadius: tk.radius }}
      >
        {hasImg ? (
          <Image src={heroImageUrl!} alt="" fill sizes="88px" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${tk.primary}80, ${tk.bg})` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="relative w-full p-1.5 flex flex-col gap-1">
          <span className="text-[7px] font-bold leading-tight text-white line-clamp-1">{name}</span>
          {/* dots indicator */}
          <div className="flex items-center gap-0.5">
            <div className="w-3 h-[2px] rounded-full" style={{ background: tk.primary }} />
            <div className="w-1 h-[2px] rounded-full bg-white/40" />
            <div className="w-1 h-[2px] rounded-full bg-white/40" />
          </div>
        </div>
      </div>
    );
  }

  // editorial: asimetris — teks besar kiri, panel foto kanan lebih lebar
  if (layout === "editorial") {
    return (
      <div
        className="w-[88px] h-[72px] shrink-0 overflow-hidden flex border border-white/10"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="w-[42px] flex flex-col justify-between p-1.5">
          <span
            className="text-[8px] font-black leading-tight block"
            style={{ color: tk.text, letterSpacing: "-0.02em" }}
          >
            {name}
          </span>
          {accentBar}
        </div>
        <div className="relative flex-1 overflow-hidden" style={{ borderRadius: `0 ${tk.radius} ${tk.radius} 0` }}>
          {hasImg ? (
            <Image src={heroImageUrl!} alt="" fill sizes="46px" className="object-cover" unoptimized />
          ) : (
            <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 25%, ${tk.bg})` }} />
          )}
        </div>
      </div>
    );
  }

  // Default / split: left text, right photo
  return (
    <div
      className="w-[88px] h-[72px] shrink-0 overflow-hidden flex border border-white/10"
      style={{ background: tk.bg, borderRadius: tk.radius }}
    >
      <div className="flex-1 flex flex-col justify-end p-1.5 gap-0.5">
        {nameEl}
        {accentBar}
      </div>
      <div className="relative w-9 overflow-hidden shrink-0" style={{ borderRadius: `0 ${tk.radius} ${tk.radius} 0` }}>
        {hasImg ? (
          <Image src={heroImageUrl!} alt="" fill sizes="36px" className="object-cover" unoptimized />
        ) : (
          <div className="w-full h-full" style={{ background: `color-mix(in srgb, ${tk.primary} 30%, ${tk.bg})` }} />
        )}
      </div>
    </div>
  );
}

function ColorSwatchStrip({
  designToken,
  opt,
}: {
  designToken?: DesignToken | null;
  opt?: LayoutOptionItem;
}) {
  const tk = resolveTokens(designToken, opt);
  const accent = opt?.paletteOverride?.accent ?? designToken?.palette?.accent ?? tk.primary;
  return (
    <div className="flex w-[88px] h-[5px] shrink-0 overflow-hidden rounded-b" style={{ borderRadius: `0 0 ${tk.radius} ${tk.radius}` }}>
      <div className="flex-1" style={{ background: tk.bg }} />
      <div className="flex-1" style={{ background: tk.primary }} />
      <div className="flex-1" style={{ background: accent }} />
    </div>
  );
}

const stripEmojis = (str: string) =>
  str.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F]/gu, "").replace(/\s{2,}/g, " ").trim();

export function RecommendationDropdown({
  options,
  activeIndex,
  designToken,
  heroImageUrl,
  siteName,
  onSelect,
  onOpenChange,
}: RecommendationDropdownProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleOpen = useCallback(
    (next: boolean) => {
      setOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggleOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        toggleOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside, true);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside, true);
    };
  }, [open, toggleOpen]);

  const total = options.length;

  const getOptionLabel = (opt: LayoutOptionItem) => {
    if (opt.templateId !== "TEMPLATE_DYNAMIC" && TEMPLATE_NAMES[opt.templateId]) {
      return stripEmojis(TEMPLATE_NAMES[opt.templateId]);
    }
    const meta = getHeroMeta(opt.heroStyle);
    if (meta?.labelKey) {
      return stripEmojis(t(`dashboard.sitesEditor.${meta.labelKey}`, meta.label));
    }
    return stripEmojis(opt.heroStyle);
  };

  const getOptionDesc = (opt: LayoutOptionItem) => {
    const meta = getHeroMeta(opt.heroStyle);
    if (meta?.descriptionKey) {
      return t(`dashboard.sitesEditor.${meta.descriptionKey}`, meta.description);
    }
    return meta?.description || meta?.label || "";
  };

  // Opsi yang hanya beda di varian section punya hero (dan label) yang sama dengan opsi lain.
  // Beri sufiks "Varian n" agar daftar tidak tampak kembar.
  const optionLabels = (() => {
    const base = options.map(getOptionLabel);
    const seen: Record<string, number> = {};
    return base.map((label) => {
      seen[label] = (seen[label] ?? 0) + 1;
      if (seen[label] === 1) return label;
      return `${label} · ${t("dashboard.wizard.recommendationVariantSuffix", "Varian {n}", { n: String(seen[label]) })}`;
    });
  })();

  return (
    <div ref={containerRef} className="relative shrink-0">
      {/* ── Trigger button ── */}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => toggleOpen(!open)}
        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer ${
          open
            ? "bg-white/15 border-white/30 text-white"
            : "text-slate-200 border-white/10 bg-white/[0.06] hover:bg-white/10 hover:border-white/20 hover:text-white"
        }`}
      >
        <SparkleGenAI className="w-3 h-3 text-slate-200 shrink-0" />
        <span className="hidden sm:inline">
          {t("dashboard.wizard.btnTryOtherRecommendation", "Coba rekomendasi lain ({current}/{total})", {
            current: String(activeIndex + 1),
            total: String(total),
          })}
        </span>
        <span className="sm:hidden">
          {activeIndex + 1}/{total}
        </span>
        <ChevronDown
          size={11}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 z-[79] bg-black/60 backdrop-blur-[2px] sm:hidden"
            onClick={() => toggleOpen(false)}
          />

          {/* Panel */}
          <div
            role="listbox"
            aria-label={t("dashboard.wizard.recommendationDropdownTitle", "Design Recommendation")}
            className="fixed inset-x-3 bottom-3 z-[80] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:left-0 sm:mt-2 sm:w-[380px] rounded-2xl bg-[#161920] border border-white/[0.12] shadow-[0_20px_60px_rgba(0,0,0,0.75)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 sm:slide-in-from-top-2 duration-200"
          >
            {/* Header */}
            <div className="flex items-start justify-between px-4 pt-4 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
                  <SparkleGenAI className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-slate-100 leading-tight">
                    {t("dashboard.wizard.recommendationDropdownTitle", "Design Recommendation")}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {t("dashboard.wizard.recommendationDropdownSubtitle", "Pilih layout yang sesuai kebutuhanmu")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 mt-0.5"
                aria-label={t("common.close", "Tutup")}
              >
                <X size={14} />
              </button>
            </div>

            {/* Options list */}
            <div className="max-h-[60vh] sm:max-h-[400px] overflow-y-auto p-2 space-y-1">
              {options.map((opt, optPos) => {
                const isActive = opt.index === activeIndex;
                const label = optionLabels[optPos];
                const desc = getOptionDesc(opt);

                return (
                  <button
                    key={`${opt.templateId}-${opt.heroStyle}-${opt.index}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onSelect(opt.index);
                      toggleOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-all cursor-pointer border ${
                      isActive
                        ? "bg-white/[0.1] border-white/30"
                        : "bg-transparent border-transparent hover:bg-white/[0.05] hover:border-white/10"
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="flex flex-col shrink-0">
                      <HeroRealThumb
                        heroStyle={opt.heroStyle}
                        siteName={siteName}
                        heroImageUrl={heroImageUrl}
                        designToken={designToken}
                        opt={opt}
                      />
                      <ColorSwatchStrip designToken={designToken} opt={opt} />
                    </div>

                    {/* Label + desc */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[12px] font-semibold truncate ${isActive ? "text-white" : "text-slate-200"}`}
                        >
                          {opt.index + 1}. {label}
                        </span>
                        {opt.isBase && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white/12 text-slate-200 border border-white/20 shrink-0">
                            {t("dashboard.wizard.recommendationPrimaryBadge", "PRIMARY")}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5 leading-snug">
                        {desc || t("dashboard.wizard.recommendationHeroOnly", "Tata letak hero & struktur")}
                      </p>
                      {!opt.isBase && opt.changedSectionsCount > 0 && (
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          {t("dashboard.wizard.recommendationSectionsAdjusted", "+{count} bagian disesuaikan", {
                            count: String(opt.changedSectionsCount),
                          })}
                        </p>
                      )}
                    </div>

                    {/* Radio indicator */}
                    <div
                      className={`shrink-0 w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center transition-colors ${
                        isActive
                          ? "border-white bg-white"
                          : "border-white/25 bg-transparent"
                      }`}
                    >
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-[#161920]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-white/[0.08] flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-slate-500 shrink-0">
                <rect x="1" y="1" width="5" height="4" rx="1" fill="currentColor" opacity="0.5" />
                <rect x="8" y="1" width="5" height="4" rx="1" fill="currentColor" opacity="0.5" />
                <rect x="1" y="7" width="5" height="6" rx="1" fill="currentColor" opacity="0.3" />
                <rect x="8" y="7" width="5" height="6" rx="1" fill="currentColor" opacity="0.3" />
              </svg>
              <span className="text-[11px] text-slate-500">
                {t("dashboard.wizard.recommendationViewAll", "Lihat semua rekomendasi")}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
