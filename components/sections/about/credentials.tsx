import React from "react";
import { InlineText } from "../../templates/shared";
import { safeHref } from "@/lib/safe-url";
import type { AboutVariantProps } from "./classic";
import { ItemControls } from "../item-controls";

const STRINGS = {
  id: { education: "Pendidikan", certifications: "Sertifikasi", view: "Lihat sertifikat" },
  en: { education: "Education", certifications: "Certifications", view: "View certificate" },
};

type Props = Pick<
  AboutVariantProps,
  "about" | "onUpdateField" | "isEditorMode" | "isSelected" | "collapseSheetForInlineEdit" | "onEditingStateChange" | "language"
>;

/** Pendidikan & sertifikasi di bawah section About, sama untuk semua varian. */
export function AboutCredentials({ about, language, ...edit }: Props) {
  const L = STRINGS[language === "en" ? "en" : "id"];
  const education = about.education ?? [];
  const certifications = about.certifications ?? [];
  // Kartu kosong (baru ditambahkan di dashboard) tidak ikut tampil.
  const hasEducation = education.some((e) => e.school?.trim());
  const hasCertifications = certifications.some((c) => c.name?.trim());
  if (!hasEducation && !hasCertifications) return null;

  const text = (fieldKey: string, value: string) => (
    <InlineText section="about" fieldKey={fieldKey} value={value} as="span" {...edit} />
  );
  const card: React.CSSProperties = {
    background: "var(--dt-surface)",
    border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)",
    borderRadius: "var(--dt-radius-lg)",
    padding: "1rem 1.25rem",
    color: "var(--dt-text)",
  };
  const muted: React.CSSProperties = { color: "var(--dt-text-muted)", fontSize: "0.85rem" };
  const heading: React.CSSProperties = {
    fontFamily: "var(--dt-heading-font)",
    fontWeight: 700,
    fontSize: "1.2rem",
    color: "var(--dt-text)",
    marginBottom: "0.75rem",
  };

  return (
    <div style={{ background: "var(--dt-bg)", padding: "0 1.5rem var(--dt-spacing)" }}>
      <div className="flex flex-col gap-8 md:flex-row" style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
        {hasEducation && (
          <div className="flex-1 space-y-3">
            <h3 style={heading}>{L.education}</h3>
            {education.map((item, i) => !item.school?.trim() ? null : (
              <div key={i} className="group/item relative" style={card}>
                {edit.isEditorMode && <ItemControls section="about" listKey="education" items={education} index={i} onUpdateField={edit.onUpdateField} />}
                <p style={{ fontWeight: 700 }}>{text(`education.${i}.school`, item.school)}</p>
                {item.degree && <p style={muted}>{text(`education.${i}.degree`, item.degree)}</p>}
                {item.period && <p style={muted}>{text(`education.${i}.period`, item.period)}</p>}
              </div>
            ))}
          </div>
        )}
        {hasCertifications && (
          <div className="flex-1 space-y-3">
            <h3 style={heading}>{L.certifications}</h3>
            {certifications.map((item, i) => !item.name?.trim() ? null : (
              <div key={i} className="group/item relative" style={card}>
                {edit.isEditorMode && <ItemControls section="about" listKey="certifications" items={certifications} index={i} onUpdateField={edit.onUpdateField} />}
                <p style={{ fontWeight: 700 }}>{text(`certifications.${i}.name`, item.name)}</p>
                {item.issuer && <p style={muted}>{text(`certifications.${i}.issuer`, item.issuer)}</p>}
                {item.year && <p style={muted}>{text(`certifications.${i}.year`, item.year)}</p>}
                {item.url && safeHref(item.url, "") && (
                  <a href={safeHref(item.url, "")} target="_blank" rel="noopener noreferrer" style={{ color: "var(--dt-primary)", fontSize: "0.85rem", fontWeight: 600 }}>
                    {L.view}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
