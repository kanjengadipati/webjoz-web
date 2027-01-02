"use client";

import React from "react";
import { Globe } from "lucide-react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { headerActionStrings } from "./header-strings";
import { useScrolled } from "./use-scrolled";

export default function SplitNavigationHeader({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const { ref, scrolled } = useScrolled<HTMLElement>();
  const L = headerActionStrings(language);
  const editable = isEditorMode && editorChrome !== false;
  const visible = sectionOrder.filter((k) => !(hiddenSections ?? []).includes(k));
  const mid = Math.ceil(visible.length / 2);
  const leftSections = visible.slice(0, mid);
  const rightSections = visible.slice(mid);

  return (
    <header
      ref={ref}
      className={`sticky top-0 z-50 backdrop-blur-md transition-all duration-300 ${scrolled ? "py-2 shadow-[0_6px_24px_rgba(0,0,0,0.08)]" : "py-3"}`}
      style={{
        background: scrolled ? "var(--dt-bg)" : "color-mix(in srgb, var(--dt-bg) 88%, transparent)",
        borderBottom: "1px solid var(--dt-border)",
      }}
    >
      <div className="wj-container flex items-center justify-between gap-4">
        {/* Left Nav (desktop) */}
        <div className="hidden lg:flex flex-1 items-center justify-start">
          <NavMenu
            menuBreakpoint="lg"
            sectionOrder={leftSections}
            hiddenSections={hiddenSections}
            extraLinks={[]}
            language={language}
            linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-sm hover:text-[var(--dt-text)]"}
            drawerStyle={drawerStyle || { background: "var(--dt-bg)", borderTop: "1px solid var(--dt-border)" }}
            nav_labels={header?.nav_labels}
            onUpdateField={onUpdateField}
            isEditorMode={editable}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </div>

        {/* Center Brand */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <LogoImage
            url={header?.logo_url}
            icon={header?.icon}
            defaultIcon={Globe}
            iconClass={`w-6 h-6 shrink-0 ${design_token?.theme_mode === "dark" ? "text-white" : "text-[var(--dt-primary)]"}`}
            imgClass="h-8 w-auto shrink-0 object-contain"
            section="header"
            onUpdateField={onUpdateField}
            isEditorMode={editable}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            lightOnHero={design_token?.theme_mode === "dark"}
          />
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
            className="text-base sm:text-lg font-bold tracking-wide text-[var(--dt-text)] truncate"
          />
        </div>

        {/* Right Nav + CTA (desktop) */}
        <div className="hidden lg:flex flex-1 items-center justify-end gap-4">
          <NavMenu
            menuBreakpoint="lg"
            sectionOrder={rightSections}
            hiddenSections={hiddenSections}
            extraLinks={extraLinks}
            language={language}
            linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-sm hover:text-[var(--dt-text)]"}
            drawerStyle={drawerStyle || { background: "var(--dt-bg)", borderTop: "1px solid var(--dt-border)" }}
            nav_labels={header?.nav_labels}
            onUpdateField={onUpdateField}
            isEditorMode={editable}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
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
              className="shrink-0 px-4 py-2 bg-[var(--dt-primary)] rounded-[var(--dt-radius)] text-xs font-semibold hover:opacity-85 transition-all shadow-sm inline-flex items-center"
              style={{ color: "var(--dt-primary-foreground)" }}
            />
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="flex lg:hidden items-center shrink-0">
          <NavMenu
            menuBreakpoint="lg"
            sectionOrder={sectionOrder}
            hiddenSections={hiddenSections}
            extraLinks={extraLinks}
            language={language}
            linkClass={navLinkClass || "text-[var(--dt-text-muted)] text-sm"}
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
        </div>
      </div>
    </header>
  );
}
