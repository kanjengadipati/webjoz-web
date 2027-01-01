"use client";
import React from "react";
import { Pencil } from "lucide-react";
import { SOCIAL_PLATFORMS } from "./social-platforms";

export interface SocialExampleChipProps {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  isEN?: boolean;
  pill?: boolean;
  iconSize?: number;
  labelClass?: string;
  color?: string;
  borderColor?: string;
  showPencil?: boolean;
  className?: string;
}

/**
 * Chip/ikon contoh media sosial yang belum diisi.
 * Tidak menampilkan badge "Contoh": dibedakan lewat border putus-putus dan opacity redup,
 * lalu menjadi solid dengan ikon pensil saat di-hover.
 */
export function SocialExampleChip({
  icon: Icon,
  label,
  isEN = false,
  pill = true,
  iconSize = 14,
  labelClass = "text-xs",
  color = "var(--dt-text)",
  borderColor = "color-mix(in srgb, var(--dt-primary) 35%, transparent)",
  showPencil = true,
  className = "",
}: SocialExampleChipProps) {
  const title = isEN ? "Not set yet — click to add link" : "Belum diisi — klik untuk isi tautan";

  return (
    <span
      className={`group/chip relative inline-flex items-center justify-center ${
        pill ? "gap-1.5 rounded-full px-3 py-1.5 font-semibold" : "h-8 w-8 rounded-full"
      } opacity-60 hover:opacity-100 transition-opacity border border-dashed hover:border-solid ${className}`}
      style={{ borderColor, color, textDecoration: "none" }}
      title={title}
      aria-label={pill ? undefined : `${label} — ${title}`}
    >
      <Icon size={iconSize} />
      {pill && <span className={labelClass}>{label}</span>}
      {showPencil && (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-white opacity-0 shadow transition-opacity group-hover/chip:opacity-100"
        >
          <Pencil size={9} />
        </span>
      )}
    </span>
  );
}

const DEFAULT_EXAMPLE_KEYS = ["whatsapp", "instagram", "tiktok"] as const;

export function buildSocialExamples(
  links: Array<{ platform: string }> = [],
  opts: Omit<SocialExampleChipProps, "icon" | "label"> & {
    keys?: readonly string[];
    enabled?: boolean;
  } = {},
) {
  const { keys = DEFAULT_EXAMPLE_KEYS, enabled = true, ...chipProps } = opts;
  if (!enabled) return [];
  const used = new Set(links.map((l) => l.platform.toLowerCase()));
  return keys
    .filter((k) => !used.has(k.toLowerCase()) && !!SOCIAL_PLATFORMS[k.toLowerCase()])
    .map((key) => {
      const def = SOCIAL_PLATFORMS[key.toLowerCase()];
      return {
        platform: key,
        node: <SocialExampleChip icon={def.icon} label={def.label} {...chipProps} />,
      };
    });
}
