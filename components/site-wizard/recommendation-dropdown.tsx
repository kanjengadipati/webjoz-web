"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, RefreshCw, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { getHeroMeta } from "@/components/sections/hero/meta";
import type { DesignToken } from "@/components/templates/types";
import type { LayoutOptionItem } from "./use-wizard-preview";
import { TEMPLATE_NAMES } from "./constants";

interface RecommendationDropdownProps {
  options: LayoutOptionItem[];
  activeIndex: number;
  designToken?: DesignToken | null;
  onSelect: (index: number) => void;
  onOpenChange?: (open: boolean) => void;
}

function resolveWireframeTokens(
  designToken?: DesignToken | null,
  opt?: LayoutOptionItem,
) {
  const isDark = (opt?.themeModeOverride ?? designToken?.theme_mode) === "dark";
  const basePalette = opt?.paletteOverride
    ? opt.paletteOverride
    : isDark && designToken?.dark_palette?.background
      ? designToken.dark_palette
      : designToken?.palette;

  const bg = basePalette?.background || (isDark ? "#0f172a" : "#f8fafc");
  const surface = basePalette?.surface || (isDark ? "#1e293b" : "#e2e8f0");
  const primary = basePalette?.primary || "#6366f1";
  const accent = basePalette?.accent || primary;
  const text = basePalette?.text || (isDark ? "#f8fafc" : "#0f172a");

  const radiusMode = designToken?.layout?.corner_radius || "soft";
  const radius =
    radiusMode === "sharp" ? "0px" : radiusMode === "rounded" ? "8px" : "4px";
  const ctaRadius =
    radiusMode === "sharp" ? "0px" : radiusMode === "rounded" ? "9999px" : "4px";

  const headingFont = designToken?.typography?.heading_font || "inherit";
  const headingWeight = designToken?.typography?.heading_weight || "700";

  return { bg, surface, primary, accent, text, radius, ctaRadius, headingFont, headingWeight };
}

function HeroWireframeThumb({
  heroStyle,
  designToken,
  opt,
}: {
  heroStyle: string;
  designToken?: DesignToken | null;
  opt?: LayoutOptionItem;
}) {
  const tk = resolveWireframeTokens(designToken, opt);
  const meta = getHeroMeta(heroStyle);
  const layout = meta?.wireframeLayout || "split";

  const mutedLine = `color-mix(in srgb, ${tk.text} 32%, transparent)`;
  const subtleBlock = `color-mix(in srgb, ${tk.primary} 20%, ${tk.surface})`;

  if (heroStyle === "profile-cutout") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex items-end justify-between gap-1 border border-white/15"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="flex-1 flex flex-col justify-center gap-0.5 h-full">
          <span
            className="text-[9px] leading-none block truncate"
            style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
          >
            Aa
          </span>
          <div className="w-full h-2.5 px-1 flex items-center" style={{ background: tk.primary, borderRadius: tk.radius }}>
            <div className="w-3/4 h-[2px] rounded-full bg-white/85" />
          </div>
          <div className="w-2/3 h-1.5" style={{ background: tk.text, borderRadius: tk.ctaRadius }} />
        </div>
        <div
          className="w-5 h-9 rounded-t-full flex flex-col items-center pt-1 shrink-0"
          style={{ background: subtleBlock, border: `1px solid ${tk.primary}55` }}
        >
          <div className="w-2 h-2 rounded-full" style={{ background: tk.primary }} />
          <div className="w-3.5 h-4 rounded-t-md mt-0.5 opacity-70" style={{ background: tk.primary }} />
        </div>
      </div>
    );
  }

  if (layout === "centered") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex flex-col items-center justify-center gap-1 border border-white/15"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <span
          className="text-[10px] leading-none"
          style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
        >
          Aa
        </span>
        <div className="w-10 h-[2px] rounded-full" style={{ background: mutedLine }} />
        <div className="w-7 h-2" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
      </div>
    );
  }

  if (layout === "full-bleed") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex flex-col justify-end gap-0.5 relative border border-white/15"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${tk.primary} 48%, ${tk.bg}), color-mix(in srgb, ${tk.accent} 32%, ${tk.surface}))`,
          borderRadius: tk.radius,
        }}
      >
        <span
          className="text-[9px] leading-none"
          style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
        >
          Aa
        </span>
        <div className="w-9 h-[2px] rounded-full" style={{ background: mutedLine }} />
        <div className="w-6 h-1.5" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
      </div>
    );
  }

  if (layout === "bento") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 grid grid-cols-3 gap-1 border border-white/15"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="col-span-2 flex flex-col justify-between p-1" style={{ background: tk.surface, borderRadius: tk.radius }}>
          <span
            className="text-[8px] leading-none"
            style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
          >
            Aa
          </span>
          <div className="w-5 h-1.5" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
        </div>
        <div className="col-span-1 flex flex-col gap-1">
          <div className="flex-1" style={{ background: subtleBlock, borderRadius: tk.radius }} />
          <div className="flex-1" style={{ background: tk.primary, opacity: 0.75, borderRadius: tk.radius }} />
        </div>
      </div>
    );
  }

  if (layout === "mosaic") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex items-center gap-1 border border-white/15"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="flex-1 flex flex-col gap-1">
          <span
            className="text-[9px] leading-none"
            style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
          >
            Aa
          </span>
          <div className="w-full h-[2px] rounded-full" style={{ background: mutedLine }} />
          <div className="w-5 h-1.5" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
        </div>
        <div className="w-7 h-full grid grid-cols-2 gap-0.5">
          <div className="col-span-1 row-span-2" style={{ background: subtleBlock, borderRadius: tk.radius }} />
          <div style={{ background: tk.primary, opacity: 0.65, borderRadius: tk.radius }} />
          <div style={{ background: tk.surface, borderRadius: tk.radius }} />
        </div>
      </div>
    );
  }

  if (layout === "layers") {
    return (
      <div
        className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex items-center gap-1.5 border border-white/15"
        style={{ background: tk.bg, borderRadius: tk.radius }}
      >
        <div className="flex-1 flex flex-col gap-1">
          <span
            className="text-[9px] leading-none"
            style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
          >
            Aa
          </span>
          <div className="w-6 h-1.5" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
        </div>
        <div className="relative w-7 h-8 shrink-0">
          <div
            className="absolute inset-0 translate-x-1 -translate-y-0.5"
            style={{ background: tk.surface, borderRadius: tk.radius, border: `1px solid ${tk.primary}40` }}
          />
          <div
            className="absolute inset-0"
            style={{ background: subtleBlock, borderRadius: tk.radius, border: `1px solid ${tk.primary}70` }}
          />
        </div>
      </div>
    );
  }

  // Default: split / editorial / carousel
  return (
    <div
      className="w-[74px] h-[48px] shrink-0 overflow-hidden p-1.5 flex items-center gap-1.5 border border-white/15"
      style={{ background: tk.bg, borderRadius: tk.radius }}
    >
      <div className="flex-1 flex flex-col gap-1">
        <span
          className="text-[9px] leading-none"
          style={{ color: tk.text, fontFamily: tk.headingFont, fontWeight: tk.headingWeight as any }}
        >
          Aa
        </span>
        <div className="w-full h-[2px] rounded-full" style={{ background: mutedLine }} />
        <div className="w-6 h-1.5" style={{ background: tk.primary, borderRadius: tk.ctaRadius }} />
      </div>
      <div
        className="w-7 h-8 shrink-0"
        style={{ background: subtleBlock, borderRadius: tk.radius, border: `1px solid ${tk.primary}45` }}
      />
    </div>
  );
}

