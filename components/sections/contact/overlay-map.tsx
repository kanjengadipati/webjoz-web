"use client";
import ContactField, { CONTACT_ROW_CLASS, useContactExamples } from "./contact-field";
import ContactLinks, { type PreviewContactSample } from "./contact-links";
import React from "react";
import { MapPin, Navigation, ExternalLink, Phone, Mail } from "lucide-react";
import type { ContactVariantProps } from "./types";
import DynamicLeadForm from "./lead-form";
import InlineMapPicker from "./inline-map-picker";
import { InlineText } from "../../templates/shared";

function mapsDirUrl(c: ContactVariantProps["contact"]): string {
  if (!c.address) return "";
  return `https://maps.google.com/?q=${encodeURIComponent(c.address)}`;
}

export default function OverlayMap({ contact: c, onSubmitLead, leadSubmitting, leadSuccess, leadError, language = "id", onUpdateField, isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange, footer, linkSuggestions }: ContactVariantProps) {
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
    <section id="contact" className="relative w-full overflow-hidden" style={{ minHeight: "580px", background: "color-mix(in srgb, var(--dt-primary) 4%, var(--dt-bg))", borderRadius: "var(--dt-radius-lg)", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)" }}>
      {showMap && (
        <div className="absolute inset-0 w-full h-full z-0">
          <InlineMapPicker address={c.address} serviceArea={c.service_area as string | undefined} mapsUrl={c.maps_url} tileStyle={c.map_tile_style} filter="grayscale(1)" opacity={0.7} style={{ height: "100%" }} isEditorMode={isEditorMode} onPickLocation={handlePickLocation} language={language} />
        </div>
      )}

      {(c.address || isEditorMode) && (
      <div className="absolute top-4 left-4 z-10">
        <div className="flex items-center gap-2" style={{ background: "var(--dt-surface)", padding: "0.5rem 1rem", borderRadius: "0.75rem", border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)" }}>
          <MapPin style={{ width: 16, height: 16, color: "var(--dt-primary)" }} />
          <div>
            <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "var(--dt-text)", margin: 0 }}>{isEN ? "Location" : "Lokasi"}</p>
            <p style={{ fontSize: "0.7rem", color: "var(--dt-text-muted)", margin: 0 }}>
              <InlineText section="contact" fieldKey="address" value={c.address ?? ""} placeholder={isEN ? "Add address..." : "Tambah alamat..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" multiline collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
            </p>
          </div>
        </div>
      </div>
      )}

      <div className="relative z-10" style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", minHeight: "580px", padding: "1.5rem" }}>
        {!hasLeadForm && (
          <div style={{ alignSelf: "flex-end" }}>
            <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} />
            {(c.phone || c.email || examples) && (
              <div className="flex flex-col gap-1.5" style={{ background: "var(--dt-surface)", padding: "0.75rem 1rem", borderRadius: "0.75rem", border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)", fontSize: "0.8rem", color: "var(--dt-text)" }}>
                {(c.phone || examples) && (
                  <span className={CONTACT_ROW_CLASS}><Phone className="mr-1.5 inline h-3.5 w-3.5 align-middle" /><ContactField field="phone" language={language} value={c.phone} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                )}
                {(c.email || examples) && (
                  <span className={CONTACT_ROW_CLASS}><Mail className="mr-1.5 inline h-3.5 w-3.5 align-middle" /><ContactField field="email" language={language} value={c.email} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                )}
              </div>
            )}
          </div>
        )}
        {hasLeadForm && (
          <div style={{ width: "100%", maxWidth: "420px", background: "color-mix(in srgb, var(--dt-surface) 92%, transparent)", backdropFilter: "blur(12px)", padding: "1.5rem 2rem", borderRadius: "var(--dt-radius-lg)", border: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)" }}>
            <h2 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)", fontSize: "1.25rem", color: "var(--dt-text)", margin: "0 0 0.25rem" } as any}>
              <InlineText section="contact" fieldKey="title" value={c.title ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
            </h2>
            <InlineText section="contact" fieldKey="subtitle" value={c.subtitle ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="p" multiline style={{ fontSize: "0.75rem", color: "var(--dt-text-muted)", marginBottom: "1.25rem", lineHeight: 1.5 } as any} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
            <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} />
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
            {(c.phone || c.email || examples) && (
            <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: "0.7rem", color: "var(--dt-text-muted)" }}>
              {(c.phone || examples) && (
                <div className={CONTACT_ROW_CLASS}>
                  <p style={{ fontWeight: 700, textTransform: "uppercase", fontSize: "0.6rem", letterSpacing: "0.1em", margin: "0 0 0.125rem", color: "var(--dt-text-muted)" }}>{isEN ? "Phone" : "Telepon"}</p>
                  <p style={{ margin: 0 }}><ContactField field="phone" language={language} value={c.phone} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></p>
                </div>
              )}
              {(c.email || examples) && (
                <div className={CONTACT_ROW_CLASS}>
                  <p style={{ fontWeight: 700, textTransform: "uppercase", fontSize: "0.6rem", letterSpacing: "0.1em", margin: "0 0 0.125rem", color: "var(--dt-text-muted)" }}>Email</p>
                  <p style={{ margin: 0 }}><ContactField field="email" language={language} value={c.email} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></p>
                </div>
              )}
            </div>
            )}
            {c.address && (
              <a href={mapsDirUrl(c)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", color: "var(--dt-primary)", textDecoration: "none", fontSize: "0.7rem", fontWeight: 600, marginTop: "0.75rem" }}>
                <Navigation style={{ width: 12, height: 12 }} /> {isEN ? "Open Navigation" : "Buka Navigasi"} <ExternalLink style={{ width: 10, height: 10 }} />
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
