"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React, { useState } from "react";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import type { FaqItem, TemplateProps, DesignToken } from "../../templates/types";
import { EditableControlButton } from "../../inline-edit";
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

function DynamicFaqItem({
  item,
  index,
  onUpdateItem,
  onDelete,
  section = "faq",
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: {
  item: FaqItem;
  index: number;
  onUpdateItem?: (index: number, field: string, value: string) => void;
  onDelete?: () => void;
  section?: string;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const previewEditing = !!usePreviewEdit();
  const [isOpen, setIsOpen] = useState(false);
  // Saat teks bisa diedit, InlineText punya tombol sendiri: header tidak boleh <button>.
  const Header = isEditorMode || previewEditing ? "div" : "button";
  return (
    <div style={{ border: `1px solid color-mix(in srgb, var(--dt-primary) 20%, transparent)`, background: "color-mix(in srgb, var(--dt-primary) 3%, var(--dt-bg))", borderRadius: "var(--dt-radius)", overflow: "hidden", position: "relative" }}>
      <Header
        {...(isEditorMode || previewEditing
          ? { role: "button", tabIndex: 0, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") setIsOpen(!isOpen); } }
          : { type: "button" as const }
        )}
        onClick={() => setIsOpen(!isOpen)}
        style={{ width: "100%", padding: isEditorMode && onDelete ? "0.85rem 3rem 0.85rem 1rem" : "0.85rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", cursor: "pointer", color: "var(--dt-text)", fontWeight: 600, textAlign: "left" as const, gap: "1rem" }}>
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
        <ChevronDown style={{ width: 14, height: 14, flexShrink: 0, color: "var(--dt-text-muted)", transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.28s ease" }} />
      </Header>

      {isEditorMode && onDelete && (
        <InlineDeleteButton onDelete={onDelete} compact className="absolute top-2.5 right-2.5" />
      )}
      <div style={{ display: "grid", gridTemplateRows: isOpen ? "1fr" : "0fr", transition: "grid-template-rows 0.28s ease" }}>
        <div style={{ overflow: "hidden" }}>
          <div style={{ padding: "0 1rem 1rem", fontSize: "0.85rem", lineHeight: 1.7, color: "var(--dt-text-muted)", borderTop: `1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)` }}>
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
}

export default function FaqSidebarCategory({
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
  const isEN = language === "en";
  const L = faqStrings(language);
  const rawItems = faq.items || [];
  // Never invent category names on the public site — only categories the user
  // actually authored. Items without a category simply have no pill.
  const items = rawItems.map((it) => ({ ...it, category: it.category || "" }));
  const categories = [...new Set(items.map(i => i.category).filter(Boolean))] as string[];
  const [activeCat, setActiveCat] = useState(categories[0] || "");

  const isVisible = (item: { category: string }) => !activeCat || !item.category || item.category === activeCat;
  // Geser hanya di antara pertanyaan yang tampil, supaya tidak tertukar dengan kategori lain yang tersembunyi.
  const itemActions = (idx: number) => {
    const list = faq.items ?? [];
    const commit = (next: typeof list) => onUpdateField?.("faq", "items", next);
    const visible = items.flatMap((item, i) => (isVisible(item) ? [i] : []));
    return {
      ...listActions(list, idx, commit),
      index: visible.indexOf(idx),
      total: visible.length,
      onMove: (from: number, to: number) => {
        const a = visible[from];
        const b = visible[to];
        if (a === undefined || b === undefined) return;
        const next = [...list];
        [next[a], next[b]] = [next[b], next[a]];
        commit(next);
      },
    };
  };

  const handleUpdateItem = (index: number, field: string, value: string) => {
    const nextItems = [...items];
    nextItems[index] = { ...nextItems[index], [field]: value };
    onUpdateField?.("faq", "items", nextItems);
  };

  const handleAddItem = () => {
    if (!onUpdateField) return;
    const nextItems = [...items];
    nextItems.push({
      question: isEN ? "New Question" : "Pertanyaan Baru",
      answer: isEN ? "Answer to the question goes here." : "Jawaban pertanyaan Anda di sini.",
      category: activeCat,
    });
    onUpdateField("faq", "items", nextItems);
  };
  return (
    <section id="faq" style={{ padding: `var(--dt-spacing) 1.5rem`, background: "var(--dt-bg)" }}>
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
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
        {categories.length > 0 && (
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem", flexWrap: "wrap", justifyContent: "center" }}>
            {categories.map(cat => {
              const catIdx = items.findIndex(i => i.category === cat);
              const count = items.filter(i => (cat === L.allCategory ? true : i.category === cat)).length;
              return (
                <EditableControlButton key={cat} editable={Boolean(isEditorMode)} language={language} onClick={() => setActiveCat(cat)}
                  style={{
                    padding: "0.4rem 0.85rem",
                    borderRadius: "2rem",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    border: `1px solid ${activeCat === cat ? "var(--dt-primary)" : "color-mix(in srgb, var(--dt-text) 18%, transparent)"}`,
                    background: activeCat === cat ? "var(--dt-primary)" : "color-mix(in srgb, var(--dt-text) 6%, transparent)",
                    color: activeCat === cat ? "var(--dt-cta-text, #fff)" : "var(--dt-text)",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  {isEditorMode || previewEditing ? (
                    <InlineText pencilAs="span"
                      section="faq"
                      fieldKey={`items.${catIdx}.category`}
                      value={cat}
                      onUpdateField={(_, __, val) => {
                        handleUpdateItem(catIdx, "category", val);
                        if (activeCat === cat) setActiveCat(val);
                      }}
                      isEditorMode={isEditorMode}
                      isSelected={isSelected}
                      as="span"
                      collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                      onEditingStateChange={onEditingStateChange}
                    />
                  ) : cat}
                  <span
                    style={{
                      fontSize: "0.7rem",
                      padding: "0.1rem 0.4rem",
                      borderRadius: "1rem",
                      background: activeCat === cat ? "color-mix(in srgb, var(--dt-cta-text, #fff) 25%, transparent)" : "color-mix(in srgb, var(--dt-text) 12%, transparent)",
                      opacity: 0.9,
                    }}
                  >
                    {count}
                  </span>
                </EditableControlButton>
              );
            })}
          </div>
        )}
        <div style={{ maxWidth: "48rem", margin: "0 auto", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {items.map((item, idx) => {
            if (!isVisible(item)) return null;
            return (
              <DynamicFaqItem
                key={idx}
                item={item}
                index={idx}
                onUpdateItem={handleUpdateItem}
                onDelete={onDeleteItem ? withActions(() => onDeleteItem(idx), itemActions(idx)) : undefined}
                section="faq"
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            );
          })}
          {isEditorMode && onAddItem && (
            <InlineAddTile
              label={L.addQuestion}
              variant="bar"
              onClick={handleAddItem}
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
