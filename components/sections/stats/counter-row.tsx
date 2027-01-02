"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { TrendingUp, Users, Award, Shield, CheckCircle2 } from "lucide-react";
import { DynamicIcon, InlineText } from "../../templates/shared";
import { InlineIcon } from "@/components/inline-edit";
import type { DesignToken, TemplateProps } from "../../templates/types";
import type { StatsVariantProps } from "./index";
import { statsStrings } from "./stats-strings";
import { ItemControls } from "../item-controls";
import { InlineAddTile } from "../inline-add";

export default function StatsCounterRow({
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
        background: `color-mix(in srgb, ${brandPrimary} 4%, ${brandBg})`,
        borderTop: `1px solid color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
        borderBottom: `1px solid color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
      }}
    >
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
        {(stats.title || stats.eyebrow || isEditorMode) && (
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
                  letterSpacing: "0.15em",
                  color: brandPrimary,
                  background: `color-mix(in srgb, ${brandPrimary} 10%, transparent)`,
                  padding: "0.35rem 0.85rem",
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
                  fontSize: "clamp(1.5rem, 4cqw, 2.25rem)",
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
        )}

        <div
          className={`grid gap-6 md:gap-8 ${
            stats.items.length === 1
              ? "grid-cols-1 max-w-sm mx-auto"
              : stats.items.length === 2
              ? "grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-black/10 sdark:divide-white/10"
              : stats.items.length === 3
              ? "grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-black/10 sdark:divide-white/10"
              : "grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black/10 sdark:divide-white/10"
          }`}
          style={{
            background: "var(--dt-surface)",
            borderRadius: "var(--dt-radius-lg, 16px)",
            padding: "2rem 1.5rem",
            border: `1px solid color-mix(in srgb, ${brandPrimary} 15%, transparent)`,
            boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
          }}
        >
          {stats.items.map((item, idx) => (
            <div
              key={idx}
              tabIndex={isEditorMode ? -1 : undefined}
              className="group/item relative outline-none flex flex-col items-center text-center p-4 h-full"
            >
              {isEditorMode && <ItemControls section="stats" listKey="items" items={stats.items} index={idx} onUpdateField={onUpdateField} language={language} />}
              {item.icon && (
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    background: `color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
                    color: brandPrimary,
                  }}
                >
                  <InlineIcon section="stats" fieldKey={`items.${idx}.icon`} iconName={item.icon} onUpdateField={onUpdateField} isEditorMode={isEditorMode}>
                    <DynamicIcon name={item.icon} defaultIcon={TrendingUp} className="w-5 h-5" />
                  </InlineIcon>
                </div>
              )}
              <span
                style={{
                  fontFamily: headingFont,
                  fontWeight: 900,
                  fontSize: "clamp(2rem, 5cqw, 3rem)",
                  color: brandPrimary,
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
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
              </span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  color: brandText,
                  marginTop: "0.35rem",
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
              </span>
              {(item.description || isEditorMode) && (
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: `color-mix(in srgb, ${brandText} 60%, transparent)`,
                    marginTop: "0.25rem",
                    lineHeight: 1.4,
                    minHeight: "2.4rem",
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
          ))}
          {isEditorMode && onAddItem && (
            <div className="h-full">
              <InlineAddTile
                label={language === "en" ? "Add stat" : "Tambah statistik"}
                onClick={onAddItem}
                style={{ height: "100%", minHeight: "8rem", borderRadius: "var(--dt-radius-lg, 1rem)" }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
