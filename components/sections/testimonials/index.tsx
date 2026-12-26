"use client";
import React, { useCallback, useContext } from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";
import { useI18n } from "@/lib/i18n/context";

import { resolveVariant } from "../variant-meta";
import { testimonialsStrings } from "./testimonials-strings";
import { TESTIMONIALS_VARIANTS } from "./variants";
import { stampSample } from "@/lib/sample-content";
import { PreviewExamplesContext } from "./preview-examples";

export type TestimonialVariantProps = {
  testimonials: TemplateProps["content"]["testimonials"];
  design_token?: DesignToken | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  editorChrome?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onAddItem?: () => void;
  isExample?: boolean;
  locale?: string;
  language?: string;
};

export default function TestimonialsSection({
  testimonials,
  design_token,
  onUpdateField,
  isEditorMode,
  editorChrome,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language,
}: {
  testimonials: TemplateProps["content"]["testimonials"];
  design_token?: DesignToken | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  editorChrome?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  language?: string;
}) {
  const { locale } = useI18n();
  const effectiveLang = language || locale || "id";
  const L = testimonialsStrings(effectiveLang);
  const variant = design_token?.layout?.section_variants?.testimonials ?? "carousel";
  const Renderer = resolveVariant<TestimonialVariantProps>(TESTIMONIALS_VARIANTS, variant, "carousel");
  const isEditor = !!(isEditorMode && (editorChrome ?? true));
  const isExample = testimonials?._is_example === true;
  const showExamples = useContext(PreviewExamplesContext);

  const onAddItem = useCallback(() => {
    if (!onUpdateField) return;
    const isEN = effectiveLang.toLowerCase().startsWith("en");
    const items = [...(testimonials?.items ?? [])];
    items.push(stampSample("testimonials", {
      quote: isEN
        ? "Very friendly and professional service, the results exceeded our expectations!"
        : "Pelayanan sangat ramah, profesional, dan hasil yang diberikan sangat memuaskan!",
      name: L.clientName,
      role: L.client,
      avatar_initials: L.avatarInitials,
      avatar_color: "var(--dt-primary)",
    }));
    onUpdateField("testimonials", "items", items);
  }, [testimonials?.items, onUpdateField, effectiveLang]);


  // Semua hook di atas; baru boleh return awal.
  if (isExample && !isEditorMode && !showExamples) return null;

  return (
    <div style={{ position: "relative" }}>
      {isExample && (
        <p
          className="pointer-events-none absolute right-4 top-4 z-10 rounded-full border px-3 py-1 text-[11px] font-semibold"
          style={{ background: "var(--dt-surface)", color: "var(--dt-text-muted)", borderColor: "color-mix(in srgb, var(--dt-text) 15%, transparent)" }}
        >
          {effectiveLang.toLowerCase().startsWith("en") ? "Sample testimonials, not published" : "Contoh testimoni, belum tayang"}
        </p>
      )}
      <Renderer
        testimonials={testimonials}
        design_token={design_token}
        onUpdateField={onUpdateField}
        isEditorMode={isEditorMode}
        editorChrome={editorChrome}
        isSelected={isSelected}
        collapseSheetForInlineEdit={collapseSheetForInlineEdit}
        onEditingStateChange={onEditingStateChange}
        isExample={isExample}
        locale={locale}
        language={effectiveLang}
        onAddItem={isEditor ? onAddItem : undefined}
      />
    </div>
  );
}
