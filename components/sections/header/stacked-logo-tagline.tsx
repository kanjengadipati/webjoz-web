"use client";
import React from "react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import { Globe } from "lucide-react";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { useScrolled } from "./use-scrolled";

export default function StackedLogoTagline({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const { ref, scrolled } = useScrolled<HTMLElement>();

  return (
    <header
      ref={ref}
      className={`sticky top-0 z-50 backdrop-blur-md px-4 sm:px-6 flex flex-col items-center gap-1 relative transition-all duration-300 ${scrolled ? "py-2 shadow-[0_6px_24px_rgba(0,0,0,0.08)]" : "py-3"
        }`}
      style={{
        background: scrolled ? "var(--dt-bg)" : "color-mix(in srgb, var(--dt-bg) 85%, transparent)",
        borderBottom: "1px solid var(--dt-border)",
      }}
    >
      <div className="flex flex-col items-center gap-0.5">
        <LogoImage
          url={header?.logo_url}
          icon={header?.icon}
          defaultIcon={Globe}
          iconClass={`shrink-0 transition-all duration-300 ${scrolled ? "w-5 h-5" : "w-7 h-7"} ${design_token?.theme_mode === "dark" ? "text-white" : "text-[var(--dt-primary)]"}`}
          imgClass={`w-auto shrink-0 object-contain transition-all duration-300 ${scrolled ? "h-7" : "h-10"}`}
          section="header"
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode && editorChrome !== false}
          isSelected={isSelected}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          lightOnHero={design_token?.theme_mode === "dark"}
        />
        <span className={`font-bold text-[var(--dt-text)] tracking-wide text-center transition-all duration-300 ${scrolled ? "text-base" : "text-lg"}`}>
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
          />
        </span>
        {(header?.tagline || isEditorMode) && (
          <span
            className={`text-[11px] text-[var(--dt-text-muted)] text-center italic tracking-wide transition-all duration-300 overflow-hidden ${scrolled && !isEditorMode ? "max-h-0 opacity-0" : "max-h-10 opacity-100"
              }`}
          >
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
            />
          </span>
        )}
      </div>
      <div className={`flex items-center gap-2 sm:gap-4 w-full justify-center transition-all duration-300 ${scrolled ? "pt-0.5" : "pt-1"}`}>
        {!header?.nav_cta_hidden && (
          <div className="order-1 md:order-2 shrink-0">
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
              className="shrink-0 px-2.5 py-1.5 sm:px-4 sm:py-1.5 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-xs font-medium hover:opacity-85 transition-all shadow-sm inline-flex items-center justify-center max-w-[125px] sm:max-w-none truncate"
              style={{ color: "var(--dt-primary-foreground)" }}
            />
          </div>
        )}
        <NavMenu
          sectionOrder={sectionOrder}
          hiddenSections={hiddenSections}
          extraLinks={extraLinks}
          language={language}
          linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-xs"}
          drawerStyle={drawerStyle || { background: "var(--dt-bg)", borderTop: "1px solid var(--dt-border)" }}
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
    </header>
  );
}
