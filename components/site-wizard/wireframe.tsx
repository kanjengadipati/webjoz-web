"use client";

import React from "react";
import { BarChart3, Image as ImageIcon, LayoutGrid, Zap } from "lucide-react";
import { WIREFRAME_STEPS } from "./constants";
import type { ChatStage } from "./types";
import { buildCssVars, loadGoogleFont, resolveSiteTheme } from "../templates/helpers";
import { useI18n, resolvePath } from "@/lib/i18n/context";
import { translations } from "@/lib/i18n/translations";
import { generateDescriptionFromBusinessName } from "./helpers";
import { categoryI18nKey } from "./taxonomy";

interface WireframeProps {
  businessName: string;
  businessType: string;
  businessSubType: string;
  description: string;
  chatStage: ChatStage;
  designToken?: Record<string, any> | null;
  language?: "id" | "en";
  logoUrl?: string | null;
  archetype?: string;
}

function isHighlighted(stage: ChatStage): boolean {
  return stage === "done";
}

function resolveHeroCtaLabel(archetype: string | undefined, businessType: string, isEN: boolean): string {
  switch (archetype) {
    case "food_venue": return isEN ? "View Menu" : "Lihat Menu";
    case "retail_catalog": return isEN ? "Shop Now" : "Belanja Sekarang";
    case "booking_service": return isEN ? "Book Service" : "Pesan Layanan";
    case "portfolio_individual": return isEN ? "View Portfolio" : "Lihat Portofolio";
    case "corporate_org": return isEN ? "Contact Us" : "Hubungi Kami";
    case "professional_firm": return isEN ? "Book Consultation" : "Konsultasi Sekarang";
    case "lodging": return isEN ? "Book Now" : "Pesan Kamar";
  }
  switch (businessType) {
    case "culinary":
    case "Kuliner":
      return isEN ? "View Menu" : "Lihat Menu";
    case "service":
    case "Layanan & Reservasi":
      return isEN ? "Book Service" : "Pesan Layanan";
    case "store":
    case "Toko":
      return isEN ? "Shop Now" : "Belanja Sekarang";
    case "creative":
    case "personal":
    case "Portofolio":
      return isEN ? "View Portfolio" : "Lihat Portofolio";
    case "corporate":
    case "Company Profile":
      return isEN ? "Contact Us" : "Hubungi Kami";
    default:
      return isEN ? "Get Started" : "Mulai Sekarang";
  }
}

