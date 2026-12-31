"use client";

import { InlineAddTile } from "../inline-add";
import { newSkill } from "../item-controls";
import { stampSample } from "@/lib/sample-content";
import React from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";
import type { SkillsVariantProps } from "./shared";

import { resolveVariant } from "../variant-meta";
import { SKILLS_VARIANTS } from "./variants";
import { ExampleBadgeWrap } from "../example-badge";
import PreviewExampleLabel from "../preview-example-label";
import { useShowEditorOnly } from "../editor-chrome-context";

export default function SkillsSection(props: {
  skills?: TemplateProps["content"]["skills"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const showEditorOnly = useShowEditorOnly(props.isEditorMode);
  if (!props.skills?.groups?.length && !showEditorOnly) return null;
  const variant = props.design_token?.layout?.section_variants?.skills ?? "chips";
  const Renderer = resolveVariant<SkillsVariantProps>(SKILLS_VARIANTS, variant, "chips");
  const isExample = props.skills?._is_example === true;
  if (isExample && !showEditorOnly) return null; // placeholder sistem tidak tayang publik
  return (
    <PreviewExampleLabel content={props.skills} language={props.language}>
    <ExampleBadgeWrap show={isExample} language={props.language}>
      <Renderer {...props} skills={props.skills ?? { groups: [] }} />
      {showEditorOnly && props.onUpdateField && (
        <div className="flex justify-center">
          <InlineAddTile
            label={props.language === "en" ? "Add skill group" : "Tambah grup keahlian"}
            onClick={() => props.onUpdateField?.("skills", "groups", [
              ...(props.skills?.groups ?? []),
              stampSample("skills", { name: props.language === "en" ? "New group" : "Kategori baru", items: [newSkill(props.language === "en")] }),
            ])}
          />
        </div>
      )}
    </ExampleBadgeWrap>
    </PreviewExampleLabel>
  );
}
