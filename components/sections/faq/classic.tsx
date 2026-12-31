"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React, { useId, useState } from "react";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import type { FaqItem, TemplateProps, DesignToken } from "../../templates/types";
import { InlineText } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton } from "../inline-add";
import { InlineItemList, InlineSortableItem, useRepeaterItemActions } from "@/components/inline-edit";
import { faqStrings } from "./faq-strings";

const DynamicFaqAccordion: React.FC<{
  item: FaqItem;
  index: number;
  defaultOpen?: boolean;
  onUpdateItem?: (index: number, field: string, value: string) => void;
  onDelete?: () => void;
  section?: string;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}> = ({ item, index, defaultOpen = false, onUpdateItem, onDelete, section = "faq", isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange }) => {
  const previewEditing = !!usePreviewEdit();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  // In editor mode the panel is always expanded so both question and answer
  // are reachable for inline editing without having to toggle first.
  const effectiveOpen = isEditorMode ? true : isOpen;
  const reactId = useId();
  const answerId = `dtfaq-answer-${reactId}`;
  // Saat teks bisa diedit, InlineText punya tombol sendiri: header tidak boleh <button>.
  const Header = isEditorMode || previewEditing ? "div" : "button";
  return (
    <div
      className="dt-faq-item"
      style={{
        border: "1px solid color-mix(in srgb, var(--dt-primary) 20%, transparent)",
        borderRadius: "var(--dt-radius)",
        background: "color-mix(in srgb, var(--dt-primary) 3%, var(--dt-bg))",
        overflow: effectiveOpen ? "visible" : "hidden",
        position: "relative",
        transition: "box-shadow 0.2s ease",
        boxShadow: effectiveOpen ? "0 2px 12px color-mix(in srgb, var(--dt-primary) 8%, transparent)" : "none",
      }}
    >
      <Header
        {...(isEditorMode || previewEditing
          ? { role: "button", tabIndex: 0, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") setIsOpen(!isOpen); } }
          : { type: "button" as const, "aria-expanded": effectiveOpen, "aria-controls": answerId }
        )}
        onClick={() => { if (!isEditorMode) setIsOpen(!isOpen); }}
        style={{
          width: "100%", padding: isEditorMode && onDelete ? "1rem 3.25rem 1rem 1.25rem" : "1rem 1.25rem",
          display: "flex", justifyContent: "space-between", alignItems: "center",
          background: effectiveOpen ? "color-mix(in srgb, var(--dt-primary) 5%, transparent)" : "transparent",
          cursor: isEditorMode ? "default" : "pointer",
          fontFamily: "var(--dt-body-font)",
          color: "var(--dt-text)",
          fontWeight: 600,
          textAlign: "left" as const,
          gap: "1rem",
          transition: "background 0.2s ease",
        }}
      >
        <span style={{ fontSize: "0.875rem", flex: 1 }}>
          {isEditorMode || previewEditing ? (
            <InlineText
              section={section}
              fieldKey={`items.${index}.question`}
              value={item.question}
              onUpdateField={(_, __, val) => onUpdateItem?.(index, "question", val)}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          ) : item.question}
        </span>
        <ChevronDown
          style={{
            width: 16, height: 16, flexShrink: 0,
            color: effectiveOpen ? "var(--dt-primary)" : "var(--dt-text-muted)",
            transform: effectiveOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.28s ease, color 0.2s ease",
          }}
        />
      </Header>

      {isEditorMode && onDelete && (
        <InlineDeleteButton onDelete={onDelete} compact className="absolute top-3 right-3" />
      )}

      {/* Grid trick: smooth height animation without knowing exact height */}
      <div
        id={answerId}
        style={{
          display: "grid",
          gridTemplateRows: effectiveOpen ? "1fr" : "0fr",
          transition: "grid-template-rows 0.28s ease",
        }}
      >
        <div style={{ overflow: effectiveOpen ? "visible" : "hidden" }}>
          <div style={{
            padding: "0.75rem 1.25rem 1.25rem",
            fontSize: "0.875rem",
            lineHeight: 1.7,
            color: "var(--dt-text-muted)",
            borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)",
            background: "color-mix(in srgb, var(--dt-primary) 3%, transparent)",
          }}>
            {isEditorMode || previewEditing ? (
              <InlineText
                section={section}
                fieldKey={`items.${index}.answer`}
                value={item.answer}
                onUpdateField={(_, __, val) => onUpdateItem?.(index, "answer", val)}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                multiline
                as="div"
              />
            ) : item.answer}
          </div>
        </div>
      </div>
    </div>
  );
};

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

export default function FaqClassic({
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
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>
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
        {(() => {
          const faqItems = faq.items || [];
          const { ids, onMove, onDuplicate, onDelete } = useRepeaterItemActions("faq", "items", faqItems, onUpdateField);
          return (
        <InlineItemList ids={ids} onReorder={onMove} disabled={!isEditorMode}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {faqItems.map((item, idx) => (
            <InlineSortableItem
              key={ids[idx]}
              id={ids[idx]}
              index={idx}
              total={faqItems.length}
              isEditorMode={isEditorMode}
              onMove={onMove}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            >
            <DynamicFaqAccordion
              item={item}
              index={idx}
              defaultOpen={idx === 0}
              onUpdateItem={handleUpdateItem}
              section="faq"
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
            </InlineSortableItem>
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
        </InlineItemList>
          );
        })()}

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
