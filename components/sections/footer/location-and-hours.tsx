"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { MapPin, Clock, ExternalLink } from "lucide-react";
import type { FooterVariantProps } from "./types";
import { InlineText } from "../../templates/shared";
import { footerStrings } from "./footer-strings";

export default function LocationAndHours({
  footer, brand_name, hasBlog, language,
  contactAddress, contactMapsUrl, contactOpeningHours,
  onUpdateField, isEditorMode = false, editorChrome, isSelected = false,
  collapseSheetForInlineEdit, onEditingStateChange,
}: FooterVariantProps) {
  const previewEditing = !!usePreviewEdit();
  const isEN = language === "en";
  const L = footerStrings(language);
  const displayBrand = brand_name || (isEN ? "Our Business" : "Bisnis Kami");
  const displayTagline = footer?.tagline || "";
  const displayCopyright = footer?.copyright_text || `\u00A9 ${new Date().getFullYear()} ${displayBrand}. ${L.copyrightSuffix}`;
  const hasLocation = Boolean(contactAddress) || isEditorMode;
  const hasHours = Boolean(contactOpeningHours) || isEditorMode;

  return (
    <footer style={{
      background: "var(--dt-bg)",
      color: "var(--dt-text-muted)",
      borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)",
    }}>
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto", padding: "2rem 1.5rem" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: hasLocation || hasHours ? "repeat(auto-fit, minmax(220px, 1fr))" : "1fr",
          gap: "2rem",
          alignItems: "start",
        }}>
          {/* Brand + tagline */}
          <div>
            <p style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, fontSize: "0.95rem", color: "var(--dt-text)", margin: "0 0 0.5rem" }}>
              <InlineText section="header" fieldKey="brand_name" value={displayBrand ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode && editorChrome !== false} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" />
            </p>
            {(displayTagline || isEditorMode) && (
              <p style={{ fontSize: "0.8rem", lineHeight: 1.5, margin: 0 }}>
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
              <a href="#blog" style={{ display: "inline-block", fontSize: "0.75rem", color: "var(--dt-primary)", marginTop: "0.5rem", textDecoration: "none" }}>
                Blog
              </a>
            )}
          </div>

          {/* Address */}
          {hasLocation && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.625rem" }}>
              <div style={{
                width: 32, height: 32, flexShrink: 0,
                background: "color-mix(in srgb, var(--dt-primary) 10%, transparent)",
                borderRadius: "var(--dt-radius)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <MapPin style={{ width: 14, height: 14, color: "var(--dt-primary)" }} />
              </div>
              <div>
                <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--dt-text-muted)", margin: "0 0 0.25rem" }}>{isEN ? "Address" : "Alamat"}</p>
                <p style={{ fontSize: "0.8rem", lineHeight: 1.5, margin: 0, color: "var(--dt-text)" }}>
                  <InlineText
                    section="contact"
                    fieldKey="address"
                    value={contactAddress ?? ""}
                    placeholder={L.addressPlaceholder}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    as="span"
                  />
                </p>
                {contactMapsUrl && (
                  <a href={contactMapsUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.7rem", color: "var(--dt-primary)", marginTop: "0.375rem", textDecoration: "none" }}>
                    {isEN ? "View map" : "Lihat peta"} <ExternalLink style={{ width: 10, height: 10 }} />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Opening hours */}
          {hasHours && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.625rem" }}>
              <div style={{
                width: 32, height: 32, flexShrink: 0,
                background: "color-mix(in srgb, var(--dt-primary) 10%, transparent)",
                borderRadius: "var(--dt-radius)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Clock style={{ width: 14, height: 14, color: "var(--dt-primary)" }} />
              </div>
              <div>
                <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--dt-text-muted)", margin: "0 0 0.25rem" }}>{isEN ? "Opening Hours" : "Jam Operasional"}</p>
                <p style={{ fontSize: "0.8rem", lineHeight: 1.5, margin: 0, color: "var(--dt-text)", whiteSpace: "pre-line" }}>
                  <InlineText
                    section="contact"
                    fieldKey="opening_hours"
                    value={contactOpeningHours ?? ""}
                    placeholder={L.openingHoursPlaceholder}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    as="span"
                  />
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Copyright */}
        <div style={{ marginTop: "1.5rem", paddingTop: "1rem", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 8%, transparent)", textAlign: "center", fontSize: "0.7rem", color: "color-mix(in srgb, var(--dt-text) 40%, transparent)" }}>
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
      </div>
    </footer>
  );
}
