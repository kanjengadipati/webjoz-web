"use client";
import React from "react";
import { Quote } from "lucide-react";
import { InlineText } from "../../templates/shared";
import { InlineAddTile } from "../inline-add";
import type { TemplateProps, DesignToken } from "../../templates/types";
import TestimonialTools from "./item-tools";

interface TestimonialsVariantProps {
  testimonials: TemplateProps["content"]["testimonials"];
  design_token?: DesignToken | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  editorChrome?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onAddItem?: () => void;
  isExample?: boolean;
  locale?: string;
  language?: string;
}

export default function TestimonialsFeaturedSpotlight({
  testimonials: t,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  onAddItem,
  locale,
  language,
}: TestimonialsVariantProps) {
  if (!t) return null;
  const isEN = (language || locale || "").toLowerCase().startsWith("en");
  const featured = t.items?.[0];
  if (!featured && !(isEditorMode && onAddItem)) return null;
  return (
    <section id="testimonials" style={{ padding: `var(--dt-spacing) 1.5rem`, background: `color-mix(in srgb, var(--dt-primary) 5%, var(--dt-bg))`, borderTop: `1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)` }}>
      <div style={{ maxWidth: "56rem", margin: "0 auto" }}>
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-2">
            <span style={{ fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-primary)", display: "block" }}>{isEN ? "Testimonials" : "Testimoni"}</span>
          </div>
          <div className="w-full">
            <InlineText
              section="testimonials"
              fieldKey="title"
              value={t.title}
              placeholder={isEN ? "What Clients Say" : "Apa Kata Klien"}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="h2"
              multiline
              style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)" as any, fontSize: "clamp(1.35rem, 4.5cqw, 2.25rem)", color: "var(--dt-text)", marginTop: "0.5rem", display: "block" }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>
        </div>
        <div style={{ position: "relative", background: "var(--dt-surface)", border: `1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)`, borderRadius: "var(--dt-radius-lg)", padding: "3rem 2.5rem", textAlign: "center" }} className="group">
          {featured ? (
            <>
              {isEditorMode && onUpdateField && <TestimonialTools items={t.items!} index={0} onUpdateField={onUpdateField} language={language} />}
              <div style={{ position: "absolute", top: "-1rem", left: "2rem", width: 40, height: 40, borderRadius: "50%", background: "var(--dt-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Quote style={{ width: 18, height: 18, color: "#fff" }} />
              </div>
              <InlineText section="testimonials" fieldKey="items.0.quote" value={featured.quote ?? ""} placeholder={isEN ? "Write client testimonial here..." : "Tulis testimoni pelanggan di sini..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="blockquote" style={{ fontSize: "1.1rem", lineHeight: 1.7, color: "var(--dt-text)", fontStyle: "italic", margin: "0 0 1.5rem" }} multiline collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem" }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: featured.avatar_color || `color-mix(in srgb, var(--dt-primary) 15%, var(--dt-bg))`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--dt-text)" }}>{featured.avatar_initials || featured.name?.charAt(0)}</span>
                </div>
                <div style={{ textAlign: "left", display: "flex", flexDirection: "column" }}>
                    <div>
                      <InlineText section="testimonials" fieldKey="items.0.name" value={featured.name ?? ""} placeholder={isEN ? "Client Name" : "Nama Pelanggan"} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="p" style={{ fontWeight: 700, color: "var(--dt-text)", fontSize: "0.9rem", margin: 0 }} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                    </div>
                    {(featured.role || featured.company || isEditorMode) && (
                      <p style={{ color: "var(--dt-text-muted)", fontSize: "0.8rem", margin: 0 }}>
                        <InlineText section="testimonials" fieldKey="items.0.role" value={featured.role ?? ""} placeholder={isEN ? "Role / Position" : "Jabatan / Peran"} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />{featured.company ? ` · ${featured.company}` : ""}
                      </p>
                    )}
                </div>
              </div>
            </>
          ) : (
            <p style={{ color: "var(--dt-text-muted)", fontSize: "0.875rem", margin: 0 }}>{isEN ? "No testimonials yet" : "Belum ada testimoni"}</p>
          )}
        </div>
        {t.items && t.items.length > 1 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginTop: "1.5rem" }}>
            {t.items.slice(1).map((item, idx) => (
              <div key={idx} className="group relative" style={{ background: "var(--dt-surface)", border: `1px solid color-mix(in srgb, var(--dt-primary) 8%, transparent)`, borderRadius: "var(--dt-radius)", padding: "1rem", textAlign: "center" }}>
                {isEditorMode && onUpdateField && <TestimonialTools items={t.items!} index={idx + 1} onUpdateField={onUpdateField} language={language} />}
                <p style={{ fontSize: "0.8rem", color: "var(--dt-text-muted)", fontStyle: "italic", margin: "0 0 0.5rem", lineHeight: 1.4 }}>&ldquo;<InlineText section="testimonials" fieldKey={`items.${idx + 1}.quote`} value={item.quote ?? ""} placeholder={isEN ? "Client testimonial..." : "Testimoni pelanggan..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />&rdquo;</p>
                <InlineText section="testimonials" fieldKey={`items.${idx + 1}.name`} value={item.name ?? ""} placeholder={isEN ? "Client Name" : "Nama Pelanggan"} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="p" style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--dt-text)", margin: 0 }} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
              </div>
            ))}
            {isEditorMode && onAddItem && (
              <InlineAddTile
                label={isEN ? "Add Testimonial" : "Tambah Testimoni"}
                variant="card"
                className="rounded-2xl min-h-[140px] w-full"
                style={{ borderRadius: "var(--dt-radius)" }}
                onClick={onAddItem}
              />
            )}
          </div>
        ) : isEditorMode && onAddItem ? (
          <div style={{ marginTop: "1.5rem", maxWidth: "20rem", marginInline: "auto" }}>
            <InlineAddTile
              label={isEN ? "Add Testimonial" : "Tambah Testimoni"}
              variant="card"
              className="rounded-2xl min-h-[140px]"
              style={{ borderRadius: "var(--dt-radius)" }}
              onClick={onAddItem}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
