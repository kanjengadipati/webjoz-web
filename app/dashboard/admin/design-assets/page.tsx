"use client";

import React, { useState, useEffect, useCallback } from "react";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/toast-provider";
import {
  ShieldAlert, Type, Palette, Layers, LayoutGrid,
  Eye, EyeOff, Trash2, Plus, RotateCcw, Search,
  Lock, Unlock, ChevronDown, Sun, Moon, Check,
  SlidersHorizontal, ArrowRight,
} from "lucide-react";
import {
  Card, CardContent, Button, Badge, Input, Separator,
} from "webjoz-ui";
import {
  getBuiltinTypographyPairings, getBuiltinColorPatterns, INDUSTRY_PRESETS,
  type TypographyPairing, type ColorPattern, type IndustryPreset,
  loadDesignAssetsConfig, loadBuiltinAssets, saveDesignAssetsConfig, resetDesignAssetsConfig,
  loadConfig, updateCache,
  REQUIRED_SECTIONS_DEFAULT,
  type DesignAssetsConfig,
} from "@/lib/design-assets-config";
import { useAuthToken } from "@/lib/auth-store";
import { useI18n } from "@/lib/i18n/context";
import { scoreDesignToken, scoreBadgeClass } from "@/lib/design-token-score";
import { SECTION_META, BODY_SECTION_KEYS, OPTIONAL_SECTION_KEYS } from "@/app/dashboard/sites/[id]/editor-utils";
import { loadGoogleFont } from "@/components/templates/helpers";
import { SECTION_VARIANT_OPTIONS } from "@/components/sections/variant-registry";
import { useConfirm } from "@/components/confirm-dialog";

const GOOGLE_FONTS_WHITELIST = [
  "Inter", "Roboto", "Open Sans", "Montserrat", "Lato",
  "Poppins", "Outfit", "Plus Jakarta Sans", "Work Sans", "DM Sans",
  "Playfair Display", "Merriweather", "Lora", "PT Serif",
  "Cinzel", "Cormorant Garamond", "Arvo",
  "Oswald", "Bebas Neue", "Space Grotesk",
  "Fraunces", "Bricolage Grotesque", "Sora", "Urbanist",
  "Schibsted Grotesk", "JetBrains Mono",
];

// All sections superadmin can manage (excludes seo — not a visual section)
const MANAGEABLE_SECTIONS = ["header", ...BODY_SECTION_KEYS, "footer"];

