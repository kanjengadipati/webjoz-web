"use client";

import React, { useState } from "react";
import { Globe, Megaphone, X } from "lucide-react";
import { NavMenu, LogoImage, InlineText } from "../../templates/shared";
import type { HeaderVariantProps } from "./types";
import HeaderAction from "./header-action";
import { headerActionStrings } from "./header-strings";
import { useScrolled } from "./use-scrolled";

export default function AnnouncementBarHeader({
  header, sectionOrder, hiddenSections,
  navLinkClass = "", drawerStyle, extraLinks, language, design_token,
  onUpdateField, isEditorMode, editorChrome, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
}: HeaderVariantProps) {
  const [dismissed, setDismissed] = useState(false);
  const { ref, scrolled } = useScrolled<HTMLElement>();
  const L = headerActionStrings(language);
  const editable = isEditorMode && editorChrome !== false;
  const isStickyTop = ref.current ? ref.current.getBoundingClientRect().top <= 2 : true;
  // Di luar editor, bar hanya muncul kalau pemilik situs mengisi teksnya sendiri.
  const hasText = Boolean(header?.tagline?.trim());
  const showBar = (editable || hasText) && !dismissed && (!scrolled || !isStickyTop || editable);

  return (
    <header ref={ref} className="sticky top-0 z-50 w-full transition-shadow duration-300" style={{ boxShadow: scrolled ? "0 6px 24px rgba(0,0,0,0.08)" : undefined }}>
      {showBar && (
        <div
          className="px-4 sm:px-6 py-2 flex items-center justify-center gap-3 text-xs relative"
          style={{
            background: "var(--dt-primary)",
            color: "var(--dt-primary-foreground)",
          }}
        >
          <div className="flex-1 flex items-center justify-center gap-2 min-w-0 font-medium leading-snug">
            <Megaphone className="w-3.5 h-3.5 shrink-0 opacity-90" aria-hidden="true" />
            <InlineText
              section="header"
              fieldKey="tagline"
              value={header?.tagline ?? ""}
              placeholder={L.announcementPlaceholder}
              onUpdateField={onUpdateField}
              isEditorMode={editable}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          </div>
          {!editable && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label={L.closeAnnouncement}
              className="shrink-0 p-1 rounded-full opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
              style={{ color: "var(--dt-primary-foreground)" }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div
        className="backdrop-blur-md px-4 sm:px-6 py-3 flex items-center justify-between gap-4"
        style={{
          background: "color-mix(in srgb, var(--dt-bg) 88%, transparent)",
          borderBottom: "1px solid var(--dt-border)",
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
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
            className="text-base sm:text-lg font-bold text-[var(--dt-text)] truncate"
          />
        </div>

        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <NavMenu
            sectionOrder={sectionOrder}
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
