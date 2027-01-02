"use client";
import React, { useState } from "react";
import { Utensils, Image as ImageIcon } from "lucide-react";
import { MenuCatalogCard, isWideCardStyle, InlineText, CatalogMenuFilterBar } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton, CategoryAddButton } from "../inline-add";
import { useCatalogFilter } from "../use-catalog-filter";
import { SectionHeader, pillEyebrowStyle, headerTitleStyle, headerDividerStyle } from "../section-header";
import { useProductKind } from "../product/kind-config";
import type { TemplateProps, DesignToken } from "../../templates/types";
import { catalogStrings } from "./catalog-strings";
import { categoryItemActions, listActions, withActions } from "../item-toolbar";

interface CatalogVariantProps {
  catalog: TemplateProps["content"]["catalog"];
  design_token?: DesignToken | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onAddItem?: (catIdx: number) => void;
  onDeleteItem?: (catIdx: number, itemIdx: number) => void;
  onAddCategory?: () => void;
  onDeleteCategory?: (catIdx: number) => void;
  language?: "id" | "en";
}

/**
 * Grid Dense — tighter grid, smaller cards, fits more items per row.
 * Best for catalogs with 20+ items. Cards use minmax(180px, 1fr).
 * Fully optimized for both Retail Catalog and F&B Menu modes.
 */
export default function CatalogGridDense({
  catalog,
  design_token,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  onAddItem,
  onDeleteItem,
  onAddCategory,
  onDeleteCategory,
  language = "id",
}: CatalogVariantProps) {
  const L = catalogStrings(language);
  const kind = useProductKind();
  const isMenu = kind === "menu";
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const categories = catalog?.categories || [];
  const filteredCategories = useCatalogFilter(categories, activeCategory, searchQuery, isEditorMode);

  if (!catalog) return null;
  const p = "var(--dt-primary)";
  const bg = "var(--dt-bg)";
  const text = "var(--dt-text)";
  const hFont = "var(--dt-heading-font)";
  const hWeight = "var(--dt-heading-weight)";
  const Icon = isMenu ? Utensils : ImageIcon;
  const eyebrowDefault = isMenu ? L.eyebrowMenu : L.eyebrowProduct;
  const searchPlaceholder = isMenu ? L.searchMenuPlaceholder : L.searchProductsPlaceholder;

  return (
    <section id="catalog" style={{ padding: "var(--dt-spacing) 1.5rem", background: `color-mix(in srgb, ${p} 4%, ${bg})`, borderTop: `1px solid color-mix(in srgb, ${p} 12%, transparent)` }}>
      <div style={{ maxWidth: "var(--wj-content-width, 76rem)", margin: "0 auto" }}>
        <SectionHeader
          section="catalog"
          eyebrow={(catalog.eyebrow || isEditorMode) ? (catalog.eyebrow ?? eyebrowDefault) : undefined}
          title={catalog.title}
          wrapperStyle={{ textAlign: "center", marginBottom: "2.5rem" }}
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
            <p style={{ fontWeight: 600, fontSize: "1rem", color: text }}>
              {L.emptySearch(searchQuery)}
            </p>
          </div>
        ) : (
          filteredCategories.map((cat, renderedIdx) => (
            <div key={renderedIdx} style={{ marginBottom: "3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "1.25rem" }}>
                <span style={{ flex: 1, height: 1, background: `color-mix(in srgb, ${p} 18%, transparent)` }} />
                <InlineText section="catalog" fieldKey={"categories." + cat.originalCatIdx + ".name"} value={cat.name ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="h3" style={{ fontFamily: hFont, fontWeight: 700, color: p, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }} />
                {isEditorMode && onDeleteCategory && (
                  <InlineDeleteButton
                    compact
                    onDelete={withActions(() => onDeleteCategory(cat.originalCatIdx), listActions((catalog?.categories ?? []), cat.originalCatIdx, (next) => onUpdateField?.("catalog", "categories", next)))}
                    title={L.deleteCategory}
                  />
                )}
                <span style={{ flex: 1, height: 1, background: `color-mix(in srgb, ${p} 18%, transparent)` }} />
              </div>
              <div className={isWideCardStyle(design_token?.layout?.card_style) ? "grid grid-cols-1 gap-3.5 lg:grid-cols-2 items-stretch" : "grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 items-stretch"}>
                {cat.filteredItems.map(({ item, originalCatIdx, originalItemIdx }) => (
                  <MenuCatalogCard
                    key={item.id || `cat-dense-${originalCatIdx}-${originalItemIdx}`}
                    item={{
                      id: item.id || `cat-dense-${originalCatIdx}-${originalItemIdx}`,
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
                      badge: item.badge,
                      is_available: item.is_available,
                      variant_groups: item.variant_groups,
                      features: item.features,
                      maxFeatures: 2,
                      capacity: item.capacity,
                      tags: item.tags,
                      delivery_platforms: item.delivery_platforms,
                    }}
                    icon={Icon}
                    layout={design_token?.layout?.card_style ?? "grid"}
                    styles={{
                      className: "group transition-all duration-300 flex flex-col h-full justify-between",
                      style: { background: bg, border: `1px solid color-mix(in srgb, ${p} 12%, transparent)`, borderRadius: "12px", overflow: "hidden" },
                      image: { className: "w-full h-32 sm:h-36 object-cover transition-transform duration-500 group-hover:scale-105" },
                      placeholder: { className: "w-full h-32 sm:h-36 flex flex-col items-center justify-center p-3 text-center", style: { background: `color-mix(in srgb, ${p} 8%, transparent)` }, iconClassName: "w-8 h-8", iconStyle: { color: `color-mix(in srgb, ${p} 30%, transparent)`, opacity: 0.6 } },
                      content: { className: "p-3 flex flex-col flex-1 justify-between min-w-0" },
                      header: { className: "flex flex-col gap-1 mb-1 min-w-0" },
                      title: { className: "font-semibold text-xs sm:text-[13px] leading-tight line-clamp-2 min-h-[2rem]", style: { color: text, fontFamily: hFont } },
                      description: { className: "text-[10px] sm:text-[11px] leading-relaxed line-clamp-2", style: { color: `color-mix(in srgb, ${text} 60%, transparent)` } },
                      price: { className: "self-start text-[11px] sm:text-xs font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap", style: { background: `color-mix(in srgb, ${p} 12%, transparent)`, color: p } },
                      badge: { className: "inline-block text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full whitespace-nowrap", style: { background: p, color: bg } },
                      button: { className: "mt-auto w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-bold cursor-pointer transition-all duration-200 hover:brightness-110", style: { background: p, color: bg, border: "none" } },
                    }}
                    editSection="catalog"
                    pathBase={"categories." + originalCatIdx + ".items." + originalItemIdx}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    onDelete={isEditorMode && onDeleteItem ? withActions(() => onDeleteItem(originalCatIdx, originalItemIdx), categoryItemActions((catalog?.categories ?? []), originalCatIdx, originalItemIdx, (next) => onUpdateField?.("catalog", "categories", next))) : undefined}
                  />
                ))}
                {isEditorMode && onAddItem && (
                  <InlineAddTile
                    label={L.addItem}
                    variant="card"
                    className="rounded-xl"
                    onClick={() => onAddItem(cat.originalCatIdx)}
                  />
                )}
              </div>
            </div>
          ))
        )}
        {isEditorMode && onAddCategory && (
          <CategoryAddButton onAdd={onAddCategory} language={language} collapseSheetForInlineEdit={collapseSheetForInlineEdit} />
        )}
      </div>
    </section>
  );
}
