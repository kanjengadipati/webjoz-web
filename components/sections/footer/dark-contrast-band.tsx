"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import type { FooterVariantProps } from "./types";
import { InlineText } from "../../templates/shared";
import { footerStrings } from "./footer-strings";

export default function DarkContrastBand({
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
  const displayCopyright = footer?.copyright_text || `\u00A9 ${new Date().getFullYear()} ${displayBrand}. ${L.copyrightSuffix}`;
  return (
    <footer
      className="text-center py-10 text-xs space-y-1"
      style={{ background: "var(--dt-bg)", color: "color-mix(in srgb, var(--dt-text) 65%, transparent)", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 20%, transparent)" }}
    >
      <p className="text-sm font-bold" style={{ color: "var(--dt-primary)" }}>
        <InlineText section="header" fieldKey="brand_name" value={displayBrand ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode && editorChrome !== false} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" />
      </p>
      {(displayTagline || isEditorMode) && (
        <p style={{ color: "color-mix(in srgb, var(--dt-text) 50%, transparent)" }}>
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
        <a href="#blog" className="inline-block text-xs transition-colors hover:opacity-80" style={{ color: "var(--dt-primary)" }}>
          Blog
        </a>
      )}
      <p style={{ color: "color-mix(in srgb, var(--dt-text) 40%, transparent)" }}>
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
