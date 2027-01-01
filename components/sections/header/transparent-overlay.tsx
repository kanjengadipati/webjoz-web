"use client";
import React from "react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import { Globe } from "lucide-react";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { DARK_HEROES } from "./hero-tone";
import { useScrolled } from "./use-scrolled";

const SPLIT_HEROES = new Set(["split", "split-editorial"]);

export default function TransparentOverlay({
  header,
  sectionOrder,
  hiddenSections,
  navLinkClass = "",
  drawerStyle,
  extraLinks,
  language,
  design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const { ref, scrolled } = useScrolled<HTMLDivElement>(40, 40);

  const top = scrolled;
  // Hero gelap (foto full-bleed / carousel / tema dark) => teks putih di atas hero.
  // Hero terang => teks tetap gelap agar terbaca, tanpa scrim & tanpa invert logo.
  const heroVariant = (design_token?.layout?.section_variants?.hero as string | undefined) || design_token?.layout?.hero_style || "centered";
  const lightOnHero = top && (DARK_HEROES.has(heroVariant) || design_token?.theme_mode === "dark");
  const isSplitHero = SPLIT_HEROES.has(heroVariant);
  const H = 88; // tinggi header saat di atas hero (px)
  const Hs = 60; // tinggi header setelah scroll (px)
  const ease = "320ms cubic-bezier(0.22, 1, 0.36, 1)";
  const textColor = lightOnHero ? "#fff" : "var(--dt-text)";

  // Kapsul kaca hanya diaktifkan pada split hero di posisi top agar teks navigasi
  // yang melintasi kolom foto tetap kontras & tidak samar. Pada hero varian lain tetap standar.
  const navPillStyle: React.CSSProperties | undefined =
    isSplitHero && top
      ? {
          background: lightOnHero
            ? "rgba(255, 255, 255, 0.14)"
            : "color-mix(in srgb, var(--dt-bg) 82%, transparent)",
          backdropFilter: "blur(14px) saturate(1.4)",
          WebkitBackdropFilter: "blur(14px) saturate(1.4)",
          border: lightOnHero
            ? "1px solid rgba(255, 255, 255, 0.22)"
            : "1px solid color-mix(in srgb, var(--dt-border) 60%, transparent)",
          boxShadow: lightOnHero
            ? "0 4px 16px rgba(0, 0, 0, 0.2)"
            : "0 2px 12px -2px rgba(0, 0, 0, 0.08)",
          borderRadius: "9999px",
          padding: "3px 6px",
          transition: `all ${ease}`,
        }
      : isSplitHero
        ? {
            background: "transparent",
            backdropFilter: "none",
            WebkitBackdropFilter: "none",
            border: "1px solid transparent",
            boxShadow: "none",
            borderRadius: "9999px",
            padding: "3px 6px",
            transition: `all ${ease}`,
          }
        : undefined;

  return (
    <>
      {/* Outer: sticky header with negative margin to overlay hero */}
      <div
        ref={ref}
        className="sticky top-0 z-50 pointer-events-none w-full"
        style={{ height: top ? H : Hs, marginBottom: -(top ? H : Hs) }}
      >
    <header
      className="wj-header-overlay pointer-events-auto relative"
      style={{
        height: top ? H : Hs,
        transition: `height ${ease}, background-color ${ease}, box-shadow ${ease}, backdrop-filter ${ease}`,
        background: top
          ? lightOnHero
            ? "linear-gradient(to bottom, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 100%)"
            : "transparent"
          : "color-mix(in srgb, var(--dt-bg) 74%, transparent)",
        backdropFilter: top ? "none" : "blur(16px) saturate(1.5)",
        WebkitBackdropFilter: top ? "none" : "blur(16px) saturate(1.5)",
        boxShadow: top ? "none" : "0 1px 0 var(--dt-border), 0 8px 24px -12px rgba(0,0,0,0.18)",
        color: textColor,
      }}
    >
      <div className="wj-container h-full flex items-center justify-between gap-4">
        <div
          className="min-w-0 text-base sm:text-lg font-bold tracking-wide flex items-center gap-2.5"
          style={{ color: textColor, transition: `color ${ease}` }}
        >
          <LogoImage
            url={lightOnHero && header?.logo_url_light ? header.logo_url_light : header?.logo_url}
            icon={header?.icon}
            defaultIcon={Globe}
            iconClass={`w-5 h-5 shrink-0 ${lightOnHero ? "text-white" : "text-[var(--dt-primary)]"}`}
            imgClass={`w-auto shrink-0 object-contain transition-all duration-300 ${top ? "h-9" : "h-7"}`}
            section="header"
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode && editorChrome !== false}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            lightOnHero={lightOnHero}
          />
          <div className="min-w-0 flex flex-col justify-center">
            <InlineText
              section="header"
              fieldKey="brand_name"
              value={header?.brand_name || (language === "en" ? "Our Brand" : "Brand Kami")}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode && editorChrome !== false}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
              className="truncate block leading-tight"
            />
            {(header?.tagline || isEditorMode) && (
              <InlineText
                section="header"
                fieldKey="tagline"
                value={header.tagline}
                placeholder={language === "en" ? "+ Add tagline" : "+ Tambah tagline"}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                as="span"
                className="block text-[11px] font-normal tracking-wide truncate leading-tight mt-0.5"
                style={{ color: lightOnHero ? "rgba(255,255,255,0.85)" : "var(--dt-text-muted)" }}
              />
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!header?.nav_cta_hidden && (
            <HeaderAction
              header={header}
              design_token={design_token}
              language={language}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              editorChrome={editorChrome}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              className="order-1 md:order-2 shrink-0 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-[var(--dt-radius)] text-xs sm:text-sm font-medium hover:opacity-85 transition-all shadow-sm inline-flex items-center justify-center max-w-[125px] sm:max-w-none truncate focus:outline-none focus:ring-2 focus:ring-[var(--dt-primary)] focus:ring-offset-2"
              style={{
              background: lightOnHero ? "rgba(255,255,255,0.14)" : "var(--dt-primary)",
              color: lightOnHero ? "#fff" : "var(--dt-primary-foreground)",
              border: lightOnHero ? "1px solid rgba(255,255,255,0.45)" : "1px solid transparent",
              backdropFilter: lightOnHero ? "blur(8px)" : undefined,
              transition: `background-color ${ease}, color ${ease}, border-color ${ease}`,
              }}
            />
          )}
          <NavMenu
            sectionOrder={sectionOrder}
            hiddenSections={hiddenSections}
            extraLinks={extraLinks}
            language={language}
            linkClass={navLinkClass || (lightOnHero ? "text-white/90 hover:text-white" : "text-[var(--dt-text)]")}
            containerStyle={navPillStyle}
            drawerStyle={
              drawerStyle || {
                background: "var(--dt-bg)",
                color: "var(--dt-text)",
                borderTop: "1px solid var(--dt-border)",
              }
            }
            nav_labels={header?.nav_labels}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode && editorChrome !== false}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            ctaButton={
              !header?.nav_cta_hidden ? (
                <HeaderAction
                  header={header}
                  design_token={design_token}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  editorChrome={editorChrome}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  className="w-full py-2.5 px-4 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-sm font-semibold text-center flex items-center justify-center hover:opacity-90 transition-all shadow-sm"
                  style={{ color: "var(--dt-primary-foreground)" }}
                  mobile
                />
              ) : undefined
            }
          />
        </div>
      </div>
    </header>
      </div>
    </>
  );
}
