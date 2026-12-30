"use client";
import React from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useEditorChromeEnabled } from "./editor-chrome-context";

/**
 * Tombol geser dan hapus untuk item di canvas editor (statistik, paket harga).
 * Induknya harus punya kelas `group/item relative` dan tabIndex={-1} saat mode edit,
 * supaya di layar sentuh tombol muncul setelah item di-tap.
 * Hapus tidak meminta konfirmasi: editor menampilkan toast "Urungkan".
 */
export function ItemControls<T>({
  section,
  listKey,
  items,
  index,
  onUpdateField,
  language,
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
  const isEN = language === "en";

  const move = (to: number) => {
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    onUpdateField(section, listKey, next);
  };

  const button = (label: string, onClick: () => void, disabled: boolean, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="p-1 pointer-coarse:p-2 rounded-full hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
    >
      {icon}
    </button>
  );

  return (
    <span className="absolute top-1.5 right-1.5 z-20 inline-flex items-center gap-0.5 rounded-full bg-slate-950/90 p-0.5 text-white shadow-md opacity-0 pointer-events-none transition-opacity group-hover/item:opacity-100 group-hover/item:pointer-events-auto group-focus-within/item:opacity-100 group-focus-within/item:pointer-events-auto">
      {button(isEN ? "Move earlier" : "Geser ke depan", () => move(index - 1), index === 0, <ChevronLeft className="w-3.5 h-3.5" />)}
      {button(isEN ? "Move later" : "Geser ke belakang", () => move(index + 1), index === items.length - 1, <ChevronRight className="w-3.5 h-3.5" />)}
      {button(
        isEN ? "Remove item" : "Hapus item",
        () => onUpdateField(section, listKey, items.filter((_, i) => i !== index)),
        // section hilang dari canvas kalau list kosong, jadi item terakhir dipertahankan
        items.length <= 1,
        <Trash2 className="w-3.5 h-3.5" />,
      )}
    </span>
  );
}
