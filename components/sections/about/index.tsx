"use client";
import React from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";
import type { AboutVariantProps } from "./classic";
import { resolveVariant } from "../variant-meta";
import { ABOUT_VARIANTS } from "./variants";
import { ExampleBadgeWrap } from "../example-badge";
import { useShowEditorOnly } from "../editor-chrome-context";
import { stampSample } from "@/lib/sample-content";
import { AboutCredentials } from "./credentials";

export default function AboutSection({
  about,
  design_token,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language,
}: AboutVariantProps) {
  const showEditorOnly = useShowEditorOnly(isEditorMode);
  const variant = design_token?.layout?.section_variants?.about ?? "classic";
  const Renderer = resolveVariant<AboutVariantProps>(ABOUT_VARIANTS, variant, "classic");

  const onAddItem = React.useCallback(() => {
    if (!onUpdateField) return;
    if (variant === "timeline" || variant === "milestone-showcase") {
      const milestones = [...(about?.milestones || [])];
      milestones.push(stampSample("about.milestones", {
        year: String(new Date().getFullYear()),
        title: "Pencapaian Baru",
        description: "Deskripsi pencapaian atau momen penting.",
      }));
      onUpdateField("about", "milestones", milestones);
      return;
    }
    if (variant === "team-grid") {
      const members = [...(about?.team_members || [])];
      members.push(stampSample("about.team_members", {
        name: "Nama Anggota",
        role: "Spesialis / Posisi",
        photo_url: null,
      }));
      onUpdateField("about", "team_members", members);
      return;
    }
  }, [about, onUpdateField, variant]);

  // Milestones flagged as sample (mock "founded 2022..."): hidden publicly, badged in the editor.
  const milestonesExample =
    Array.isArray(about?._example_fields) &&
    about._example_fields.includes("milestones") &&
    (about?.milestones?.length ?? 0) > 0;
  const showsMilestones = variant === "timeline" || variant === "milestone-showcase";
  const effectiveAbout = milestonesExample && !showEditorOnly ? { ...about, milestones: undefined } : about;

  return (
    <>
    <ExampleBadgeWrap show={milestonesExample && showsMilestones && !!isEditorMode} language={language}>
    <Renderer
      about={effectiveAbout}
      design_token={design_token}
      onUpdateField={onUpdateField}
      isEditorMode={isEditorMode}
      isSelected={isSelected}
      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
      onEditingStateChange={onEditingStateChange}
      onAddItem={isEditorMode ? onAddItem : undefined}
      language={language}
    />
    </ExampleBadgeWrap>
    <AboutCredentials
      about={about}
      language={language}
      onUpdateField={onUpdateField}
      isEditorMode={isEditorMode}
      isSelected={isSelected}
      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
      onEditingStateChange={onEditingStateChange}
    />
    </>
  );
}
