"use client";
import React from "react";
import { InlineAddTile } from "../inline-add";
import type { DesignToken, TemplateProps } from "../../templates/types";

import { resolveVariant } from "../variant-meta";
import { PRICING_VARIANTS } from "./variants";
import { ExampleBadgeWrap } from "../example-badge";
import PreviewExampleLabel from "../preview-example-label";
import { useShowEditorOnly } from "../editor-chrome-context";

export interface PricingVariantProps {
  pricing: NonNullable<TemplateProps["content"]["pricing"]>;
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export default function PricingSection(props: {
  pricing?: TemplateProps["content"]["pricing"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const showEditorOnly = useShowEditorOnly(props.isEditorMode);
  if (!props.pricing?.plans?.length) return null;
  const isEN = props.language === "en";
  const onAddPlan = () =>
    props.onUpdateField?.("pricing", "plans", [
      ...(props.pricing?.plans ?? []),
      {
        name: isEN ? "New plan" : "Paket baru",
        price: "Rp 0",
        description: isEN ? "Short description" : "Deskripsi singkat",
        features: [isEN ? "New feature" : "Fitur baru"],
        is_featured: false,
      },
    ]);
  const variant = props.design_token?.layout?.section_variants?.pricing ?? "cards";
  const Renderer = resolveVariant<PricingVariantProps>(PRICING_VARIANTS, variant, "cards");
  const isExample = props.pricing._is_example === true;
  if (isExample && !showEditorOnly) return null; // sample prices never show publicly
  return (
    <PreviewExampleLabel content={props.pricing} language={props.language}>
    <ExampleBadgeWrap show={isExample} language={props.language}>
      <section className="relative">
        <Renderer {...props} pricing={props.pricing} />
        {/* single-tier hanya menampilkan satu paket, jadi paket baru tidak akan terlihat */}
        {props.isEditorMode && props.onUpdateField && variant !== "single-tier-highlight" && (
          <div className="flex justify-center py-4" style={{ background: "color-mix(in srgb, var(--dt-primary) 3%, var(--dt-bg))" }}>
            <InlineAddTile label={isEN ? "Add plan" : "Tambah paket"} onClick={onAddPlan} variant="bar" compact />
          </div>
        )}
      </section>
    </ExampleBadgeWrap>
    </PreviewExampleLabel>
  );
}
