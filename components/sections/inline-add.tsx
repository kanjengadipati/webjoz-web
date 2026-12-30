"use client";
import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useEditorChromeEnabled } from "./editor-chrome-context";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";

const NANOID_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Tiny deterministic-ish id helper for freshly added menu/catalog items & categories. */
export function genId(size = 10): string {
  let id = "";
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  for (let i = 0; i < size; i++) id += NANOID_CHARS[bytes[i] % NANOID_CHARS.length];
  return id;
}

const stop = (e: React.SyntheticEvent) => {
  e.stopPropagation();
};

/**
 * Inline "add item" tile rendered on the editor canvas (mirrors gallery's
 * GalleryAddTile). Only shown while isEditorMode is true.
 * Stops propagation on click/pointer/touch so it never triggers section
 * selection or inline-editing handlers of the surrounding canvas.
 */
export function InlineAddTile({
  label,
  onClick,
  compact = false,
  variant = "card",
  style,
  className,
}: {
  label: string;
  onClick: () => void;
  compact?: boolean;
  variant?: "card" | "bar" | "pill";
  style?: React.CSSProperties;
  className?: string;
}) {
  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        stop(e);
        onClick();
      }
    },
    [onClick]
  );

  // Tile kartu yang jatuh ke barisnya sendiri hanya tombol tambah yang
  // tersembunyi: jangan sisakan ruang 160px+. Tile sering dibungkus <div> sendiri
  // (mis. <div class="flex justify-center">, timeline/tim/milestone), jadi naik
  // lewat pembungkus yang hanya berisi tile ini sebelum membandingkan posisinya
  // dengan saudara sebelumnya.
  const cardRef = useRef<HTMLDivElement>(null);
  const [ownRow, setOwnRow] = useState(false);
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el || !el.parentElement) return;
    const rowItem = (): HTMLElement => {
      let node: HTMLElement = el;
      for (let i = 0; i < 3; i++) {
        const parent = node.parentElement;
        if (
          !parent ||
          node.previousElementSibling ||
          parent.childElementCount > 1 ||
          parent.tagName === "SECTION"
        ) {
          break;
        }
        node = parent;
      }
      return node;
    };
    const check = () => {
      const item = rowItem();
      // reset dulu supaya posisi diukur seperti tanpa bentangan
      item.style.gridColumn = "";
      const prev = item.previousElementSibling as HTMLElement | null;
      const alone = !!prev && item.offsetTop >= prev.offsetTop + prev.offsetHeight / 2;
      if (alone) item.style.gridColumn = "1 / -1";
      setOwnRow(alone);
    };
    check();
    const observer = new ResizeObserver(check);
    const host = rowItem().parentElement ?? el.parentElement;
    if (host) observer.observe(host);
    return () => observer.disconnect();
  });

  // Structural "add item" chrome is not part of the wizard's inline-edit scope.
  const chromeEnabled = useEditorChromeEnabled();
  if (!chromeEnabled) return null;

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={(e) => {
          stop(e);
          e.preventDefault();
          onClick();
        }}
        onPointerDown={stop}
        onTouchStart={stop}
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-950 text-white px-4 py-2 text-xs font-semibold shadow-md border border-white/15 hover:bg-slate-900 active:scale-95 transition-all cursor-pointer select-none md:opacity-0 md:[section:hover_&]:opacity-100 md:focus-within:opacity-100 ${className ?? ""}`}
        style={style}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>{label}</span>
      </button>
    );
  }

  if (variant === "card" && !compact) {
    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        title={label}
        aria-label={label}
        onClick={(e) => {
          stop(e);
          onClick();
        }}
        onPointerDown={stop}
        onTouchStart={stop}
        onKeyDown={handleKey}
        className={`wj-inline-add group flex flex-col items-center justify-center gap-2.5 border border-dashed transition-all duration-200 cursor-pointer p-5 select-none opacity-0 hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-65 h-full min-h-[160px] rounded-2xl w-full ${className ?? ""}`}
        style={{
          borderColor: "color-mix(in srgb, var(--dt-text, #64748b) 22%, transparent)",
          background: "transparent",
          color: "var(--dt-text, currentColor)",
          ...style,
          ...(ownRow ? { minHeight: 0, height: "2.75rem", padding: "0 1rem", flexDirection: "row" as const } : null),
        }}
      >
        {/* Subtle Ghost Plus Icon Circle */}
        <div
          className="flex items-center justify-center w-9 h-9 rounded-full transition-transform duration-200 group-hover:scale-110"
          style={{
            background: "color-mix(in srgb, var(--dt-text, #64748b) 6%, transparent)",
            color: "var(--dt-text-muted, currentColor)",
            border: "1px solid color-mix(in srgb, var(--dt-text, #64748b) 18%, transparent)",
          }}
        >
          <Plus className="w-4 h-4 stroke-[2]" />
        </div>

        {/* Label */}
        <span
          className="text-xs font-bold tracking-wide"
          style={{ color: "var(--dt-text, currentColor)" }}
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      title={label}
      aria-label={label}
      onClick={(e) => {
        stop(e);
        onClick();
      }}
      onPointerDown={stop}
      onTouchStart={stop}
      onKeyDown={handleKey}
      className={`wj-inline-add group flex items-center justify-center gap-2 border border-dashed rounded-xl cursor-pointer transition-all duration-200 select-none opacity-0 hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-65 ${compact ? "" : "min-h-[2.75rem]"
        } ${className ?? ""}`}
      style={{
        padding: compact ? "0.4rem 0.75rem" : "0.6rem 1rem",
        borderColor: "color-mix(in srgb, var(--dt-text, #64748b) 22%, transparent)",
        background: "transparent",
        color: "var(--dt-text, currentColor)",
        ...style,
      }}
    >
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
        style={{
          background: "color-mix(in srgb, var(--dt-text, #64748b) 6%, transparent)",
          color: "var(--dt-text-muted, currentColor)",
          border: "1px solid color-mix(in srgb, var(--dt-text, #64748b) 18%, transparent)",
        }}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2]" />
      </span>
      <span
        className="text-xs font-bold tracking-wide"
        style={{ color: "var(--dt-text, currentColor)" }}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * Section-level "add category" button for menu & catalog variants.
 * Lives next to the category list so a brand new category can be created straight
 * on the canvas instead of forcing a detour through the sidebar form.
 * Editor-only: render it behind `isEditorMode && onAddCategory`.
 */
export function CategoryAddButton({
  onAdd,
  language = "id",
  isEN,
  collapseSheetForInlineEdit,
  className = "",
}: {
  onAdd: () => void;
  language?: "id" | "en";
  isEN?: boolean;
  collapseSheetForInlineEdit?: () => void;
  className?: string;
}) {
  const isEnglish = isEN ?? language === "en";
  const label = isEnglish ? "Add Category" : "Tambah Kategori";
  const chromeEnabled = useEditorChromeEnabled();
  if (!chromeEnabled) return null;
  return (
    <div className={`inline-block opacity-0 [:hover>&]:opacity-100 has-[:focus-visible]:opacity-100 pointer-coarse:opacity-100 transition-opacity ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          stop(e);
          collapseSheetForInlineEdit?.();
          onAdd();
        }}
        onPointerDown={stop}
        onTouchStart={stop}
        title={label}
        aria-label={label}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all active:scale-95 cursor-pointer"
        style={{
          background: "color-mix(in srgb, var(--dt-primary, #6366f1) 10%, transparent)",
          color: "var(--dt-primary, #6366f1)",
          border: "1px solid color-mix(in srgb, var(--dt-primary, #6366f1) 30%, transparent)",
        }}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        {label}
      </button>
    </div>
  );
}

