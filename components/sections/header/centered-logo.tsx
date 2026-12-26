"use client";
import React from "react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import { Globe } from "lucide-react";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";

export default function CenteredLogo({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-col items-center gap-2 relative"
      style={{
        background: "color-mix(in srgb, var(--dt-bg) 85%, transparent)",
        borderBottom: "1px solid var(--dt-border)",
      }}
    >
      <div className="flex items-center justify-between sm:justify-center w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <LogoImage
            url={header?.logo_url}
            icon={header?.icon}
            defaultIcon={Globe}
            iconClass={`w-6 h-6 shrink-0 ${design_token?.theme_mode === "dark" ? "text-white" : "text-[var(--dt-primary)]"}`}
            imgClass="h-9 w-auto shrink-0 object-contain"
            section="header"
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            lightOnHero={design_token?.theme_mode === "dark"}
          />
          <div className="flex flex-col items-start min-w-0">
            <span className="text-lg font-bold text-[var(--dt-text)] tracking-wide leading-tight truncate max-w-full">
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
              <p className="text-[11px] text-[var(--dt-text-muted)] leading-tight mt-0.5">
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
            className="shrink-0 px-2.5 py-1.5 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-xs font-semibold hover:opacity-85 transition-all shadow-sm inline-flex items-center justify-center sm:hidden max-w-[125px] truncate"
            style={{ color: "var(--dt-primary-foreground)" }}
          />
        )}
      </div>
      <div className="flex items-center justify-between sm:justify-center w-full gap-6">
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
