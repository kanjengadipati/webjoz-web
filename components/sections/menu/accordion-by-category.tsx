"use client";
import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AddToCartButton, isPlaceholderPrice } from "@/components/cart";
import { ItemPrice } from "../item-price";
import { InlineText, InlineImage } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton, CategoryAddButton } from "../inline-add";
import { SectionHeader, pillEyebrowStyle, headerTitleStyle, headerDividerStyle } from "../section-header";
import type { TemplateProps, DesignToken } from "../../templates/types";
import { menuStrings } from "./menu-strings";
import { categoryItemActions, listActions, withActions } from "../item-toolbar";

/**
 * Accordion by Category — each category is a collapsible accordion panel.
 * First category open by default. Compact and space-efficient.
 * Uses plain item rows (no full MenuCatalogCard) to keep it clean.
 */
export default function MenuAccordionByCategory({ menu, onUpdateField, isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange, onAddItem, onDeleteItem, onAddCategory, onDeleteCategory, language = "id" }: { menu: TemplateProps["content"]["menu"]; design_token?: DesignToken | null; onUpdateField?: (section: string, key: string, value: any) => void; isEditorMode?: boolean; isSelected?: boolean; collapseSheetForInlineEdit?: () => void; onEditingStateChange?: (isEditing: boolean) => void; onAddItem?: (catIdx: number) => void; onDeleteItem?: (catIdx: number, itemIdx: number) => void; onAddCategory?: () => void; onDeleteCategory?: (catIdx: number) => void; language?: "id" | "en"; }) {
  const L = menuStrings(language);
  const isEN = language === "en";
  if (!menu) return null;
  const [openIdx, setOpenIdx] = useState<number>(0);
  const p = "var(--dt-primary)";
  const bg = "var(--dt-bg)";
  const surface = "var(--dt-surface)";
  const text = "var(--dt-text)";
  const muted = "color-mix(in srgb, var(--dt-text) 55%, transparent)";
  const hFont = "var(--dt-heading-font)";
  const hWeight = "var(--dt-heading-weight)";

  return (
    <section id="menu" style={{ padding: "var(--dt-spacing) 1.5rem", background: `color-mix(in srgb, ${p} 4%, ${bg})`, borderTop: `1px solid color-mix(in srgb, ${p} 12%, transparent)` }}>
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>
        {/* Header */}
        <SectionHeader
          section="menu"
          eyebrow={menu.eyebrow ?? (L.menuSelection)}
          title={menu.title}
          wrapperStyle={{ textAlign: "center", marginBottom: "3rem" }}
          eyebrowStyle={pillEyebrowStyle(p)}
          titleStyle={headerTitleStyle(hFont, hWeight, text)}
          divider
          dividerStyle={headerDividerStyle(p)}
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />

        {/* Accordion */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
          {menu.categories?.map((cat, ci) => {
            const isOpen = openIdx === ci;
            return (
              <div
                key={ci}
                className="relative"
                style={{
                  border: `1.5px solid ${isOpen ? p : `color-mix(in srgb, ${p} 18%, transparent)`}`,
                  borderRadius: "12px",
                  overflow: "hidden",
                  transition: "border-color 0.2s",
                  background: surface,
                }}
              >
                {isEditorMode && onDeleteCategory && (
                  <InlineDeleteButton
                    compact
                    className="absolute top-2.5 right-2.5 z-40"
                    onDelete={withActions(() => onDeleteCategory(ci), listActions((menu?.categories ?? []), ci, (next) => onUpdateField?.("menu", "categories", next)))}
                    title={L.deleteCategory}
                  />
                )}
                {/* Accordion header */}
                <button
                  onClick={() => setOpenIdx(isOpen ? -1 : ci)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "1rem 1.25rem",
                    paddingRight: isEditorMode && onDeleteCategory ? "2.75rem" : "1.25rem",
                    background: isOpen ? `color-mix(in srgb, ${p} 6%, ${surface})` : "transparent",
                    border: "none",
                    cursor: "pointer",
                    transition: "background 0.2s",
                  }}
                >
                  <InlineText pencilAs="span" section="menu" fieldKey={"categories." + ci + ".name"} value={cat.name ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" style={{ fontFamily: hFont, fontWeight: 700, fontSize: "0.9rem", color: isOpen ? p : text }} />
                  <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.65rem", color: muted, fontWeight: 500 }}>{cat.items?.length ?? 0} {(cat.items?.length ?? 0) === 1 ? L.itemSingular : L.itemPlural}</span>
                    <ChevronDown
                      style={{
                        width: 16, height: 16, color: p,
                        transform: isOpen ? "rotate(180deg)" : "none",
                        transition: "transform 0.2s",
                      }}
                    />
                  </span>
                </button>

                {/* Accordion body */}
                {isOpen && (
                  <div style={{ borderTop: `1px solid color-mix(in srgb, ${p} 12%, transparent)` }}>
                    {cat.items?.map((item, ii) => {
                      const showPrice = item.price && !isPlaceholderPrice(item.price);
                      return (
                        <div
                          key={ii}
                          className="relative group"
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "0.75rem",
                            padding: "0.875rem 1.25rem",
                            paddingRight: isEditorMode && onDeleteItem ? "2.5rem" : "1.25rem",
                            borderBottom: ii < (cat.items?.length ?? 0) - 1
                              ? `1px solid color-mix(in srgb, ${p} 7%, transparent)`
                              : "none",
                          }}
                        >
                          {isEditorMode && onDeleteItem && (
                            <InlineDeleteButton
                              compact
                              onDelete={withActions(() => onDeleteItem(ci, ii), categoryItemActions((menu?.categories ?? []), ci, ii, (next) => onUpdateField?.("menu", "categories", next)))}
                              className="absolute top-3 right-3"
                            />
                          )}
                          {/* Item image thumbnail */}
                          {(item.image_url || isEditorMode) && (
                            <InlineImage
                              section="menu"
                              fieldKey={"categories." + ci + ".items." + ii + ".image_url"}
                              src={item.image_url}
                              alt={item.name}
                              onUpdateField={onUpdateField}
                              isEditorMode={isEditorMode}
                              isSelected={isSelected}
                              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                              style={{ width: "3.5rem", height: "3.5rem", borderRadius: "8px", flexShrink: 0 }}
                              className="w-14 h-14 object-cover rounded-lg shrink-0"
                            />
                          )}
                          {/* Text */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "baseline" }}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <InlineText section="menu" fieldKey={"categories." + ci + ".items." + ii + ".name"} value={item.name ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" style={{ fontFamily: hFont, fontWeight: 600, fontSize: "0.875rem", color: text }} />
                                {item.is_available === false && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-500 text-white flex-shrink-0">
                                    {L.soldOut}
                                  </span>
                                )}
                              </div>
                              {showPrice && (
                                <ItemPrice
                            item={item}
                            pathBase={"categories." + ci + ".items." + ii}
                            section="menu"
                            onUpdateField={onUpdateField}
                            isEditorMode={isEditorMode}
                            isSelected={isSelected}
                            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                            onEditingStateChange={onEditingStateChange}
                            style={{ fontWeight: 700, fontSize: "0.8rem", color: p }}
                          />
                              )}
                            </div>
                            {item.description && (
                              <InlineText section="menu" fieldKey={"categories." + ci + ".items." + ii + ".description"} value={item.description ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="p" multiline style={{ margin: "0.25rem 0 0.5rem", fontSize: "0.75rem", color: muted, lineHeight: 1.5 }} />
                            )}
                            <AddToCartButton
                              itemId={item.id || `menu-acc-${ci}-${ii}`}
                              itemName={item.name}
                              itemPrice={item.price_display || item.price || null}
                              itemPriceAmount={item.price_amount}
                              itemPriceDisplay={item.price_display || item.price}
                              itemPromoPriceAmount={item.promo_price_amount}
                              itemPromoPriceDisplay={item.promo_price_display}
                              discountLabel={item.discount_label}
                              variant_groups={item.variant_groups}
                              category={cat.name}
                              disabled={item.is_available === false}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full transition-colors"
                              style={{ background: `color-mix(in srgb, ${p} 10%, transparent)`, color: p, border: `1px solid color-mix(in srgb, ${p} 25%, transparent)` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {isEditorMode && onAddItem && (
                      <div style={{ padding: "0.875rem 1.25rem", borderTop: `1px solid color-mix(in srgb, ${p} 10%, transparent)` }}>
                        <InlineAddTile compact label={L.addItem} onClick={() => onAddItem(ci)} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {isEditorMode && onAddCategory && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "1.5rem" }}>
              <CategoryAddButton onAdd={onAddCategory} isEN={isEN} collapseSheetForInlineEdit={collapseSheetForInlineEdit} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
