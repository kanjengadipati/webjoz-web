"use client";
import React, { useCallback } from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";

import { resolveVariant } from "../variant-meta";
import { STATS_VARIANTS } from "./variants";
import { ExampleBadgeWrap } from "../example-badge";
import PreviewExampleLabel from "../preview-example-label";
import { useShowEditorOnly } from "../editor-chrome-context";
import { InlineAddTile } from "../inline-add";
import { stampSample } from "@/lib/sample-content";

export interface StatsVariantProps {
  stats: NonNullable<TemplateProps["content"]["stats"]>;
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export default function StatsSection(props: {
  stats?: TemplateProps["content"]["stats"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const showEditorOnly = useShowEditorOnly(props.isEditorMode);
  const onAddItem = useCallback(() => {
    const items = props.stats?.items ?? [];
    const isEN = props.language === "en";
    props.onUpdateField?.("stats", "items", [
      ...items,
      // Angka bawaan bukan klaim pemilik: tidak tayang sebelum diganti.
      stampSample("stats", {
        value: "100+",
        label: isEN ? "New metric" : "Metrik baru",
        description: isEN ? "Short description" : "Deskripsi singkat",
      }),
    ]);
  }, [props.stats?.items, props.language, props.onUpdateField]);

  if (!props.stats?.items?.length) return null;
  const variant = props.design_token?.layout?.section_variants?.stats ?? "counter-row";
  const Renderer = resolveVariant<StatsVariantProps>(STATS_VARIANTS, variant, "counter-row");
  const isExample = props.stats._is_example === true;
  if (isExample && !showEditorOnly) return null; // sample numbers never show publicly
  const isEN = props.language === "en";
  return (
    <PreviewExampleLabel content={props.stats} language={props.language}>
    <ExampleBadgeWrap show={isExample} language={props.language}>
      <section className="relative">
        <Renderer {...props} stats={props.stats} />
        {props.isEditorMode && props.onUpdateField && (
          <div className="flex justify-center py-4" style={{ background: "color-mix(in srgb, var(--dt-primary) 4%, var(--dt-bg))" }}>
            <InlineAddTile
              label={isEN ? "Add stat" : "Tambah statistik"}
              onClick={onAddItem}
              compact
            />
          </div>
        )}
      </section>
    </ExampleBadgeWrap>
    </PreviewExampleLabel>
  );
}
