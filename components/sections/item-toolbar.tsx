"use client";
import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, GripVertical, MoreHorizontal, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

const STRINGS = {
  id: {
    itemActions: "Atur item",
    drag: "Seret untuk mengurutkan",
    moveUp: "Geser ke atas",
    moveDown: "Geser ke bawah",
    moveLeft: "Geser ke kiri",
    moveRight: "Geser ke kanan",
    duplicate: "Duplikat",
    remove: "Hapus",
  },
  en: {
    itemActions: "Item actions",
    drag: "Drag to reorder",
    moveUp: "Move up",
    moveDown: "Move down",
    moveLeft: "Move left",
    moveRight: "Move right",
    duplicate: "Duplicate",
    remove: "Remove",
  },
} as const;

/** Aksi list untuk satu item. Ditempelkan ke handler hapus lewat `withActions`. */
export type ItemActions = {
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
  onDuplicate?: () => void;
};
export type DeleteHandler = (() => void) & Partial<ItemActions>;

export function withActions(onDelete: () => void, actions: ItemActions): DeleteHandler {
  return Object.assign(onDelete, actions);
}

/** Salinan item dengan id baru, termasuk item di dalam kategori. */
export function cloneWithNewIds<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => cloneWithNewIds(v)) as unknown as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [
      k,
      k === "id" && typeof v === "string" ? crypto.randomUUID().replace(/-/g, "").slice(0, 10) : cloneWithNewIds(v),
    ]),
  ) as T;
}

export function listActions<T>(list: T[], index: number, commit: (next: T[]) => void): ItemActions {
  return {
    index,
    total: list.length,
    onMove: (from, to) => {
      if (to < 0 || to >= list.length) return;
      const next = [...list];
      [next[from], next[to]] = [next[to], next[from]];
      commit(next);
    },
    onDuplicate: () => commit([...list.slice(0, index + 1), cloneWithNewIds(list[index]), ...list.slice(index + 1)]),
  };
}

/** Aksi untuk item di dalam kategori (menu / katalog). */
export function categoryItemActions<C>(categories: C[], catIdx: number, itemIdx: number, commit: (next: C[]) => void): ItemActions {
  const items = ((categories[catIdx] as { items?: unknown[] })?.items ?? []) as unknown[];
  return listActions(items, itemIdx, (next) =>
    commit(categories.map((cat, i) => (i === catIdx ? { ...cat, items: next } : cat))),
  );
}

const COARSE = "(pointer: coarse)";
const subscribeCoarse = (cb: () => void) => {
  const mq = window.matchMedia(COARSE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Satu-satunya toolbar item di canvas editor: geser, duplikat, hapus.
 * Di item kecil dan di layar sentuh diringkas menjadi satu tombol "⋯".
 * Kalau hanya ada hapus, yang tampil langsung tombol hapusnya.
 */
export function ItemToolbar({
  onDelete,
  actions,
  dragHandleProps,
  deleteTitle,
  className = "",
  groupName = "default",
  style,
}: {
  onDelete?: () => void;
  actions?: Partial<ItemActions>;
  dragHandleProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  deleteTitle?: string;
  className?: string;
  groupName?: "default" | "item";
  style?: React.CSSProperties;
}) {
  const { locale } = useI18n();
  const L = STRINGS[locale === "en" ? "en" : "id"];
  const rootRef = useRef<HTMLSpanElement>(null);
  const coarse = useSyncExternalStore(subscribeCoarse, () => window.matchMedia(COARSE).matches, () => false);
  const [small, setSmall] = useState(false);
  const [vertical, setVertical] = useState(false);
  const [open, setOpen] = useState(false);

  // Ukur item tempat toolbar menempel: kecil -> ringkas; tersusun ke bawah -> panah atas/bawah.
  useLayoutEffect(() => {
    const host = rootRef.current?.parentElement;
    if (!host) return;
    const measure = () => {
      setSmall(host.offsetWidth < 240 || host.offsetHeight < 96);
      const sib = (host.previousElementSibling ?? host.nextElementSibling) as HTMLElement | null;
      setVertical(!!sib && Math.abs(sib.offsetLeft - host.offsetLeft) < host.offsetWidth / 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  });

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [open]);

  const { index = 0, total = 0, onMove, onDuplicate } = actions ?? {};
  const hasMore = Boolean(onMove || onDuplicate || dragHandleProps);
  const collapsed = hasMore && (coarse || small) && !open;
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const button = (label: string, onClick: () => void, icon: React.ReactNode, extra = "", disabled = false) => (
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
      className={`p-1.5 pointer-coarse:p-2 rounded-full cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${extra || "hover:bg-white/20"}`}
    >
      {icon}
    </button>
  );
  const act = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const reveal =
    groupName === "item"
      ? "group-hover/item:opacity-100 group-hover/item:pointer-events-auto"
      : "group-hover:opacity-100 group-hover:pointer-events-auto";

  return (
    <span
      ref={rootRef}
      data-item-toolbar
      style={style}
      onClick={stop}
      onPointerDown={stop}
      onTouchStart={stop}
      className={`inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-slate-950/90 p-0.5 text-white shadow-md transition-opacity [:hover>&]:opacity-100 [:hover>&]:pointer-events-auto has-[:focus-visible]:opacity-100 has-[:focus-visible]:pointer-events-auto pointer-coarse:opacity-90 pointer-coarse:pointer-events-auto ${
        open ? "opacity-100 pointer-events-auto" : `opacity-0 pointer-events-none ${reveal}`
      } ${className}`}
    >
      {collapsed ? (
        button(L.itemActions, () => setOpen(true), <MoreHorizontal className="w-3.5 h-3.5" />)
      ) : (
        <>
          {dragHandleProps && !coarse && (
            <button
              type="button"
              {...dragHandleProps}
              aria-label={L.drag}
              title={L.drag}
              className="p-1.5 rounded-full hover:bg-white/20 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
          )}
          {onMove && (
            <>
              {button(
                vertical ? L.moveUp : L.moveLeft,
                act(() => onMove(index, index - 1)),
                vertical ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />,
                "",
                index <= 0,
              )}
              {button(
                vertical ? L.moveDown : L.moveRight,
                act(() => onMove(index, index + 1)),
                vertical ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />,
                "",
                index >= total - 1,
              )}
            </>
          )}
          {onDuplicate && button(L.duplicate, act(onDuplicate), <Copy className="w-3.5 h-3.5" />)}
          {onDelete &&
            button(
              deleteTitle || L.remove,
              act(onDelete),
              <Trash2 className="w-3.5 h-3.5" />,
              "hover:bg-red-500",
            )}
        </>
      )}
    </span>
  );
}
