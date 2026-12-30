"use client";
import React from "react";
import { useEditorChromeEnabled } from "./editor-chrome-context";
import { ItemToolbar, listActions } from "./item-toolbar";

/**
 * Toolbar item untuk statistik dan paket harga.
 * Induknya harus punya kelas `group/item relative`.
 */
export function ItemControls<T>({
  section,
  listKey,
  items,
  index,
  onUpdateField,
}: {
  section: string;
  listKey: string;
  items: T[];
  index: number;
  onUpdateField?: (section: string, key: string, value: unknown) => void;
  language?: "id" | "en";
}) {
  const chromeEnabled = useEditorChromeEnabled();
  if (!chromeEnabled || !onUpdateField) return null;
  return (
    <ItemToolbar
      groupName="item"
      className="absolute top-1.5 right-1.5 z-20"
      actions={listActions(items, index, (next) => onUpdateField(section, listKey, next))}
      // section hilang dari canvas kalau list kosong, jadi item terakhir dipertahankan
      onDelete={
        items.length > 1
          ? () => onUpdateField(section, listKey, items.filter((_, i) => i !== index))
          : undefined
      }
    />
  );
}
