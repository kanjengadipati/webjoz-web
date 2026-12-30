"use client";
import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Utensils, Image as ImageIcon } from "lucide-react";
import { EditableControlButton } from "../../inline-edit";
import { MenuCatalogCard, InlineText, type MenuCatalogCardStyles } from "../../templates/shared";
import { InlineAddTile, InlineDeleteButton, CategoryAddButton } from "../inline-add";
import { SectionHeader } from "../section-header";
import { productCategories, type ProductVariantProps } from "./types";
import { productKindStrings, productStrings } from "./product-strings";
import { categoryItemActions, listActions, withActions } from "../item-toolbar";

export default function ProductHorizontalSwipeCarousel({
  section, kind, data, design_token, onUpdateField, isEditorMode, isSelected, collapseSheetForInlineEdit, onEditingStateChange,
  onAddItem, onDeleteItem, onAddCategory, onDeleteCategory, language = "id",
}: ProductVariantProps) {
  const s = productStrings(language);
  const kindS = productKindStrings(language, kind);
  const isMenu = kind === "menu";
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  if (!data) return null;
  const categories = productCategories(data);
  const safeActiveIdx = categories.length ? Math.min(activeCategoryIdx, categories.length - 1) : 0;
  const activeCategory = categories[safeActiveIdx];

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, clientWidth } = scrollContainerRef.current;
      const index = Math.round(scrollLeft / (clientWidth * 0.8));
      setActiveSlide(index);
    }
  };

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const { scrollLeft, clientWidth } = scrollContainerRef.current;
      const scrollAmount = clientWidth * 0.75;
      scrollContainerRef.current.scrollTo({
        left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const brandBg = "var(--dt-bg)";
  const brandPrimary = "var(--dt-primary)";
  const brandText = "var(--dt-text)";
  const headingFont = "var(--dt-heading-font)";
  const headingWeight = "var(--dt-heading-weight)";
  const dtRadius = "var(--dt-radius)";

  const cardStyles: MenuCatalogCardStyles = {
    className: "h-full flex flex-col justify-between transition-all duration-300 group-hover:shadow-lg",
    style: {
      background: brandBg,
      border: `1px solid color-mix(in srgb, ${brandPrimary} 12%, transparent)`,
      borderRadius: dtRadius,
      overflow: "hidden",
      cursor: "pointer",
    },
    image: { className: "w-full aspect-[4/3] object-cover" },
    placeholder: { className: "w-full aspect-[4/3] flex items-center justify-center", style: { background: `color-mix(in srgb, ${brandPrimary} 8%, transparent)` }, iconClassName: "w-10 h-10", iconStyle: { color: `color-mix(in srgb, ${brandPrimary} 35%, transparent)` } },
    content: { className: "flex flex-col flex-1 justify-between gap-2 p-4" },
    title: { className: "font-semibold text-base leading-tight", style: { color: brandText, fontFamily: headingFont } },
    description: { className: "text-sm leading-relaxed line-clamp-2", style: { color: `color-mix(in srgb, ${brandText} 70%, transparent)` } },
    price: { className: "text-sm font-bold px-2.5 py-1 rounded-full self-start", style: { background: `color-mix(in srgb, ${brandPrimary} 12%, transparent)`, color: brandPrimary } },
    button: { className: "mt-auto w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 px-4 rounded-lg transition-all hover:brightness-110", style: { background: brandPrimary, color: brandBg, border: "none" } },
  };

  const eyebrowDefault = kindS.eyebrow;
  const Icon = isMenu ? Utensils : ImageIcon;

  return (
    <section
      id={section}
      className="py-16 px-4 md:px-8 max-w-7xl mx-auto overflow-hidden"
      style={{
        backgroundColor: brandBg,
        color: brandText,
        fontFamily: "var(--dt-body-font, sans-serif)",
        paddingTop: "var(--dt-spacing)",
        paddingBottom: "var(--dt-spacing)",
      }}
    >
      {/* Header */}
      <div className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <SectionHeader
          section={section}
          eyebrow={(data.eyebrow || isEditorMode) ? (data.eyebrow ?? eyebrowDefault) : undefined}
          title={data.title}
          subtitle={(data.subtitle || isEditorMode) ? (data.subtitle ?? "") : undefined}
          wrapperClassName="max-w-xl"
          eyebrowClassName="text-xs uppercase tracking-widest font-semibold block mb-2"
          eyebrowStyle={{ color: brandPrimary, fontFamily: headingFont }}
          titleClassName="text-3xl md:text-4xl font-normal tracking-tight mb-3"
          titleStyle={{
            color: brandText,
            fontFamily: headingFont,
            fontWeight: headingWeight as React.CSSProperties["fontWeight"],
          }}
          subtitleClassName="text-base font-light leading-relaxed"
          subtitleStyle={{ color: "var(--dt-text-muted)" }}
          onUpdateField={onUpdateField}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />

        {/* Desktop & Mobile Slide Controls in Header */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => scroll("left")}
            className="w-10 h-10 border flex items-center justify-center transition-all duration-200 hover:brightness-95 cursor-pointer shadow-xs"
            style={{ borderColor: "var(--dt-border)", backgroundColor: "var(--dt-surface)", borderRadius: dtRadius }}
            aria-label={s.scrollLeft}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-10 h-10 border flex items-center justify-center transition-all duration-200 hover:brightness-95 cursor-pointer shadow-xs"
            style={{ borderColor: "var(--dt-border)", backgroundColor: "var(--dt-surface)", borderRadius: dtRadius }}
            aria-label={s.scrollRight}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex border-b mb-10 overflow-x-auto scrollbar-none" style={{ borderColor: "var(--dt-border)" }}>
        {categories.map((category, idx) => {
          const isActive = idx === safeActiveIdx;
          return (
            <span key={idx} className="relative inline-block">
              <EditableControlButton
                editable={Boolean(isEditorMode)}
                language={language}
                onClick={() => {
                  setActiveCategoryIdx(idx);
                  if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollLeft = 0;
                  }
                }}
                className="py-4 px-6 text-sm font-medium uppercase tracking-wider relative whitespace-nowrap transition-colors duration-200 cursor-pointer"
                style={{ color: isActive ? brandText : "var(--dt-text-muted)", fontFamily: headingFont }}
              >
                <InlineText pencilAs="span"
                  section={section}
                  fieldKey={"categories." + idx + ".name"}
                  value={category.name ?? ""}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  as="span"
                  style={{ color: isActive ? brandText : "var(--dt-text-muted)", fontFamily: headingFont }}
                />
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5" style={{ backgroundColor: brandPrimary }} />
                )}
              </EditableControlButton>
              {isEditorMode && onDeleteCategory && (
                <InlineDeleteButton
                  compact
                  className="absolute -top-1.5 -right-1.5 z-40"
                  onDelete={withActions(() => onDeleteCategory(idx), listActions(productCategories(data), idx, (next) => onUpdateField?.(section, "categories", next)))}
                  title={s.deleteCategory}
                />
              )}
            </span>
          );
        })}
        {isEditorMode && onAddCategory && (
          <CategoryAddButton
            onAdd={onAddCategory}
            language={language}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          />
        )}
      </div>

      {/* Carousel Snap Row Container */}
      {activeCategory && (
        <div className="relative group/carousel">
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex overflow-x-auto snap-x snap-mandatory gap-6 pb-6 scrollbar-thin scroll-smooth"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {activeCategory.items?.map((item, index) => {
              const cardKey = item.id || `${section}-hsc-${safeActiveIdx}-${index}`;
              return (
                <div
                  key={cardKey}
                  className="w-[82%] max-w-[360px] sm:w-auto sm:max-w-none sm:min-w-[320px] md:min-w-[360px] snap-start flex-shrink-0 flex flex-col group relative h-auto"
                  style={{ borderRadius: dtRadius }}
                >
                  <MenuCatalogCard
                    layout={design_token?.layout?.card_style ?? "grid"}
                    item={{
                      id: cardKey,
                      name: item.name,
                      price: item.price,
                      priceAmount: item.price_amount,
                      priceDisplay: item.price_display,
                      promoPriceAmount: item.promo_price_amount,
                      promoPriceDisplay: item.promo_price_display,
                      discountLabel: item.discount_label,
                      description: item.description,
                      category: activeCategory.name,
                      image_url: item.image_url,
                      image_urls: item.image_urls,
                      image_credit: item.image_credit,
                      is_available: item.is_available,
                      variant_groups: item.variant_groups,
                      badge: item.badge,
                      ...(isMenu
                        ? { tags: item.tags, delivery_platforms: item.delivery_platforms }
                        : { features: item.features, maxFeatures: 2, capacity: item.capacity }),
                    }}
                    icon={Icon}
                    styles={cardStyles}
                    editSection={section}
                    pathBase={"categories." + safeActiveIdx + ".items." + index}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    onDelete={isEditorMode && onDeleteItem ? withActions(() => onDeleteItem(safeActiveIdx, index), categoryItemActions(productCategories(data), safeActiveIdx, index, (next) => onUpdateField?.(section, "categories", next))) : undefined}
                  />
                </div>
              );
            })}
            {isEditorMode && onAddItem && (
              <InlineAddTile
                label={isMenu ? s.addMenuItem : s.addProduct}
                variant="card"
                className="w-[82%] max-w-[360px] sm:w-auto sm:max-w-none sm:min-w-[320px] md:min-w-[360px] snap-start h-full min-h-[320px] flex-shrink-0"
                style={{ borderRadius: dtRadius }}
                onClick={() => onAddItem(safeActiveIdx)}
              />
            )}
          </div>

          {/* Dots Indicator (Desktop & Mobile) */}
          {activeCategory.items && activeCategory.items.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-6">
              {activeCategory.items.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (scrollContainerRef.current) {
                      const itemWidth = scrollContainerRef.current.clientWidth * 0.75;
                      scrollContainerRef.current.scrollTo({ left: idx * itemWidth, behavior: "smooth" });
                    }
                  }}
                  className="transition-all duration-300 rounded-full cursor-pointer border-none p-0"
                  style={{
                    width: idx === activeSlide ? "22px" : "7px",
                    height: "7px",
                    backgroundColor: idx === activeSlide ? brandPrimary : `color-mix(in srgb, ${brandText} 25%, transparent)`,
                  }}
                  aria-label={s.slideLabel(idx + 1)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
