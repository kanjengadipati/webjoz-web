import React from "react";
import { ItemControls } from "../item-controls";
import { Users } from "lucide-react";
import { InlineText, InlineImage } from "../../templates/shared";
import { InlineAddTile } from "../inline-add";
import type { AboutVariantProps } from "./classic";
import { aboutStrings } from "./about-strings";

export default function AboutTeamGrid({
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
  // Never invent team members on the public site — only real data from the payload.
  const members = a.team_members ?? [];
  return (
    <section id="about" style={{ padding: `var(--dt-spacing) 1.5rem`, background: "var(--dt-bg)" }}>
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "3rem" }}>
        <div className="mb-3">
          <span style={{ fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-primary)" }}><InlineText section="about" fieldKey="eyebrow" value={a.eyebrow || L.teamEyebrow} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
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
      {(members.length > 0 || isEditorMode) && (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem" }}>
        {members.map((m, ti) => (
          <div key={ti} className="group/item relative" style={{ textAlign: "center", background: "var(--dt-surface)", border: `1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)`, borderRadius: "var(--dt-radius-lg)", padding: "2rem 1.25rem", transition: "transform 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = "none"; }}
          >
            <ItemControls section="about" listKey="team_members" items={members} index={ti} onUpdateField={onUpdateField} allowEmpty />
            {m.photo_url || isEditorMode ? (
              <InlineImage
                section="about"
                fieldKey={`team_members.${ti}.photo_url`}
                src={m.photo_url ?? ""}
                alt={m.name}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", margin: "0 auto 1rem", display: "block" }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              />
            ) : (
              <div style={{ width: 80, height: 80, borderRadius: "50%", background: `color-mix(in srgb, var(--dt-primary) 12%, var(--dt-bg))`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
                <Users style={{ width: 28, height: 28, color: "var(--dt-primary)" }} />
              </div>
            )}
            <h3 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, color: "var(--dt-text)", fontSize: "1rem", margin: 0 }}><InlineText section="about" fieldKey={`team_members.${ti}.name`} value={m.name ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></h3>
            <p style={{ color: "var(--dt-primary)", fontSize: "0.8rem", fontWeight: 600, margin: "0.25rem 0 0" }}><InlineText section="about" fieldKey={`team_members.${ti}.role`} value={m.role ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></p>
          </div>
        ))}
      </div>
      )}
      {isEditorMode && onAddItem && (
        <div style={{ marginTop: "2rem", display: "flex", justifyContent: "center" }}>
          <InlineAddTile label={L.addTeamMember} onClick={onAddItem} style={{ borderRadius: "var(--dt-radius)", maxWidth: "24rem" }} />
        </div>
      )}
      </div>
    </section>
  );
}
