"use client";
import React from "react";
import { useEditorChromeEnabled } from "./editor-chrome-context";
import { ItemToolbar, listActions } from "./item-toolbar";
import { ADD_PILL_CLASS } from "./inline-add";

/**
 * Toolbar item untuk daftar tanpa drag & drop (statistik, paket harga, tim, mitra, dst).
 * Induknya harus punya kelas `group/item relative`.
 */
export function ItemControls<T>({
  section,
  listKey,
  items,
  index,
  onUpdateField,
  allowEmpty = false,
}: {
  section: string;
  listKey: string;
  items: T[];
  index: number;
  onUpdateField?: (section: string, key: string, value: unknown) => void;
  language?: "id" | "en";
  /** Boleh menghapus item terakhir (section tetap tampil dan punya tombol tambah). */
  allowEmpty?: boolean;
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
        allowEmpty || items.length > 1
          ? () => onUpdateField(section, listKey, items.filter((_, i) => i !== index))
          : undefined
      }
    />
  );
}

type SkillGroupLike = { name: string; items: { label: string; _example_label?: string }[] };
type UpdateField = (section: string, key: string, value: unknown) => void;

/** Toolbar untuk satu keahlian di dalam grup. Induknya harus `relative`. */
export function ChipControls({ groups, groupIndex, index, onUpdateField }: {
  groups: SkillGroupLike[];
  groupIndex: number;
  index: number;
  onUpdateField?: UpdateField;
}) {
  const chromeEnabled = useEditorChromeEnabled();
  if (!chromeEnabled || !onUpdateField) return null;
  const items = groups[groupIndex].items ?? [];
  const commit = (next: SkillGroupLike["items"]) =>
    onUpdateField("skills", "groups", groups.map((g, i) => (i === groupIndex ? { ...g, items: next } : g)));
  return (
    <ItemToolbar
      // Kecil dan di sudut kanan agar tidak menutupi teks keahlian.
      className="absolute -top-3 -right-3 z-20 scale-75"
      actions={listActions(items, index, commit)}
      onDelete={() => commit(items.filter((_, i) => i !== index))}
    />
  );
}

/** Keahlian baru ditandai contoh (`_example_label`): tidak tayang sebelum diganti. */
export const newSkill = (isEN: boolean) => {
  const label = isEN ? "New skill" : "Keahlian baru";
  return { label, _example_label: label };
};

export function AddSkillButton({ groups, groupIndex, language, onUpdateField }: {
  groups: SkillGroupLike[];
  groupIndex: number;
  language?: "id" | "en";
  onUpdateField?: UpdateField;
}) {
  const chromeEnabled = useEditorChromeEnabled();
  if (!chromeEnabled || !onUpdateField) return null;
  const isEN = language === "en";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onUpdateField("skills", "groups", groups.map((g, i) => (i === groupIndex ? { ...g, items: [...(g.items ?? []), newSkill(isEN)] } : g)));
      }}
      className={`${ADD_PILL_CLASS} self-start`}
    >
      + {isEN ? "Add skill" : "Tambah keahlian"}
    </button>
  );
}
