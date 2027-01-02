"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { TrendingUp, Users, Award, Shield, CheckCircle2, Zap } from "lucide-react";
import { DynamicIcon, InlineText } from "../../templates/shared";
import { InlineIcon } from "@/components/inline-edit";
import type { DesignToken, TemplateProps } from "../../templates/types";
import type { StatsVariantProps } from "./index";
import { statsStrings } from "./stats-strings";
import { ItemControls } from "../item-controls";
import { InlineAddTile } from "../inline-add";

export default function StatsCardGrid({
  stats,
  design_token,
  language,
  onUpdateField,
  onAddItem,
  isEditorMode = false,
  isSelected = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: StatsVariantProps) {
  const previewEditing = !!usePreviewEdit();
  if (!stats?.items?.length) return null;
  const L = statsStrings(language);
  const brandPrimary = "var(--dt-primary)";
  const brandBg = "var(--dt-bg)";
  const brandText = "var(--dt-text)";
  const headingFont = "var(--dt-heading-font)";
  const headingWeight = "var(--dt-heading-weight)";

  const handleUpdateItem = (index: number, field: string, value: string) => {
    const next = [...(stats.items || [])];
    next[index] = { ...next[index], [field]: value };
    onUpdateField?.("stats", "items", next);
  };

  return (
    <section
      id="stats"
      style={{
        padding: "var(--dt-spacing) 1.5rem",
        background: brandBg,
      }}
    >
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          {Boolean(stats.eyebrow?.trim()) && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.75rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.18em",
                color: brandPrimary,
                background: `color-mix(in srgb, ${brandPrimary} 10%, transparent)`,
                padding: "0.4rem 0.9rem",
                borderRadius: "9999px",
                marginBottom: "0.5rem",
              }}
            >
              {isEditorMode || previewEditing ? (
                <InlineText
                  section="stats"
                  fieldKey="eyebrow"
                  value={stats.eyebrow || ""}
                  placeholder={L.eyebrowPlaceholder}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  as="span"
                />
              ) : (
                stats.eyebrow
              )}
            </span>
          )}
          {(stats.title || isEditorMode) && (
            <h2
              style={{
                fontFamily: headingFont,
                fontWeight: headingWeight as any,
                fontSize: "clamp(1.5rem, 4cqw, 2.35rem)",
                color: brandText,
                marginTop: "0.5rem",
                lineHeight: 1.2,
              }}
            >
              {isEditorMode || previewEditing ? (
                <InlineText
                  section="stats"
                  fieldKey="title"
                  value={stats.title || ""}
                  placeholder={L.titlePlaceholder}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  as="span"
                />
              ) : (
                stats.title
              )}
            </h2>
          )}
          {(stats.subtitle || isEditorMode) && (
            <p
              style={{
                color: `color-mix(in srgb, ${brandText} 70%, transparent)`,
                fontSize: "0.95rem",
                maxWidth: "36rem",
                margin: "0.5rem auto 0",
              }}
            >
              {isEditorMode || previewEditing ? (
                <InlineText
                  section="stats"
                  fieldKey="subtitle"
                  value={stats.subtitle || ""}
                  placeholder={L.subtitlePlaceholder}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  as="span"
                />
              ) : (
                stats.subtitle
              )}
            </p>
          )}
        </div>

        <div
          className={`grid gap-6 ${
            stats.items.length === 1
              ? "grid-cols-1 max-w-md mx-auto"
              : stats.items.length === 2
              ? "grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto"
              : stats.items.length === 4
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {stats.items.map((item, idx) => (
            <div
              key={idx}
              tabIndex={isEditorMode ? -1 : undefined}
              className="group group/item outline-none relative overflow-hidden transition-all duration-300 hover:-translate-y-1 p-6 md:p-8 flex flex-col justify-between"
              style={{
                background: "var(--dt-surface)",
                border: `1px solid color-mix(in srgb, ${brandPrimary} 16%, transparent)`,
                borderRadius: "var(--dt-radius-lg, 20px)",
                boxShadow: "0 6px 24px rgba(0,0,0,0.04)",
              }}
            >
              {isEditorMode && <ItemControls section="stats" listKey="items" items={stats.items} index={idx} onUpdateField={onUpdateField} language={language} />}
              <div className="flex items-start justify-between mb-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                  style={{
                    background: `color-mix(in srgb, ${brandPrimary} 14%, transparent)`,
                    color: brandPrimary,
                  }}
                >
                  <InlineIcon section="stats" fieldKey={`items.${idx}.icon`} iconName={item.icon} onUpdateField={onUpdateField} isEditorMode={isEditorMode}>
                    <DynamicIcon name={item.icon} defaultIcon={Zap} className="w-6 h-6" />
                  </InlineIcon>
                </div>
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ background: brandPrimary, opacity: 0.7 }}
                />
              </div>

              <div>
                <div
                  style={{
                    fontFamily: headingFont,
                    fontWeight: 900,
                    fontSize: "clamp(2.25rem, 5cqw, 3.25rem)",
                    color: brandPrimary,
                    lineHeight: 1,
                    letterSpacing: "-0.03em",
                  }}
                >
                  {isEditorMode || previewEditing ? (
                    <InlineText
                      section="stats"
                      fieldKey={`items.${idx}.value`}
                      value={item.value}
                      onUpdateField={(_, __, val) => handleUpdateItem(idx, "value", val)}
                      isEditorMode={isEditorMode}
                      isSelected={isSelected}
                      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                      onEditingStateChange={onEditingStateChange}
                      as="span"
                    />
                  ) : (
                    item.value
                  )}
                </div>
                <h3
                  style={{
                    fontFamily: headingFont,
                    fontWeight: 700,
                    fontSize: "1.1rem",
                    color: brandText,
                    marginTop: "0.5rem",
                  }}
                >
                  {isEditorMode || previewEditing ? (
                    <InlineText
                      section="stats"
                      fieldKey={`items.${idx}.label`}
                      value={item.label}
                      onUpdateField={(_, __, val) => handleUpdateItem(idx, "label", val)}
                      isEditorMode={isEditorMode}
                      isSelected={isSelected}
                      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                      onEditingStateChange={onEditingStateChange}
                      as="span"
                    />
                  ) : (
                    item.label
                  )}
                </h3>
                {(item.description || isEditorMode) && (
                  <p
                    style={{
                      fontSize: "0.85rem",
                      color: `color-mix(in srgb, ${brandText} 65%, transparent)`,
                      marginTop: "0.35rem",
                      lineHeight: 1.5,
                    }}
                  >
                    {isEditorMode || previewEditing ? (
                      <InlineText
                        section="stats"
                        fieldKey={`items.${idx}.description`}
                        value={item.description || ""}
                        placeholder={L.descriptionPlaceholder}
                        onUpdateField={(_, __, val) => handleUpdateItem(idx, "description", val)}
                        isEditorMode={isEditorMode}
                        isSelected={isSelected}
                        collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                        onEditingStateChange={onEditingStateChange}
                        as="span"
                      />
                    ) : (
                      item.description
                    )}
                  </p>
                )}
              </div>
            </div>
          ))}
          {isEditorMode && onAddItem && (
            <div className="h-full">
              <InlineAddTile
                label={language === "en" ? "Add stat" : "Tambah statistik"}
                onClick={onAddItem}
                style={{ height: "100%", minHeight: "10rem", borderRadius: "var(--dt-radius-lg, 1.25rem)" }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
