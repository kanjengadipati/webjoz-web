"use client";
import React, { useCallback } from "react";
import type { DesignToken, TemplateProps } from "../../templates/types";

import { resolveVariant } from "../variant-meta";
import { FAQ_VARIANTS } from "./variants";
import { useEditorChromeEnabled, usePreviewEdit } from "../editor-chrome-context";
import { InlineAddTile } from "../inline-add";
import { stampPlaceholderQuestion } from "@/lib/sample-content";

export default function FaqSection({
  faq,
  design_token,
  language,
  onUpdateField,
  isEditorMode = false,
  isSelected = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: {
  faq: TemplateProps["content"]["faq"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const variant = design_token?.layout?.section_variants?.faq ?? "accordion";
  const Renderer = resolveVariant<any>(FAQ_VARIANTS, variant, "accordion");
  const isEditor = !!isEditorMode;

  // Preview wizard: struktur diatur di Editor, kecuali tambah pertanyaan.
  const preview = usePreviewEdit();
  const chrome = useEditorChromeEnabled();
  const inWizard = !chrome && !!preview;
  const write = inWizard ? preview?.onUpdateField : onUpdateField;

  const onAddItem = useCallback(() => {
    if (!write) return;
    const isEN = language === "en";
    const items = [...(faq?.items ?? [])];
    items.push(stampPlaceholderQuestion({
      question: isEN ? "A frequently asked question?" : "Pertanyaan yang sering ditanya?",
      answer: isEN ? "Write the answer here" : "Jawaban pertanyaan di sini",
      category: null,
    }));
    write("faq", "items", items);
  }, [faq?.items, write, language]);

  const onDeleteItem = useCallback(
    (index: number) => {
      if (!onUpdateField) return;
      const items = (faq?.items ?? []).filter((_, i) => i !== index);
      onUpdateField("faq", "items", items);
    },
    [faq?.items, onUpdateField]
  );

  const body = (
    <Renderer
      faq={faq}
      design_token={design_token}
      language={language}
      onUpdateField={onUpdateField}
      isEditorMode={isEditorMode}
      isSelected={isSelected}
      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
      onEditingStateChange={onEditingStateChange}
      onAddItem={isEditor ? onAddItem : undefined}
      onDeleteItem={isEditor ? onDeleteItem : undefined}
    />
  );
  if (!inWizard) return body;
  return (
    <div className="group/faq relative">
      {body}
      <div data-add-question="true" className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap">
        <InlineAddTile
          variant="pill"
          inPreview
          className="md:group-hover/faq:opacity-100"
          label={language === "en" ? "Add question" : "Tambah pertanyaan"}
          onClick={onAddItem}
        />
      </div>
    </div>
  );
}
