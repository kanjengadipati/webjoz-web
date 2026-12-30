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
import { GripVertical, ChevronUp, ChevronDown, Copy, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useEditCapabilities } from "@/components/sections/editor-chrome-context";
import { inlineStrings } from "./inline-strings";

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
  const { locale } = useI18n();
  const s = inlineStrings(locale);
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

  const stop = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    // tabIndex: di layar sentuh, tap pada item memberi fokus sehingga toolbarnya muncul.
    <div ref={setNodeRef} style={style} tabIndex={-1} className={`group/item relative outline-none ${className}`}>
      {children}

      {/* Floating mini toolbar */}
      <div
        onClick={stop}
        onPointerDown={stop}
        className="absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-full bg-slate-900/90 text-slate-200 border border-white/15 px-1.5 py-0.5 shadow-lg backdrop-blur-md opacity-0 pointer-events-none group-hover/item:opacity-100 group-hover/item:pointer-events-auto has-[:focus-visible]:opacity-100 has-[:focus-visible]:pointer-events-auto pointer-coarse:group-focus-within/item:opacity-100 pointer-coarse:group-focus-within/item:pointer-events-auto transition-opacity"
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          title={s("dragToReorder")}
          aria-label={s("dragToReorder")}
          className="p-1 pointer-coarse:p-2 rounded-full hover:bg-white/15 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3 h-3" />
        </button>

        {onMove && (
          <>
            <button
              type="button"
              disabled={index <= 0}
              onClick={() => onMove(index, index - 1)}
              title={s("moveUp")}
              aria-label={s("moveUp")}
              className="p-1 pointer-coarse:p-2 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={index >= total - 1}
              onClick={() => onMove(index, index + 1)}
              title={s("moveDown")}
              aria-label={s("moveDown")}
              className="p-1 pointer-coarse:p-2 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </>
        )}

        {onDuplicate && (
          <button
            type="button"
            onClick={() => onDuplicate(index)}
            title={s("duplicateItem")}
            aria-label={s("duplicateItem")}
            className="p-1 pointer-coarse:p-2 rounded-full hover:bg-white/15 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
          </button>
        )}

        {onDelete && total > 1 && (
          <button
            type="button"
            onClick={() => onDelete(index)}
            title={s("deleteItem")}
            aria-label={s("deleteItem")}
            className="p-1 pointer-coarse:p-2 rounded-full hover:bg-red-500/80 hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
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
    const copy =
      typeof structuredClone === "function"
        ? structuredClone(items[index])
        : JSON.parse(JSON.stringify(items[index]));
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
