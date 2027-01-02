"use client";

import React from "react";
import { Globe } from "lucide-react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { headerActionStrings } from "./header-strings";
import { useScrolled } from "./use-scrolled";

export default function EditorialMastheadHeader({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const { ref, scrolled } = useScrolled<HTMLElement>();
  const L = headerActionStrings(language);
  const editable = isEditorMode && editorChrome !== false;

  return (
    <header
      ref={ref}
      className={`sticky top-0 z-50 backdrop-blur-md transition-all duration-300 ${scrolled ? "py-2 shadow-[0_6px_24px_rgba(0,0,0,0.08)]" : "py-3.5"}`}
      style={{
        background: scrolled ? "var(--dt-bg)" : "color-mix(in srgb, var(--dt-bg) 90%, transparent)",
        borderBottom: "1px solid var(--dt-border)",
      }}
    >
      <div className="wj-container md:max-lg:!px-4 flex items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:block">
            <LogoImage
              url={header?.logo_url}
              icon={header?.icon}
              defaultIcon={Globe}
              iconClass={`w-5 h-5 shrink-0 ${design_token?.theme_mode === "dark" ? "text-white" : "text-[var(--dt-primary)]"}`}
              imgClass="h-8 w-auto shrink-0 object-contain"
              section="header"
              onUpdateField={onUpdateField}
              isEditorMode={editable}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              lightOnHero={design_token?.theme_mode === "dark"}
            />
          </div>
          <InlineText
            section="header"
            fieldKey="brand_name"
            value={header?.brand_name || L.ourBrand}
            onUpdateField={onUpdateField}
            isEditorMode={editable}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            as="span"
            className={`font-black tracking-tight text-[var(--dt-text)] truncate transition-all duration-300 ${scrolled ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"}`}
            style={{ fontFamily: "var(--dt-heading-font)" }}
          />
        </div>

        <div
          className="hidden md:block h-5 w-px shrink-0 md:ml-auto"
          style={{ background: "var(--dt-border)" }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-3 sm:gap-5 shrink-0 md:max-lg:flex-1 md:max-lg:justify-end">
          <NavMenu
            sectionOrder={sectionOrder}
            hiddenSections={hiddenSections}
            extraLinks={extraLinks}
            language={language}
            linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-xs font-medium uppercase tracking-wider hover:text-[var(--dt-text)]"}
            drawerStyle={drawerStyle || { background: "var(--dt-bg)", borderTop: "1px solid var(--dt-border)" }}
            nav_labels={header?.nav_labels}
            onUpdateField={onUpdateField}
            isEditorMode={editable}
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
              className="hidden md:inline-flex shrink-0 px-4 py-2 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-xs font-semibold hover:opacity-85 transition-all shadow-sm items-center"
              style={{ color: "var(--dt-primary-foreground)" }}
            />
          )}
        </div>
      </div>
    </header>
  );
}
