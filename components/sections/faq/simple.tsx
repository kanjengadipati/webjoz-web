"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { MessageCircleQuestion } from "lucide-react";
import type { TemplateProps, DesignToken } from "../../templates/types";
import { InlineText } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton } from "../inline-add";
import { faqStrings } from "./faq-strings";
import { listActions, withActions } from "../item-toolbar";

interface FaqVariantProps {
  faq: TemplateProps["content"]["faq"];
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onAddItem?: () => void;
  onDeleteItem?: (index: number) => void;
}

export default function FaqSimple({
  faq,
  language = "id",
  onUpdateField,
  isEditorMode = false,
  isSelected = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  onAddItem,
  onDeleteItem,
}: FaqVariantProps) {
  const previewEditing = !!usePreviewEdit();
  const py = { paddingTop: "var(--dt-spacing)", paddingBottom: "var(--dt-spacing)" } as any;
  const isEN = language === "en";
  const L = faqStrings(language);

  const handleUpdateItem = (index: number, field: string, value: string) => {
    const nextItems = [...(faq.items || [])];
    nextItems[index] = { ...nextItems[index], [field]: value };
    onUpdateField?.("faq", "items", nextItems);
  };

  return (
    <section id="faq" style={{ ...py, padding: `var(--dt-spacing) 1.5rem`, background: "var(--dt-bg)" }}>
      <div style={{ maxWidth: "48rem", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--dt-primary)" }}>{L.eyebrow}</span>
          <h2 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: "var(--dt-heading-weight)" as any, fontSize: "clamp(1.35rem, 4.5cqw, 2.25rem)", color: "var(--dt-text)", marginTop: "0.5rem" }}>
            {isEditorMode || previewEditing ? (
              <InlineText
                section="faq"
                fieldKey="title"
                value={faq.title || L.defaultTitle}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : (faq.title || L.defaultTitle)}
          </h2>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {faq.items?.map((item, idx) => (
            <div
              key={idx}
              style={{
                padding: "1.5rem 0",
                paddingRight: isEditorMode && onDeleteItem ? "2.25rem" : undefined,
                borderBottom: idx < (faq.items?.length ?? 0) - 1 ? "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)" : "none",
                position: "relative",
              }}
            >
              {isEditorMode && onDeleteItem && (
                <InlineDeleteButton onDelete={withActions(() => onDeleteItem!(idx), listActions(faq.items ?? [], idx, (next) => onUpdateField?.("faq", "items", next)))} compact className="absolute top-2.5 right-2.5" />
              )}
              <h3 style={{ fontFamily: "var(--dt-heading-font)", color: "var(--dt-text)", fontWeight: 700, fontSize: "1.05rem", margin: 0, marginBottom: "0.6rem", lineHeight: 1.4 }}>
                {isEditorMode || previewEditing ? (
                  <InlineText
                    section="faq"
                    fieldKey={`items.${idx}.question`}
                    value={item.question}
                    onUpdateField={(_, __, val) => handleUpdateItem(idx, "question", val)}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    as="span"
                  />
                ) : item.question}
              </h3>
              <p style={{ color: "var(--dt-text-muted)", fontSize: "0.9rem", lineHeight: 1.75, margin: 0, maxWidth: "44rem" }}>
                {isEditorMode || previewEditing ? (
                  <InlineText
                    section="faq"
                    fieldKey={`items.${idx}.answer`}
                    value={item.answer}
                    onUpdateField={(_, __, val) => handleUpdateItem(idx, "answer", val)}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    multiline
                    as="span"
                  />
                ) : item.answer}
              </p>
            </div>
          ))}
          {isEditorMode && onAddItem && (
            <InlineAddTile
              label={L.addQuestion}
              variant="bar"
              onClick={onAddItem}
              className="w-full"
              style={{ borderRadius: "var(--dt-radius)", color: "var(--dt-text)" }}
            />
          )}
        </div>

        {/* Secondary Support CTA */}
        <div
          className="mt-10 pt-6 text-center flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-xs sm:text-sm"
          style={{
            borderTop: "1px dashed color-mix(in srgb, var(--dt-text) 15%, transparent)",
            color: "var(--dt-text-muted)",
          }}
        >
          <span className="flex items-center gap-1.5 font-medium">
            <MessageCircleQuestion className="w-4 h-4 text-[var(--dt-primary)] shrink-0" />
            {L.supportHelpText}
          </span>
          <a
            href="#contact"
            className="font-semibold underline underline-offset-4 transition-colors hover:opacity-80"
            style={{ color: "var(--dt-primary)" }}
          >
            {L.supportActionText} &rarr;
          </a>
        </div>
      </div>
    </section>
  );
}