// ─── Variant wireframe previews ───────────────────────────────────────────────
function VariantPreview({ id }: { id: string }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" as const };
  const b = "bg-gradient-to-br from-primary/5 to-muted/20 text-muted-foreground/60";

  const diagrams: Record<string, React.ReactNode> = {
    // About
    "about-classic": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="8" y="8" width="64" height="6" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="18" width="48" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="8" y="25" width="52" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="8" y="32" width="40" height="4" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "about-split-image": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="8" width="34" height="32" rx="2" fill="currentColor" opacity=".15"/><rect x="44" y="10" width="32" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x="44" y="19" width="26" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="44" y="25" width="28" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="44" y="31" width="22" height="3" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "about-stat-heavy": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="8" y="6" width="64" height="6" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="18" width="18" height="12" rx="2" fill="currentColor" opacity=".2"/><rect x="31" y="18" width="18" height="12" rx="2" fill="currentColor" opacity=".2"/><rect x="54" y="18" width="18" height="12" rx="2" fill="currentColor" opacity=".2"/><rect x="12" y="35" width="56" height="3" rx="1" fill="currentColor" opacity=".12"/></svg>
    ),
    // Benefits
    "benefits-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x="30" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x="54" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x="6" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/><rect x="30" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/><rect x="54" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/></svg>
    ),
    "benefits-stat-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><text x="16" y="18" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".5">50+</text><rect x="30" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><text x="40" y="18" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".5">99%</text><rect x="54" y="6" width="20" height="18" rx="2" fill="currentColor" opacity=".15"/><text x="64" y="18" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".5">24h</text><rect x="6" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/><rect x="30" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/><rect x="54" y="28" width="20" height="14" rx="2" fill="currentColor" opacity=".1"/></svg>
    ),
    "benefits-checklist": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[8,16,24,32,40].map(y=><g key={y}><circle cx="14" cy={y+4} r="3" fill="currentColor" opacity=".3"/><rect x="22" y={y+2} width="44" height="4" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    // Testimonials
    "testimonials-carousel": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="12" y="8" width="56" height="26" rx="3" fill="currentColor" opacity=".12"/><rect x="18" y="14" width="44" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="18" y="20" width="36" height="3" rx="1" fill="currentColor" opacity=".15"/><circle cx="18" cy="38" r="3" fill="currentColor" opacity=".15"/><rect x="24" y="36" width="18" height="4" rx="1" fill="currentColor" opacity=".2"/><circle cx="36" cy="44" r="2" fill="currentColor" opacity=".3"/><circle cx="41" cy="44" r="2" fill="currentColor" opacity=".15"/><circle cx="46" cy="44" r="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "testimonials-compact": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,17,30].map(y=><g key={y}><circle cx="12" cy={y+7} r="5" fill="currentColor" opacity=".2"/><rect x="22" y={y+4} width="48" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="22" y={y+10} width="34" height="3" rx="1" fill="currentColor" opacity=".12"/></g>)}</svg>
    ),
    "testimonials-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="34" height="20" rx="2" fill="currentColor" opacity=".12"/><rect x="8" y="9" width="26" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="8" y="15" width="20" height="3" rx="1" fill="currentColor" opacity=".12"/><rect x="42" y="4" width="34" height="20" rx="2" fill="currentColor" opacity=".12"/><rect x="46" y="9" width="26" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="46" y="15" width="20" height="3" rx="1" fill="currentColor" opacity=".12"/><rect x="4" y="28" width="34" height="16" rx="2" fill="currentColor" opacity=".08"/><rect x="42" y="28" width="34" height="16" rx="2" fill="currentColor" opacity=".08"/></svg>
    ),
    // CTA
    "cta-banner": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="12" width="76" height="24" rx="3" fill="currentColor" opacity=".12"/><rect x="14" y="18" width="32" height="5" rx="1" fill="currentColor" opacity=".25"/><rect x="14" y="26" width="24" height="5" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),
    "cta-card": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="12" y="6" width="56" height="36" rx="4" fill="currentColor" opacity=".08"/><rect x="12" y="6" width="56" height="36" rx="4" {...s} opacity=".2"/><rect x="20" y="14" width="40" height="5" rx="1" fill="currentColor" opacity=".25"/><rect x="26" y="22" width="28" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="26" y="30" width="28" height="6" rx="2" fill="currentColor" opacity=".3"/></svg>
    ),
    "cta-centered": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="16" y="10" width="48" height="6" rx="1" fill="currentColor" opacity=".25"/><rect x="20" y="20" width="40" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="24" y="30" width="32" height="8" rx="3" fill="currentColor" opacity=".3"/></svg>
    ),
    // FAQ
    "faq-accordion": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,14,24,34].map((y,i)=><g key={y}><rect x="6" y={y} width="68" height="9" rx="2" fill="currentColor" opacity={i===0?".18":".1"}/><rect x="10" y={y+3} width="40" height="3" rx="1" fill="currentColor" opacity=".25"/><text x="68" y={y+7} fontSize="8" fill="currentColor" opacity=".4">{i===0?"▲":"▼"}</text></g>)}</svg>
    ),
    "faq-simple": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,16,28,40].map(y=><g key={y}><rect x="6" y={y} width="48" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y={y+6} width="60" height="3" rx="1" fill="currentColor" opacity=".12"/></g>)}</svg>
    ),
    "faq-columns": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="34" height="8" rx="2" fill="currentColor" opacity=".15"/><rect x="4" y="17" width="34" height="8" rx="2" fill="currentColor" opacity=".1"/><rect x="4" y="28" width="34" height="8" rx="2" fill="currentColor" opacity=".1"/><rect x="42" y="6" width="34" height="8" rx="2" fill="currentColor" opacity=".15"/><rect x="42" y="17" width="34" height="8" rx="2" fill="currentColor" opacity=".1"/><rect x="42" y="28" width="34" height="8" rx="2" fill="currentColor" opacity=".1"/></svg>
    ),
    // Gallery
    "gallery-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,28,52].map(x=><rect key={`${x}${y}`} x={x} y={y} width="22" height="18" rx="2" fill="currentColor" opacity=".2"/>))}</svg>
    ),
    "gallery-masonry": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="22" height="28" rx="2" fill="currentColor" opacity=".2"/><rect x="30" y="4" width="22" height="18" rx="2" fill="currentColor" opacity=".2"/><rect x="56" y="4" width="22" height="24" rx="2" fill="currentColor" opacity=".2"/><rect x="30" y="26" width="22" height="16" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "gallery-carousel": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="10" y="6" width="60" height="30" rx="3" fill="currentColor" opacity=".2"/><text x="8" y="25" fontSize="12" fill="currentColor" opacity=".5">‹</text><text x="68" y="25" fontSize="12" fill="currentColor" opacity=".5">›</text><circle cx="33" cy="42" r="2" fill="currentColor" opacity=".4"/><circle cx="40" cy="42" r="2" fill="currentColor" opacity=".2"/><circle cx="47" cy="42" r="2" fill="currentColor" opacity=".2"/></svg>
    ),
    // Menu
    "menu-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,28,52].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="22" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x={x+2} y={y+11} width="18" height="3" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),
    "menu-compact": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,12,20,28,36].map(y=><g key={y}><rect x="6" y={y} width="48" height="6" rx="1" fill="currentColor" opacity=".1"/><rect x="8" y={y+2} width="28" height="2" rx="1" fill="currentColor" opacity=".25"/><rect x="58" y={y+1} width="14" height="4" rx="1" fill="currentColor" opacity=".2"/></g>)}</svg>
    ),
    "menu-cards": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,42].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="32" height="18" rx="3" fill="currentColor" opacity=".12" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.2"/><rect x={x} y={y} width="32" height="10" rx="3" fill="currentColor" opacity=".15"/><rect x={x+2} y={y+12} width="22" height="2" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),
    "menu-text-list": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,14,22,30,38].map(y=><g key={y}><rect x="6" y={y} width="44" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x="54" y={y} width="20" height="3" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "menu-compact-list": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,14,24,34].map(y=><g key={y}><rect x="4" y={y} width="10" height="8" rx="1" fill="currentColor" opacity=".2"/><rect x="18" y={y+1} width="36" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x="58" y={y+1} width="16" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="18" y={y+5} width="24" height="2" rx="1" fill="currentColor" opacity=".12"/></g>)}</svg>
    ),
    "menu-tabs-by-category": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".3"/><rect x="25" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".12"/><rect x="46" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".12"/><rect x="4" y="14" width="72" height="1" fill="currentColor" opacity=".2"/>{[18,28,38].map(y=><g key={y}><rect x="6" y={y} width="48" height="6" rx="1" fill="currentColor" opacity=".1"/><rect x="8" y={y+2} width="28" height="2" rx="1" fill="currentColor" opacity=".2"/></g>)}</svg>
    ),
    "menu-accordion-by-category": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,18,32].map((y,i)=><g key={y}><rect x="4" y={y} width="72" height="11" rx="2" fill="currentColor" opacity={i===0?".18":".1"}/><rect x="8" y={y+4} width="36" height="3" rx="1" fill="currentColor" opacity=".25"/><text x="70" y={y+9} fontSize="8" fill="currentColor" opacity=".4">{i===0?"▲":"▼"}</text>{i===0&&<><rect x="8" y="18" width="48" height="2" rx="1" fill="currentColor" opacity=".1"/><rect x="8" y="22" width="40" height="2" rx="1" fill="currentColor" opacity=".1"/></>}</g>)}</svg>
    ),
    "menu-bento-photo-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="36" height="22" rx="2" fill="currentColor" opacity=".2"/><rect x="42" y="2" width="36" height="10" rx="2" fill="currentColor" opacity=".15"/><rect x="42" y="14" width="17" height="10" rx="2" fill="currentColor" opacity=".15"/><rect x="61" y="14" width="17" height="10" rx="2" fill="currentColor" opacity=".12"/><rect x="2" y="26" width="17" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x="21" y="26" width="17" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="42" y="26" width="36" height="18" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "menu-visual-showcase-hero": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="72" height="22" rx="3" fill="currentColor" opacity=".2"/><rect x="4" y="4" width="72" height="8" rx="3" fill="currentColor" opacity=".1"/><rect x="8" y="14" width="20" height="2" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="18" width="14" height="2" rx="1" fill="currentColor" opacity=".2"/><rect x="4" y="30" width="22" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="29" y="30" width="22" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="54" y="30" width="22" height="14" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "menu-sidebar-scrollspy-photo": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="4" width="16" height="40" rx="2" fill="currentColor" opacity=".1"/>{[6,12,18,24,30,36].map(y=><rect key={y} x="4" y={y} width="12" height="3" rx="1" fill="currentColor" opacity=".2"/>)}<rect x="22" y="4" width="26" height="18" rx="2" fill="currentColor" opacity=".18"/><rect x="52" y="4" width="26" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="22" y="26" width="26" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="26" width="26" height="18" rx="2" fill="currentColor" opacity=".18"/></svg>
    ),
    "menu-horizontal-swipe-carousel": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="72" height="34" rx="3" fill="currentColor" opacity=".18"/><rect x="4" y="4" width="72" height="12" rx="3" fill="currentColor" opacity=".1"/><text x="8" y="14" fontSize="8" fill="currentColor" opacity=".5">‹</text><text x="68" y="14" fontSize="8" fill="currentColor" opacity=".5">›</text><rect x="8" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="30" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".15"/><circle cx="30" cy="42" r="2" fill="currentColor" opacity=".4"/><circle cx="40" cy="42" r="2" fill="currentColor" opacity=".2"/><circle cx="50" cy="42" r="2" fill="currentColor" opacity=".2"/></svg>
    ),
    "menu-masonry-flow": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="4" width="24" height="18" rx="2" fill="currentColor" opacity=".18"/><rect x="28" y="4" width="24" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="54" y="4" width="24" height="26" rx="2" fill="currentColor" opacity=".2"/><rect x="2" y="24" width="24" height="20" rx="2" fill="currentColor" opacity=".15"/><rect x="28" y="20" width="24" height="24" rx="2" fill="currentColor" opacity=".18"/></svg>
    ),
    // Catalog
    "catalog-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,28,52].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="22" height="18" rx="2" fill="currentColor" opacity=".15"/><rect x={x+2} y={y+11} width="18" height="3" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),
    "catalog-compact": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,12,20,28,36].map(y=><g key={y}><rect x="6" y={y} width="52" height="6" rx="1" fill="currentColor" opacity=".1"/><rect x="8" y={y+2} width="28" height="2" rx="1" fill="currentColor" opacity=".25"/><rect x="58" y={y+1} width="14" height="4" rx="1" fill="currentColor" opacity=".2"/></g>)}</svg>
    ),
    "catalog-cards": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,42].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="32" height="18" rx="3" fill="currentColor" opacity=".12" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.2"/><rect x={x} y={y} width="32" height="10" rx="3" fill="currentColor" opacity=".15"/><rect x={x+2} y={y+12} width="22" height="2" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),
    "catalog-grid-dense": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,21,38].map(y=>[4,22,40,58].map(x=><rect key={`${x}${y}`} x={x} y={y} width="16" height="15" rx="1" fill="currentColor" opacity=".15"/>))}</svg>
    ),
    "catalog-showcase-featured": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="44" height="32" rx="3" fill="currentColor" opacity=".2"/><rect x="4" y="4" width="44" height="12" rx="3" fill="currentColor" opacity=".1"/><text x="8" y="14" fontSize="6" fill="currentColor" opacity=".5">★ UNGGULAN</text><rect x="52" y="4" width="24" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="21" width="24" height="14" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "catalog-tabs-by-category": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".3"/><rect x="25" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".12"/><rect x="46" y="4" width="18" height="7" rx="2" fill="currentColor" opacity=".12"/><rect x="4" y="14" width="72" height="1" fill="currentColor" opacity=".2"/>{[4,28].map(y=>[4,28,52].map(x=><rect key={`${x}${y}`} x={x} y={y+16} width="22" height="14" rx="2" fill="currentColor" opacity=".12"/>))}</svg>
    ),
    "catalog-editorial-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="4" width="36" height="26" rx="2" fill="currentColor" opacity=".2"/><rect x="42" y="4" width="36" height="12" rx="2" fill="currentColor" opacity=".15"/><rect x="42" y="18" width="17" height="12" rx="2" fill="currentColor" opacity=".12"/><rect x="61" y="18" width="17" height="12" rx="2" fill="currentColor" opacity=".15"/><rect x="2" y="32" width="17" height="12" rx="2" fill="currentColor" opacity=".12"/><rect x="21" y="32" width="17" height="12" rx="2" fill="currentColor" opacity=".15"/><rect x="42" y="32" width="36" height="12" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "catalog-masonry-flow": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="4" width="24" height="18" rx="2" fill="currentColor" opacity=".18"/><rect x="28" y="4" width="24" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="54" y="4" width="24" height="26" rx="2" fill="currentColor" opacity=".2"/><rect x="2" y="24" width="24" height="20" rx="2" fill="currentColor" opacity=".15"/><rect x="28" y="20" width="24" height="24" rx="2" fill="currentColor" opacity=".18"/></svg>
    ),
    "catalog-instagram-square-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[2,20,38].map(y=>[2,20,38,56].map(x=><rect key={`${x}${y}`} x={x} y={y} width="16" height="14" rx="2" fill="currentColor" opacity=".15"/>))}</svg>
    ),
    "catalog-split-hero-catalog": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="46" height="44" rx="3" fill="currentColor" opacity=".2"/><rect x="2" y="2" width="46" height="10" rx="3" fill="currentColor" opacity=".1"/><rect x="6" y="16" width="14" height="2" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y="22" width="24" height="2" rx="1" fill="currentColor" opacity=".2"/><rect x="6" y="28" width="20" height="2" rx="1" fill="currentColor" opacity=".15"/><rect x="52" y="2" width="26" height="20" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="24" width="26" height="20" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "catalog-neo-brutalist-matrix": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="4" width="24" height="18" rx="1" fill="currentColor" opacity=".18" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".3"/><rect x="30" y="2" width="22" height="14" rx="1" fill="currentColor" opacity=".12" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".2"/><rect x="56" y="6" width="22" height="18" rx="1" fill="currentColor" opacity=".15" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".25"/><rect x="2" y="26" width="22" height="18" rx="1" fill="currentColor" opacity=".12" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".2"/><rect x="30" y="20" width="22" height="18" rx="1" fill="currentColor" opacity=".18" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".3"/><rect x="56" y="28" width="22" height="14" rx="1" fill="currentColor" opacity=".12" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".2"/></svg>
    ),
    "catalog-horizontal-swipe-carousel": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="72" height="34" rx="3" fill="currentColor" opacity=".18"/><rect x="4" y="4" width="72" height="12" rx="3" fill="currentColor" opacity=".1"/><text x="8" y="14" fontSize="8" fill="currentColor" opacity=".5">‹</text><text x="68" y="14" fontSize="8" fill="currentColor" opacity=".5">›</text><rect x="8" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="30" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="20" width="18" height="14" rx="2" fill="currentColor" opacity=".15"/><circle cx="30" cy="42" r="2" fill="currentColor" opacity=".4"/><circle cx="40" cy="42" r="2" fill="currentColor" opacity=".2"/><circle cx="50" cy="42" r="2" fill="currentColor" opacity=".2"/></svg>
    ),
    "catalog-product-table": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="72" height="36" rx="2" fill="currentColor" opacity=".08"/><rect x="4" y="6" width="72" height="8" rx="2" fill="currentColor" opacity=".2"/><line x1="4" y1="14" x2="76" y2="14" stroke="currentColor" strokeWidth="0.5" opacity=".25"/><line x1="34" y1="6" x2="34" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="55" y1="6" x2="55" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/>{[20,28,36].map(y=><g key={y}><rect x="8" y={y-2} width="20" height="3" rx="1" fill="currentColor" opacity=".22"/><rect x="38" y={y-2} width="12" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="59" y={y-2} width="10" height="3" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "catalog-spotlight": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="24" rx="3" fill="currentColor" opacity=".22"/><rect x="2" y="2" width="76" height="8" rx="3" fill="currentColor" opacity=".1"/><rect x="6" y="16" width="26" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y="22" width="18" height="2.5" rx="1" fill="currentColor" opacity=".18"/><rect x="2" y="30" width="24" height="16" rx="2" fill="currentColor" opacity=".14"/><rect x="28" y="30" width="24" height="16" rx="2" fill="currentColor" opacity=".14"/><rect x="54" y="30" width="24" height="16" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    // Contact
    "contact-classic-split": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".08" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".2"/>{[10,19,28,37].map(y=><rect key={y} x="8" y={y} width="26" height="5" rx="1" fill="currentColor" opacity=".12"/>)}<rect x="42" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".08"/><rect x="46" y="10" width="26" height="4" rx="1" fill="currentColor" opacity=".2"/>{[16,22,28,34].map(y=><rect key={y} x="46" y={y} width="22" height="3" rx="1" fill="currentColor" opacity=".12"/>)}</svg>
    ),
    "contact-minimal-centered": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="20" y="6" width="40" height="6" rx="1" fill="currentColor" opacity=".25"/><rect x="24" y="16" width="14" height="4" rx="1" fill="currentColor" opacity=".2"/><rect x="24" y="22" width="18" height="4" rx="1" fill="currentColor" opacity=".2"/><rect x="24" y="28" width="16" height="4" rx="1" fill="currentColor" opacity=".2"/><rect x="24" y="38" width="32" height="6" rx="2" fill="currentColor" opacity=".25"/></svg>
    ),
    "contact-overlay-map": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".08"/>{[[10,10],[25,25],[45,15],[60,30],[20,38]].map(([x,y])=><circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="currentColor" opacity=".15"/>)}<line x1="2" y1="2" x2="76" y2="44" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".05"/><rect x="10" y="14" width="28" height="20" rx="3" fill="currentColor" opacity=".25" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".3"/><rect x="13" y="18" width="20" height="3" rx="1" fill="currentColor" opacity=".3"/><rect x="13" y="24" width="16" height="2" rx="1" fill="currentColor" opacity=".2"/></svg>
    ),
    "contact-bento-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="34" height="20" rx="3" fill="currentColor" opacity=".15"/><rect x="42" y="4" width="34" height="9" rx="2" fill="currentColor" opacity=".12"/><rect x="42" y="16" width="34" height="9" rx="2" fill="currentColor" opacity=".12"/><rect x="4" y="28" width="16" height="16" rx="2" fill="currentColor" opacity=".1"/><rect x="24" y="28" width="16" height="16" rx="2" fill="currentColor" opacity=".1"/><rect x="44" y="28" width="32" height="16" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "contact-dark-split": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".2"/><rect x="2" y="2" width="36" height="44" rx="3" fill="currentColor" opacity=".1"/><rect x="8" y="10" width="24" height="5" rx="1" fill="currentColor" opacity=".3"/>{[18,24,30].map(y=><rect key={y} x="8" y={y} width="20" height="3" rx="1" fill="currentColor" opacity=".2"/>)}<rect x="44" y="8" width="28" height="32" rx="2" fill="currentColor" opacity=".08" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".2"/>{[12,20,28,36].map(y=><rect key={y} x="48" y={y} width="20" height="4" rx="1" fill="currentColor" opacity=".12"/>)}</svg>
    ),
    "contact-whatsapp-direct": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="12" y="8" width="56" height="32" rx="3" fill="currentColor" opacity=".12"/><circle cx="40" cy="18" r="6" fill="currentColor" opacity=".3"/><rect x="22" y="28" width="36" height="6" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),

    // About (extended)
    "about-timeline": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><line x1="16" y1="6" x2="16" y2="42" stroke="currentColor" strokeWidth="1.5" opacity=".2"/>{[10,24,38].map(y=><g key={y}><circle cx="16" cy={y} r="3" fill="currentColor" opacity=".4"/><rect x="24" y={y-3} width="16" height="3" rx="1" fill="currentColor" opacity=".3"/><rect x="24" y={y+2} width="46" height="3" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "about-team-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,26].map(y=>[6,30,54].map(x=><g key={`${x}${y}`}><circle cx={x+8} cy={y+6} r="5" fill="currentColor" opacity=".25"/><rect x={x+2} y={y+13} width="14" height="2.5" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),

    // Benefits (extended)
    "benefits-featured-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="34" height="36" rx="3" fill="currentColor" opacity=".2"/><circle cx="14" cy="16" r="4" fill="currentColor" opacity=".4"/><rect x="10" y="24" width="22" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="10" y="31" width="18" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="42" y="6" width="34" height="16" rx="2" fill="currentColor" opacity=".12"/><rect x="42" y="26" width="34" height="16" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "benefits-icon-row": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><line x1="8" y1="24" x2="72" y2="24" stroke="currentColor" strokeWidth="0.5" opacity=".2"/>{[14,40,66].map(x=><g key={x}><circle cx={x} cy="18" r="6" fill="currentColor" opacity=".25"/><circle cx={x} cy="18" r="3" fill="currentColor" opacity=".4"/><rect x={x-8} y="28" width="16" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x={x-6} y="33" width="12" height="2" rx="1" fill="currentColor" opacity=".12"/></g>)}</svg>
    ),
    "benefits-comparison-table": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="72" height="36" rx="2" fill="currentColor" opacity=".08"/><line x1="4" y1="16" x2="76" y2="16" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="28" y1="6" x2="28" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="52" y1="6" x2="52" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/>{[22,30,38].map(y=><g key={y}><rect x="8" y={y-2} width="16" height="2.5" rx="1" fill="currentColor" opacity=".15"/><circle cx="40" cy={y} r="2" fill="currentColor" opacity=".3"/><circle cx="64" cy={y} r="2" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "benefits-bento-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="44" height="22" rx="2" fill="currentColor" opacity=".2"/><rect x="52" y="4" width="24" height="22" rx="2" fill="currentColor" opacity=".12"/><rect x="4" y="30" width="22" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="30" y="30" width="46" height="14" rx="2" fill="currentColor" opacity=".18"/></svg>
    ),
    "benefits-trust-bar": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="14" width="76" height="20" rx="3" fill="currentColor" opacity=".12"/>{[12,30,48,66].map(x=><g key={x}><circle cx={x} cy="24" r="3.5" fill="currentColor" opacity=".3"/><rect x={x-6} y="30" width="12" height="2" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),

    // Testimonials (extended)
    "testimonials-logo-wall": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[8,26].map(y=>[6,30,54].map(x=><rect key={`${x}${y}`} x={x} y={y} width="20" height="12" rx="2" fill="currentColor" opacity=".15"/>))}</svg>
    ),
    "testimonials-featured-spotlight": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="6" width="68" height="36" rx="3" fill="currentColor" opacity=".12"/><circle cx="18" cy="18" r="6" fill="currentColor" opacity=".25"/><text x="18" y="16" fontSize="10" textAnchor="middle" fill="currentColor" opacity=".5">“</text><rect x="28" y="14" width="40" height="4" rx="1" fill="currentColor" opacity=".25"/><rect x="28" y="21" width="34" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="28" y="30" width="20" height="3" rx="1" fill="currentColor" opacity=".2"/></svg>
    ),
    "testimonials-google-reviews": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="8" width="68" height="32" rx="3" fill="currentColor" opacity=".12"/><circle cx="16" cy="18" r="5" fill="currentColor" opacity=".2"/><rect x="25" y="14" width="24" height="3" rx="1" fill="currentColor" opacity=".25"/><text x="25" y="24" fontSize="6" fill="currentColor" opacity=".5">★★★★★</text><circle cx="64" cy="18" r="4" fill="currentColor" opacity=".2"/><text x="64" y="21" fontSize="7" textAnchor="middle" fill="currentColor" opacity=".6">G</text></svg>
    ),
    "testimonials-video-wall": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,28].map(y=>[4,28,52].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="22" height="18" rx="2" fill="currentColor" opacity=".16"/><circle cx={x+11} cy={y+9} r="4.5" fill="currentColor" opacity=".3"/><path d={`M${x+9.5} ${y+7} l4 ${2} l-4 ${2} z`} fill="currentColor" opacity=".5"/><rect x={x+2} y={y+14} width="12" height="2" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),

    // CTA (extended)
    "cta-split-image": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="38" height="36" rx="2" fill="currentColor" opacity=".1"/><rect x="8" y="12" width="28" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="20" width="22" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="8" y="28" width="18" height="6" rx="2" fill="currentColor" opacity=".3"/><rect x="46" y="6" width="30" height="36" rx="2" fill="currentColor" opacity=".18"/></svg>
    ),
    "cta-inline-lead-form": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".1"/><rect x="8" y="14" width="26" height="5" rx="1" fill="currentColor" opacity=".25"/><rect x="8" y="22" width="20" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="42" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".08"/><rect x="46" y="10" width="26" height="6" rx="1" fill="currentColor" opacity=".15"/><rect x="46" y="18" width="26" height="6" rx="1" fill="currentColor" opacity=".15"/><rect x="46" y="26" width="26" height="6" rx="1" fill="currentColor" opacity=".3"/></svg>
    ),

    // FAQ (extended)
    "faq-sidebar-category": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="22" height="36" rx="2" fill="currentColor" opacity=".12"/>{[12,20,28].map(y=><rect key={y} x="7" y={y} width="16" height="4" rx="1" fill="currentColor" opacity={y===12?".3":".15"}/>)}<rect x="30" y="6" width="46" height="10" rx="2" fill="currentColor" opacity=".15"/><rect x="30" y="19" width="46" height="10" rx="2" fill="currentColor" opacity=".1"/><rect x="30" y="32" width="46" height="10" rx="2" fill="currentColor" opacity=".1"/></svg>
    ),
    "faq-two-column-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,26].map(y=>[4,42].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="34" height="16" rx="2" fill="currentColor" opacity=".12"/><rect x={x+4} y={y+3} width="22" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x={x+4} y={y+8} width="26" height="4" rx="1" fill="currentColor" opacity=".1"/></g>))}</svg>
    ),
    "faq-chat-bubble-style": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="20" y="6" width="54" height="12" rx="3" fill="currentColor" opacity=".2"/><rect x="24" y="10" width="42" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y="22" width="54" height="18" rx="3" fill="currentColor" opacity=".12"/><rect x="10" y="26" width="44" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="10" y="32" width="36" height="3" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),

    // Gallery (extended)
    "gallery-lightbox-story": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="4" width="68" height="34" rx="3" fill="currentColor" opacity=".2"/><circle cx="40" cy="18" r="6" fill="currentColor" opacity=".3"/><text x="40" y="21" fontSize="8" textAnchor="middle" fill="currentColor" opacity=".6">▶</text><rect x="12" y="32" width="30" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x="12" y="42" width="56" height="2" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "gallery-video-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[2,25].map(y=>[2,27,52].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="24" height="20" rx="2" fill="currentColor" opacity=".18"/><circle cx={x+12} cy={y+10} r="5" fill="currentColor" opacity=".3"/><path d={`M${x+10} ${y+7.5} l5 ${2.5} l-5 ${2.5} z`} fill="currentColor" opacity=".55"/></g>))}</svg>
    ),

    // Works
    "works-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,26].map(y=>[4,28,52].map(x=><g key={`${x}${y}`}><rect x={x} y={y} width="22" height="14" rx="2" fill="currentColor" opacity=".2"/><rect x={x} y={y+16} width="16" height="2.5" rx="1" fill="currentColor" opacity=".2"/></g>))}</svg>
    ),
    "works-masonry": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="22" height="26" rx="2" fill="currentColor" opacity=".2"/><rect x="30" y="4" width="22" height="16" rx="2" fill="currentColor" opacity=".2"/><rect x="56" y="4" width="22" height="22" rx="2" fill="currentColor" opacity=".2"/><rect x="30" y="24" width="22" height="18" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "works-featured-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="44" height="40" rx="3" fill="currentColor" opacity=".2"/><rect x="8" y="32" width="24" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="52" y="4" width="24" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="26" width="24" height="18" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "works-showcase-featured": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="72" height="22" rx="3" fill="currentColor" opacity=".2"/><rect x="8" y="16" width="28" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="4" y="30" width="34" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="42" y="30" width="34" height="14" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),

    // Stats
    "stats-counter-row": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><line x1="28" y1="12" x2="28" y2="36" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="52" y1="12" x2="52" y2="36" stroke="currentColor" strokeWidth="0.5" opacity=".2"/>{[14,40,66].map((x,i)=><g key={x}><text x={x} y="22" textAnchor="middle" fontSize="9" fontWeight="bold" fill="currentColor" opacity=".5">{["99%","10k","24h"][i]}</text><rect x={x-8} y="26" width="16" height="3" rx="1" fill="currentColor" opacity=".2"/></g>)}</svg>
    ),
    "stats-card-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,42].map(x=>[4,26].map(y=><rect key={`${x}${y}`} x={x} y={y} width="34" height="18" rx="2" fill="currentColor" opacity=".15"/>))}</svg>
    ),
    "stats-minimal-split": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="8" width="30" height="6" rx="1" fill="currentColor" opacity=".3"/><rect x="4" y="17" width="26" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="42" y="6" width="16" height="16" rx="2" fill="currentColor" opacity=".15"/><rect x="61" y="6" width="16" height="16" rx="2" fill="currentColor" opacity=".15"/><rect x="42" y="26" width="16" height="16" rx="2" fill="currentColor" opacity=".15"/><rect x="61" y="26" width="16" height="16" rx="2" fill="currentColor" opacity=".15"/></svg>
    ),
    "stats-big-number-spotlight": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><text x="24" y="26" fontSize="18" fontWeight="bold" fill="currentColor" opacity=".6">99%</text><rect x="6" y="32" width="34" height="4" rx="1" fill="currentColor" opacity=".25"/><rect x="48" y="8" width="28" height="14" rx="2" fill="currentColor" opacity=".12"/><rect x="48" y="26" width="28" height="14" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),

    // Partners
    "partners-logo-wall": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,26].map(y=>[4,24,44,64].map(x=><rect key={`${x}${y}`} x={x} y={y} width="16" height="14" rx="2" fill="currentColor" opacity=".15"/>))}</svg>
    ),
    "partners-marquee": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><line x1="0" y1="12" x2="80" y2="12" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="0" y1="36" x2="80" y2="36" stroke="currentColor" strokeWidth="0.5" opacity=".2"/>{[2,22,42,62].map(x=><rect key={x} x={x} y="16" width="16" height="16" rx="2" fill="currentColor" opacity=".2"/>)}</svg>
    ),
    "partners-pill-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[8,26].map(y=>[4,30,56].map(x=><rect key={`${x}${y}`} x={x} y={y} width="22" height="12" rx="6" fill="currentColor" opacity=".18"/>))}</svg>
    ),
    "partners-featured-collab-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="40" height="40" rx="3" fill="currentColor" opacity=".2"/><rect x="8" y="8" width="18" height="12" rx="2" fill="currentColor" opacity=".3"/><rect x="8" y="24" width="24" height="4" rx="1" fill="currentColor" opacity=".25"/><rect x="48" y="4" width="28" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="48" y="26" width="28" height="18" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),

    // Pricing
    "pricing-cards": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,28,52].map((x,i)=><rect key={x} x={x} y={i===1?4:8} width="22" height={i===1?38:34} rx="2" fill="currentColor" opacity={i===1?.22:.12} stroke="currentColor" strokeWidth={i===1?0.8:0} strokeOpacity={i===1?.4:0}/>)}</svg>
    ),
    "pricing-horizontal-rows": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,20,34].map(y=><rect key={y} x="4" y={y} width="72" height="10" rx="2" fill="currentColor" opacity=".12"/>)}</svg>
    ),
    "pricing-comparison-table": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="72" height="36" rx="2" fill="currentColor" opacity=".08"/><line x1="4" y1="16" x2="76" y2="16" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="28" y1="6" x2="28" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><line x1="52" y1="6" x2="52" y2="42" stroke="currentColor" strokeWidth="0.5" opacity=".2"/></svg>
    ),
    "pricing-single-tier-highlight": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="16" y="4" width="48" height="40" rx="3" fill="currentColor" opacity=".2" stroke="currentColor" strokeWidth="1" strokeOpacity=".3"/><rect x="22" y="10" width="36" height="5" rx="1" fill="currentColor" opacity=".3"/><text x="40" y="25" fontSize="10" fontWeight="bold" textAnchor="middle" fill="currentColor" opacity=".6">$49</text><rect x="24" y="30" width="32" height="7" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),

    // Header
    "header-left-logo-inline-nav": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="16" width="72" height="16" rx="2" fill="currentColor" opacity=".1"/><circle cx="10" cy="24" r="3" fill="currentColor" opacity=".4"/><rect x="16" y="22" width="10" height="4" rx="1" fill="currentColor" opacity=".25"/><rect x="36" y="22" width="20" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="62" y="20" width="10" height="8" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),
    "header-centered-logo": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><circle cx="40" cy="14" r="5" fill="currentColor" opacity=".4"/><rect x="32" y="22" width="16" height="3" rx="1" fill="currentColor" opacity=".25"/><line x1="16" y1="30" x2="64" y2="30" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><rect x="20" y="34" width="40" height="3" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "header-transparent-overlay": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="72" height="40" rx="2" fill="currentColor" opacity=".18"/><rect x="4" y="4" width="72" height="12" rx="2" fill="currentColor" opacity=".1" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".2"/><circle cx="10" cy="10" r="2.5" fill="currentColor" opacity=".4"/><rect x="15" y="9" width="8" height="2" rx="1" fill="currentColor" opacity=".3"/><rect x="58" y="7" width="12" height="6" rx="1.5" fill="currentColor" opacity=".35"/></svg>
    ),
    "header-logo-with-cta-button": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="14" width="72" height="20" rx="2" fill="currentColor" opacity=".12"/><circle cx="12" cy="24" r="4" fill="currentColor" opacity=".4"/><rect x="20" y="22" width="12" height="4" rx="1" fill="currentColor" opacity=".25"/><rect x="52" y="19" width="20" height="10" rx="2" fill="currentColor" opacity=".4"/></svg>
    ),
    "header-stacked-logo-tagline": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><circle cx="40" cy="12" r="5" fill="currentColor" opacity=".4"/><rect x="30" y="20" width="20" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="26" y="27" width="28" height="2.5" rx="1" fill="currentColor" opacity=".15"/><rect x="20" y="35" width="40" height="3" rx="1" fill="currentColor" opacity=".12"/></svg>
    ),

    // Footer
    "footer-minimal-band": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="18" width="72" height="14" rx="2" fill="currentColor" opacity=".2"/><circle cx="10" cy="25" r="2.5" fill="currentColor" opacity=".4"/><rect x="16" y="24" width="16" height="2" rx="1" fill="currentColor" opacity=".2"/><rect x="50" y="24" width="22" height="2" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "footer-columns-with-nav": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="20" height="26" rx="2" fill="currentColor" opacity=".15"/>{[28,44,60].map(x=><g key={x}><rect x={x} y="6" width="14" height="4" rx="1" fill="currentColor" opacity=".25"/>{[13,19,25].map(y=><rect key={y} x={x} y={y} width="12" height="2.5" rx="1" fill="currentColor" opacity=".12"/>)}</g>)}<line x1="4" y1="36" x2="76" y2="36" stroke="currentColor" strokeWidth="0.5" opacity=".2"/><rect x="4" y="40" width="24" height="2" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),
    "footer-columns-with-social": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="8" width="28" height="24" rx="2" fill="currentColor" opacity=".12"/>{[36,56].map(x=><g key={x}><rect x={x} y="8" width="16" height="4" rx="1" fill="currentColor" opacity=".2"/>{[15,22].map(y=><rect key={y} x={x} y={y} width="14" height="2.5" rx="1" fill="currentColor" opacity=".12"/>)}</g>)}<circle cx="12" cy="38" r="2.5" fill="currentColor" opacity=".3"/><circle cx="19" cy="38" r="2.5" fill="currentColor" opacity=".3"/><circle cx="26" cy="38" r="2.5" fill="currentColor" opacity=".3"/><line x1="4" y1="34" x2="76" y2="34" stroke="currentColor" strokeWidth="0.5" opacity=".2"/></svg>
    ),
    "footer-dark-contrast-band": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="6" width="76" height="36" rx="3" fill="currentColor" opacity=".35"/><rect x="8" y="12" width="24" height="4" rx="1" fill="currentColor" opacity=".5"/><rect x="8" y="19" width="36" height="2.5" rx="1" fill="currentColor" opacity=".25"/><rect x="8" y="32" width="20" height="2" rx="1" fill="currentColor" opacity=".2"/><circle cx="62" cy="14" r="3" fill="currentColor" opacity=".4"/><circle cx="70" cy="14" r="3" fill="currentColor" opacity=".4"/></svg>
    ),
    "footer-location-and-hours": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".15"/><rect x="8" y="10" width="16" height="3.5" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="16" width="24" height="2.5" rx="1" fill="currentColor" opacity=".15"/><rect x="8" y="22" width="20" height="2.5" rx="1" fill="currentColor" opacity=".15"/><rect x="42" y="6" width="34" height="36" rx="2" fill="currentColor" opacity=".1"/><rect x="46" y="10" width="18" height="3.5" rx="1" fill="currentColor" opacity=".3"/><rect x="46" y="16" width="22" height="2.5" rx="1" fill="currentColor" opacity=".15"/><rect x="46" y="22" width="20" height="2.5" rx="1" fill="currentColor" opacity=".15"/></svg>
    ),

    // Hero (18 variants)
    "hero-centered": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="20" y="8" width="40" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="14" y="17" width="52" height="4" rx="1" fill="currentColor" opacity=".2"/><rect x="24" y="24" width="32" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="28" y="32" width="24" height="8" rx="2" fill="currentColor" opacity=".4"/></svg>
    ),
    "hero-split": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="8" width="34" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="4" y="17" width="30" height="4" rx="1" fill="currentColor" opacity=".2"/><rect x="4" y="24" width="22" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="4" y="32" width="18" height="7" rx="2" fill="currentColor" opacity=".35"/><rect x="42" y="6" width="34" height="36" rx="3" fill="currentColor" opacity=".2"/></svg>
    ),
    "hero-full-bleed": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".25"/><rect x="12" y="14" width="44" height="6" rx="1" fill="currentColor" opacity=".5"/><rect x="12" y="23" width="32" height="3.5" rx="1" fill="currentColor" opacity=".35"/><rect x="12" y="30" width="22" height="7" rx="2" fill="currentColor" opacity=".6"/></svg>
    ),
    "hero-minimal": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="8" y="12" width="56" height="7" rx="1" fill="currentColor" opacity=".3"/><rect x="8" y="22" width="42" height="4" rx="1" fill="currentColor" opacity=".15"/><rect x="8" y="30" width="16" height="2" rx="1" fill="currentColor" opacity=".25"/></svg>
    ),
    "hero-minimalist-elegant": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><text x="40" y="20" fontSize="11" fontStyle="italic" textAnchor="middle" fill="currentColor" opacity=".45">Editorial</text><line x1="24" y1="24" x2="56" y2="24" stroke="currentColor" strokeWidth="0.5" opacity=".3"/><rect x="20" y="28" width="40" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="32" y="34" width="16" height="5" rx="1" fill="currentColor" opacity=".25"/></svg>
    ),
    "hero-tech-saas": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="28" y="4" width="24" height="3" rx="1.5" fill="currentColor" opacity=".25"/><rect x="16" y="10" width="48" height="5" rx="1" fill="currentColor" opacity=".35"/><rect x="22" y="17" width="36" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="30" y="23" width="20" height="5" rx="2" fill="currentColor" opacity=".35"/><rect x="10" y="31" width="60" height="15" rx="3" fill="currentColor" opacity=".15" stroke="currentColor" strokeWidth="0.5" strokeOpacity=".3"/></svg>
    ),
    "hero-neo-brutalist": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="40" height="22" rx="1" fill="currentColor" opacity=".25" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".4"/><rect x="8" y="10" width="30" height="5" rx="1" fill="currentColor" opacity=".4"/><rect x="8" y="18" width="18" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x="48" y="12" width="28" height="28" rx="1" fill="currentColor" opacity=".18" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".4"/></svg>
    ),
    "hero-bento-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="44" height="24" rx="2" fill="currentColor" opacity=".2"/><rect x="52" y="4" width="24" height="14" rx="2" fill="currentColor" opacity=".15"/><rect x="52" y="21" width="24" height="23" rx="2" fill="currentColor" opacity=".15"/><rect x="4" y="31" width="22" height="13" rx="2" fill="currentColor" opacity=".12"/><rect x="29" y="31" width="19" height="13" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-split-editorial": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><text x="6" y="18" fontSize="12" fontWeight="bold" fill="currentColor" opacity=".4">ISSUE</text><rect x="6" y="24" width="32" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="6" y="30" width="24" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="42" y="4" width="34" height="40" rx="2" fill="currentColor" opacity=".22"/></svg>
    ),
    "hero-natural-organic": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><ellipse cx="58" cy="24" rx="18" ry="18" fill="currentColor" opacity=".18"/><rect x="6" y="10" width="32" height="6" rx="2" fill="currentColor" opacity=".3"/><rect x="6" y="19" width="28" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="6" y="25" width="22" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="6" y="32" width="18" height="6" rx="3" fill="currentColor" opacity=".3"/></svg>
    ),
    "hero-personal-billboard": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><circle cx="20" cy="20" r="13" fill="currentColor" opacity=".22"/><circle cx="16" cy="16" r="4.5" fill="currentColor" opacity=".32"/><rect x="14" y="24" width="12" height="6" rx="3" fill="currentColor" opacity=".2"/><rect x="40" y="8" width="34" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="40" y="17" width="28" height="3.5" rx="1" fill="currentColor" opacity=".2"/><rect x="40" y="23" width="30" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="40" y="30" width="16" height="6" rx="2" fill="currentColor" opacity=".3"/><rect x="58" y="30" width="12" height="6" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-portrait-showcase": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="2" width="30" height="44" rx="3" fill="currentColor" opacity=".16"/><rect x="9" y="8" width="20" height="16" rx="2" fill="currentColor" opacity=".28"/><circle cx="15" cy="13" r="2.5" fill="currentColor" opacity=".4"/><rect x="9" y="29" width="14" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="9" y="35" width="18" height="3" rx="1" fill="currentColor" opacity=".14"/><rect x="38" y="10" width="36" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="38" y="19" width="20" height="4" rx="2" fill="currentColor" opacity=".25"/><rect x="38" y="26" width="30" height="3.5" rx="1" fill="currentColor" opacity=".18"/><rect x="38" y="32" width="14" height="6" rx="2" fill="currentColor" opacity=".3"/><rect x="54" y="32" width="14" height="6" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-work-preview-strip": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="5" width="40" height="6" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y="14" width="30" height="3" rx="1" fill="currentColor" opacity=".18"/>{[6,30,54].map(x=><g key={x}><rect x={x} y={22} width="22" height="14" rx="2" fill="currentColor" opacity=".2"/><rect x={x+2} y={25} width="12" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x={x+2} y={32} width="14" height="2.5" rx="1" fill="currentColor" opacity=".14"/></g>)}</svg>
    ),
    "hero-chronology-badge": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="6" width="22" height="6" rx="3" fill="currentColor" opacity=".28"/><rect x="6" y="15" width="44" height="6" rx="1" fill="currentColor" opacity=".35"/>{[24,31,38].map(y=><g key={y}><circle cx="9" cy={y} r="1.8" fill="currentColor" opacity=".4"/><rect x="14" y={y-1.5} width="30" height="3" rx="1" fill="currentColor" opacity=".16"/></g>)}<rect x="52" y="8" width="24" height="32" rx="2" fill="currentColor" opacity=".15"/><rect x="56" y="13" width="16" height="3.5" rx="1" fill="currentColor" opacity=".25"/><rect x="56" y="19" width="12" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="56" y="26" width="16" height="4" rx="2" fill="currentColor" opacity=".22"/><rect x="56" y="33" width="8" height="3" rx="1" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-floating-card": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".18"/><rect x="8" y="20" width="30" height="22" rx="2" fill="currentColor" opacity=".55"/><rect x="12" y="24" width="18" height="2.5" rx="1" fill="currentColor" opacity=".25"/><rect x="12" y="29" width="22" height="2" rx="1" fill="currentColor" opacity=".2"/><rect x="12" y="35" width="12" height="4" rx="1" fill="currentColor" opacity=".35"/></svg>
    ),
    "hero-arch-portrait": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="10" width="34" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="6" y="19" width="28" height="3.5" rx="1" fill="currentColor" opacity=".2"/><rect x="6" y="25" width="24" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="6" y="32" width="18" height="7" rx="2" fill="currentColor" opacity=".35"/><path d="M44 42V20a14 14 0 0 1 28 0v22z" fill="currentColor" opacity=".22"/><rect x="40" y="34" width="14" height="5" rx="2.5" fill="currentColor" opacity=".5"/></svg>
    ),
    "hero-collage-mosaic": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="8" width="28" height="5" rx="1" fill="currentColor" opacity=".35"/><rect x="4" y="16" width="24" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="4" y="23" width="18" height="3" rx="1" fill="currentColor" opacity=".15"/><rect x="4" y="31" width="14" height="6" rx="2" fill="currentColor" opacity=".32"/><rect x="36" y="4" width="18" height="40" rx="2" fill="currentColor" opacity=".25"/><rect x="57" y="4" width="19" height="19" rx="2" fill="currentColor" opacity=".18"/><rect x="57" y="25" width="19" height="19" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-proof-bar": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="6" y="6" width="44" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="6" y="15" width="30" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="6" y="20" width="16" height="5" rx="2" fill="currentColor" opacity=".35"/><line x1="6" y1="31" x2="74" y2="31" stroke="currentColor" strokeWidth=".5" opacity=".2"/>{[6,24,42,60].map(x=><g key={x}><rect x={x} y="34" width="10" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x={x} y="41" width="7" height="2" rx="1" fill="currentColor" opacity=".14"/></g>)}</svg>
    ),
    "hero-video-bg": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".16"/><circle cx="69" cy="9" r="5" fill="currentColor" opacity=".28"/><path d="M67.5 7.2v3.6l3-1.8z" fill="currentColor" opacity=".55"/><rect x="8" y="14" width="34" height="6" rx="1" fill="currentColor" opacity=".5"/><rect x="8" y="24" width="26" height="3" rx="1" fill="currentColor" opacity=".26"/><rect x="8" y="30" width="18" height="6" rx="2" fill="currentColor" opacity=".42"/><rect x="8" y="40" width="64" height="1" rx=".5" fill="currentColor" opacity=".12"/></svg>
    ),
    "hero-booking-form": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="5" y="8" width="30" height="6" rx="1" fill="currentColor" opacity=".38"/><rect x="5" y="18" width="24" height="3" rx="1" fill="currentColor" opacity=".2"/><rect x="5" y="24" width="20" height="3" rx="1" fill="currentColor" opacity=".14"/><rect x="5" y="32" width="14" height="6" rx="2" fill="currentColor" opacity=".3"/><rect x="40" y="5" width="35" height="38" rx="3" fill="currentColor" opacity=".14" stroke="currentColor" strokeWidth=".5" strokeOpacity=".2"/><rect x="44" y="9" width="14" height="3" rx="1" fill="currentColor" opacity=".3"/><rect x="44" y="16" width="27" height="5" rx="1" fill="currentColor" opacity=".2"/><rect x="44" y="24" width="12" height="5" rx="1" fill="currentColor" opacity=".2"/><rect x="58" y="24" width="13" height="5" rx="1" fill="currentColor" opacity=".2"/><rect x="44" y="32" width="27" height="5" rx="1" fill="currentColor" opacity=".2"/><rect x="44" y="39" width="27" height="3" rx="1.5" fill="currentColor" opacity=".4"/></svg>
    ),
    "hero-location-map": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="5" y="8" width="28" height="6" rx="1" fill="currentColor" opacity=".38"/><rect x="5" y="18" width="24" height="3" rx="1" fill="currentColor" opacity=".2"/><circle cx="7.5" cy="26" r="2.5" fill="currentColor" opacity=".24"/><rect x="12" y="25" width="18" height="2.5" rx="1" fill="currentColor" opacity=".18"/><circle cx="7.5" cy="33" r="2.5" fill="currentColor" opacity=".24"/><rect x="12" y="32" width="16" height="2.5" rx="1" fill="currentColor" opacity=".18"/><circle cx="7.5" cy="40" r="2.5" fill="currentColor" opacity=".24"/><rect x="12" y="39" width="14" height="2.5" rx="1" fill="currentColor" opacity=".18"/><rect x="40" y="4" width="36" height="40" rx="3" fill="currentColor" opacity=".13" stroke="currentColor" strokeWidth=".5" strokeOpacity=".2"/><path d="M44 14h28M44 24h28M44 34h28M50 8v32M62 8v32M69 8v32" stroke="currentColor" strokeWidth=".6" strokeOpacity=".14"/><circle cx="58" cy="24" r="3" fill="currentColor" opacity=".45"/></svg>
    ),
    "hero-editorial-asymmetric": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="6" width="16" height="3" rx="1.5" fill="currentColor" opacity=".4"/><rect x="4" y="12" width="34" height="7" rx="1" fill="currentColor" opacity=".35"/><rect x="4" y="22" width="26" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="4" y="30" width="14" height="6" rx="3" fill="currentColor" opacity=".35"/><rect x="44" y="8" width="32" height="20" rx="2" fill="currentColor" opacity=".2" stroke="currentColor" strokeWidth=".5" strokeOpacity=".3"/><rect x="38" y="22" width="28" height="18" rx="2" fill="currentColor" opacity=".28" stroke="currentColor" strokeWidth=".5" strokeOpacity=".4"/></svg>
    ),
    "hero-floating-layers": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="10" width="28" height="6" rx="1" fill="currentColor" opacity=".35"/><rect x="4" y="19" width="22" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="42" y="4" width="32" height="18" rx="2" fill="currentColor" opacity=".15" transform="rotate(-6 42 4)"/><rect x="38" y="14" width="32" height="20" rx="2" fill="currentColor" opacity=".26" transform="rotate(-3 38 14)"/><rect x="52" y="26" width="18" height="16" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),
    "hero-cinematic-immersive": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="4" fill="currentColor" opacity=".25" stroke="currentColor" strokeWidth=".7" strokeOpacity=".35"/><rect x="6" y="6" width="16" height="3" rx="1.5" fill="currentColor" opacity=".4"/><rect x="6" y="26" width="18" height="4" rx="2" fill="currentColor" opacity=".45"/><rect x="6" y="33" width="36" height="7" rx="1" fill="currentColor" opacity=".6"/><rect x="52" y="34" width="22" height="6" rx="3" fill="currentColor" opacity=".5"/></svg>
    ),
    "hero-visual-mosaic": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="14" width="32" height="8" rx="1" fill="currentColor" opacity=".4"/><rect x="4" y="25" width="24" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="4" y="34" width="12" height="3" rx="1" fill="currentColor" opacity=".25"/><line x1="40" y1="2" x2="40" y2="46" stroke="currentColor" strokeWidth=".5" opacity=".2"/><rect x="42" y="2" width="16" height="18" rx="1" fill="currentColor" opacity=".25"/><rect x="60" y="2" width="18" height="24" rx="1" fill="currentColor" opacity=".2"/><rect x="42" y="22" width="16" height="24" rx="1" fill="currentColor" opacity=".2"/><rect x="60" y="28" width="18" height="18" rx="1" fill="currentColor" opacity=".25"/></svg>
    ),
    "hero-bento-hero": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="20" y="4" width="40" height="5" rx="1" fill="currentColor" opacity=".35"/><rect x="28" y="11" width="24" height="2.5" rx="1" fill="currentColor" opacity=".18"/><rect x="4" y="18" width="28" height="26" rx="2" fill="currentColor" opacity=".25"/><rect x="34" y="18" width="22" height="12" rx="2" fill="currentColor" opacity=".2"/><rect x="58" y="18" width="18" height="12" rx="2" fill="currentColor" opacity=".3"/><rect x="34" y="32" width="18" height="12" rx="2" fill="currentColor" opacity=".28"/><rect x="54" y="32" width="22" height="12" rx="2" fill="currentColor" opacity=".16"/></svg>
    ),

    // Hero effects (6)
    "hero-effect-modern-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".16"/><path d="M42 8h24M42 14h24M42 20h24M42 26h24M42 32h24M42 38h24M46 6v34M54 6v34M62 6v34" stroke="currentColor" strokeWidth=".7" strokeOpacity=".12"/><rect x="46" y="8" width="20" height="12" rx="1" fill="currentColor" opacity=".16"/><rect x="10" y="12" width="26" height="6" rx="1" fill="currentColor" opacity=".32"/><rect x="10" y="21" width="20" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="10" y="28" width="14" height="5" rx="1" fill="currentColor" opacity=".25"/></svg>
    ),
    "hero-effect-glassmorphism": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".18"/><circle cx="66" cy="16" r="9" fill="currentColor" opacity=".2"/><circle cx="60" cy="34" r="5" fill="currentColor" opacity=".12"/><rect x="8" y="10" width="42" height="28" rx="3" fill="currentColor" opacity=".1" stroke="currentColor" strokeWidth=".6" strokeOpacity=".22"/><rect x="12" y="16" width="26" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x="12" y="24" width="20" height="3" rx="1" fill="currentColor" opacity=".18"/><rect x="12" y="30" width="16" height="4" rx="1" fill="currentColor" opacity=".22"/></svg>
    ),
    "hero-effect-neobrutalism": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="5" width="38" height="20" rx="1" fill="currentColor" opacity=".25" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".45"/><rect x="8" y="9" width="30" height="5" rx="1" fill="currentColor" opacity=".4"/><rect x="8" y="17" width="14" height="5" rx="1" fill="currentColor" opacity=".3"/><rect x="46" y="10" width="30" height="30" rx="1" fill="currentColor" opacity=".16" stroke="currentColor" strokeWidth="1.5" strokeOpacity=".45"/><rect x="50" y="18" width="22" height="6" rx="1" fill="currentColor" opacity=".4"/><rect x="50" y="28" width="10" height="3" rx="1" fill="currentColor" opacity=".2"/></svg>
    ),
    "hero-effect-scanlines": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[7,11,15,19,23,27,31,35,39].map(y=><rect key={y} x="4" y={y} width="72" height=".7" fill="currentColor" opacity=".16"/>)}<rect x="10" y="12" width="34" height="6" rx="1" fill="currentColor" opacity=".4"/><rect x="10" y="21" width="26" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x="10" y="27" width="16" height="7" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),
    "hero-effect-starfield": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="2" y="2" width="76" height="44" rx="3" fill="currentColor" opacity=".2"/>{[[10,30],[16,36],[26,34],[44,40],[52,36],[62,40],[70,34],[68,12],[12,10],[30,9],[58,8],[36,14],[24,8]].map((d,i)=><circle key={i} cx={d[0]} cy={d[1]} r="1" fill="currentColor" opacity={i%2? ".25":".4"}/>)}<rect x="14" y="12" width="36" height="6" rx="1" fill="currentColor" opacity=".45"/><rect x="14" y="21" width="24" height="3" rx="1" fill="currentColor" opacity=".3"/><rect x="14" y="28" width="28" height="8" rx="2" fill="currentColor" opacity=".35"/></svg>
    ),
    "hero-effect-retro-paper": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><g transform="rotate(-1.5 40 24)"><rect x="2" y="2" width="76" height="44" rx="2" fill="currentColor" opacity=".14"/>{[14,24,38,52,62,22,58,40].map((x,i)=><circle key={i} cx={x} cy={[10,18,34,26,14,38,30,8][i]} r="1" fill="currentColor" opacity=".22"/>)}<rect x="14" y="14" width="36" height="6" rx="1" fill="currentColor" opacity=".38"/><rect x="14" y="23" width="26" height="3" rx="1" fill="currentColor" opacity=".22"/><rect x="14" y="29" width="18" height="8" rx="2" fill="currentColor" opacity=".3"/></g></svg>
    ),

    // Blog
    "blog-grid": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[4,28,52].map(x=><g key={x}><rect x={x} y="8" width="22" height="14" rx="2" fill="currentColor" opacity=".2"/><rect x={x} y="25" width="18" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x={x} y={30} width="14" height="2" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "blog-list": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,20,34].map(y=><g key={y}><rect x="6" y={y} width="14" height="10" rx="1" fill="currentColor" opacity=".2"/><rect x="24" y={y+1} width="36" height="3" rx="1" fill="currentColor" opacity=".25"/><rect x="24" y={y+5} width="24" height="2" rx="1" fill="currentColor" opacity=".15"/></g>)}</svg>
    ),
    "blog-featured": (
      <svg viewBox="0 0 80 48" className="w-full h-full"><rect x="4" y="4" width="44" height="40" rx="2" fill="currentColor" opacity=".2"/><rect x="8" y="28" width="28" height="4" rx="1" fill="currentColor" opacity=".3"/><rect x="52" y="4" width="24" height="18" rx="2" fill="currentColor" opacity=".12"/><rect x="52" y="26" width="24" height="18" rx="2" fill="currentColor" opacity=".12"/></svg>
    ),
    "blog-minimal": (
      <svg viewBox="0 0 80 48" className="w-full h-full">{[6,16,26,36].map(y=><g key={y}><rect x="6" y={y} width="14" height="2.5" rx="1" fill="currentColor" opacity=".15"/><rect x="24" y={y} width="46" height="2.5" rx="1" fill="currentColor" opacity=".25"/><line x1="6" y1={y+6} x2="74" y2={y+6} stroke="currentColor" strokeWidth="0.5" opacity=".1"/></g>)}</svg>
    ),
  };

  const diagram = diagrams[id];
  return (
    <div className={`h-16 flex items-center justify-center ${diagram ? "bg-gradient-to-br from-primary/5 to-muted/30" : "bg-muted/20"} text-muted-foreground/60`}>
      {diagram ?? <span className="text-[10px] font-mono opacity-40">{id}</span>}
    </div>
  );
}