export function Wireframe({ businessName, businessType, businessSubType, description, chatStage, designToken, language, logoUrl, archetype }: WireframeProps) {
  const { t } = useI18n();
  const effectiveLang: "id" | "en" = language === "en" ? "en" : "id";
  const highlight = isHighlighted(chatStage);
  const isChatStarted = chatStage !== "name" || businessName.trim().length > 0;
  const shimmerClass = isChatStarted ? "animate-skeleton-card-shimmer" : "";
  const wireframeStepLabels = effectiveLang === "en"
    ? ["About", "Features", "Contact"]
    : ["Tentang", "Keunggulan", "Kontak"];

  const cssVars = React.useMemo(() => buildCssVars(designToken), [designToken]);

  React.useEffect(() => {
    if (designToken) {
      loadGoogleFont(designToken?.typography?.heading_font, designToken?.typography?.body_font);
    }
  }, [designToken]);

  // Tema skeleton HARUS sama dengan yang dirender buildCssVars (--dt-bg), termasuk
  // dark_palette & theme_mode eksplisit. Tanpa token = wireframe default (gelap).
  const isDark = React.useMemo(
    () => (designToken ? resolveSiteTheme(designToken as any) === "dark" : true),
    [designToken]
  );

  // Skeleton opacities: clear contrast on both dark and light backgrounds
  const textMix = isDark
    ? { subtle: "8%", soft: "12%", strong: "16%", panel: "5%", panelBorder: "11%" }
    : { subtle: "8%", soft: "12%", strong: "16%", panel: "7%", panelBorder: "11%" };

  const fallbackSubtle  = isDark ? "rgba(255,255,255,0.04)"  : "rgba(0,0,0,0.06)";
  const fallbackSoft    = isDark ? "rgba(255,255,255,0.06)"  : "rgba(0,0,0,0.09)";
  const fallbackStrong  = isDark ? "rgba(255,255,255,0.08)"  : "rgba(0,0,0,0.12)";
  const fallbackPanel   = isDark
    ? { background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.065)" }
    : { background: "rgba(0,0,0,0.04)",        border: "1px solid rgba(0,0,0,0.10)" };

  const skeletonSubtle = designToken
    ? { background: `color-mix(in srgb, var(--dt-text) ${textMix.subtle}, transparent)` }
    : { background: fallbackSubtle };

  const skeletonSoft = designToken
    ? { background: `color-mix(in srgb, var(--dt-text) ${textMix.soft}, transparent)` }
    : { background: fallbackSoft };

  const skeletonStrong = designToken
    ? { background: `color-mix(in srgb, var(--dt-text) ${textMix.strong}, transparent)` }
    : { background: fallbackStrong };

  const skeletonPanel = designToken
    ? {
        background: `color-mix(in srgb, var(--dt-text) ${textMix.panel}, transparent)`,
        border: `1px solid color-mix(in srgb, var(--dt-text) ${textMix.panelBorder}, transparent)`
      }
    : fallbackPanel;


  return (
    <div
      className="h-full overflow-y-auto p-4 sm:p-8 transition-colors duration-500 relative"
      style={{
        background: designToken ? "var(--dt-bg)" : "#0d0f14",
        color: designToken ? "var(--dt-text)" : "#cbd5e1",
        fontFamily: designToken ? "var(--dt-body-font)" : "inherit",
        ...cssVars
      }}
    >
      <div className="w-full max-w-xl lg:max-w-3xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        {designToken && (
          <div
            className="flex items-center gap-2 mb-2 px-3 py-1.5 rounded-full w-fit text-[11px] font-medium animate-in fade-in slide-in-from-top-2 duration-500 shadow-sm"
            style={{
              background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)",
              border: "1px solid color-mix(in srgb, var(--dt-primary) 25%, transparent)",
              color: "var(--dt-primary)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-ping"
              style={{ background: "var(--dt-primary)" }}
            />
            <span>
              {highlight
                ? t(
                    "dashboard.wizard.wireframeDesignPreviewBanner",
                    "Pratinjau desain — hasil akhir sedang dibuat AI"
                  )
                : effectiveLang === "en"
                ? t("dashboard.wizard.wireframeStyleSelectedBanner", "Visual style selected — complete your business profile in chat")
                : t("dashboard.wizard.wireframeStyleSelectedBanner", "Gaya visual terpilih — lengkapi profil bisnis di chat")}
            </span>
          </div>
        )}

        {/* ── Navbar Skeleton ── */}
        <header
          className="flex justify-between items-center gap-3 pb-4 sm:pb-6 transition-colors duration-500"
          style={{ borderBottom: designToken ? "1px solid var(--dt-border)" : "1px solid rgba(255,255,255,0.07)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {logoUrl && (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-white/20 p-0.5 bg-black/20 flex items-center justify-center shrink-0 overflow-hidden shadow-xs animate-in fade-in duration-300">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
              </div>
            )}
            {businessName ? (
              <div
                className="py-1.5 px-3 flex items-center rounded-lg text-xs sm:text-sm font-bold truncate max-w-[150px] sm:max-w-none whitespace-nowrap animate-in fade-in slide-in-from-left-2 duration-400 shadow-sm"
                style={{
                  background: designToken ? "var(--dt-primary-soft)" : "color-mix(in srgb, var(--primary) 25%, transparent)",
                  border: designToken ? "1px solid color-mix(in srgb, var(--dt-primary) 30%, transparent)" : "1px solid color-mix(in srgb, var(--primary) 40%, transparent)",
                  color: designToken ? "var(--dt-primary)" : "white"
                }}
              >
                {businessName}
              </div>
            ) : (
              <div className="h-7 w-24 sm:w-28 rounded-lg" style={skeletonStrong} />
            )}
          </div>
          <div className="flex gap-2 sm:gap-4 items-center shrink-0">
            {businessType ? (
              <div className="hidden sm:flex gap-3 items-center animate-in fade-in duration-400">
                {wireframeStepLabels.map((l) => (
                  <span
                    key={l}
                    className="text-[11px] font-medium transition-colors"
                    style={{ color: designToken ? "var(--dt-text-muted)" : "#94a3b8" }}
                  >
                    {l}
                  </span>
                ))}
              </div>
            ) : (
              <div className="hidden sm:flex gap-2 items-center">
                {WIREFRAME_STEPS.map((_, i) => (
                  <div key={i} className="h-4 w-14 rounded-md" style={skeletonSoft} />
                ))}
              </div>
            )}
            <div className="h-7 sm:h-8 w-16 sm:w-24 rounded-lg shrink-0" style={skeletonStrong} />
          </div>
        </header>

        {/* ── Hero Banner Skeleton ── */}
        <section
          className={`relative rounded-3xl overflow-hidden transition-all duration-500 ${shimmerClass}`}
          style={{
            ...skeletonPanel,
            minHeight: 260,
            border: highlight
              ? (designToken ? "1px solid var(--dt-primary)" : "1px solid color-mix(in srgb, var(--primary) 45%, transparent)")
              : (designToken ? "1px solid var(--dt-border)" : "1px solid rgba(255,255,255,0.08)"),
            boxShadow: highlight
              ? (designToken ? "0 0 35px color-mix(in srgb, var(--dt-primary) 18%, transparent)" : "0 0 25px rgba(255,255,255,0.03)")
              : "none",
          }}
        >
          <div className="relative z-10 flex flex-col justify-center p-6 sm:p-12 gap-3.5 sm:gap-4.5">
            {businessType ? (
              <div
                className="h-5 w-fit px-3 flex items-center rounded-full text-[10px] font-bold uppercase tracking-widest animate-in fade-in duration-400 shadow-sm"
                style={{
                  background: designToken ? "var(--dt-primary-soft)" : "color-mix(in srgb, var(--primary) 20%, transparent)",
                  color: designToken ? "var(--dt-primary)" : "var(--primary)",
                  border: designToken ? "1px solid color-mix(in srgb, var(--dt-primary) 25%, transparent)" : "1px solid color-mix(in srgb, var(--primary) 30%, transparent)"
                }}
              >
                {(() => {
                  const typeKey = categoryI18nKey(businessType);
                  const translatedType = typeKey
                    ? ((resolvePath(translations[effectiveLang], `dashboard.wizard.categories.${typeKey}`) as string) || businessType)
                    : businessType;
                  const translatedSubType = businessSubType
                    ? ((resolvePath(translations[effectiveLang], `dashboard.wizard.subtypes.${businessSubType}`) as string) || businessSubType)
                    : "";
                  return translatedSubType || translatedType;
                })()}
              </div>
            ) : (
              <div className="h-5 w-24 rounded-full" style={skeletonStrong} />
            )}

            <div className="flex flex-col items-start gap-2.5 w-full sm:max-w-[62%]">
              {businessName ? (
                <div
                  className="inline-flex max-w-full min-h-10 py-1 px-3 items-center rounded-xl font-black text-lg sm:text-2xl truncate leading-tight animate-in fade-in slide-in-from-bottom-2 duration-500 shadow-sm"
                  style={{
                    background: designToken ? "var(--dt-surface)" : "rgba(255,255,255,0.06)",
                    color: designToken ? "var(--dt-text)" : "white",
                    fontFamily: designToken ? "var(--dt-heading-font)" : "inherit"
                  }}
                >
                  {businessName}
                </div>
              ) : (
                <div className="h-10 w-3/4 rounded-xl" style={skeletonStrong} />
              )}
              {description ? (
                <p className="text-xs leading-[31px] line-clamp-2 animate-in fade-in duration-500 max-w-full">
                  <span
                    className="inline box-decoration-clone rounded-lg px-2.5 py-1"
                    style={{
                      background: designToken ? "var(--dt-surface)" : "rgba(255,255,255,0.06)",
                      color: designToken ? "var(--dt-text-muted)" : "#cbd5e1",
                      WebkitBoxDecorationBreak: "clone",
                    }}
                  >
                    {description}
                  </span>
                </p>
              ) : (
                <div className="h-6 w-1/2 rounded-lg" style={skeletonSoft} />
              )}
            </div>

            {!description && <div className="h-4 w-2/3 rounded-md" style={skeletonSoft} />}

            <div
              className="h-11 w-40 rounded-xl flex items-center justify-center text-xs font-bold transition-all duration-500 shadow-sm"
              style={highlight
                ? {
                    background: designToken ? "var(--dt-primary)" : "color-mix(in srgb, var(--primary) 75%, transparent)",
                    color: designToken ? "var(--dt-primary-foreground)" : "var(--primary-foreground)",
                    border: designToken ? "1px solid var(--dt-primary)" : "1px solid color-mix(in srgb, var(--primary) 85%, transparent)"
                  }
                : {
                    background: designToken
                      ? "color-mix(in srgb, var(--dt-text) 24%, transparent)"
                      : "rgba(255, 255, 255, 0.22)",
                    color: designToken ? "var(--dt-text)" : "#ffffff",
                  }
              }
            >
              {(archetype || businessType || highlight)
                ? resolveHeroCtaLabel(archetype, businessType, effectiveLang === "en")
                : null}
            </div>
          </div>
          
          {/* Layered curved wave backdrop + borderless mountain/sun placeholder */}
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl"
            style={{ color: designToken ? "var(--dt-text)" : "#ffffff" }}
          >
            <svg
              viewBox="0 0 800 320"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
            >
              <defs>
                <linearGradient id="heroWave1" x1="100%" y1="0%" x2="20%" y2="100%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                  <stop offset="60%" stopColor="currentColor" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="heroWave2" x1="100%" y1="0%" x2="10%" y2="100%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path
                d="M 440 320 C 480 185, 520 75, 575 0 L 800 0 L 800 320 Z"
                fill="url(#heroWave1)"
              />
              <path
                d="M 490 320 C 555 180, 675 75, 800 85 L 800 320 Z"
                fill="url(#heroWave2)"
              />
            </svg>
            <div className="absolute right-8 sm:right-14 inset-y-0 flex items-center justify-center">
              <svg
                viewBox="0 0 64 48"
                className="w-20 h-16 sm:w-24 sm:h-20 opacity-25"
                fill="currentColor"
              >
                <circle cx="48" cy="12" r="6" />
                <path d="M4 42 C2 42 1 40 2.5 38 L19 15 C20.5 13 23.5 13 25 15 L35 28 L42 20 C43.5 18 46.5 18 48 20 L61.5 38 C63 40 62 42 60 42 Z" />
              </svg>
            </div>
          </div>
        </section>

        {/* ── Grid Cards Skeleton ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {[LayoutGrid, Zap, BarChart3].map((CardIcon, i) => (
            <div
              key={i}
              className={`p-4 rounded-2xl space-y-3 transition-all duration-300 ${shimmerClass} ${!designToken && description && i === 0 ? "ring-1 ring-primary/40" : ""}`}
              style={{
                ...skeletonPanel,
                animationDelay: `${i * 200}ms`,
                border: (designToken && description && i === 0) ? "1px solid var(--dt-primary)" : undefined
              }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={skeletonStrong}>
                <CardIcon
                  className="w-4 h-4 opacity-50"
                  style={{ color: designToken ? "var(--dt-text)" : "#ffffff" }}
                />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-full rounded-md" style={skeletonStrong} />
                <div className="h-2.5 w-3/4 rounded-md" style={skeletonSoft} />
              </div>
              <div className="h-3 w-1/3 rounded-full" style={skeletonSoft} />
            </div>
          ))}
        </section>

        {chatStage === "done" && (
          <div
            className="flex items-center gap-2 text-xs pt-2 pb-6"
            style={{ color: designToken ? "var(--dt-text-muted)" : "rgba(255,255,255,0.5)" }}
          >
            <div
              className="w-2 h-2 rounded-full animate-ping"
              style={{ background: designToken ? "var(--dt-primary)" : "currentColor" }}
            />
            <span>
              {t(
                "dashboard.wizard.wireframeGeneratingStatus",
                "AI sedang menyusun tata letak & konten untuk {name}...",
                { name: businessName || t("dashboard.wizard.yourBusinessFallback", "bisnis Anda") }
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
