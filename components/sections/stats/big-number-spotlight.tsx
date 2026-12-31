"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { TrendingUp } from "lucide-react";
import { DynamicIcon, InlineText } from "../../templates/shared";
import { InlineIcon } from "@/components/inline-edit";
import type { StatsVariantProps } from "./index";
import { statsStrings } from "./stats-strings";
import { ItemControls } from "../item-controls";
import { InlineAddTile } from "../inline-add";

export default function StatsBigNumberSpotlight({
  stats,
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
  const [hero, ...rest] = stats.items;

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
        background: "color-mix(in srgb, var(--dt-primary) 5%, var(--dt-bg))",
      }}
    >
      <div style={{ maxWidth: "56rem", margin: "0 auto", textAlign: "center" }}>
        {(stats.eyebrow || isEditorMode) && (
          <span
            style={{
              display: "inline-block", fontSize: "0.75rem", fontWeight: 800,
              textTransform: "uppercase", letterSpacing: "0.16em", color: "var(--dt-primary)", marginBottom: "1rem",
            }}
          >
            {isEditorMode || previewEditing ? (
              <InlineText
                section="stats" fieldKey="eyebrow" value={stats.eyebrow || ""}
                onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : stats.eyebrow}
          </span>
        )}

        {(stats.title || isEditorMode) && (
          <h2
            style={{
              fontFamily: "var(--dt-heading-font)",
              fontWeight: "var(--dt-heading-weight)" as any,
              fontSize: "clamp(1.4rem, 4cqw, 2rem)",
              color: "var(--dt-text)",
              margin: "0 0 0.5rem",
            }}
          >
            {isEditorMode || previewEditing ? (
              <InlineText
                section="stats" fieldKey="title" value={stats.title || ""}
                placeholder={L.titlePlaceholder}
                onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : stats.title}
          </h2>
        )}
        {(stats.subtitle || isEditorMode) && (
          <p style={{ color: "color-mix(in srgb, var(--dt-text) 65%, transparent)", fontSize: "0.95rem", margin: "0 auto 2rem", maxWidth: "36rem" }}>
            {isEditorMode || previewEditing ? (
              <InlineText
                section="stats" fieldKey="subtitle" value={stats.subtitle || ""}
                placeholder={L.subtitlePlaceholder}
                onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} multiline
                collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : stats.subtitle}
          </p>
        )}

        <div tabIndex={isEditorMode ? -1 : undefined} className="group/item relative outline-none" style={{ marginBottom: "2.5rem" }}>
          {isEditorMode && <ItemControls section="stats" listKey="items" items={stats.items} index={0} onUpdateField={onUpdateField} language={language} />}
          {hero.icon && (
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
              <span style={{ color: "var(--dt-primary)" }}>
                <InlineIcon section="stats" fieldKey="items.0.icon" iconName={hero.icon} onUpdateField={onUpdateField} isEditorMode={isEditorMode}>
                  <DynamicIcon name={hero.icon} defaultIcon={TrendingUp} className="w-8 h-8" />
                </InlineIcon>
              </span>
            </div>
          )}
          <div style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 900, fontSize: "clamp(3rem, 10cqw, 6rem)", color: "var(--dt-primary)", lineHeight: 1 }}>
            {isEditorMode || previewEditing ? (
              <InlineText
                section="stats" fieldKey="items.0.value" value={hero.value}
                onUpdateField={(_, __, val) => handleUpdateItem(0, "value", val)}
                isEditorMode={isEditorMode} isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : hero.value}
          </div>
          <div style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, fontSize: "1.25rem", color: "var(--dt-text)", marginTop: "0.5rem" }}>
            {isEditorMode || previewEditing ? (
              <InlineText
                section="stats" fieldKey="items.0.label" value={hero.label}
                onUpdateField={(_, __, val) => handleUpdateItem(0, "label", val)}
                isEditorMode={isEditorMode} isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : hero.label}
          </div>
          {(hero.description || isEditorMode) && (
            <p style={{ color: "color-mix(in srgb, var(--dt-text) 65%, transparent)", fontSize: "0.9rem", marginTop: "0.5rem", maxWidth: "32rem", marginInline: "auto" }}>
              {isEditorMode || previewEditing ? (
                <InlineText
                  section="stats" fieldKey="items.0.description" value={hero.description || ""}
                  onUpdateField={(_, __, val) => handleUpdateItem(0, "description", val)}
                  isEditorMode={isEditorMode} isSelected={isSelected} multiline
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                  as="span"
                />
              ) : hero.description}
            </p>
          )}
        </div>

        {rest.length > 0 && (
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4" style={{ borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)", paddingTop: "1.5rem" }}>
            {rest.map((item, i) => {
              const idx = i + 1;
              return (
                <div key={idx} tabIndex={isEditorMode ? -1 : undefined} className="group/item relative outline-none" style={{ textAlign: "center", paddingTop: isEditorMode ? "2rem" : undefined }}>
                  {isEditorMode && <ItemControls section="stats" listKey="items" items={stats.items} index={idx} onUpdateField={onUpdateField} language={language} />}
                  <div style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 800, fontSize: "1.5rem", color: "var(--dt-text)" }}>
                    {isEditorMode || previewEditing ? (
                      <InlineText
                        section="stats" fieldKey={`items.${idx}.value`} value={item.value}
                        onUpdateField={(_, __, val) => handleUpdateItem(idx, "value", val)}
                        isEditorMode={isEditorMode} isSelected={isSelected}
                        collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                        as="span"
                      />
                    ) : item.value}
                  </div>
                  <div style={{ color: "color-mix(in srgb, var(--dt-text) 65%, transparent)", fontSize: "0.8rem" }}>
                    {isEditorMode || previewEditing ? (
                      <InlineText
                        section="stats" fieldKey={`items.${idx}.label`} value={item.label}
                        onUpdateField={(_, __, val) => handleUpdateItem(idx, "label", val)}
                        isEditorMode={isEditorMode} isSelected={isSelected}
                        collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange}
                        as="span"
                      />
                    ) : item.label}
                  </div>
                </div>
              );
            })}
            {isEditorMode && onAddItem && (
              <div className="h-full">
                <InlineAddTile
                  label={language === "en" ? "Add stat" : "Tambah statistik"}
                  onClick={onAddItem}
                  style={{ height: "100%", minHeight: "7rem", borderRadius: "var(--dt-radius-lg, 1rem)" }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}