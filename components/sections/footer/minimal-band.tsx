"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import type { FooterVariantProps } from "./types";
import { InlineText } from "../../templates/shared";
import { footerStrings } from "./footer-strings";

const FOOTER_BG = "var(--dt-surface)";
const TXT_HIGH = "color-mix(in srgb, var(--dt-text) 90%, transparent)";
const TXT_MED = "color-mix(in srgb, var(--dt-text) 50%, transparent)";
const TXT_LOW = "color-mix(in srgb, var(--dt-text) 40%, transparent)";
const TXT_BASE = "color-mix(in srgb, var(--dt-text) 65%, transparent)";
const BORDER_TOP = "var(--dt-border)";

export default function MinimalBand({
  footer, brand_name, hasBlog,
  onUpdateField, isEditorMode = false, editorChrome, isSelected = false,
  collapseSheetForInlineEdit, onEditingStateChange,
  language = "id",
}: FooterVariantProps) {
  const previewEditing = !!usePreviewEdit();
  const isEN = language === "en";
  const L = footerStrings(language);
  const displayBrand = brand_name || (isEN ? "Our Business" : "Bisnis Kami");
  const displayTagline = footer?.tagline || "";
  const displayCopyright = footer?.copyright_text || `© ${new Date().getFullYear()} ${displayBrand}. ${L.copyrightSuffix}`;
  return (
    <footer
      className="text-center py-10 text-xs space-y-1"
      style={{ background: FOOTER_BG, color: TXT_BASE, borderTop: `1px solid ${BORDER_TOP}` }}
    >
      <p className="text-sm font-bold" style={{ color: TXT_HIGH }}>
        <InlineText section="header" fieldKey="brand_name" value={displayBrand ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode && editorChrome !== false} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" />
      </p>
      {(displayTagline || isEditorMode) && (
        <p style={{ color: TXT_MED }}>
          {isEditorMode || previewEditing ? (
            <InlineText
              section="footer"
              fieldKey="tagline"
              value={displayTagline}
              placeholder={L.taglinePlaceholder}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          ) : displayTagline}
        </p>
      )}
      {hasBlog && (
        <a href="#blog" className="inline-block text-xs transition-colors hover:opacity-80" style={{ color: TXT_HIGH }}>
          Blog
        </a>
      )}
      <p style={{ color: TXT_LOW }}>
        {isEditorMode || previewEditing ? (
          <InlineText
            section="footer"
            fieldKey="copyright_text"
            value={displayCopyright}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            as="span"
          />
        ) : displayCopyright}
      </p>
    </footer>
  );
}
