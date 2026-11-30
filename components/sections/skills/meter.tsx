"use client";

import React from "react";
import { Wrench } from "lucide-react";
import { InlineText, DynamicIcon } from "@/components/templates/shared";
import { getLevelPercent, getLevelLabel, type SkillsVariantProps } from "./shared";

export default function SkillsMeter({
  skills,
  design_token,
  language = "id",
  onUpdateField,
  isEditorMode = false,
  isSelected = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: SkillsVariantProps) {
  const isEN = language.toLowerCase().startsWith("en");
  const groups = skills.groups || [];
  if (!groups.length && !isEditorMode) return null;

  const brandPrimary = "var(--dt-primary)";
  const brandBg = "var(--dt-bg)";
  const brandText = "var(--dt-text)";
  const brandMuted = "var(--dt-text-muted)";
  const brandSurface = "var(--dt-surface)";
  const radius = "var(--dt-radius, 0.5rem)";

  return (
    <section
      id="skills"
      style={{
        padding: "var(--dt-spacing, 5rem) 1.5rem",
        background: brandBg,
        position: "relative",
      }}
    >
      <div style={{ maxWidth: "68rem", margin: "0 auto" }}>
        {/* Section Header */}
        <div style={{ textAlign: "center", marginBottom: "3rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {(Boolean(skills.eyebrow?.trim()) || isEditorMode) && (
            <div style={{ marginBottom: "0.75rem" }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.15em",
                  color: brandPrimary,
                  background: `color-mix(in srgb, ${brandPrimary} 10%, transparent)`,
                  padding: "0.3rem 0.8rem",
                  borderRadius: "9999px",
                }}
              >
                <InlineText
                  section="skills"
                  fieldKey="eyebrow"
                  value={skills.eyebrow || "Keahlian"}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  as="span"
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              </span>
            </div>
          )}

          <div style={{ width: "100%" }}>
            <InlineText
              section="skills"
              fieldKey="title"
              value={skills.title || "Toolkit & Keahlian"}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="h2"
              multiline
              style={{
                fontFamily: "var(--dt-heading-font)",
                fontWeight: "var(--dt-heading-weight)" as any,
                fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                color: brandText,
                lineHeight: 1.2,
                margin: "0 0 0.75rem",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>

          {(Boolean(skills.subtitle?.trim()) || isEditorMode) && (
            <InlineText
              section="skills"
              fieldKey="subtitle"
              value={skills.subtitle || ""}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="p"
              style={{
                fontSize: "1rem",
                color: brandMuted,
                maxWidth: "36rem",
                margin: "0 auto",
                lineHeight: 1.6,
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          )}
        </div>

        {/* Groups & Meters */}
        {groups.length === 0 && isEditorMode ? (
          <div
            style={{
              padding: "2.5rem",
              textAlign: "center",
              borderRadius: radius,
              border: `1px dashed color-mix(in srgb, ${brandPrimary} 30%, transparent)`,
              color: brandMuted,
              fontSize: "0.875rem",
            }}
          >
            {language.toLowerCase().startsWith("en") ? "No skills added yet. Open the sidebar editor to add categories & skills." : "Belum ada keahlian yang ditambahkan. Buka editor sidebar untuk menambah kategori & skill."}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "2.5rem",
            }}
          >
            {groups.map((group, gIdx) => (
              <div
                key={gIdx}
                style={{
                  padding: "1.75rem",
                  borderRadius: radius,
                  background: brandSurface,
                  border: `1px solid color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
                }}
              >
                {(Boolean(group.name?.trim()) || isEditorMode) && (
                  <h3
                    style={{
                      fontFamily: "var(--dt-heading-font)",
                      fontWeight: 600,
                      fontSize: "1rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: brandPrimary,
                      margin: "0 0 1.5rem 0",
                      borderBottom: `1px solid color-mix(in srgb, ${brandPrimary} 10%, transparent)`,
                      paddingBottom: "0.5rem",
                    }}
                  >
                    <InlineText
                      section="skills"
                      fieldKey={`groups.${gIdx}.name`}
                      value={group.name || ""}
                      placeholder={isEN ? "Category Name..." : "Nama Kategori..."}
                      onUpdateField={onUpdateField}
                      isEditorMode={isEditorMode}
                      isSelected={isSelected}
                      as="span"
                      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                      onEditingStateChange={onEditingStateChange}
                    />
                  </h3>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {(group.items || []).map((item, iIdx) => {
                    const pct = getLevelPercent(item.level);
                    const levelLabel = getLevelLabel(item.level, language);
                    return (
                      <div key={iIdx} style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.875rem", fontWeight: 600, color: brandText }}>
                            {item.icon && (
                              <DynamicIcon name={item.icon} defaultIcon={Wrench} className="w-3.5 h-3.5" style={{ color: brandPrimary }} />
                            )}
                            <InlineText
                              section="skills"
                              fieldKey={`groups.${gIdx}.items.${iIdx}.label`}
                              value={item.label || ""}
                              placeholder={isEN ? "Skill name..." : "Nama skill..."}
                              onUpdateField={onUpdateField}
                              isEditorMode={isEditorMode}
                              isSelected={isSelected}
                              as="span"
                              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                              onEditingStateChange={onEditingStateChange}
                            />
                          </span>
                          {levelLabel && (
                            <span style={{ fontSize: "0.75rem", fontWeight: 500, color: brandMuted }}>
                              {levelLabel}
                            </span>
                          )}
                        </div>

                        {/* Bar */}
                        <div
                          style={{
                            height: "7px",
                            width: "100%",
                            background: `color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
                            borderRadius: "9999px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              width: `${pct}%`,
                              background: brandPrimary,
                              borderRadius: "9999px",
                              transition: "width 0.4s ease-out",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
