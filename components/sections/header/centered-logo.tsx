"use client";
import React from "react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import { Globe } from "lucide-react";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { useScrolled } from "./use-scrolled";

export default function CenteredLogo({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const { ref, scrolled } = useScrolled<HTMLElement>();

  return (
    <header
      ref={ref}
      className={`sticky top-0 z-50 backdrop-blur-md px-4 sm:px-6 flex flex-row sm:flex-col items-center justify-between sm:justify-center relative transition-all duration-300 ${
        scrolled ? "py-2 gap-2 sm:gap-1 shadow-[0_6px_24px_rgba(0,0,0,0.08)]" : "py-3 gap-3 sm:gap-2"
      }`}
      style={{
        background: scrolled ? "var(--dt-bg)" : "color-mix(in srgb, var(--dt-bg) 85%, transparent)",
        borderBottom: "1px solid var(--dt-border)",
      }}
    >
      <div className="flex items-center justify-start sm:justify-center flex-1 sm:flex-none sm:w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <LogoImage
            url={header?.logo_url}
            icon={header?.icon}
            defaultIcon={Globe}
            iconClass={`shrink-0 transition-all duration-300 ${scrolled ? "w-5 h-5" : "w-6 h-6"} ${design_token?.theme_mode === "dark" ? "text-white" : "text-[var(--dt-primary)]"}`}
            imgClass={`w-auto shrink-0 object-contain transition-all duration-300 ${scrolled ? "h-7" : "h-9"}`}
            section="header"
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            lightOnHero={design_token?.theme_mode === "dark"}
          />
          <div className="flex flex-col items-start min-w-0">
            <span className={`font-bold text-[var(--dt-text)] tracking-wide leading-tight truncate max-w-full transition-all duration-300 ${scrolled ? "text-base" : "text-lg"}`}>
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
                className="truncate text-[var(--dt-text)]"
              />
            </span>
            {(header?.tagline || isEditorMode) && (
              <p className="text-[11px] text-[var(--dt-text-muted)] leading-tight mt-0.5 line-clamp-1">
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
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end sm:justify-center shrink-0 sm:w-full gap-3 sm:gap-6">
        <NavMenu
          sectionOrder={sectionOrder}
          hiddenSections={hiddenSections}
          extraLinks={extraLinks}
          language={language}
          linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-sm"}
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
            className="hidden sm:inline-flex shrink-0 px-5 py-2 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-xs font-semibold hover:opacity-85 transition-all shadow-sm items-center"
            style={{ color: "var(--dt-primary-foreground)" }}
          />
        )}
      </div>
    </header>
  );
}
