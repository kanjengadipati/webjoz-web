"use client";
import React, { createContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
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

const MOVE = {
  up: { label: "moveUp", icon: <ChevronUp className="w-3.5 h-3.5" /> },
  down: { label: "moveDown", icon: <ChevronDown className="w-3.5 h-3.5" /> },
  left: { label: "moveLeft", icon: <ChevronLeft className="w-3.5 h-3.5" /> },
  right: { label: "moveRight", icon: <ChevronRight className="w-3.5 h-3.5" /> },
} as const;

/** Aksi list untuk satu item. Ditempelkan ke handler hapus lewat `withActions`. */
export type ItemActions = {
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
  onDuplicate?: () => void;
  /** Penanda daftar, untuk mencari posisi item tetangga di canvas. */
  listId?: string;
};
export type DeleteHandler = (() => void) & Partial<ItemActions>;

/** Duplikat item untuk daftar yang variannya menerima handler per indeks (Galeri, Karya). */
export const DuplicateItemContext = createContext<((idx: number) => void) | undefined>(undefined);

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

const listIds = new WeakMap<object, string>();
let nextListId = 0;
function listIdOf(list: object): string {
  let id = listIds.get(list);
  if (!id) listIds.set(list, (id = `l${++nextListId}`));
  return id;
}

type Direction = "up" | "down" | "left" | "right";

/** Arah dari item `from` ke item `to`: satu baris -> kiri/kanan, beda baris -> atas/bawah. */
function directionTo(from: DOMRect, to: DOMRect): Direction {
  const overlap = Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top);
  if (overlap > Math.min(from.height, to.height) / 2) return to.left < from.left ? "left" : "right";
  return to.top < from.top ? "up" : "down";
}

/** Induk toolbar item ke-`index` di daftar yang sama, dicari dari leluhur terdekat. */
function neighborHost(toolbar: HTMLElement, index: number): HTMLElement | null {
  const { itemList = "", itemTotal } = toolbar.dataset;
  const selector = `[data-item-toolbar][data-item-index="${index}"][data-item-total="${itemTotal}"]`;
  for (let el = toolbar.parentElement?.parentElement; el; el = el.parentElement) {
    for (const other of el.querySelectorAll<HTMLElement>(selector)) {
      if ((other.dataset.itemList ?? "") !== itemList) continue;
      const host = other.parentElement;
      if (host && host.getClientRects().length) return host;
    }
    if (el.tagName === "SECTION") break;
  }
  return null;
}

export function listActions<T>(list: T[], index: number, commit: (next: T[]) => void): ItemActions {
  return {
    index,
    total: list.length,
    listId: listIdOf(list),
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
  const [prevDir, setPrevDir] = useState<Direction>("left");
  const [nextDir, setNextDir] = useState<Direction>("right");
  const { index = 0, total = 0, onMove, onDuplicate, listId } = actions ?? {};
  const [open, setOpen] = useState(false);

  // Ukur item tempat toolbar menempel: kecil -> ringkas; panah menunjuk ke posisi item tetangga.
  useLayoutEffect(() => {
    const toolbar = rootRef.current;
    const host = toolbar?.parentElement;
    if (!toolbar || !host) return;
    const measure = () => {
      setSmall(host.offsetWidth < 240 || host.offsetHeight < 96);
      if (!onMove) return;
      const own = host.getBoundingClientRect();
      const prev = index > 0 ? neighborHost(toolbar, index - 1) : null;
      const next = index < total - 1 ? neighborHost(toolbar, index + 1) : null;
      let before = prev ? directionTo(own, prev.getBoundingClientRect()) : null;
      let after = next ? directionTo(own, next.getBoundingClientRect()) : null;
      // Ujung daftar: tombolnya nonaktif, pakai kebalikan arah tombol satunya.
      const opposite = { up: "down", down: "up", left: "right", right: "left" } as const;
      before ??= after ? opposite[after] : "left";
      after ??= opposite[before];
      setPrevDir(before);
      setNextDir(after);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    // Gambar yang baru termuat bisa memindahkan tetangga: ukur lagi saat disorot.
    host.addEventListener("pointerenter", measure);
    return () => {
      observer.disconnect();
      host.removeEventListener("pointerenter", measure);
    };
  });

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [open]);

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
      data-item-list={listId}
      data-item-index={onMove ? index : undefined}
      data-item-total={onMove ? total : undefined}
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
                L[MOVE[prevDir].label],
                act(() => onMove(index, index - 1)),
                MOVE[prevDir].icon,
                "",
                index <= 0,
              )}
              {button(
                L[MOVE[nextDir].label],
                act(() => onMove(index, index + 1)),
                MOVE[nextDir].icon,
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
