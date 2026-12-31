"use client";
import React from "react";
import { WorksCard, WorksAddTile } from "./shared";
import type { WorksRackProps } from "./shared";
import { InlineItemList, InlineSortableItem } from "@/components/inline-edit";
import { useContext } from "react";
import { DuplicateItemContext } from "../item-toolbar";

export default function WorksGrid({
  items,
  radius,
  isEditorMode,
  isSelected,
  isEN,
  onUpdateItem,
  onReplaceImage,
  onRemoveItem,
  onMoveItem,
  onAddItem,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: WorksRackProps) {
  const duplicate = useContext(DuplicateItemContext);
  const ids = items.map((_, i) => `works-grid-${i}`);
  const handleMove = (from: number, to: number) => {
    if (!onMoveItem || to < 0 || to >= items.length || from === to) return;
    onMoveItem(from, (to > from ? 1 : -1) as -1 | 1);
  };

  return (
    <InlineItemList ids={ids} onReorder={handleMove} disabled={!isEditorMode}>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {items.map((item, idx) => (
        <InlineSortableItem
          key={ids[idx]}
          id={ids[idx]}
          index={idx}
          total={items.length}
          isEditorMode={isEditorMode}
          onMove={handleMove}
          onDuplicate={duplicate}
          onDelete={onRemoveItem ? () => onRemoveItem(idx) : undefined}
        >
        <WorksCard
          item={item}
          idx={idx}
          total={items.length}
          radius={radius}
          isEditorMode={isEditorMode}
          isSelected={isSelected}
          isEN={isEN}
          onUpdateItem={onUpdateItem}
          onReplaceImage={onReplaceImage}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          onEditingStateChange={onEditingStateChange}
        />
        </InlineSortableItem>
      ))}
      {isEditorMode && onAddItem && items.length > 0 && (
        <WorksAddTile
          onAdd={onAddItem}
          collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          isEN={isEN}
          style={{ borderRadius: radius, aspectRatio: "4 / 3" }}
        />
      )}
    </div>
    </InlineItemList>
  );
}