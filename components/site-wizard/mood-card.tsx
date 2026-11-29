"use client";

import React from "react";
import Image from "next/image";
import { preload } from "react-dom";
import { SparkleGenAI } from "webjoz-ui";
import { cn } from "@/lib/utils";

// ===========================================================================
// SVG thumbnail mapping — file ada di public/mood/
// ===========================================================================
export const MOOD_SVG: Record<string, string> = {
  "clean-modern": "/mood/modern-bersih.svg",
  "warm-earthy":  "/mood/hangat-alami.svg",
  "bold-vibrant": "/mood/ceria-berwarna.svg",
  "dark-premium": "/mood/elegan-mewah.svg",
  "bold-dark":    "/mood/tegas-berenergi.svg",
  "retro":        "/mood/klasik-retro.svg",
  "futuristic":   "/mood/futuristik.svg",
};

/** Preload all mood SVGs into browser cache early (called on wizard mount) */
export function preloadMoodSvgs() {
  if (typeof window === "undefined") return;
  Object.values(MOOD_SVG).forEach((src) => {
    try {
      preload(src, { as: "image", type: "image/svg+xml" });
    } catch {
      // ignore
    }
    const img = new window.Image();
    img.src = src;
  });
}

// ===========================================================================
// MoodCard — chip besar (dipakai di wizard mood-chips widget)
// ===========================================================================
interface MoodCardProps {
  value: string;
  label: string;
  isSelected: boolean;
  isLocked: boolean;
  onClick: () => void;
  /** Mode read-only: tampilan card yang sama tapi tidak bisa diklik */
  readOnly?: boolean;
  /** Teks badge rekomendasi (mis. "Disarankan"); kosong = tanpa badge */
  badge?: string;
}

export function MoodCard({ value, label, isSelected, isLocked, onClick, readOnly = false, badge }: MoodCardProps) {
  const svgSrc = MOOD_SVG[value];

  const inner = (
    <>
      {/* Thumbnail SVG — hampir penuh tinggi card */}
      <div className="relative shrink-0">
        <div
          className={cn(
            "w-14 h-14 rounded-lg overflow-hidden transition-transform duration-200 bg-white/5",
            !readOnly && (isSelected ? "scale-[1.02]" : "group-hover:scale-[1.02]")
          )}
        >
          {svgSrc ? (
            <Image
              src={svgSrc}
              alt={label}
              width={56}
              height={56}
              className="w-full h-full object-cover grayscale"
              priority
              unoptimized
            />
          ) : (
            <div className="w-full h-full bg-white/10 rounded-lg" />
          )}
        </div>

        {/* Badge centang di pojok kanan atas thumbnail — hanya di interactive selected */}
        {!readOnly && isSelected && (
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-md ring-2 ring-[#16191E]">
            <svg
              width="7"
              height="7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0f172a"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>

      {/* Label */}
      <span className="flex-1 min-w-0 pr-2 flex flex-col items-start gap-0.5">
        <span className="text-[13px] sm:text-sm font-semibold text-white leading-snug">
          {label}
        </span>
        {badge && !readOnly && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-zinc-200 ring-1 ring-white/15">
            <SparkleGenAI className="w-2.5 h-2.5 shrink-0 text-zinc-200" aria-hidden="true" />
            {badge}
          </span>
        )}
      </span>
    </>
  );

  // Read-only: pakai div biasa, style sama dengan bubble user (putih)
  if (readOnly) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-3 rounded-xl border p-1.5",
          "border-white/20 bg-white/10"
        )}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLocked}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border text-left transition-all duration-200 focus:outline-none overflow-hidden",
        "p-1.5",
        isSelected
          ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-md shadow-primary/15"
          : isLocked
          ? "border-border/50 bg-muted/30 opacity-45 cursor-not-allowed"
          : "border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/20 cursor-pointer active:scale-[0.98]"
      )}
      style={isSelected ? {} : { backdropFilter: "blur(4px)" }}
    >
      {inner}
    </button>
  );
}

// ===========================================================================
// MoodPill — chip kecil horizontal (dipakai di ThemePanel MoodSection)
// ===========================================================================
interface MoodPillProps {
  value: string;
  label: string;
  isActive: boolean;
  onClick: () => void;
  /** Teks badge rekomendasi (mis. "Disarankan"); kosong = tanpa badge */
  badge?: string;
}

export function MoodPill({ value, label, isActive, onClick, badge }: MoodPillProps) {
  const svgSrc = MOOD_SVG[value];

  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition-all cursor-pointer select-none shrink-0",
        isActive
          ? "border-primary bg-primary/10 ring-1 ring-primary/40"
          : "border-border/70 bg-sidebar hover:border-border hover:bg-sidebar-muted/60"
      )}
    >
      {/* Thumbnail kecil */}
      <div
        className={cn(
          "w-5 h-5 rounded-md overflow-hidden shrink-0 transition-transform duration-200 bg-white/5",
          isActive ? "scale-105" : "group-hover:scale-105"
        )}
      >
        {svgSrc ? (
          <Image
            src={svgSrc}
            alt={label}
            width={20}
            height={20}
            className="w-full h-full object-cover grayscale"
            priority
            unoptimized
          />
        ) : (
          <div className="w-full h-full bg-white/10 rounded-md" />
        )}
      </div>

      <span
        className={cn(
          "text-[11px] leading-tight whitespace-nowrap",
          isActive
            ? "font-bold text-sidebar-foreground"
            : "font-medium text-sidebar-foreground/90"
        )}
      >
        {label}
      </span>

      {badge && !isActive && (
        <span className="absolute -top-1.5 right-1 inline-flex items-center gap-0.5 rounded-full bg-foreground/10 px-1 py-px text-[8px] font-medium leading-none text-foreground/85 ring-1 ring-foreground/15 backdrop-blur-xs">
          <SparkleGenAI className="w-2 h-2 shrink-0" aria-hidden="true" />
          {badge}
        </span>
      )}

      {/* Dot aktif */}
      {isActive && (
        <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground shrink-0">
          <svg
            width="6"
            height="6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      )}
    </button>
  );
}

// ===========================================================================
// MoodBubbleIcon — thumbnail mungil di bubble chat user (setelah pilih mood)
// ===========================================================================
interface MoodBubbleIconProps {
  value: string;
  label: string;
}

export function MoodBubbleIcon({ value, label }: MoodBubbleIconProps) {
  const svgSrc = MOOD_SVG[value];
  if (!svgSrc) return null;

  return (
    <span className="inline-block w-5 h-5 rounded-md overflow-hidden shrink-0 align-middle bg-white/5">
      <Image
        src={svgSrc}
        alt={label}
        width={20}
        height={20}
        className="w-full h-full object-cover grayscale"
        priority
        unoptimized
      />
    </span>
  );
}
