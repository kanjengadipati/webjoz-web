"use client";
import { InlineAddTile } from "../inline-add";
import { stampSample } from "@/lib/sample-content";
import React from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";

import { resolveVariant } from "../variant-meta";
import { PARTNERS_VARIANTS } from "./variants";
import { ExampleBadgeWrap } from "../example-badge";
import PreviewExampleLabel from "../preview-example-label";
import { useShowEditorOnly } from "../editor-chrome-context";

export interface PartnersVariantProps {
  partners: NonNullable<TemplateProps["content"]["partners"]>;
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export default function PartnersSection(props: {
  partners?: TemplateProps["content"]["partners"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const showEditorOnly = useShowEditorOnly(props.isEditorMode);
  if (!props.partners?.items?.length) return null;
  const variant = props.design_token?.layout?.section_variants?.partners ?? "logo-wall";
  const Renderer = resolveVariant<PartnersVariantProps>(PARTNERS_VARIANTS, variant, "logo-wall");
  const isExample = props.partners._is_example === true;
  if (isExample && !showEditorOnly) return null; // sample partners never show publicly
  return (
    <PreviewExampleLabel content={props.partners} language={props.language}>
    <ExampleBadgeWrap show={isExample} language={props.language}>
      <Renderer {...props} partners={props.partners} />
      {showEditorOnly && props.onUpdateField && (
        <div className="flex justify-center">
          <InlineAddTile
            label={props.language === "en" ? "Add partner" : "Tambah partner"}
            onClick={() => props.onUpdateField?.("partners", "items", [
              ...(props.partners?.items ?? []),
              stampSample("partners", { name: props.language === "en" ? "Partner name" : "Nama partner", category: "" }),
            ])}
          />
        </div>
      )}
    </ExampleBadgeWrap>
    </PreviewExampleLabel>
  );
}