export function RecommendationDropdown({
  options,
  activeIndex,
  designToken,
  onSelect,
  onOpenChange,
}: RecommendationDropdownProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleOpen = useCallback((next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange]);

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
    // use capture:true so clicks on portals/fixed elements still bubble
    document.addEventListener("mousedown", handleClickOutside, true);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside, true);
    };
  }, [open, toggleOpen]);

  const total = options.length;
  const getOptionLabel = (opt: LayoutOptionItem) => {
    if (opt.templateId !== "TEMPLATE_DYNAMIC" && TEMPLATE_NAMES[opt.templateId]) {
      return TEMPLATE_NAMES[opt.templateId];
    }
    const meta = getHeroMeta(opt.heroStyle);
    if (meta?.labelKey) {
      return t(`dashboard.sitesEditor.${meta.labelKey}`, meta.label);
    }
    return opt.heroStyle;
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => toggleOpen(!open)}
        className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
      >
        <RefreshCw size={11} />
        <span className="hidden sm:inline">
          {t("dashboard.wizard.btnTryOtherRecommendation", "Coba rekomendasi lain ({current}/{total})", {
            current: String(activeIndex + 1),
            total: String(total),
          })}
        </span>
        <span className="sm:hidden">
          {activeIndex + 1}/{total}
        </span>
        <ChevronDown size={11} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 z-[79] bg-black/60 backdrop-blur-[2px] sm:hidden"
            onClick={() => toggleOpen(false)}
          />
          <div
            role="listbox"
            aria-label={t("dashboard.wizard.recommendationDropdownTitle", "Pilih Rekomendasi Desain")}
            className="fixed inset-x-3 bottom-3 z-[80] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:left-0 sm:mt-2 sm:w-[340px] rounded-2xl bg-[#161920] border border-white/12 shadow-[0_16px_48px_rgba(0,0,0,0.65)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 sm:slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
              <span className="text-xs font-bold text-slate-100">
                {t("dashboard.wizard.recommendationDropdownTitle", "Pilih Rekomendasi Desain")}
              </span>
              <button
                type="button"
                onClick={() => toggleOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>

            <div className="max-h-[65vh] sm:max-h-[380px] overflow-y-auto p-2 space-y-1.5">
              {options.map((opt) => {
                const isActive = opt.index === activeIndex;
                const label = getOptionLabel(opt);
                const subtitle =
                  opt.changedSectionsCount > 0
                    ? t("dashboard.wizard.recommendationSectionsAdjusted", "+{count} bagian disesuaikan", {
                        count: String(opt.changedSectionsCount),
                      })
                    : t("dashboard.wizard.recommendationHeroOnly", "Tata letak hero & struktur");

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
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                      isActive
                        ? "bg-white/12 border-white/25 text-white"
                        : "bg-white/[0.03] border-transparent hover:bg-white/[0.08] hover:border-white/10 text-slate-200"
                    }`}
                  >
                    <HeroWireframeThumb
                      heroStyle={opt.heroStyle}
                      designToken={designToken}
                      opt={opt}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold truncate">
                          {opt.index + 1}. {label}
                        </span>
                        {opt.isBase && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/25">
                            {t("dashboard.wizard.recommendationPrimaryBadge", "Utama")}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {subtitle}
                      </p>
                    </div>
                    <div className="shrink-0 w-5 flex justify-end">
                      {isActive && (
                        <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center">
                          <Check size={11} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
