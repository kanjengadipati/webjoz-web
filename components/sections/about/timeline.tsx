import React from "react";
import { ItemControls } from "../item-controls";
import { Calendar } from "lucide-react";
import { InlineText } from "../../templates/shared";
import { InlineAddTile } from "../inline-add";
import type { AboutVariantProps } from "./classic";
import { aboutStrings } from "./about-strings";

export default function AboutTimeline({
  about: a,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  onAddItem,
  language,
}: AboutVariantProps) {
  const L = aboutStrings(language);
  // Never invent milestones on the public site — only real data from the payload.
  const milestones = a.milestones ?? [];
  return (
    <section id="about" style={{ padding: `var(--dt-spacing) 1.5rem`, background: "var(--dt-bg)" }}>
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "3rem" }}>
        <div className="mb-3">
          <span style={{ fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-primary)" }}><InlineText section="about" fieldKey="eyebrow" value={a.eyebrow || L.journeyEyebrow} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
        </div>
        <div className="w-full">
          <InlineText
            section="about"
            fieldKey="title"
            value={a.title}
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
        <InlineText
          section="about"
          fieldKey="body"
          value={a.body}
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          multiline={true}
          as="p"
          style={{ color: "var(--dt-text-muted)", maxWidth: "36rem", margin: "1rem auto 0", lineHeight: 1.7, whiteSpace: "pre-line" }}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />
      </div>
      {(milestones.length > 0 || isEditorMode) && (
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", width: "2px", height: "100%", background: `linear-gradient(to bottom, var(--dt-primary), color-mix(in srgb, var(--dt-accent) 60%, transparent))`, opacity: 0.3 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {milestones.map((m, mi) => (
            <div key={mi} style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexDirection: mi % 2 === 0 ? "row" : "row-reverse" }}>
              <div style={{ flex: 1, textAlign: mi % 2 === 0 ? "right" : "left" }}>
                <div className="group/item relative" style={{ display: "inline-block", background: "var(--dt-surface)", border: `1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)`, borderRadius: "var(--dt-radius-lg)", padding: "1.25rem", textAlign: "left", maxWidth: "24rem" }}>
                  <ItemControls section="about" listKey="milestones" items={milestones} index={mi} onUpdateField={onUpdateField} allowEmpty />
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--dt-primary)" }}><InlineText section="about" fieldKey={`milestones.${mi}.year`} value={m.year ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                  <h3 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, color: "var(--dt-text)", fontSize: "0.95rem", margin: "0.35rem 0 0" }}><InlineText section="about" fieldKey={`milestones.${mi}.title`} value={m.title ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></h3>
                  {m.company && <p style={{ color: "var(--dt-text)", fontSize: "0.82rem", fontWeight: 600, margin: "0.2rem 0 0" }}><InlineText section="about" fieldKey={`milestones.${mi}.company`} value={m.company} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></p>}
                  {(m.description || isEditorMode) && <p style={{ color: "var(--dt-text-muted)", fontSize: "0.8rem", lineHeight: 1.5, margin: "0.35rem 0 0" }}><InlineText section="about" fieldKey={`milestones.${mi}.description`} value={m.description ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} multiline as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></p>}
                </div>
              </div>
              <div style={{ position: "relative", zIndex: 1, width: 36, height: 36, borderRadius: "50%", background: "var(--dt-surface)", border: `2px solid var(--dt-primary)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Calendar style={{ width: 14, height: 14, color: "var(--dt-primary)" }} />
              </div>
              <div style={{ flex: 1 }} />
            </div>
          ))}
        </div>
        {isEditorMode && onAddItem && (
          <div style={{ marginTop: "2rem", display: "flex", justifyContent: "center" }}>
            <InlineAddTile label={L.addTimelineMilestone} onClick={onAddItem} style={{ borderRadius: "var(--dt-radius)", maxWidth: "24rem" }} />
          </div>
        )}
      </div>
      )}
      </div>
    </section>
  );
}