type Tab = "sections" | "pairings" | "patterns" | "presets";

// ─── Colour swatch strip ──────────────────────────────────────────────────────
function PaletteStrip({ palette }: { palette: ColorPattern["palette"] }) {
  return (
    <div className="flex gap-1.5">
      {(["primary", "accent", "background", "surface", "text"] as const).map((k) => (
        <div
          key={k}
          className="size-5 rounded-full border border-border shadow-sm shrink-0"
          style={{ background: palette[k] }}
          title={`${k}: ${palette[k]}`}
        />
      ))}
    </div>
  );
}

// ─── Hidden / visible badge ───────────────────────────────────────────────────
function VisibilityBadge({ hidden }: { hidden: boolean }) {
  const { t } = useI18n();
  return hidden ? (
    <Badge variant="outline" className="text-[10px] border-destructive/40 text-destructive gap-1 font-semibold">
      <EyeOff className="size-2.5" /> {t("dashboard.adminDesignAssets.hidden")}
    </Badge>
  ) : (
    <Badge variant="outline" className="text-[10px] border-green-500/40 text-green-500 gap-1 font-semibold">
      <Eye className="size-2.5" /> {t("dashboard.adminDesignAssets.active")}
    </Badge>
  );
}

// ─── Section Anatomy Blueprint Preview ───────────────────────────────────────
function SectionBlueprintPreview({ sectionKey }: { sectionKey: string }) {
  switch (sectionKey) {
    case "header":
      return (
        <div className="w-full h-full flex flex-col justify-between p-3 select-none">
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-card/80 border border-border/40 shadow-xs">
            <div className="flex items-center gap-1.5">
              <div className="size-2.5 rounded-full bg-primary" />
              <div className="w-8 h-1 rounded-full bg-foreground/70" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-1 rounded-full bg-muted-foreground/40" />
              <div className="w-5 h-1 rounded-full bg-muted-foreground/40" />
              <div className="w-6 h-1 rounded-full bg-muted-foreground/40" />
            </div>
            <div className="w-7 h-2.5 rounded-full bg-primary flex items-center justify-center">
              <div className="w-3.5 h-0.5 rounded-full bg-primary-foreground" />
            </div>
          </div>
          <div className="flex justify-center">
            <span className="text-[9px] font-mono text-muted-foreground/60 uppercase tracking-widest">Global Navigation Bar</span>
          </div>
        </div>
      );

    case "hero":
      return (
        <div className="w-full h-full flex items-center justify-between px-4 py-2 gap-3 select-none">
          <div className="flex-1 space-y-1.5">
            <div className="inline-flex px-1.5 py-0.5 rounded-full bg-primary/15 border border-primary/30">
              <div className="w-6 h-1 rounded-full bg-primary" />
            </div>
            <div className="space-y-1">
              <div className="w-4/5 h-2 rounded-sm bg-foreground/80 font-bold" />
              <div className="w-3/5 h-1.5 rounded-sm bg-foreground/60" />
            </div>
            <div className="w-full h-1 rounded-full bg-muted-foreground/30" />
            <div className="flex gap-1.5 pt-0.5">
              <div className="w-8 h-3 rounded-md bg-primary" />
              <div className="w-7 h-3 rounded-md border border-border/80 bg-background/50" />
            </div>
          </div>
          <div className="w-20 h-16 rounded-lg bg-gradient-to-br from-primary/10 via-muted/40 to-background border border-border/60 p-1.5 flex flex-col justify-between shadow-xs">
            <div className="flex items-center gap-1">
              <div className="size-1.5 rounded-full bg-red-400/60" />
              <div className="size-1.5 rounded-full bg-yellow-400/60" />
              <div className="size-1.5 rounded-full bg-green-400/60" />
            </div>
            <div className="size-6 rounded-full bg-primary/20 self-center flex items-center justify-center">
              <div className="size-2.5 rounded-full bg-primary" />
            </div>
            <div className="w-full h-1 rounded-full bg-muted-foreground/20" />
          </div>
        </div>
      );

    case "about":
      return (
        <div className="w-full h-full flex items-center justify-between px-4 py-2.5 gap-3 select-none">
          <div className="w-18 h-16 rounded-lg bg-muted/60 border border-border/60 p-2 flex flex-col items-center justify-center gap-1 shadow-xs shrink-0">
            <div className="size-6 rounded-full bg-primary/15 flex items-center justify-center">
              <div className="size-3 rounded-full bg-primary/40" />
            </div>
            <div className="w-8 h-1 rounded-full bg-muted-foreground/40" />
          </div>
          <div className="flex-1 space-y-1.5">
            <div className="w-12 h-1.5 rounded-sm bg-primary/80" />
            <div className="w-4/5 h-2 rounded-sm bg-foreground/80" />
            <div className="space-y-0.5">
              <div className="w-full h-1 rounded-full bg-muted-foreground/30" />
              <div className="w-5/6 h-1 rounded-full bg-muted-foreground/20" />
            </div>
            <div className="flex gap-2 pt-0.5">
              <div className="flex items-center gap-1">
                <div className="size-1.5 rounded-full bg-green-500" />
                <div className="w-6 h-1 rounded-full bg-foreground/60" />
              </div>
              <div className="flex items-center gap-1">
                <div className="size-1.5 rounded-full bg-green-500" />
                <div className="w-7 h-1 rounded-full bg-foreground/60" />
              </div>
            </div>
          </div>
        </div>
      );

    case "benefits":
      return (
        <div className="w-full h-full flex flex-col justify-center px-3 py-2 gap-1.5 select-none">
          <div className="flex items-center justify-center gap-1">
            <div className="w-16 h-1.5 rounded-full bg-foreground/80" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-1.5 rounded-md bg-card/70 border border-border/50 flex flex-col gap-1">
                <div className="size-3 rounded-full bg-primary/25 flex items-center justify-center">
                  <div className="size-1.5 rounded-full bg-primary" />
                </div>
                <div className="w-full h-1 rounded-full bg-foreground/70" />
                <div className="w-4/5 h-0.5 rounded-full bg-muted-foreground/30" />
              </div>
            ))}
          </div>
        </div>
      );

    case "stats":
      return (
        <div className="w-full h-full flex items-center justify-center px-4 py-2 gap-2 select-none">
          {[
            { val: "99%", lbl: "Kepuasan" },
            { val: "10k+", lbl: "Pengguna" },
            { val: "24/7", lbl: "Dukungan" },
          ].map((s, i) => (
            <div key={i} className="flex-1 p-2 rounded-lg bg-card/70 border border-border/40 text-center flex flex-col items-center justify-center gap-0.5">
              <span className="text-[12px] font-black tracking-tight leading-none text-primary">{s.val}</span>
              <span className="text-[7px] font-medium text-muted-foreground uppercase">{s.lbl}</span>
            </div>
          ))}
        </div>
      );

    case "testimonials":
      return (
        <div className="w-full h-full flex flex-col justify-center px-4 py-2 select-none">
          <div className="p-2 rounded-lg bg-card/80 border border-border/50 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex gap-0.5 text-amber-400 text-[8px] leading-none">★★★★★</div>
              <div className="w-8 h-1 rounded-full bg-muted-foreground/30" />
            </div>
            <div className="space-y-0.5">
              <div className="w-full h-1 rounded-full bg-foreground/70" />
              <div className="w-4/5 h-1 rounded-full bg-foreground/40" />
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              <div className="size-3 rounded-full bg-primary/30" />
              <div className="w-12 h-1 rounded-full bg-foreground/80" />
            </div>
          </div>
        </div>
      );

    case "menu":
      return (
        <div className="w-full h-full flex flex-col justify-center px-4 py-2 gap-1.5 select-none">
          <div className="flex items-center justify-between border-b border-border/40 pb-1">
            <div className="w-12 h-1.5 rounded-full bg-foreground/80 font-bold" />
            <div className="px-1 py-0.2 rounded bg-amber-500/15 text-[6px] font-bold text-amber-500">FAVORIT</div>
          </div>
          <div className="space-y-1">
            {[
              { w: "45%", p: "28k" },
              { w: "55%", p: "35k" },
              { w: "40%", p: "22k" },
            ].map((it, i) => (
              <div key={i} className="flex items-center justify-between gap-1 text-[8px]">
                <div className="h-1 rounded-full bg-foreground/70" style={{ width: it.w }} />
                <div className="flex-1 border-b border-dotted border-border/60 mx-1" />
                <span className="font-mono text-[7px] font-bold text-primary">{it.p}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case "catalog":
      return (
        <div className="w-full h-full flex items-center justify-center px-3 py-2 gap-1.5 select-none">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex-1 rounded-md bg-card/80 border border-border/50 overflow-hidden shadow-xs">
              <div className="h-7 bg-muted/60 flex items-center justify-center">
                <div className="size-3 rounded-full bg-foreground/10" />
              </div>
              <div className="p-1 space-y-0.5">
                <div className="w-full h-1 rounded-full bg-foreground/70" />
                <div className="flex items-center justify-between pt-0.5">
                  <div className="w-4 h-1 rounded-full bg-primary" />
                  <div className="size-2 rounded-xs bg-primary/30" />
                </div>
              </div>
            </div>
          ))}
        </div>
      );

    case "gallery":
      return (
        <div className="w-full h-full grid grid-cols-3 gap-1.5 p-3 select-none">
          <div className="col-span-2 rounded-md bg-muted/70 border border-border/50 flex items-center justify-center">
            <div className="size-4 rounded-full bg-foreground/10" />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex-1 rounded-md bg-muted/50 border border-border/50" />
            <div className="flex-1 rounded-md bg-muted/50 border border-border/50" />
          </div>
        </div>
      );

    case "works":
      return (
        <div className="w-full h-full flex items-center justify-center px-4 py-2 gap-2 select-none">
          {[1, 2].map((i) => (
            <div key={i} className="flex-1 rounded-lg bg-card/80 border border-border/50 p-1.5 space-y-1 shadow-xs">
              <div className="h-8 rounded bg-muted/60 flex items-center justify-center">
                <div className="w-6 h-2 rounded-full bg-primary/20" />
              </div>
              <div className="w-3/4 h-1.5 rounded-full bg-foreground/80" />
              <div className="w-1/2 h-1 rounded-full bg-muted-foreground/30" />
            </div>
          ))}
        </div>
      );

    case "partners":
      return (
        <div className="w-full h-full flex flex-col justify-center px-4 py-2 gap-2 select-none">
          <div className="w-20 h-1.5 rounded-full bg-muted-foreground/40 self-center" />
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-2 py-1.5 rounded-md bg-card/60 border border-border/40 flex items-center justify-center">
                <div className="w-7 h-2 rounded-full bg-muted-foreground/30" />
              </div>
            ))}
          </div>
        </div>
      );

    case "pricing":
      return (
        <div className="w-full h-full flex items-center justify-center px-3 py-2 gap-1.5 select-none">
          {[
            { tier: "Free", price: "$0", featured: false },
            { tier: "Pro", price: "$19", featured: true },
            { tier: "Biz", price: "$49", featured: false },
          ].map((p, i) => (
            <div
              key={i}
              className={`flex-1 rounded-md p-1.5 flex flex-col items-center gap-0.5 shadow-xs ${
                p.featured
                  ? "bg-primary/10 border border-primary/50 ring-1 ring-primary/20"
                  : "bg-card/70 border border-border/40"
              }`}
            >
              {p.featured && (
                <span className="text-[5px] font-black uppercase text-primary tracking-wider">TOP</span>
              )}
              <span className="text-[8px] font-black text-foreground">{p.price}</span>
              <div className="w-4/5 h-0.5 rounded-full bg-muted-foreground/30" />
              <div className="w-3/5 h-0.5 rounded-full bg-muted-foreground/20" />
            </div>
          ))}
        </div>
      );

    case "blog":
      return (
        <div className="w-full h-full flex items-center justify-center px-4 py-2 gap-2 select-none">
          {[1, 2].map((i) => (
            <div key={i} className="flex-1 rounded-md bg-card/70 border border-border/50 p-1.5 space-y-1">
              <div className="h-6 rounded bg-muted/60" />
              <div className="w-5 h-1 rounded-full bg-primary/60" />
              <div className="w-4/5 h-1.5 rounded-full bg-foreground/75" />
            </div>
          ))}
        </div>
      );

    case "faq":
      return (
        <div className="w-full h-full flex flex-col justify-center px-4 py-2 gap-1 select-none">
          <div className="p-1 rounded bg-card/80 border border-primary/30 space-y-0.5">
            <div className="flex items-center justify-between">
              <div className="w-3/5 h-1.5 rounded-full bg-foreground/80 font-bold" />
              <span className="text-[7px] text-primary leading-none">▲</span>
            </div>
            <div className="w-4/5 h-1 rounded-full bg-muted-foreground/40" />
          </div>
          <div className="p-1 rounded bg-card/40 border border-border/30 flex items-center justify-between">
            <div className="w-1/2 h-1.5 rounded-full bg-foreground/60" />
            <span className="text-[7px] text-muted-foreground leading-none">▼</span>
          </div>
          <div className="p-1 rounded bg-card/40 border border-border/30 flex items-center justify-between">
            <div className="w-2/5 h-1.5 rounded-full bg-foreground/60" />
            <span className="text-[7px] text-muted-foreground leading-none">▼</span>
          </div>
        </div>
      );

    case "cta":
      return (
        <div className="w-full h-full flex flex-col items-center justify-center px-4 py-2 bg-gradient-to-r from-primary/10 via-accent/15 to-primary/10 select-none text-center gap-1.5">
          <div className="inline-flex px-1.5 py-0.5 rounded-full bg-primary/20 border border-primary/40">
            <div className="w-8 h-1 rounded-full bg-primary font-bold" />
          </div>
          <div className="w-3/5 h-2 rounded-full bg-foreground/90 font-black" />
          <div className="w-2/5 h-1 rounded-full bg-muted-foreground/40" />
          <div className="px-3 py-1 rounded-full bg-primary text-primary-foreground shadow-xs">
            <div className="w-8 h-1 rounded-full bg-primary-foreground" />
          </div>
        </div>
      );

    case "contact":
      return (
        <div className="w-full h-full flex items-center justify-between px-4 py-2 gap-2 select-none">
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-1">
              <div className="size-2 rounded-full bg-green-500" />
              <div className="w-10 h-1 rounded-full bg-foreground/70" />
            </div>
            <div className="flex items-center gap-1">
              <div className="size-2 rounded-full bg-blue-500" />
              <div className="w-12 h-1 rounded-full bg-foreground/70" />
            </div>
            <div className="w-14 h-1 rounded-full bg-muted-foreground/30" />
          </div>
          <div className="w-24 rounded-md bg-card/90 border border-border/60 p-1.5 space-y-1 shadow-xs">
            <div className="w-full h-2 rounded bg-muted/60 border border-border/30" />
            <div className="w-full h-2 rounded bg-muted/60 border border-border/30" />
            <div className="w-8 h-2 rounded bg-primary self-end" />
          </div>
        </div>
      );

    case "footer":
      return (
        <div className="w-full h-full flex flex-col justify-between px-4 py-2 bg-zinc-950 text-white select-none">
          <div className="grid grid-cols-4 gap-2 pt-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-0.5">
                <div className="w-full h-1 rounded-full bg-white/70" />
                <div className="w-3/4 h-0.5 rounded-full bg-white/30" />
                <div className="w-1/2 h-0.5 rounded-full bg-white/20" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-1">
            <div className="w-16 h-0.5 rounded-full bg-white/30" />
            <div className="flex gap-1">
              <div className="size-1.5 rounded-full bg-white/40" />
              <div className="size-1.5 rounded-full bg-white/40" />
              <div className="size-1.5 rounded-full bg-white/40" />
            </div>
          </div>
        </div>
      );

    default:
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-3 select-none">
          <div className="w-16 h-2 rounded-full bg-foreground/50 mb-1" />
          <div className="w-24 h-1 rounded-full bg-muted-foreground/30" />
        </div>
      );
  }
}

