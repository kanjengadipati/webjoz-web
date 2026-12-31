"use client";
import React, { useState } from "react";
import { Utensils, Image as ImageIcon } from "lucide-react";
import { MenuCatalogCard, isWideCardStyle, InlineText, CatalogMenuFilterBar, type MenuCatalogCardStyles } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton, CategoryAddButton } from "../inline-add";
import { InlineItemList, InlineSortableItem, useRepeaterItemActions } from "@/components/inline-edit";
import { useCatalogFilter } from "../use-catalog-filter";
import { SectionHeader, pillEyebrowStyle, headerTitleStyle } from "../section-header";
import { productCategories, type ProductVariantProps } from "./types";
import { productKindStrings, productStrings } from "./product-strings";
import { listActions, withActions } from "../item-toolbar";

export default function ProductClassic({
  section, kind, data, design_token, onUpdateField, isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
  onAddItem, onDeleteItem, onAddCategory, onDeleteCategory, language = "id",
}: ProductVariantProps) {
  const s = productStrings(language);
  const kindS = productKindStrings(language, kind);
  const isMenu = kind === "menu";
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const categories = productCategories(data);
  const filteredCategories = useCatalogFilter(categories, activeCategory, searchQuery, isEditorMode);

  if (!data) return null;
  const brandBg = "var(--dt-bg)";
  const brandPrimary = "var(--dt-primary)";
  const brandText = "var(--dt-text)";
  const headingFont = "var(--dt-heading-font)";
  const headingWeight = "var(--dt-heading-weight)";

  const cardStyle = design_token?.layout?.card_style ?? "grid";
  const useLargeBadge = cardStyle === "overlay" || cardStyle === "magazine" || cardStyle === "horizontal";

  const cardStyles: MenuCatalogCardStyles = isMenu
    ? {
        className: "group transition-all duration-300 flex flex-col h-full justify-between",
        style: { background: brandBg, border: `1px solid color-mix(in srgb, ${brandPrimary} 14%, transparent)`, borderRadius: "16px", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
        image: { className: "w-full h-52 object-cover transition-transform duration-500 group-hover:scale-105" },
        placeholder: { className: "w-full h-52 flex items-center justify-center transition-transform duration-500 group-hover:scale-105", style: { background: `color-mix(in srgb, ${brandPrimary} 8%, transparent)` }, iconClassName: "w-12 h-12", iconStyle: { color: `color-mix(in srgb, ${brandPrimary} 30%, transparent)`, opacity: 0.6 } },
        content: { className: "p-5 space-y-3 flex flex-col flex-1 justify-between" },
        header: { className: "flex flex-col items-start gap-1.5 min-w-0", priceFirst: true },
        title: { className: "font-bold text-sm leading-tight min-w-0 line-clamp-2", style: { color: brandText, fontFamily: headingFont } },
        description: { className: "text-xs leading-relaxed flex-1", style: { color: `color-mix(in srgb, ${brandText} 60%, transparent)` } },
        price: { className: "self-start text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0", style: { background: `color-mix(in srgb, ${brandPrimary} 12%, transparent)`, color: brandPrimary } },
        button: { className: "mt-auto w-full flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs font-bold cursor-pointer transition-all duration-200 hover:brightness-110 hover:shadow-md", style: { background: brandPrimary, color: "var(--dt-cta-text, #fff)", border: "none" } },
      }
    : {
        className: "group transition-all duration-300 flex flex-col h-full justify-between",
        style: { background: brandBg, border: `1px solid color-mix(in srgb, ${brandPrimary} 14%, transparent)`, borderRadius: "16px", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
        image: { className: "w-full aspect-[4/3] object-cover transition-transform duration-500 group-hover:scale-105 sm:aspect-[3/4]" },
        placeholder: { className: "w-full aspect-[4/3] flex flex-col items-center justify-center p-4 text-center transition-transform duration-500 group-hover:scale-105 sm:aspect-[3/4]", style: { background: `color-mix(in srgb, ${brandPrimary} 8%, transparent)` }, iconClassName: "w-12 h-12", iconStyle: { color: `color-mix(in srgb, ${brandPrimary} 30%, transparent)`, opacity: 0.6 } },
        content: { className: "p-4 flex flex-col flex-1 justify-between min-w-0" },
        header: { className: "flex flex-col gap-1.5 mb-2 min-w-0" },
        title: { className: "font-bold text-sm leading-tight line-clamp-2 min-h-[2.5rem]", style: { color: brandText, fontFamily: headingFont } },
        description: { className: "text-xs leading-relaxed line-clamp-2", style: { color: `color-mix(in srgb, ${brandText} 60%, transparent)` } },
        price: { className: "self-start text-xs font-bold px-2.5 py-1 rounded-md whitespace-nowrap", style: { background: `color-mix(in srgb, ${brandPrimary} 12%, transparent)`, color: brandPrimary } },
        badge: useLargeBadge
          ? { className: "inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wide px-3 py-1.5 rounded-full whitespace-nowrap shadow-lg", style: { background: brandPrimary, color: "var(--dt-cta-text, #fff)" } }
          : { className: "inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap", style: { background: brandPrimary, color: "var(--dt-cta-text, #fff)" } },
        button: { className: "mt-auto w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer transition-all duration-200 hover:brightness-110 hover:shadow-md", style: { background: brandPrimary, color: "var(--dt-cta-text, #fff)", border: "none" } },
      };

  const eyebrowDefault = kindS.eyebrow;
  const searchPlaceholder = isMenu ? s.searchMenuShort : s.searchProductsShort;
  const emptyLabel = isMenu ? s.emptyMenuLabel : s.emptyProductLabel;
  const Icon = isMenu ? Utensils : ImageIcon;

  return (
    <section id={section} style={{ padding: `var(--dt-spacing) 1.5rem`, background: `color-mix(in srgb, ${brandPrimary} 4%, ${brandBg})`, borderTop: `1px solid color-mix(in srgb, ${brandPrimary} 12%, transparent)` }}>
      <div style={{ maxWidth: "72rem", margin: "0 auto" }}>
        <SectionHeader
          section={section}
          eyebrow={data.eyebrow ?? eyebrowDefault}
          title={data.title}
          wrapperStyle={{ textAlign: "center", marginBottom: "2.5rem" }}
          eyebrowStyle={pillEyebrowStyle(brandPrimary)}
          titleStyle={headerTitleStyle(headingFont, headingWeight, brandText)}
          divider
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />

        {/* Realtime Search & Category Filter */}
        <CatalogMenuFilterBar
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder={searchPlaceholder}
        />

        {filteredCategories.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem 1rem", opacity: 0.75 }}>
            <p style={{ fontWeight: 600, fontSize: "1rem", color: brandText }}>
              {s.noMatch(emptyLabel, searchQuery)}
            </p>
          </div>
        ) : (
          filteredCategories.map((cat, renderedIdx) => (
            <div key={renderedIdx} style={{ marginBottom: "3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "1.5rem" }}>
                <span style={{ flex: 1, height: 1, background: `color-mix(in srgb, ${brandPrimary} 18%, transparent)` }} />
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: brandPrimary, flexShrink: 0 }} />
                <InlineText
                  section={section}
                  fieldKey={"categories." + cat.originalCatIdx + ".name"}
                  value={cat.name ?? ""}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  as="h3"
                  style={{ fontFamily: headingFont, fontWeight: 700, color: brandPrimary, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }}
                />
                {isEditorMode && onDeleteCategory && (
                  <InlineDeleteButton
                    compact
                    onDelete={withActions(() => onDeleteCategory(cat.originalCatIdx), listActions(productCategories(data), cat.originalCatIdx, (next) => onUpdateField?.(section, "categories", next)))}
                    title={s.deleteCategory}
                  />
                )}

                <span style={{ width: 6, height: 6, borderRadius: "50%", background: brandPrimary, flexShrink: 0 }} />
                <span style={{ flex: 1, height: 1, background: `color-mix(in srgb, ${brandPrimary} 18%, transparent)` }} />
              </div>
              {(() => {
                const { ids, onMove, onDuplicate, onDelete } = useRepeaterItemActions(
                  section,
                  `categories.${cat.originalCatIdx}.items`,
                  cat.items ?? [],
                  onUpdateField,
                );
                return (
              <InlineItemList ids={ids} onReorder={onMove} disabled={!isEditorMode}>
              <div
                className={isWideCardStyle(design_token?.layout?.card_style) ? "grid grid-cols-1 gap-5 lg:grid-cols-2" : isMenu ? undefined : "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"}
                style={isMenu && !isWideCardStyle(design_token?.layout?.card_style) ? { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.25rem" } : undefined}
              >
                {cat.filteredItems.map(({ item, originalCatIdx, originalItemIdx }) => {
                  const itemId = ids[originalItemIdx] ?? (item.id || `${section}-classic-${originalCatIdx}-${originalItemIdx}`);
                  return (
                  <InlineSortableItem
                    key={itemId}
                    id={itemId}
                    index={originalItemIdx}
                    total={(cat.items ?? []).length}
                    isEditorMode={isEditorMode}
                    onMove={onMove}
                    onDuplicate={onDuplicate}
                    onDelete={onDelete}
                  >
                  <MenuCatalogCard
                    item={{
                      id: item.id || `${section}-classic-${originalCatIdx}-${originalItemIdx}`,
                      name: item.name,
                      price: item.price,
                      priceAmount: item.price_amount,
                      priceDisplay: item.price_display,
                      promoPriceAmount: item.promo_price_amount,
                      promoPriceDisplay: item.promo_price_display,
                      discountLabel: item.discount_label,
                      description: item.description,
                      category: cat.name,
                      image_url: item.image_url,
                      image_urls: item.image_urls,
                      is_available: item.is_available,
                      variant_groups: item.variant_groups,
                      badge: item.badge,
                      ...(isMenu
                        ? { tags: item.tags, delivery_platforms: item.delivery_platforms }
                        : { features: item.features, maxFeatures: 2, capacity: item.capacity }),
                    }}
                    icon={Icon}
                    layout={design_token?.layout?.card_style ?? "grid"}
                    styles={cardStyles}
                    editSection={section}
                    pathBase={"categories." + originalCatIdx + ".items." + originalItemIdx}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                  />
                  </InlineSortableItem>
                  );
                })}
                {isEditorMode && onAddItem && (
                  <InlineAddTile
                    label={isMenu ? s.addMenu : s.addItem}
                    variant="card"
                    className="rounded-2xl"
                    onClick={() => onAddItem(cat.originalCatIdx)}
                  />
                )}
              </div>
              </InlineItemList>
                );
              })()}
            </div>
          ))
        )}
        {isEditorMode && onAddCategory && (isMenu ? (
          <CategoryAddButton onAdd={onAddCategory} language={language} collapseSheetForInlineEdit={collapseSheetForInlineEdit} />
        ) : (
          <div style={{ display: "flex", justifyContent: "center", marginTop: "0.5rem" }}>
            <CategoryAddButton onAdd={onAddCategory} language={language} collapseSheetForInlineEdit={collapseSheetForInlineEdit} />
          </div>
        ))}
      </div>
    </section>
  );
}
