"use client";
import { useAddRealTestimonial } from "../editor-chrome-context";
import { InlineAddTile } from "../inline-add";
import React, { useCallback } from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";
import { useI18n } from "@/lib/i18n/context";

import { resolveVariant } from "../variant-meta";
import { testimonialsStrings } from "./testimonials-strings";
import { TESTIMONIALS_VARIANTS } from "./variants";
import { isSampleItem, stampSample } from "@/lib/sample-content";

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
  const addReal = useAddRealTestimonial();
  const effectiveLang = language || locale || "id";
  const L = testimonialsStrings(effectiveLang);
  const variant = design_token?.layout?.section_variants?.testimonials ?? "carousel";
  const Renderer = resolveVariant<TestimonialVariantProps>(TESTIMONIALS_VARIANTS, variant, "carousel");
  const isEditor = !!(isEditorMode && (editorChrome ?? true));
  const isExample = testimonials?._is_example === true;
  // Preview wizard: status contoh per kartu.
  const items = testimonials?.items ?? [];
  const samples = addReal ? items.filter((item) => isSampleItem("testimonials", item)).length : 0;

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
  if (isExample && !isEditorMode) return null;

  const body = (
    <div className="group/testi" style={{ position: "relative" }}>
      {addReal && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 flex flex-col items-end gap-1.5">
          {samples > 0 && (
            <p
              className="max-w-[16rem] rounded-2xl border px-3 py-1 text-right text-[11px] font-semibold opacity-0 group-hover/testi:opacity-100 transition-opacity"
              style={{ background: "var(--dt-surface)", color: "var(--dt-text-muted)", borderColor: "color-mix(in srgb, var(--dt-text) 15%, transparent)" }}
            >
              {effectiveLang.toLowerCase().startsWith("en")
                ? "Samples: change both quote and name to publish"
                : "Contoh: ganti kutipan dan nama agar tayang"}
            </p>
          )}
          <div data-add-testimonial="true" className="pointer-events-auto">
            <InlineAddTile
              variant="pill"
              inPreview
              className="md:group-hover/testi:opacity-100"
              label={locale === "en" ? "Add a real testimonial" : "Tambah testimoni asli"}
              onClick={addReal}
            />
          </div>
        </div>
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
  return body;
}
