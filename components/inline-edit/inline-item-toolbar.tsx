"use client";

import React from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ItemToolbar, cloneWithNewIds } from "@/components/sections/item-toolbar";
import { useEditCapabilities } from "@/components/sections/editor-chrome-context";

export interface InlineItemListProps {
  ids: string[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export function InlineItemList({ ids, onReorder, disabled = false, children }: InlineItemListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (disabled) {
    return <>{children}</>;
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(oldIndex, newIndex);
    }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export interface InlineSortableItemProps {
  id: string;
  index: number;
  total: number;
  isEditorMode?: boolean;
  onMove?: (fromIndex: number, toIndex: number) => void;
  onDuplicate?: (index: number) => void;
  onDelete?: (index: number) => void;
  className?: string;
  children: React.ReactNode;
}

export function InlineSortableItem({
  id,
  index,
  total,
  isEditorMode: isEditorModeProp = false,
  onMove,
  onDuplicate,
  onDelete,
  className = "",
  children,
}: InlineSortableItemProps) {
  // Reorder / duplicate / delete toolbar is structural chrome: dashboard only.
  const { structure } = useEditCapabilities();
  const isEditorMode = isEditorModeProp && structure;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: !isEditorMode,
  });

  if (!isEditorMode) {
    return <div className={className}>{children}</div>;
  }

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className={`group/item relative ${className}`}>
      {children}
      <ItemToolbar
        groupName="item"
        className="absolute top-2 right-2 z-20"
        dragHandleProps={{ ...attributes, ...listeners }}
        actions={onMove ? { index, total, onMove, onDuplicate: onDuplicate ? () => onDuplicate(index) : undefined } : undefined}
        onDelete={onDelete && total > 1 ? () => onDelete(index) : undefined}
      />
    </div>
  );
}

export { arrayMove };

export function useRepeaterItemActions<T>(
  section: string,
  fieldKey: string,
  items: T[],
  onUpdateField?: (section: string, key: string, value: any) => void,
) {
  const ids = items.map((_, i) => `${section}-${fieldKey}-${i}`);
  const onMove = (from: number, to: number) => {
    if (!onUpdateField || to < 0 || to >= items.length || from === to) return;
    onUpdateField(section, fieldKey, arrayMove(items, from, to));
  };
  const onDuplicate = (index: number) => {
    if (!onUpdateField || index < 0 || index >= items.length) return;
    const copy = cloneWithNewIds(items[index]);
    const next = [...items.slice(0, index + 1), copy, ...items.slice(index + 1)];
    onUpdateField(section, fieldKey, next);
  };
  const onDelete = (index: number) => {
    if (!onUpdateField || items.length <= 1) return;
    onUpdateField(
      section,
      fieldKey,
      items.filter((_, i) => i !== index),
    );
  };
  return { ids, onMove, onDuplicate, onDelete };
}