/**
 * Inline delete button for items in menu, catalog, etc.
 * Stops propagation on click/pointer/touch so it doesn't trigger parent card handlers.
 */
export function InlineDeleteButton({
  onDelete,
  onUndo,
  undoLabel,
  title,
  className = "",
  compact = false,
  style,
  groupName,
}: {
  onDelete: () => void;
  onUndo?: () => void;
  undoLabel?: string;
  title?: string;
  className?: string;
  compact?: boolean;
  style?: React.CSSProperties;
  groupName?: "item";
}) {
  const chromeEnabled = useEditorChromeEnabled();
  const { pushToast } = useToast();
  const { locale } = useI18n();
  const resolvedTitle = title ?? (locale === "en" ? "Delete item" : "Hapus item");
  const resolvedUndoLabel = undoLabel ?? (locale === "en" ? "Undo" : "Urungkan");
  if (!chromeEnabled) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        stop(e);
        e.preventDefault();
        onDelete();
        if (onUndo) {
          pushToast(resolvedTitle, "info", {
            actionLabel: resolvedUndoLabel,
            onAction: onUndo,
            durationMs: 5000,
          });
        }
      }}
      onPointerDown={stop}
      onTouchStart={stop}
      title={title}
      aria-label={resolvedTitle}
      className={`z-40 flex items-center justify-center rounded-full bg-rose-500/85 hover:bg-rose-600 text-white shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/30 opacity-0 pointer-events-none ${groupName === "item" ? "group-hover/item:opacity-100 group-hover/item:pointer-events-auto" : "group-hover:opacity-100 group-hover:pointer-events-auto"} [:hover>&]:opacity-100 [:hover>&]:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto pointer-coarse:opacity-70 pointer-coarse:pointer-events-auto ${compact ? "w-5 h-5" : "w-7 h-7"
        } ${className}`}
      style={style}
    >
      <Trash2 className={compact ? "w-2.5 h-2.5" : "w-3.5 h-3.5"} />
    </button>
  );
}