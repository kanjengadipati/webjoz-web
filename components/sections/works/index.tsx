"use client";

import React, { useCallback } from "react";
import dynamic from "next/dynamic";
import type { WorksItem, WorksLayout } from "@/components/templates/types";
import { WorksSectionHeader, WorksAddTile, getRadius } from "./shared";
import { ExampleBadgeWrap } from "../example-badge";
import PreviewExampleLabel from "../preview-example-label";
import { useShowEditorOnly } from "../editor-chrome-context";
import type { WorksVariantProps } from "./shared";
import { DuplicateItemContext, cloneWithNewIds } from "../item-toolbar";

const WorksGrid = dynamic(() => import("./grid"));
const WorksMasonry = dynamic(() => import("./masonry"));
const WorksFeaturedGrid = dynamic(() => import("./featured-grid"));
const WorksShowcaseFeatured = dynamic(() => import("./showcase-featured"));
const WorksBento = dynamic(() => import("./bento"));
const WorksEditorial = dynamic(() => import("./editorial"));
const WorksCarousel = dynamic(() => import("./carousel"));
const WorksFullWidth = dynamic(() => import("./full-width"));

export default function WorksSection({
  works,
  design_token,
  sectionStyle,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language,
}: WorksVariantProps) {
  const showEditorOnly = useShowEditorOnly(isEditorMode);
  const dt = design_token;
  const radius = getRadius(dt);

  const variant =
    (dt?.layout?.section_variants?.works as WorksLayout | undefined) ||
    (works.layout as WorksLayout | undefined) ||
    "grid";

  const onUpdateItems = useCallback(
    (items: WorksItem[]) => {
      onUpdateField?.("works", "items", items);
    },
    [onUpdateField]
  );

  const onUpdateItem = useCallback(
    (idx: number, key: string, val: unknown) => {
      const items = [...(works.items || [])];
      if (!items[idx]) return;
      items[idx] = { ...items[idx], [key]: val };
      onUpdateItems(items);
    },
    [works.items, onUpdateItems]
  );

  const onReplaceImage = useCallback(
    (idx: number, url: string) => {
      const items = [...(works.items || [])];
      if (!items[idx]) return;
      items[idx] = { ...items[idx], image_url: url };
      onUpdateItems(items);
    },
    [works.items, onUpdateItems]
  );

  const onRemoveItem = useCallback(
    (idx: number) => {
      const items = [...(works.items || [])];
      items.splice(idx, 1);
      onUpdateItems(items);
    },
    [works.items, onUpdateItems]
  );

  const onMoveItem = useCallback(
    (idx: number, dir: -1 | 1) => {
      const items = [...(works.items || [])];
      const j = idx + dir;
      if (j < 0 || j >= items.length) return;
      [items[idx], items[j]] = [items[j], items[idx]];
      onUpdateItems(items);
    },
    [works.items, onUpdateItems]
  );

  const onDuplicateItem = useCallback(
    (idx: number) => {
      const items = works.items || [];
      if (!items[idx]) return;
      onUpdateItems([...items.slice(0, idx + 1), cloneWithNewIds(items[idx]), ...items.slice(idx + 1)]);
    },
    [works.items, onUpdateItems]
  );

  const onAddItem = useCallback(
    (url: string) => {
      const items = works.items || [];
      const itemNumber = items.length + 1;
      onUpdateItems([...items, { title: `Proyek ${itemNumber}`, image_url: url }]);
    },
    [works.items, onUpdateItems]
  );

  if ((!works.items || works.items.length === 0) && !showEditorOnly) {
    return null;
  }
  // Kerangka portofolio (placeholder sistem) tidak pernah tampil di publik.
  const isExample = works._is_example === true;
  if (isExample && !showEditorOnly) return null;

  const isEmpty = !works.items || works.items.length === 0;

  const rackProps = {
    items: works.items || [],
    radius,
    isEditorMode,
    isSelected,
    isEN: language === "en",
    onUpdateItem,
    onReplaceImage,
    onRemoveItem,
    onMoveItem,
    onAddItem,
    collapseSheetForInlineEdit,
    onEditingStateChange,
  };

  return (
    <PreviewExampleLabel content={works} language={language}>
    <ExampleBadgeWrap show={isExample} language={language}>
    <DuplicateItemContext.Provider value={onDuplicateItem}>
    <section
      id="works"
      className="py-16 md:py-24 px-4 md:px-8"
      style={{
        ...sectionStyle,
        backgroundColor: "var(--dt-bg)",
        color: "var(--dt-text)",
      }}
    >
      <div className="max-w-[76rem] mx-auto space-y-10 md:space-y-14">
        <WorksSectionHeader
          works={works}
          design_token={dt}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          onUpdateField={onUpdateField}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
          onAddItem={isEditorMode && isEmpty ? onAddItem : undefined}
          language={language}
        />

        {isEditorMode && isEmpty ? (
          <div className="max-w-md mx-auto">
            <WorksAddTile
              onAdd={onAddItem}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              isEN={language === "en"}
              style={{ borderRadius: radius, aspectRatio: "4 / 3" }}
            />
          </div>
        ) : variant === "masonry" ? (
          <WorksMasonry {...rackProps} />
        ) : variant === "featured-grid" ? (
          <WorksFeaturedGrid {...rackProps} />
        ) : variant === "showcase-featured" ? (
          <WorksShowcaseFeatured {...rackProps} />
        ) : variant === "bento" ? (
          <WorksBento {...rackProps} />
        ) : variant === "editorial" ? (
          <WorksEditorial {...rackProps} />
        ) : variant === "carousel" ? (
          <WorksCarousel {...rackProps} />
        ) : variant === "full-width" ? (
          <WorksFullWidth {...rackProps} />
        ) : (
          <WorksGrid {...rackProps} />
        )}
      </div>
    </section>
    </DuplicateItemContext.Provider>
    </ExampleBadgeWrap>
    </PreviewExampleLabel>
  );
}