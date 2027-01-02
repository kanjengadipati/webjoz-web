"use client";
import React from "react";
import { Award, FileText } from "lucide-react";
import { DynamicIcon, InlineText, InlineImage } from "../../templates/shared";
import { InlineIcon } from "@/components/inline-edit";
import PhotoCredit from "../PhotoCredit";
import type { TemplateProps, DesignToken } from "../../templates/types";
import { aboutStrings } from "./about-strings";

export interface AboutVariantProps {
  about: TemplateProps["content"]["about"];
  design_token?: DesignToken | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onAddItem?: () => void;
  language?: "id" | "en";
}

export default function AboutClassic({
  about: a,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language,
}: AboutVariantProps) {
  const L = aboutStrings(language);
  const py = { paddingTop: "var(--dt-spacing)", paddingBottom: "var(--dt-spacing)" } as any;
  const alignStyle = a.textAlign ? { textAlign: a.textAlign as React.CSSProperties['textAlign'] } : {};
  // Kartu dekoratif hanya menampilkan statistik milik pemilik. Tidak ada teks
  // karangan seperti "Dedikasi & Integritas" / "kualitas terbaik" di situs publik.
  const stat = a.highlight_stat_1;
  const hasStat = Boolean(stat?.value || stat?.label);
  return (
    <section id="about" style={{ ...py, padding: `var(--dt-spacing) 1.5rem`, background: "var(--dt-bg)" }}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center" style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", ...alignStyle }}>
        <div className="mb-3">
          {(a.eyebrow || isEditorMode) && (
            <span style={{ fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-primary)" }}><InlineText section="about" fieldKey="eyebrow" value={a.eyebrow ?? ""} placeholder={L.eyebrowDefault} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
          )}
        </div>
        <div className="w-full">
          <InlineText
            section="about"
            fieldKey="title"
            value={a.title}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="h2"
            multiline
            style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)" as any, fontSize: "clamp(1.35rem, 4.5cqw, 2.25rem)", color: "var(--dt-text)", margin: 0, display: "block" }}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </div>
        <InlineText
          section="about"
          fieldKey="body"
          value={a.body}
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          multiline={true}
          as="p"
          style={{ color: "var(--dt-text-muted)", lineHeight: 1.7, margin: 0, whiteSpace: "pre-line" }}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />
        {Boolean(a.cv_url?.trim()) && (
          <div style={{ marginTop: "0.25rem" }}>
            <a
              href={a.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.6rem 1.25rem",
                borderRadius: "var(--dt-radius, 0.5rem)",
                background: "var(--dt-primary)",
                color: "var(--dt-primary-fg, #ffffff)",
                fontSize: "0.875rem",
                fontWeight: 600,
                textDecoration: "none",
                transition: "opacity 0.15s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
            >
              <FileText style={{ width: 15, height: 15 }} />
              <span>{a.cv_label || L.downloadCv}</span>
            </a>
          </div>
        )}
      </div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", inset: "-1rem", background: `linear-gradient(135deg, color-mix(in srgb, var(--dt-primary) 20%, transparent), color-mix(in srgb, var(--dt-accent) 10%, transparent))`, borderRadius: "var(--dt-radius-lg)", transform: "rotate(-2deg)", opacity: 0.5 }} />
        <div style={{ position: "relative", width: "100%", height: "320px", background: `color-mix(in srgb, var(--dt-primary) 6%, var(--dt-surface))`, border: `1px solid color-mix(in srgb, var(--dt-primary) 20%, transparent)`, borderRadius: "var(--dt-radius-lg)", overflow: "hidden" }}>
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "1rem", padding: "2rem", textAlign: "center", background: "linear-gradient(135deg, color-mix(in srgb, var(--dt-primary) 12%, transparent), color-mix(in srgb, var(--dt-accent) 25%, transparent))", position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", inset: 0, opacity: 0.1, backgroundImage: `radial-gradient(var(--dt-primary) 1px, transparent 1px)`, backgroundSize: "16px 16px" }} />
            <div style={{ background: "var(--dt-surface)", width: "5rem", height: "5rem", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 30px color-mix(in srgb, var(--dt-primary) 20%, transparent)", position: "relative", zIndex: 1 }}>
              <span style={{ color: "var(--dt-primary)" }}>
                <InlineIcon section="about" fieldKey="icon" iconName={a.icon} onUpdateField={onUpdateField} isEditorMode={isEditorMode}>
                  <DynamicIcon name={a.icon} defaultIcon={Award} className="w-8 h-8" />
                </InlineIcon>
              </span>
            </div>
            {(hasStat || isEditorMode) && (
            <div style={{ position: "relative", zIndex: 1, maxWidth: "260px" }}>
              <p style={{ color: "var(--dt-text)", fontWeight: 700, fontSize: "1.1rem", margin: "0 0 0.25rem 0", fontFamily: "var(--dt-heading-font)" }}>
                <InlineText
                  section="about"
                  fieldKey="highlight_stat_1.value"
                  value={stat?.value ?? ""}
                  placeholder="—"
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  as="span"
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              </p>
              <p style={{ color: "var(--dt-text-muted)", fontSize: "0.85rem", margin: 0, lineHeight: 1.5 }}>
                <InlineText
                  section="about"
                  fieldKey="highlight_stat_1.label"
                  value={stat?.label ?? ""}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  as="span"
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              </p>
            </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
