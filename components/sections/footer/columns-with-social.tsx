"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import type { FooterVariantProps } from "./types";
import InlineSocialEditor from "./inline-social-editor";
import { buildSocialExamples } from "../social-example-chip";
import { InlineText } from "../../templates/shared";
import { footerStrings } from "./footer-strings";

const FOOTER_BG = "var(--dt-surface)";
const TXT_HIGH = "color-mix(in srgb, var(--dt-text) 90%, transparent)";
const TXT_MED = "color-mix(in srgb, var(--dt-text) 50%, transparent)";
const TXT_LOW = "color-mix(in srgb, var(--dt-text) 40%, transparent)";
const TXT_BASE = "color-mix(in srgb, var(--dt-text) 65%, transparent)";
const TXT_SOCIAL = "color-mix(in srgb, var(--dt-text) 60%, transparent)";
const TXT_SOCIAL_HOVER = "color-mix(in srgb, var(--dt-text) 90%, transparent)";
const BORDER_LIGHT = "var(--dt-border)";

export default function ColumnsWithSocial({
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
  const links = footer?.social_links ?? [];

  return (
    <footer
      className="py-10 px-6 text-xs"
      style={{ background: FOOTER_BG, color: TXT_BASE, borderTop: `1px solid ${BORDER_LIGHT}` }}
    >
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2">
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
            <a href="#blog" className="block text-xs transition-colors hover:opacity-80" style={{ color: TXT_HIGH }}>
              Blog
            </a>
          )}
        </div>

        {(links.length > 0 || isEditorMode) && (
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: TXT_LOW }}>
              {isEN ? "Social Media" : "Media Sosial"}
            </p>
            <InlineSocialEditor
              links={links}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              defaultColor={TXT_SOCIAL}
              hoverColor={TXT_SOCIAL_HOVER}
              iconSize={14}
              modal
              examples={buildSocialExamples(links, { enabled: isEditorMode, isEN, pill: false, iconSize: 14, color: TXT_SOCIAL })}
              addInPreview
              addClassName="opacity-0 [footer:hover_&]:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity"
            />
          </div>
        )}
      </div>

      <div className="mt-8 pt-4 text-center" style={{ color: TXT_LOW, borderTop: `1px solid ${BORDER_LIGHT}` }}>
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
      </div>
    </footer>
  );
}