// ─── Section Flow Ribbon ──────────────────────────────────────────────────────
function SectionFlowRibbon({
  sections,
  hiddenSections,
  requiredSections,
  onSelectSection,
}: {
  sections: string[];
  hiddenSections: Set<string>;
  requiredSections: Set<string>;
  onSelectSection?: (key: string) => void;
}) {
  const { t } = useI18n();
  const activeCount = sections.filter((s) => !hiddenSections.has(s)).length;
  const requiredCount = sections.filter((s) => requiredSections.has(s)).length;
  const hiddenCount = hiddenSections.size;

  return (
    <div className="p-4 rounded-xl border border-border/50 bg-gradient-to-r from-card via-muted/20 to-card shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-primary animate-pulse" />
          <p className="text-xs font-bold uppercase tracking-wider text-foreground">
            {t("dashboard.adminDesignAssets.flowRibbonTitle", "Alur Standar Landing Page")}
          </p>
          <span className="text-[10px] text-muted-foreground/70 hidden md:inline">
            (Klik bagian untuk lompat ke kartunya)
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-green-500" />
            {activeCount} {t("dashboard.adminDesignAssets.active", "Aktif")}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1 text-amber-500 font-semibold">
            <Lock className="size-2.5" />
            {requiredCount} {t("dashboard.adminDesignAssets.required", "Wajib")}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1 text-muted-foreground/70">
            <EyeOff className="size-2.5" />
            {hiddenCount} {t("dashboard.adminDesignAssets.hidden", "Disembunyikan")}
          </span>
        </div>
      </div>

      {/* Horizontal Flow Slider */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 pt-0.5 no-scrollbar scroll-smooth">
        {sections.map((key, idx) => {
          const meta = SECTION_META[key];
          const Icon = meta?.icon;
          const isHidden = hiddenSections.has(key);
          const isRequired = requiredSections.has(key);

          return (
            <React.Fragment key={key}>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById(`section-card-${key}`);
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    el.classList.add("ring-2", "ring-primary", "transition-all");
                    setTimeout(() => el.classList.remove("ring-2", "ring-primary"), 1500);
                  }
                  onSelectSection?.(key);
                }}
                className={`group shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
                  isHidden
                    ? "border-dashed border-border/40 text-muted-foreground/50 bg-muted/10 hover:border-border"
                    : isRequired
                    ? "border-amber-500/40 bg-amber-500/10 text-foreground hover:border-amber-500/80 shadow-xs"
                    : "border-border/60 bg-card text-foreground hover:border-primary/60 hover:bg-primary/5 shadow-xs"
                }`}
                title={`Klik untuk lompat ke ${meta?.label ?? key}`}
              >
                {Icon && <Icon className={`size-3.5 ${isRequired ? "text-amber-500" : isHidden ? "opacity-40" : "text-primary"}`} />}
                <span className="text-[11px] font-semibold">{meta?.label ?? key}</span>
                {isRequired && <Lock className="size-2.5 text-amber-500" />}
                {isHidden && <EyeOff className="size-2.5 text-muted-foreground/50" />}
              </button>
              {idx < sections.length - 1 && (
                <ArrowRight className="size-3 text-muted-foreground/40 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

// ─── Sections Tab ─────────────────────────────────────────────────────────────
function SectionsTab({
  hiddenSections, requiredSections, hiddenVariants, hiddenMapTiles,
  onToggleHide, onToggleRequired, onToggleVariant, onToggleMapTile, onReset,
}: {
  hiddenSections: Set<string>;
  requiredSections: Set<string>;
  hiddenVariants: Record<string, string[]>;
  hiddenMapTiles: string[];
  onToggleHide: (key: string, hide: boolean) => void;
  onToggleRequired: (key: string, required: boolean) => void;
  onToggleVariant: (section: string, variant: string, hide: boolean) => void;
  onToggleMapTile: (tile: string, hide: boolean) => void;
  onReset: () => void;
}) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const { t } = useI18n();

  return (
    <div className="space-y-8">
      {/* ── Section visibility ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">{t("dashboard.adminDesignAssets.sectionsVisibilityTitle")}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{t("dashboard.adminDesignAssets.sectionsVisibilityDesc")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={onReset} className="gap-1.5 shrink-0">
            <RotateCcw className="size-3.5" /> {t("dashboard.adminDesignAssets.resetDefault")}
          </Button>
        </div>

        <SectionFlowRibbon
          sections={MANAGEABLE_SECTIONS}
          hiddenSections={hiddenSections}
          requiredSections={requiredSections}
          onSelectSection={(key) => setExpandedSection(key)}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {MANAGEABLE_SECTIONS.map((key) => {
            const meta = SECTION_META[key];
            const isHidden = hiddenSections.has(key);
            const isRequired = requiredSections.has(key);
            const isOptional = OPTIONAL_SECTION_KEYS.includes(key);
            const Icon = meta?.icon;
            const hasVariants = !!SECTION_VARIANT_OPTIONS[key];
            const variantCount = SECTION_VARIANT_OPTIONS[key]?.length ?? 0;
            const hiddenVariantCount = (hiddenVariants[key] ?? []).length;
            const isExpanded = expandedSection === key;

            return (
              <Card
                id={`section-card-${key}`}
                key={key}
                className={`overflow-hidden border transition-all flex flex-col ${
                  isHidden ? "opacity-50 border-border/30" : "border-border/50 hover:border-border/80"
                }`}
              >
                {/* Visual Blueprint Header */}
                <div className={`h-24 relative overflow-hidden border-b border-border/20 bg-muted/10 ${isHidden ? "opacity-40" : ""}`}>
                  <SectionBlueprintPreview sectionKey={key} />
                </div>

                <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {Icon && <Icon className="size-4 text-muted-foreground shrink-0" />}
                        <div>
                          <p className="font-semibold text-sm">{meta?.label ?? key}</p>
                          <p className="text-[10px] font-mono text-muted-foreground uppercase">{key}</p>
                        </div>
                      </div>
                      <VisibilityBadge hidden={isHidden} />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {isOptional && <Badge variant="secondary" className="text-[9px] h-4 px-1.5 font-semibold">{t("dashboard.adminDesignAssets.optional")}</Badge>}
                      {isRequired && (
                        <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-amber-500/40 text-amber-500 font-semibold gap-0.5">
                          <Lock className="size-2" /> {t("dashboard.adminDesignAssets.required")}
                        </Badge>
                      )}
                      {hasVariants && (
                        <Badge variant="outline" className="text-[9px] h-4 px-1.5 font-semibold gap-0.5 cursor-pointer hover:bg-muted/50"
                          onClick={() => setExpandedSection(isExpanded ? null : key)}>
                          {t("dashboard.adminDesignAssets.variantsActive", undefined, { active: String(variantCount - hiddenVariantCount), total: String(variantCount) })}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <Separator className="bg-border/30" />

                    <div className="flex gap-2">
                      <Button size="sm" variant={isHidden ? "default" : "outline"}
                        className="flex-1 h-7 text-[11px] font-semibold gap-1"
                        disabled={isRequired && !isHidden}
                        onClick={() => onToggleHide(key, !isHidden)}>
                        {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                      </Button>
                      <Button size="sm" variant={isRequired ? "secondary" : "outline"}
                        className="flex-1 h-7 text-[11px] font-semibold gap-1"
                        onClick={() => onToggleRequired(key, !isRequired)}>
                        {isRequired ? <><Unlock className="size-3" /> {t("dashboard.adminDesignAssets.unrequire")}</> : <><Lock className="size-3" /> {t("dashboard.adminDesignAssets.require")}</>}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ── Variasi Tampilan ── */}
      <div className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-foreground">{t("dashboard.adminDesignAssets.variantsTitle")}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("dashboard.adminDesignAssets.variantsDesc")}
          </p>
        </div>

        <div className="space-y-6">
          {Object.entries(SECTION_VARIANT_OPTIONS).map(([sectionKey, variants]) => {
            const meta = SECTION_META[sectionKey];
            const Icon = meta?.icon;
            const hiddenForSection = new Set(hiddenVariants[sectionKey] ?? []);
            const activeCount = variants.filter(v => !hiddenForSection.has(v.value)).length;

            return (
              <div key={sectionKey} className="border border-border/40 rounded-xl overflow-hidden">
                {/* Section header */}
                <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/20 border-b border-border/30">
                  {Icon && <Icon className="size-4 text-muted-foreground shrink-0" />}
                  <span className="font-semibold text-sm">{meta?.label ?? sectionKey}</span>
                  <Badge variant="secondary" className="text-[9px] h-4 px-1.5 ml-auto">
                    {t("dashboard.adminDesignAssets.variantsCount", undefined, { active: String(activeCount), total: String(variants.length) })}
                  </Badge>
                </div>

                {/* Variant cards */}
                <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                  {variants.map((variant) => {
                    const isHidden = hiddenForSection.has(variant.value);
                    return (
                      <div key={variant.value}
                        className={`relative rounded-xl border transition-all overflow-hidden ${isHidden ? "opacity-50 border-border/20 bg-muted/10" : "border-border/40 bg-card hover:border-border/70"}`}>
                        {/* Visual preview */}
                        <div className={`border-b border-border/20 select-none overflow-hidden ${isHidden ? "opacity-40" : ""}`}>
                          <VariantPreview id={`${sectionKey}-${variant.value}`} />
                        </div>

                        <div className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0">
                              <p className="font-semibold text-xs truncate">{variant.label}</p>
                              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">{variant.description}</p>
                            </div>
                            <VisibilityBadge hidden={isHidden} />
                          </div>
                          <p className="text-[9px] font-mono text-muted-foreground/60">{variant.value}</p>

                          <Button
                            size="sm"
                            variant={isHidden ? "default" : "outline"}
                            className="w-full h-6 text-[10px] font-semibold gap-1"
                            onClick={() => onToggleVariant(sectionKey, variant.value, !isHidden)}
                          >
                            {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Gaya Peta (Map Tiles) ── */}
      <div className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-foreground">{t("dashboard.adminDesignAssets.mapTilesTitle")}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("dashboard.adminDesignAssets.mapTilesDesc")}
          </p>
        </div>

        {(() => {
          const ALL_TILES = [
            { key: "default",  label: "OSM",      description: t("dashboard.adminDesignAssets.tileDescOsm"), bg: "#e8f4f8", accent: "#3b82f6" },
            { key: "cyclosm",  label: "CyclOSM",  description: t("dashboard.adminDesignAssets.tileDescCyclosm"), bg: "#f0f9ef", accent: "#22c55e" },
            { key: "light",    label: t("dashboard.adminDesignAssets.tileLabelLight"),   description: t("dashboard.adminDesignAssets.tileDescLight"), bg: "#fafafa", accent: "#94a3b8" },
            { key: "dark",     label: t("dashboard.adminDesignAssets.tileLabelDark"),    description: t("dashboard.adminDesignAssets.tileDescDark"), bg: "#1e293b", accent: "#94a3b8" },
            { key: "esri",     label: "Esri",     description: t("dashboard.adminDesignAssets.tileDescEsri"), bg: "#fff8f0", accent: "#f97316" },
            { key: "satelit",  label: t("dashboard.adminDesignAssets.tileLabelSatellite"), description: t("dashboard.adminDesignAssets.tileDescSatellite"), bg: "#0f172a", accent: "#10b981" },
          ];
          const hiddenSet = new Set(hiddenMapTiles);
          return (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ALL_TILES.map((tile) => {
                const isHidden = hiddenSet.has(tile.key);
                return (
                  <div key={tile.key}
                    className={`rounded-xl border overflow-hidden transition-all ${isHidden ? "opacity-50 border-border/20" : "border-border/40 hover:border-border/70"}`}>
                    {/* Visual map preview */}
                    <div className="h-20 relative overflow-hidden border-b border-border/20" style={{ background: tile.bg }}>
                      <svg viewBox="0 0 120 60" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
                        <line x1="0" y1="20" x2="120" y2="22" stroke={tile.accent} strokeWidth="2" strokeOpacity="0.25"/>
                        <line x1="0" y1="40" x2="120" y2="38" stroke={tile.accent} strokeWidth="1" strokeOpacity="0.15"/>
                        <line x1="30" y1="0" x2="28" y2="60" stroke={tile.accent} strokeWidth="2" strokeOpacity="0.2"/>
                        <line x1="75" y1="0" x2="77" y2="60" stroke={tile.accent} strokeWidth="1.5" strokeOpacity="0.15"/>
                        <rect x="33" y="5" width="40" height="12" rx="1" fill={tile.accent} fillOpacity="0.08"/>
                        <rect x="33" y="26" width="40" height="9" rx="1" fill={tile.accent} fillOpacity="0.06"/>
                        <rect x="80" y="5" width="16" height="30" rx="1" fill={tile.accent} fillOpacity="0.07"/>
                        <rect x="5" y="25" width="20" height="18" rx="1" fill={tile.accent} fillOpacity="0.07"/>
                        <circle cx="55" cy="28" r="5" fill={tile.accent} fillOpacity="0.9"/>
                        <circle cx="55" cy="28" r="2.5" fill="white" fillOpacity="0.9"/>
                        <line x1="55" y1="33" x2="55" y2="40" stroke={tile.accent} strokeWidth="1.5" strokeOpacity="0.7"/>
                      </svg>
                      <span className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded"
                        style={{ background: tile.accent + "33", color: tile.accent, border: `1px solid ${tile.accent}44` }}>
                        {tile.label}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <p className="font-semibold text-xs">{tile.label}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{tile.description}</p>
                        </div>
                        <VisibilityBadge hidden={isHidden} />
                      </div>
                      <p className="text-[9px] font-mono text-muted-foreground/50">{tile.key}</p>
                      <Button size="sm" variant={isHidden ? "default" : "outline"}
                        className="w-full h-6 text-[10px] font-semibold gap-1"
                        onClick={() => onToggleMapTile(tile.key, !isHidden)}>
                        {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

// ─── New Pairing Form ─────────────────────────────────────────────────────────
const EMPTY_PAIRING: Omit<TypographyPairing, "id"> = {
  name: "", description: "",
  heading_font: "Inter", body_font: "Inter",
  heading_weight: "700", heading_size_hero: "3rem",
};

function FontSourceToggle({
  value, onChange, labelGoogle, labelCustom,
}: { value: "google" | "custom"; onChange: (v: "google" | "custom") => void; labelGoogle: string; labelCustom: string; }) {
  return (
    <div className="flex rounded-md border border-border/50 overflow-hidden text-[10px] font-semibold h-6 shrink-0">
      <button
        type="button"
        onClick={() => onChange("google")}
        className={`flex-1 px-2 transition-colors ${value === "google" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
      >
        {labelGoogle}
      </button>
      <button
        type="button"
        onClick={() => onChange("custom")}
        className={`flex-1 px-2 transition-colors ${value === "custom" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
      >
        {labelCustom}
      </button>
    </div>
  );
}

function AddPairingForm({ onAdd, onCancel }: { onAdd: (p: TypographyPairing) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const [form, setForm] = useState({ ...EMPTY_PAIRING });
  const [headingMode, setHeadingMode] = useState<"google" | "custom">("google");
  const [bodyMode, setBodyMode] = useState<"google" | "custom">("google");
  const [headingUrl, setHeadingUrl] = useState("");
  const [bodyUrl, setBodyUrl] = useState("");
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    if (!form.name.trim() || !form.heading_font || !form.body_font) return;
    const pairing: TypographyPairing = {
      ...form,
      id: `custom-${Date.now()}`,
      is_custom: true,
      heading_font_url: headingMode === "custom" && headingUrl.trim() ? headingUrl.trim() : undefined,
      body_font_url: bodyMode === "custom" && bodyUrl.trim() ? bodyUrl.trim() : undefined,
    };
    onAdd(pairing);
  };

  const labelGoogle = t("dashboard.adminDesignAssets.fontSourceGoogle");
  const labelCustom = t("dashboard.adminDesignAssets.fontSourceCustom");
  const urlPlaceholder = t("dashboard.adminDesignAssets.fontUrlPlaceholder");
  const namePlaceholder = t("dashboard.adminDesignAssets.fontNamePlaceholder");
  const urlHelp = t("dashboard.adminDesignAssets.fontUrlHelp");

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4 space-y-3">
        <p className="text-xs font-bold text-primary uppercase tracking-wider">{t("dashboard.adminDesignAssets.addPairingTitle")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.name")}</label>
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={locale === "en" ? "e.g. Startup Bold" : "cth. Startup Bold"} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.description")}</label>
            <Input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder={locale === "en" ? "Short, 1 sentence" : "Singkat, 1 kalimat"} className="h-8 text-xs" />
          </div>

          {/* ── Heading Font ── */}
          <div className="sm:col-span-2 space-y-2 rounded-lg border border-border/40 bg-muted/20 p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.headingFont")}</label>
              <FontSourceToggle value={headingMode} onChange={setHeadingMode} labelGoogle={labelGoogle} labelCustom={labelCustom} />
            </div>
            {headingMode === "google" ? (
              <select value={form.heading_font} onChange={(e) => set("heading_font", e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
                {GOOGLE_FONTS_WHITELIST.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            ) : (
              <div className="space-y-1.5">
                <Input
                  value={form.heading_font}
                  onChange={(e) => set("heading_font", e.target.value)}
                  placeholder={namePlaceholder}
                  className="h-8 text-xs"
                />
                <Input
                  value={headingUrl}
                  onChange={(e) => setHeadingUrl(e.target.value)}
                  placeholder={urlPlaceholder}
                  className="h-8 text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground leading-snug">{urlHelp}</p>
              </div>
            )}
          </div>

          {/* ── Body Font ── */}
          <div className="sm:col-span-2 space-y-2 rounded-lg border border-border/40 bg-muted/20 p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.bodyFont")}</label>
              <FontSourceToggle value={bodyMode} onChange={setBodyMode} labelGoogle={labelGoogle} labelCustom={labelCustom} />
            </div>
            {bodyMode === "google" ? (
              <select value={form.body_font} onChange={(e) => set("body_font", e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
                {GOOGLE_FONTS_WHITELIST.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            ) : (
              <div className="space-y-1.5">
                <Input
                  value={form.body_font}
                  onChange={(e) => set("body_font", e.target.value)}
                  placeholder={namePlaceholder}
                  className="h-8 text-xs"
                />
                <Input
                  value={bodyUrl}
                  onChange={(e) => setBodyUrl(e.target.value)}
                  placeholder={urlPlaceholder}
                  className="h-8 text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground leading-snug">{urlHelp}</p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.weight")}</label>
            <select value={form.heading_weight} onChange={(e) => set("heading_weight", e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
              {["300","400","500","600","700","800","900"].map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.heroSize")}</label>
            <select value={form.heading_size_hero} onChange={(e) => set("heading_size_hero", e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
              {["2rem","2.5rem","3rem","3.5rem","4rem"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={onCancel} className="h-7 text-xs">{t("dashboard.adminDesignAssets.cancel")}</Button>
          <Button size="sm" onClick={handleSubmit} disabled={!form.name.trim()} className="h-7 text-xs gap-1"><Check className="size-3" /> {t("dashboard.adminDesignAssets.save")}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Typography Pairings Tab ──────────────────────────────────────────────────
function PairingsTab({
  hiddenPairings, customPairings, onToggleHide, onAdd, onDelete,
}: {
  hiddenPairings: Set<string>;
  customPairings: TypographyPairing[];
  onToggleHide: (id: string, hide: boolean) => void;
  onAdd: (p: TypographyPairing) => void;
  onDelete: (id: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const allPairings = [...getBuiltinTypographyPairings(), ...customPairings];
  const filtered = allPairings.filter((p) =>
    search === "" || p.name.toLowerCase().includes(search.toLowerCase()) || p.heading_font.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    allPairings.forEach((p) => loadGoogleFont(p.heading_font, p.body_font, p.heading_font_url, p.body_font_url));
  }, [customPairings.length]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input placeholder={t("dashboard.adminDesignAssets.searchPairings")} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1.5 shrink-0 h-9">
          <Plus className="size-3.5" /> {t("dashboard.adminDesignAssets.add")}
        </Button>
      </div>

      {showAdd && (
        <AddPairingForm onAdd={(p) => { onAdd(p); setShowAdd(false); }} onCancel={() => setShowAdd(false)} />
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((pairing) => {
          const isHidden = hiddenPairings.has(pairing.id);
          return (
            <Card key={pairing.id} className={`overflow-hidden transition-all flex flex-col ${isHidden ? "opacity-50 border-border/20" : "border-border/40 hover:border-border/70"}`}>
              {/* Type Specimen Card */}
              <div className="h-28 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 relative overflow-hidden flex flex-col justify-between p-3.5 border-b border-border/40 select-none">
                {/* Large Glyphs watermark */}
                <span
                  className="absolute -right-1 -bottom-4 text-7xl font-bold text-white/5 pointer-events-none select-none"
                  style={{ fontFamily: `'${pairing.heading_font}', sans-serif` }}
                >
                  Aa
                </span>

                <div className="flex items-center justify-between z-10">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-primary/80 font-bold">
                    Type Specimen
                  </span>
                  <span className="text-[9px] font-mono text-white/40">
                    {pairing.heading_weight}w • {pairing.heading_size_hero}
                  </span>
                </div>

                <div className="z-10 space-y-1">
                  <p
                    className="text-white text-base leading-snug truncate"
                    style={{
                      fontFamily: `'${pairing.heading_font}', sans-serif`,
                      fontWeight: pairing.heading_weight,
                      fontStyle: pairing.heading_style ?? "normal",
                      textTransform: (pairing.heading_transform ?? "none") as any,
                      letterSpacing: pairing.heading_tracking ?? "normal",
                    }}
                  >
                    {pairing.name}
                  </p>
                  <p
                    className="text-[11px] text-white/60 line-clamp-1"
                    style={{ fontFamily: `'${pairing.body_font}', sans-serif` }}
                  >
                    Harmonious typography for editorial and landing page clarity.
                  </p>
                </div>
              </div>

              <CardContent className="p-3 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{pairing.name}</p>
                    <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{pairing.description}</p>
                  </div>
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <VisibilityBadge hidden={isHidden} />
                    {pairing.is_custom && <Badge variant="secondary" className="text-[9px] h-4 px-1.5">{t("dashboard.adminDesignAssets.custom")}</Badge>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mt-auto">
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{pairing.heading_weight}w</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{pairing.heading_size_hero}</span>
                  {pairing.heading_transform && <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{pairing.heading_transform}</span>}
                </div>

                <Separator className="bg-border/30" />

                <div className="flex gap-1.5">
                  <Button size="sm" variant={isHidden ? "default" : "outline"} className="flex-1 h-7 text-[11px] gap-1" onClick={() => onToggleHide(pairing.id, !isHidden)}>
                    {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                  </Button>
                  {pairing.is_custom && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(pairing.id)}>
                      <Trash2 className="size-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground text-sm">{t("dashboard.adminDesignAssets.noPairingsMatch")}</div>
      )}
    </div>
  );
}

// ─── New Pattern Form ─────────────────────────────────────────────────────────
const EMPTY_PATTERN_PALETTE = { primary: "#4F46E5", accent: "#7C3AED", background: "#F8FAFC", surface: "#FFFFFF", text: "#0F172A" };

function AddPatternForm({ onAdd, onCancel }: { onAdd: (p: ColorPattern) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const [palette, setPalette] = useState({ ...EMPTY_PATTERN_PALETTE });
  const setPaletteKey = (k: string, v: string) => setPalette((p) => ({ ...p, [k]: v }));

  const handleSubmit = () => {
    if (!name.trim()) return;
    onAdd({ id: `custom-${Date.now()}`, name, description, palette, theme_mode: themeMode, is_custom: true });
  };

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4 space-y-3">
        <p className="text-xs font-bold text-primary uppercase tracking-wider">{t("dashboard.adminDesignAssets.addPatternTitle")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.name")}</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={locale === "en" ? "e.g. Ocean Blue" : "cth. Laut Biru"} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.description")}</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={locale === "en" ? "Short, 1 sentence" : "Singkat, 1 kalimat"} className="h-8 text-xs" />
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-5">
          {(["primary","accent","background","surface","text"] as const).map((k) => (
            <div key={k} className="space-y-1">
              <label className="text-[9px] font-semibold uppercase text-muted-foreground block capitalize">{k}</label>
              <div className="flex items-center gap-1.5">
                <div className="relative size-6 rounded border border-border overflow-hidden shrink-0">
                  <input type="color" value={palette[k]} onChange={(e) => setPaletteKey(k, e.target.value)} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" />
                  <div className="w-full h-full" style={{ backgroundColor: palette[k] }} />
                </div>
                <Input value={palette[k]} onChange={(e) => setPaletteKey(k, e.target.value)} className="h-6 text-[10px] font-mono px-1.5 min-w-0" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.mode")}</label>
          <button type="button" onClick={() => setThemeMode(themeMode === "light" ? "dark" : "light")} className="flex items-center gap-1.5 px-2 py-1 rounded border border-border/50 text-xs font-medium">
            {themeMode === "light" ? <><Sun className="size-3" /> {t("dashboard.adminDesignAssets.light")}</> : <><Moon className="size-3" /> {t("dashboard.adminDesignAssets.dark")}</>}
          </button>
        </div>
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={onCancel} className="h-7 text-xs">{t("dashboard.adminDesignAssets.cancel")}</Button>
          <Button size="sm" onClick={handleSubmit} disabled={!name.trim()} className="h-7 text-xs gap-1"><Check className="size-3" /> {t("dashboard.adminDesignAssets.save")}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Color Patterns Tab ───────────────────────────────────────────────────────
function PatternsTab({
  hiddenPatterns, customPatterns, onToggleHide, onAdd, onDelete,
}: {
  hiddenPatterns: Set<string>;
  customPatterns: ColorPattern[];
  onToggleHide: (id: string, hide: boolean) => void;
  onAdd: (p: ColorPattern) => void;
  onDelete: (id: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const allPatterns = [...getBuiltinColorPatterns(), ...customPatterns];
  const filtered = allPatterns.filter((p) =>
    search === "" || p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input placeholder={t("dashboard.adminDesignAssets.searchPatterns")} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1.5 shrink-0 h-9">
          <Plus className="size-3.5" /> {t("dashboard.adminDesignAssets.add")}
        </Button>
      </div>

      {showAdd && <AddPatternForm onAdd={(p) => { onAdd(p); setShowAdd(false); }} onCancel={() => setShowAdd(false)} />}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((pattern) => {
          const isHidden = hiddenPatterns.has(pattern.id);
          const mockDt = { palette: pattern.palette };
          const { total: score } = scoreDesignToken(mockDt);
          return (
            <Card key={pattern.id} className={`overflow-hidden transition-all flex flex-col ${isHidden ? "opacity-50 border-border/20" : "border-border/40 hover:border-border/70"}`}>
              {/* UI Token Slice */}
              <div
                className="h-28 relative overflow-hidden flex flex-col justify-between p-3 border-b border-border/30 select-none"
                style={{ background: pattern.palette.background }}
              >
                {/* Top: Mode badge & Swatches */}
                <div className="flex items-center justify-between z-10">
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-white/10">
                    <PaletteStrip palette={pattern.palette} />
                  </div>
                  <div className="size-6 rounded-md bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center">
                    {pattern.theme_mode === "dark" ? (
                      <Moon className="size-3.5 text-white/80" />
                    ) : (
                      <Sun className="size-3.5 text-amber-300" />
                    )}
                  </div>
                </div>

                {/* Center: Mini UI component card */}
                <div
                  className="p-2 rounded-md shadow-xs flex items-center justify-between gap-2 z-10"
                  style={{ background: pattern.palette.surface, border: `1px solid ${pattern.palette.text}15` }}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold truncate leading-none" style={{ color: pattern.palette.text }}>
                      {pattern.name}
                    </p>
                    <p className="text-[8px] opacity-60 truncate mt-0.5" style={{ color: pattern.palette.text }}>
                      Harmonious Palette Slice
                    </p>
                  </div>
                  <div
                    className="px-2 py-1 rounded text-[8px] font-bold shrink-0 shadow-xs"
                    style={{ background: pattern.palette.primary, color: pattern.palette.background }}
                  >
                    Action
                  </div>
                </div>

                {/* Bottom: 60-30-10 Balance Bar */}
                <div className="flex h-1.5 w-full rounded-full overflow-hidden opacity-80 z-10 shadow-xs">
                  <div style={{ width: "60%", background: pattern.palette.background }} title={isEN ? "60% Background / Base" : "60% Background / Base"} />
                  <div style={{ width: "30%", background: pattern.palette.surface }} title={isEN ? "30% Surface / Structure" : "30% Surface / Structure"} />
                  <div style={{ width: "7%", background: pattern.palette.primary }} title={isEN ? "7% Primary" : "7% Primary"} />
                  <div style={{ width: "3%", background: pattern.palette.accent }} title={isEN ? "3% Accent" : "3% Accent"} />
                </div>
              </div>

              <CardContent className="p-3 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{pattern.name}</p>
                    <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{pattern.description}</p>
                  </div>
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <VisibilityBadge hidden={isHidden} />
                    {pattern.is_custom && <Badge variant="secondary" className="text-[9px] h-4 px-1.5">{t("dashboard.adminDesignAssets.custom")}</Badge>}
                  </div>
                </div>

                <Badge variant="outline" className={`self-start text-[10px] font-mono font-bold border ${scoreBadgeClass(score)}`}>
                  {t("dashboard.adminDesignAssets.score", undefined, { score: String(score) })}
                </Badge>

                <Separator className="bg-border/30" />

                <div className="flex gap-1.5">
                  <Button size="sm" variant={isHidden ? "default" : "outline"} className="flex-1 h-7 text-[11px] gap-1" onClick={() => onToggleHide(pattern.id, !isHidden)}>
                    {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                  </Button>
                  {pattern.is_custom && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(pattern.id)}>
                      <Trash2 className="size-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground text-sm">{t("dashboard.adminDesignAssets.noPatternsMatch")}</div>
      )}
    </div>
  );
}

// ─── New Preset Form ──────────────────────────────────────────────────────────
function AddPresetForm({
  onAdd, onCancel,
  enabledPairingIds, enabledPatternIds,
}: {
  onAdd: (p: IndustryPreset) => void;
  onCancel: () => void;
  enabledPairingIds: string[];
  enabledPatternIds: string[];
}) {
  const { t, locale } = useI18n();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("💼");
  const [pairingId, setPairingId] = useState(enabledPairingIds[0] ?? "");
  const [patternId, setPatternId] = useState(enabledPatternIds[0] ?? "");

  const handleSubmit = () => {
    if (!name.trim() || !pairingId || !patternId) return;
    onAdd({ id: `custom-${Date.now()}`, name, description, icon, pairing_id: pairingId, pattern_id: patternId, is_custom: true });
  };

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4 space-y-3">
        <p className="text-xs font-bold text-primary uppercase tracking-wider">{t("dashboard.adminDesignAssets.addPresetTitle")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.name")}</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={locale === "en" ? "e.g. Modern Pharmacy" : "cth. Apotek Modern"} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.description")}</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={locale === "en" ? "Short, 1 sentence" : "Singkat, 1 kalimat"} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.emojiIcon")}</label>
            <Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🏥" className="h-8 text-xs" maxLength={4} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.fontPairing")}</label>
            <select value={pairingId} onChange={(e) => setPairingId(e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
              {enabledPairingIds.map((id) => {
                const p = getBuiltinTypographyPairings().find((t) => t.id === id);
                return <option key={id} value={id}>{p?.name ?? id}</option>;
              })}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase text-muted-foreground">{t("dashboard.adminDesignAssets.colorPalette")}</label>
            <select value={patternId} onChange={(e) => setPatternId(e.target.value)} className="w-full h-8 px-2 text-xs border border-border/50 rounded-md bg-background">
              {enabledPatternIds.map((id) => {
                const p = getBuiltinColorPatterns().find((c) => c.id === id);
                return <option key={id} value={id}>{p?.name ?? id}</option>;
              })}
            </select>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={onCancel} className="h-7 text-xs">{t("dashboard.adminDesignAssets.cancel")}</Button>
          <Button size="sm" onClick={handleSubmit} disabled={!name.trim()} className="h-7 text-xs gap-1"><Check className="size-3" /> {t("dashboard.adminDesignAssets.save")}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Industry Presets Tab ─────────────────────────────────────────────────────
function PresetsTab({
  hiddenPresets, customPresets, hiddenPairings, hiddenPatterns, customPairings, customPatterns,
  onToggleHide, onAdd, onDelete,
}: {
  hiddenPresets: Set<string>;
  customPresets: IndustryPreset[];
  hiddenPairings: Set<string>;
  hiddenPatterns: Set<string>;
  customPairings: TypographyPairing[];
  customPatterns: ColorPattern[];
  onToggleHide: (id: string, hide: boolean) => void;
  onAdd: (p: IndustryPreset) => void;
  onDelete: (id: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const { t } = useI18n();
  const allPresets = [...INDUSTRY_PRESETS, ...customPresets];
  const allPairings = [...getBuiltinTypographyPairings(), ...customPairings];
  const allPatterns = [...getBuiltinColorPatterns(), ...customPatterns];
  const filtered = allPresets.filter((p) =>
    search === "" || p.name.toLowerCase().includes(search.toLowerCase())
  );

  const enabledPairingIds = allPairings.filter((p) => !hiddenPairings.has(p.id)).map((p) => p.id);
  const enabledPatternIds = allPatterns.filter((p) => !hiddenPatterns.has(p.id)).map((p) => p.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input placeholder={t("dashboard.adminDesignAssets.searchPresets")} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1.5 shrink-0 h-9">
          <Plus className="size-3.5" /> {t("dashboard.adminDesignAssets.add")}
        </Button>
      </div>

      {showAdd && (
        <AddPresetForm
          onAdd={(p) => { onAdd(p); setShowAdd(false); }}
          onCancel={() => setShowAdd(false)}
          enabledPairingIds={enabledPairingIds}
          enabledPatternIds={enabledPatternIds}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((preset) => {
          const isHidden = hiddenPresets.has(preset.id);
          const pairing = allPairings.find((p) => p.id === preset.pairing_id);
          const pattern = allPatterns.find((p) => p.id === preset.pattern_id);

          return (
            <Card key={preset.id} className={`overflow-hidden transition-all flex flex-col ${isHidden ? "opacity-50 border-border/20" : "border-border/40 hover:border-border/70"}`}>
              {/* Industry Hero Billboard */}
              <div
                className="h-28 relative overflow-hidden flex flex-col justify-between p-3.5 border-b border-border/30 select-none"
                style={{
                  background: pattern
                    ? `linear-gradient(135deg, ${pattern.palette.background}, ${pattern.palette.surface})`
                    : "var(--muted)",
                }}
              >
                <div className="flex items-center justify-between z-10">
                  <div className="flex items-center gap-1.5">
                    <div className="size-7 rounded-lg bg-black/30 backdrop-blur-md border border-white/15 flex items-center justify-center text-base shadow-sm">
                      {preset.icon}
                    </div>
                    <span
                      className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{
                        background: pattern ? `${pattern.palette.primary}25` : "rgba(0,0,0,0.2)",
                        color: pattern ? pattern.palette.primary : "inherit",
                      }}
                    >
                      Industry Preset
                    </span>
                  </div>

                  {pattern && (
                    <div className="flex gap-1 p-1 rounded-md bg-black/40 backdrop-blur-md border border-white/10">
                      <PaletteStrip palette={pattern.palette} />
                    </div>
                  )}
                </div>

                <div className="z-10 flex items-end justify-between gap-2">
                  <div>
                    <p
                      className="text-sm font-bold leading-tight"
                      style={{
                        color: pattern?.palette?.text || "inherit",
                        fontFamily: pairing ? `'${pairing.heading_font}', sans-serif` : "inherit",
                        fontWeight: pairing?.heading_weight || "700",
                      }}
                    >
                      {preset.name}
                    </p>
                    <p
                      className="text-[10px] opacity-70 mt-0.5"
                      style={{
                        color: pattern?.palette?.text || "inherit",
                        fontFamily: pairing ? `'${pairing.body_font}', sans-serif` : "inherit",
                      }}
                    >
                      {pairing?.heading_font} + {pattern?.name || "Palette"}
                    </p>
                  </div>

                  {pattern && (
                    <div
                      className="px-2.5 py-1 rounded-md text-[9px] font-bold shadow-xs shrink-0"
                      style={{
                        background: pattern.palette.primary,
                        color: pattern.palette.background,
                      }}
                    >
                      Lihat
                    </div>
                  )}
                </div>
              </div>

              <CardContent className="p-3 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{preset.name}</p>
                    <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{preset.description}</p>
                  </div>
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <VisibilityBadge hidden={isHidden} />
                    {preset.is_custom && <Badge variant="secondary" className="text-[9px] h-4 px-1.5">{t("dashboard.adminDesignAssets.custom")}</Badge>}
                  </div>
                </div>

                {pairing && (
                  <div className="text-[10px] text-muted-foreground bg-muted/30 px-2 py-1 rounded-md space-y-0.5">
                    <p style={{ fontFamily: `'${pairing.heading_font}', sans-serif`, fontWeight: pairing.heading_weight, fontSize: "11px", color: "var(--foreground)" }}>
                      {pairing.heading_font}
                    </p>
                    <p style={{ fontFamily: `'${pairing.body_font}', sans-serif`, fontSize: "10px" }}>{pairing.body_font}</p>
                  </div>
                )}

                <Separator className="bg-border/30" />

                <div className="flex gap-1.5">
                  <Button size="sm" variant={isHidden ? "default" : "outline"} className="flex-1 h-7 text-[11px] gap-1" onClick={() => onToggleHide(preset.id, !isHidden)}>
                    {isHidden ? <><Eye className="size-3" /> {t("dashboard.adminDesignAssets.show")}</> : <><EyeOff className="size-3" /> {t("dashboard.adminDesignAssets.hide")}</>}
                  </Button>
                  {preset.is_custom && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(preset.id)}>
                      <Trash2 className="size-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground text-sm">{t("dashboard.adminDesignAssets.noPresetsMatch")}</div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DesignAssetsPage() {
  const confirm = useConfirm();
  const { role: userRole } = usePermissions();
  const { pushToast } = useToast();
  const { t } = useI18n();
  const authToken = useAuthToken();
  const isSuperAdmin = userRole === "superadmin";
  const [saving, setSaving] = useState(false);

  // Local config state (mirrors API / localStorage)
  const [hiddenPairings, setHiddenPairings] = useState<Set<string>>(new Set());
  const [hiddenPatterns, setHiddenPatterns] = useState<Set<string>>(new Set());
  const [hiddenPresets, setHiddenPresets] = useState<Set<string>>(new Set());
  const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set());
  const [requiredSections, setRequiredSections] = useState<Set<string>>(new Set(REQUIRED_SECTIONS_DEFAULT));
  const [hiddenVariants, setHiddenVariants] = useState<Record<string, string[]>>({});
  const [hiddenMapTiles, setHiddenMapTiles] = useState<string[]>([]);
  const [customPairings, setCustomPairings] = useState<TypographyPairing[]>([]);
  const [customPatterns, setCustomPatterns] = useState<ColorPattern[]>([]);
  const [customPresets, setCustomPresets] = useState<IndustryPreset[]>([]);
  const [tab, setTab] = useState<Tab>("sections");
  const [loading, setLoading] = useState(true);

  // Load config from API (falls back to localStorage) on mount
  useEffect(() => {
    if (!isSuperAdmin) return;
    setLoading(true);
    loadDesignAssetsConfig(authToken).then((cfg) => {
      setHiddenPairings(new Set(cfg.hidden_pairings));
      setHiddenPatterns(new Set(cfg.hidden_patterns));
      setHiddenPresets(new Set(cfg.hidden_presets));
      setHiddenSections(new Set(cfg.hidden_sections));
      setRequiredSections(new Set(cfg.required_sections));
      setHiddenVariants(cfg.hidden_variants ?? {});
      setHiddenMapTiles(cfg.hidden_map_tiles ?? []);
      setCustomPairings(cfg.custom_pairings ?? []);
      setCustomPatterns(cfg.custom_patterns ?? []);
      setCustomPresets(cfg.custom_presets ?? []);
    }).finally(() => setLoading(false));
  }, [isSuperAdmin, authToken]);

  const syncAndPersist = useCallback(async (updater: (prev: ReturnType<typeof loadConfig>) => ReturnType<typeof loadConfig>) => {
    const next = updater(loadConfig());
    // Update in-memory cache + localStorage mirror immediately (optimistic)
    updateCache(next);
    setHiddenPairings(new Set(next.hidden_pairings));
    setHiddenPatterns(new Set(next.hidden_patterns));
    setHiddenPresets(new Set(next.hidden_presets));
    setHiddenSections(new Set(next.hidden_sections));
    setRequiredSections(new Set(next.required_sections));
    setHiddenVariants(next.hidden_variants ?? {});
    setHiddenMapTiles(next.hidden_map_tiles ?? []);
    setCustomPairings(next.custom_pairings ?? []);
    setCustomPatterns(next.custom_patterns ?? []);
    setCustomPresets(next.custom_presets ?? []);
    // Persist to API in background
    if (authToken) {
      setSaving(true);
      try {
        await saveDesignAssetsConfig(next, authToken);
      } catch {
        pushToast(t("dashboard.adminDesignAssets.saveLocalOnly"), "error");
      } finally {
        setSaving(false);
      }
    }
  }, [authToken, pushToast]);

  if (!isSuperAdmin) {    return (
      <div className="flex flex-col items-center justify-center h-96 text-muted-foreground gap-4 animate-in fade-in duration-300">
        <ShieldAlert className="size-16 text-destructive opacity-80" />
        <div className="text-center space-y-1">
          <h2 className="text-lg font-bold text-foreground">{t("dashboard.adminDesignAssets.accessDenied")}</h2>
          <p className="text-sm max-w-sm">
            {t("dashboard.adminDesignAssets.accessDeniedDesc", undefined, { superadmin: t("dashboard.adminDesignAssets.superadmin") })}
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3 text-muted-foreground animate-in fade-in duration-300">
        <SlidersHorizontal className="size-8 animate-pulse text-primary" />
        <p className="text-sm font-medium">{t("dashboard.adminDesignAssets.loading")}</p>
      </div>
    );
  }

  const TABS: { id: Tab; label: string; icon: React.ElementType; count: number }[] = [
    { id: "sections", label: t("dashboard.adminDesignAssets.tabSections"), icon: LayoutGrid, count: MANAGEABLE_SECTIONS.length - hiddenSections.size },
    { id: "pairings", label: t("dashboard.adminDesignAssets.tabTypography"), icon: Type, count: getBuiltinTypographyPairings().length + customPairings.length - hiddenPairings.size },
    { id: "patterns", label: t("dashboard.adminDesignAssets.tabPalettes"), icon: Palette, count: getBuiltinColorPatterns().length + customPatterns.length - hiddenPatterns.size },
    { id: "presets", label: t("dashboard.adminDesignAssets.tabPresets"), icon: Layers, count: INDUSTRY_PRESETS.length + customPresets.length - hiddenPresets.size },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-foreground">
            <SlidersHorizontal className="size-6 text-primary" />
            {t("dashboard.adminDesignAssets.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("dashboard.adminDesignAssets.subtitle")}
            {saving && <span className="text-[10px] text-muted-foreground animate-pulse font-medium"> {t("dashboard.adminDesignAssets.saving")}</span>}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 shrink-0"
          onClick={async () => {
            if (!(await confirm({ title: t("dashboard.adminDesignAssets.resetAllConfirm"), confirmLabel: "Reset" }))) return;
            setSaving(true);
            try {
              const cfg = authToken
                ? await resetDesignAssetsConfig(authToken)
                : (() => { updateCache({ hidden_pairings: [], hidden_patterns: [], hidden_presets: [], hidden_sections: [], required_sections: REQUIRED_SECTIONS_DEFAULT, hidden_variants: {}, hidden_map_tiles: [], custom_pairings: [], custom_patterns: [], custom_presets: [] }); return loadConfig(); })();
              setHiddenPairings(new Set(cfg.hidden_pairings));
              setHiddenPatterns(new Set(cfg.hidden_patterns));
              setHiddenPresets(new Set(cfg.hidden_presets));
              setHiddenSections(new Set(cfg.hidden_sections));
              setRequiredSections(new Set(cfg.required_sections));
              setHiddenVariants(cfg.hidden_variants ?? {});
              setHiddenMapTiles(cfg.hidden_map_tiles ?? []);
              setCustomPairings(cfg.custom_pairings ?? []);
              setCustomPatterns(cfg.custom_patterns ?? []);
              setCustomPresets(cfg.custom_presets ?? []);
              pushToast(t("dashboard.adminDesignAssets.resetAllSuccess"), "success");
            } catch {
              pushToast(t("dashboard.adminDesignAssets.resetAllFailed"), "error");
            } finally {
              setSaving(false);
            }
          }}
          disabled={saving}
        >
          <RotateCcw className={`size-3.5 ${saving ? "animate-spin" : ""}`} /> {t("dashboard.adminDesignAssets.resetAll")}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-border/40 pb-px gap-1">
        {TABS.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-all duration-200 flex items-center gap-2 ${
              tab === id
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="size-4" />
            {label}
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${tab === id ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "sections" && (
        <SectionsTab
          hiddenSections={hiddenSections}
          requiredSections={requiredSections}
          hiddenVariants={hiddenVariants}
          onToggleHide={(key, hide) => {            if (hide && requiredSections.has(key)) {
              pushToast(t("dashboard.adminDesignAssets.sectionRequiredError", undefined, { key }), "error");
              return;
            }
            syncAndPersist((cfg) => {
              const s = new Set(cfg.hidden_sections);
              hide ? s.add(key) : s.delete(key);
              return { ...cfg, hidden_sections: Array.from(s) };
            });
            pushToast(hide ? t("dashboard.adminDesignAssets.sectionHidden", undefined, { key }) : t("dashboard.adminDesignAssets.sectionShown", undefined, { key }), "success");
          }}
          onToggleRequired={(key, required) => {
            syncAndPersist((cfg) => {
              const s = new Set(cfg.required_sections);
              required ? s.add(key) : s.delete(key);
              // If making required, also un-hide it
              const h = new Set(cfg.hidden_sections);
              if (required) h.delete(key);
              return { ...cfg, required_sections: Array.from(s), hidden_sections: Array.from(h) };
            });
            pushToast(required ? t("dashboard.adminDesignAssets.sectionRequired", undefined, { key }) : t("dashboard.adminDesignAssets.sectionOptional", undefined, { key }), "success");
          }}
          onToggleVariant={(section, variant, hide) => {
            syncAndPersist((cfg) => {
              const current = new Set((cfg.hidden_variants ?? {})[section] ?? []);
              hide ? current.add(variant) : current.delete(variant);
              return {
                ...cfg,
                hidden_variants: { ...(cfg.hidden_variants ?? {}), [section]: Array.from(current) },
              };
            });
            pushToast(
              hide ? t("dashboard.adminDesignAssets.variantHidden", undefined, { variant, section }) : t("dashboard.adminDesignAssets.variantShown", undefined, { variant, section }),
              "success"
            );
          }}
          onReset={() => {
            syncAndPersist((cfg) => ({ ...cfg, hidden_sections: [], required_sections: REQUIRED_SECTIONS_DEFAULT, hidden_variants: {}, hidden_map_tiles: [] }));
            pushToast(t("dashboard.adminDesignAssets.sectionsReset"), "success");
          }}
          hiddenMapTiles={hiddenMapTiles}
          onToggleMapTile={(tile, hide) => {
            syncAndPersist((cfg) => {
              const s = new Set(cfg.hidden_map_tiles ?? []);
              hide ? s.add(tile) : s.delete(tile);
              return { ...cfg, hidden_map_tiles: Array.from(s) };
            });
            pushToast(hide ? t("dashboard.adminDesignAssets.tileHidden", undefined, { tile }) : t("dashboard.adminDesignAssets.tileShown", undefined, { tile }), "success");
          }}
        />
      )}

      {tab === "pairings" && (
        <PairingsTab
          hiddenPairings={hiddenPairings}
          customPairings={customPairings}
          onToggleHide={(id, hide) => {
            syncAndPersist((cfg) => {
              const s = new Set(cfg.hidden_pairings);
              hide ? s.add(id) : s.delete(id);
              return { ...cfg, hidden_pairings: Array.from(s) };
            });
            pushToast(hide ? t("dashboard.adminDesignAssets.pairingHidden") : t("dashboard.adminDesignAssets.pairingShown"), "success");
          }}
          onAdd={(p) => {
            syncAndPersist((cfg) => ({ ...cfg, custom_pairings: [...(cfg.custom_pairings ?? []), p] }));
            pushToast(t("dashboard.adminDesignAssets.pairingAdded", undefined, { name: p.name }), "success");
          }}
          onDelete={async (id) => {
            if (!(await confirm({ title: t("dashboard.adminDesignAssets.deletePairingConfirm") }))) return;
            syncAndPersist((cfg) => ({ ...cfg, custom_pairings: (cfg.custom_pairings ?? []).filter((p) => p.id !== id) }));
            pushToast(t("dashboard.adminDesignAssets.pairingDeleted"), "success");
          }}
        />
      )}

      {tab === "patterns" && (
        <PatternsTab
          hiddenPatterns={hiddenPatterns}
          customPatterns={customPatterns}
          onToggleHide={(id, hide) => {
            syncAndPersist((cfg) => {
              const s = new Set(cfg.hidden_patterns);
              hide ? s.add(id) : s.delete(id);
              return { ...cfg, hidden_patterns: Array.from(s) };
            });
            pushToast(hide ? t("dashboard.adminDesignAssets.patternHidden") : t("dashboard.adminDesignAssets.patternShown"), "success");
          }}
          onAdd={(p) => {
            syncAndPersist((cfg) => ({ ...cfg, custom_patterns: [...(cfg.custom_patterns ?? []), p] }));
            pushToast(t("dashboard.adminDesignAssets.patternAdded", undefined, { name: p.name }), "success");
          }}
          onDelete={async (id) => {
            if (!(await confirm({ title: t("dashboard.adminDesignAssets.deletePatternConfirm") }))) return;
            syncAndPersist((cfg) => ({ ...cfg, custom_patterns: (cfg.custom_patterns ?? []).filter((p) => p.id !== id) }));
            pushToast(t("dashboard.adminDesignAssets.patternDeleted"), "success");
          }}
        />
      )}

      {tab === "presets" && (
        <PresetsTab
          hiddenPresets={hiddenPresets}
          customPresets={customPresets}
          hiddenPairings={hiddenPairings}
          hiddenPatterns={hiddenPatterns}
          customPairings={customPairings}
          customPatterns={customPatterns}
          onToggleHide={(id, hide) => {
            syncAndPersist((cfg) => {
              const s = new Set(cfg.hidden_presets);
              hide ? s.add(id) : s.delete(id);
              return { ...cfg, hidden_presets: Array.from(s) };
            });
            pushToast(hide ? t("dashboard.adminDesignAssets.presetHidden") : t("dashboard.adminDesignAssets.presetShown"), "success");
          }}
          onAdd={(p) => {
            syncAndPersist((cfg) => ({ ...cfg, custom_presets: [...(cfg.custom_presets ?? []), p] }));
            pushToast(t("dashboard.adminDesignAssets.presetAdded", undefined, { name: p.name }), "success");
          }}
          onDelete={async (id) => {
            if (!(await confirm({ title: t("dashboard.adminDesignAssets.deletePresetConfirm") }))) return;
            syncAndPersist((cfg) => ({ ...cfg, custom_presets: (cfg.custom_presets ?? []).filter((p) => p.id !== id) }));
            pushToast(t("dashboard.adminDesignAssets.presetDeleted"), "success");
          }}
        />
      )}
    </div>
  );
}
