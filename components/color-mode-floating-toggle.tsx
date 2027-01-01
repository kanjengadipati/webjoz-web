"use client";

import { MoonIcon, SunIcon } from "webjoz-ui";

export type ColorModeToggleVariant = "circle" | "pill" | "capsule-glass" | "square-soft";

export const COLOR_MODE_TOGGLE_VARIANTS: {
  id: ColorModeToggleVariant;
  labelId: string;
  labelEn: string;
}[] = [
  { id: "circle", labelId: "Bulat", labelEn: "Circle" },
  { id: "pill", labelId: "Pill Teks", labelEn: "Pill Label" },
  { id: "capsule-glass", labelId: "Kapsul", labelEn: "Capsule" },
  { id: "square-soft", labelId: "Kotak", labelEn: "Square" },
];

export function normalizeColorModeToggleVariant(value?: string | null): ColorModeToggleVariant {
  if (value === "pill" || value === "capsule-glass" || value === "square-soft" || value === "circle") {
    return value;
  }
  return "circle";
}

interface ColorModeFloatingToggleProps {
  variant?: ColorModeToggleVariant | string | null;
  isDark: boolean;
  onToggle: () => void;
  isEN?: boolean;
  className?: string;
}

export function ColorModeFloatingToggle({
  variant,
  isDark,
  onToggle,
  isEN = false,
  className = "",
}: ColorModeFloatingToggleProps) {
  const resolvedVariant = normalizeColorModeToggleVariant(variant);
  const toggleLabel = isDark
    ? isEN ? "Switch to light mode" : "Ganti ke mode terang"
    : isEN ? "Switch to dark mode" : "Ganti ke mode gelap";

  if (resolvedVariant === "pill") {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
        className={`${className} flex items-center gap-1.5 h-9 px-3.5 rounded-full border backdrop-blur-md shadow-lg text-xs font-semibold transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
          isDark
            ? "bg-zinc-900/85 text-zinc-100 border-white/15 hover:bg-zinc-800"
            : "bg-white/90 text-zinc-900 border-zinc-900/15 hover:bg-white"
        }`}
      >
        {isDark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
        <span>{isDark ? (isEN ? "Light" : "Terang") : (isEN ? "Dark" : "Gelap")}</span>
      </button>
    );
  }

  if (resolvedVariant === "capsule-glass") {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
        className={`${className} flex items-center gap-1 p-1 rounded-full border backdrop-blur-xl shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
          isDark
            ? "bg-zinc-900/75 border-white/15"
            : "bg-white/75 border-zinc-900/15"
        }`}
      >
        <span
          className={`flex items-center justify-center w-7 h-7 rounded-full transition-colors ${
            !isDark
              ? "bg-zinc-900 text-amber-300 shadow-sm"
              : "text-zinc-400"
          }`}
        >
          <SunIcon size="sm" />
        </span>
        <span
          className={`flex items-center justify-center w-7 h-7 rounded-full transition-colors ${
            isDark
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500"
          }`}
        >
          <MoonIcon size="sm" />
        </span>
      </button>
    );
  }

  if (resolvedVariant === "square-soft") {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
        style={{ borderRadius: "0.75rem" }}
        className={`${className} flex items-center justify-center w-10 h-10 !rounded-xl border backdrop-blur-md shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
          isDark
            ? "bg-zinc-900/85 text-zinc-100 border-white/15 hover:bg-zinc-800"
            : "bg-white/90 text-zinc-900 border-zinc-900/15 hover:bg-white"
        }`}
      >
        {isDark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
      </button>
    );
  }

  // Default: "circle"
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={toggleLabel}
      title={toggleLabel}
      className={`${className} flex items-center justify-center w-10 h-10 rounded-full border backdrop-blur-md shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
        isDark
          ? "bg-zinc-900/85 text-zinc-100 border-white/15 hover:bg-zinc-800"
          : "bg-white/90 text-zinc-900 border-zinc-900/15 hover:bg-white"
      }`}
    >
      {isDark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
    </button>
  );
}
