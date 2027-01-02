"use client";
import ContactField, { CONTACT_ROW_CLASS, useContactExamples } from "./contact-field";
import React from "react";
import { MapPin, Mail, Navigation, Phone } from "lucide-react";
import type { ContactVariantProps } from "./types";
import DynamicLeadForm from "./lead-form";
import ContactLinks, { type PreviewContactSample } from "./contact-links";
import InlineMapPicker from "./inline-map-picker";
import { InlineText } from "../../templates/shared";

export default function DarkSplit({ contact: c, footer, linkSuggestions, onSubmitLead, leadSubmitting, leadSuccess, leadError, language = "id", onUpdateField, isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange }: ContactVariantProps) {
  const examples = useContactExamples(isEditorMode);
  const isEN = language === "en";
  const hasLeadForm = Boolean(c.show_lead_form && onSubmitLead);
  const showMap = c.show_map !== false;
  const handlePickLocation = onUpdateField
    ? (url: string, tileStyle: string) => {
        onUpdateField("contact", "maps_url", url);
        onUpdateField("contact", "map_tile_style", tileStyle);
      }
    : undefined;

  return (
    <section id="contact" className="relative overflow-hidden" style={{ padding: "var(--dt-spacing) 1.5rem", background: "color-mix(in srgb, var(--dt-bg) 98%, #000)", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)" }}>
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: "linear-gradient(to right, color-mix(in srgb, var(--dt-primary) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--dt-primary) 6%, transparent) 1px, transparent 1px)", backgroundSize: "20px 20px", opacity: 0.4 }} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12" style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto", position: "relative", zIndex: 1 }}>
        <div className="lg:col-span-5" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div>
            <h2 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)", fontSize: "clamp(1.25rem, 4.5cqw, 2rem)", color: "var(--dt-text)", margin: "0 0 0.75rem" } as any}>
              <InlineText section="contact" fieldKey="title" value={c.title ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
            </h2>
            <InlineText section="contact" fieldKey="subtitle" value={c.subtitle ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="p" multiline style={{ color: "var(--dt-text-muted)", fontSize: "0.8rem", lineHeight: 1.6, marginBottom: "1.5rem" } as any} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
          </div>

          {showMap && (
            <div style={{ borderRadius: "0.75rem", overflow: "hidden", border: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)", height: "11rem", position: "relative" }}>
              <InlineMapPicker address={c.address} serviceArea={c.service_area as string | undefined} mapsUrl={c.maps_url} tileStyle={c.map_tile_style} invertTiles opacity={0.6} style={{ height: "100%" }} isEditorMode={isEditorMode} onPickLocation={handlePickLocation} language={language} />
              {c.address && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(c.address)}`} target="_blank" rel="noopener noreferrer"
                  style={{ position: "absolute", bottom: "0.5rem", right: "0.5rem", padding: "0.375rem 0.75rem", borderRadius: "0.5rem", background: "color-mix(in srgb, var(--dt-bg) 95%, transparent)", border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)", color: "var(--dt-text-muted)", textDecoration: "none", fontSize: "0.6rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <Navigation style={{ width: 12, height: 12 }} /> Maps
                </a>
              )}
            </div>
          )}

          <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            {(c.phone || examples) && (
              <div className={CONTACT_ROW_CLASS} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                <div style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)", color: "var(--dt-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Phone style={{ width: 16, height: 16 }} />
                </div>
                <div>
                  <p style={{ fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-text-muted)", margin: 0 }}>{isEN ? "Phone / WhatsApp" : "Telepon / WhatsApp"}</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--dt-text)", margin: "0.125rem 0 0" }}>
                    <ContactField field="phone" language={language} value={c.phone} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                  </p>
                </div>
              </div>
            )}
            {(c.email || examples) && (
              <div className={CONTACT_ROW_CLASS} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                <div style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)", color: "var(--dt-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Mail style={{ width: 16, height: 16 }} />
                </div>
                <div>
                  <p style={{ fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-text-muted)", margin: 0 }}>Email</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--dt-text)", margin: "0.125rem 0 0" }}>
                    <ContactField field="email" language={language} value={c.email} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                  </p>
                </div>
              </div>
            )}
            {(c.address || isEditorMode) && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                <div style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)", color: "var(--dt-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <MapPin style={{ width: 16, height: 16 }} />
                </div>
                <div>
                  <p style={{ fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-text-muted)", margin: 0 }}>{isEN ? "Physical HQ" : "Markas Fisik"}</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--dt-text)", margin: "0.125rem 0 0" }}>
                    <InlineText section="contact" fieldKey="address" value={c.address ?? ""} placeholder={isEN ? "Add address / location..." : "Tambah alamat bisnis..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" multiline collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {hasLeadForm && (
            <div style={{ background: "color-mix(in srgb, var(--dt-primary) 4%, var(--dt-surface))", padding: "2rem", borderRadius: "var(--dt-radius-lg)", border: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)" }}>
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
        </div>
      </div>
    </section>
  );
}
