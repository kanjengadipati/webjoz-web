"use client";
import React from "react";
import { ArrowRight } from "lucide-react";
import type { TemplateProps, DesignToken } from "../../templates/types";
import { EditableActionLink } from "../../inline-edit";
import { InlineText } from "../../templates/shared";

interface CtaVariantProps {
  cta: TemplateProps["content"]["cta"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export default function CtaCard({
  cta: c,
  language = "id",
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: CtaVariantProps) {
  const isEN = language === "en";
  return (
    <section style={{ padding: `var(--dt-spacing) 1.5rem`, maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
      <div className="px-6 py-10 md:px-10 md:py-16" style={{ background: `linear-gradient(135deg, var(--dt-primary), color-mix(in srgb, var(--dt-accent) 80%, var(--dt-primary)))`, borderRadius: "var(--dt-radius-lg)", boxShadow: "0 8px 32px color-mix(in srgb, var(--dt-primary) 20%, transparent)", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-30%", right: "-10%", width: "50%", height: "150%", background: "rgba(255,255,255,0.06)", borderRadius: "50%", pointerEvents: "none" }} />
        <div style={{ position: "relative", zIndex: 1, maxWidth: "36rem", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1rem", alignItems: "center" }}>
          <InlineText
            section="cta"
            fieldKey="headline"
            value={c.headline}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="h2"
            style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)" as any, fontSize: "clamp(1.35rem, 4.5cqw, 2.25rem)", color: "var(--dt-cta-text)", margin: 0 }}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
          {(c.subheadline || isEditorMode) && (
            <InlineText
              section="cta"
              fieldKey="subheadline"
              value={c.subheadline}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="p"
              style={{ fontSize: "0.9rem", color: "color-mix(in srgb, var(--dt-cta-text) 80%, transparent)", lineHeight: 1.5, margin: 0 }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          )}
          <EditableActionLink href={c.button_url} editable={Boolean(isEditorMode)} language={language} className="px-6 py-2.5 md:px-10 md:py-3.5 text-sm md:text-base font-bold" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", minWidth: "160px", justifyContent: "center", background: "var(--dt-cta-btn-bg, #ffffff)", color: "var(--dt-cta-btn-text, #1e293b)", borderRadius: "var(--dt-radius)", textDecoration: "none", transition: "opacity 0.2s, transform 0.15s", boxShadow: "0 4px 20px rgba(0,0,0,0.18)" }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = "0.92"; e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <InlineText
              section="cta"
              fieldKey="button_text"
              value={isEditorMode ? (c.button_text ?? "") : (c.button_text || (isEN ? "Contact Us" : "Hubungi Kami"))} placeholder={(isEN ? "Contact Us" : "Hubungi Kami")}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="span"
              style={{ display: "inline" }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            /> <ArrowRight style={{ width: 16, height: 16, flexShrink: 0 }} />
          </EditableActionLink>
          {(c.trust_signal || isEditorMode) && (
            <InlineText
              section="cta"
              fieldKey="trust_signal"
              value={c.trust_signal}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="p"
              style={{ fontSize: "0.75rem", color: "color-mix(in srgb, var(--dt-cta-text) 60%, transparent)", margin: 0 }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          )}
        </div>
      </div>
    </section>
  );
}
