"use client";
import ContactField, { CONTACT_ROW_CLASS, useContactExamples } from "./contact-field";
import React from "react";
import { Mail, Phone, MapPin } from "lucide-react";
import type { ContactVariantProps } from "./types";
import DynamicLeadForm from "./lead-form";
import ContactLinks, { type PreviewContactSample } from "./contact-links";
import { InlineText } from "../../templates/shared";

export default function MinimalCentered({
  contact: c,
  footer,
  linkSuggestions,
  onSubmitLead,
  leadSubmitting,
  leadSuccess,
  leadError,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language = "id",
}: ContactVariantProps) {
  const examples = useContactExamples(isEditorMode);
  const isEN = language === "en";
  const hasLeadForm = Boolean(c.show_lead_form && onSubmitLead);

  const defaultEyebrow = isEN ? "Contact Us" : "Kontak Kami";

  return (
    <section id="contact" style={{ padding: "var(--dt-spacing) 1.5rem", background: "color-mix(in srgb, var(--dt-primary) 4%, var(--dt-bg))", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)" }}>
      <div style={{ maxWidth: "32rem", margin: "0 auto", textAlign: "center" }} className="flex flex-col items-center">
        <div className="mb-3">
          <InlineText
            section="contact"
            fieldKey="eyebrow"
            value={c.eyebrow || defaultEyebrow}
            placeholder={defaultEyebrow}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="span"
            style={{ display: "inline-block", padding: "0.25rem 0.75rem", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", borderRadius: "9999px", background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)", color: "var(--dt-primary)" }}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </div>
        <div className="w-full">
          <InlineText
            section="contact"
            fieldKey="title"
            value={c.title ?? ""}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="h2"
            multiline
            style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)", fontSize: "clamp(1.25rem, 4.5cqw, 2rem)", color: "var(--dt-text)", margin: "0 0 0.5rem", display: "block" } as any}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </div>
        <InlineText section="contact" fieldKey="subtitle" value={c.subtitle ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="p" multiline style={{ color: "var(--dt-text-muted)", fontSize: "0.875rem", maxWidth: "24rem", margin: "0 auto 2rem", lineHeight: 1.6 } as any} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />

        <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} center />

        {hasLeadForm && (
          <div style={{ textAlign: "left", background: "var(--dt-surface)", padding: "2rem", borderRadius: "var(--dt-radius-lg)", border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)" }}>
            <DynamicLeadForm
              buttonText={c.button_text}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              onSubmit={onSubmitLead!}
              submitting={leadSubmitting}
              success={leadSuccess}
              error={leadError}
              language={language}
            />
          </div>
        )}

        <div style={{ marginTop: "1.5rem", paddingTop: "1rem", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "1.5rem", fontSize: "0.75rem", color: "var(--dt-text-muted)" }}>
          {(c.email || examples) && (
            <span className={CONTACT_ROW_CLASS}><Mail style={{ width: 12, height: 12, display: "inline", marginRight: "0.25rem", verticalAlign: "middle" }} /> <ContactField field="email" language={language} value={c.email} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
          )}
          {(c.phone || examples) && (
            <span className={CONTACT_ROW_CLASS}><Phone style={{ width: 12, height: 12, display: "inline", marginRight: "0.25rem", verticalAlign: "middle" }} /> <ContactField field="phone" language={language} value={c.phone} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
          )}
          {(c.address || isEditorMode) && (
            <span><MapPin style={{ width: 12, height: 12, display: "inline", marginRight: "0.25rem", verticalAlign: "middle" }} /> <InlineText section="contact" fieldKey="address" value={c.address ?? ""} placeholder={isEN ? "Add address / location..." : "Tambah alamat bisnis..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" multiline collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
          )}
        </div>
      </div>
    </section>
  );
}
