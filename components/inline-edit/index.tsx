"use client";

export { EditableActionLink } from "./editable-action-link";
export type { EditableActionLinkProps } from "./editable-action-link";
export { EditableControlButton } from "./editable-control-button";
export type { EditableControlButtonProps } from "./editable-control-button";
export { ImageContextProvider, useImageContext } from "./image-context";
export type { ImageContextValue } from "./image-context";
export { InlineItemList, InlineSortableItem, arrayMove, useRepeaterItemActions } from "./inline-item-toolbar";
export type { InlineItemListProps, InlineSortableItemProps } from "./inline-item-toolbar";
export { InlineIcon } from "./inline-icon";
export type { InlineIconProps } from "./inline-icon";
export { InlineEmbed } from "./inline-embed";
export type { InlineEmbedProps } from "./inline-embed";

import React, { useState, useEffect, useRef } from "react";
import { ownerDoc, ownerWin } from "@/lib/frame-dom";
import { useI18n } from "@/lib/i18n/context";
import { Camera, Link2, Check, X, Loader2, Pencil } from "lucide-react";
import { AiRefreshIcon, SparkleGenAI } from "webjoz-ui";
import { uploadImageFile } from "@/components/file-upload";
import { createDeferredImageUrl } from "@/lib/deferred-image";
import { useToast } from "@/components/toast-provider";
import { useEditorChromeEnabled, usePreviewEdit, useIsSampleText } from "@/components/sections/editor-chrome-context";
import { useImageContext } from "./image-context";
import { pickStockPhoto } from "@/lib/stock-photo-pool";
import { rememberAutoValue } from "@/lib/sample-content";
import { normalizeWebUrl } from "@/lib/safe-url";
import { ImageCropModal } from "@/components/image-crop-modal";
import type { StockPhotoOrientation } from "@/lib/api/stock-photos";
import {
  scrollEditableIntoVisibleViewport,
  watchKeyboardWhileEditing,
} from "./keyboard-scroll";
import { inlineStrings } from "./inline-strings";

// ─── Plain-text editing helpers (IE-4) ──────────────────────────────────────

const PLAINTEXT_OK = (() => {
  if (typeof document === "undefined") return false;
  const d = document.createElement("div");
  try {
    d.contentEditable = "plaintext-only";
  } catch {
    return false;
  }
  return d.contentEditable === "plaintext-only";
})();

function insertPlainText(text: string) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();
  const node = document.createTextNode(text);
  range.insertNode(node);
  range.setStartAfter(node);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

// ─── Global AI Rewrite Singleton ─────────────────────────────────────────────
// Set by the dashboard editor (page.tsx) so InlineText doesn't need to receive
// token/siteId as props through every intermediate component.

type GlobalAiRewriteFn = (
  section: string,
  fieldKey: string,
  currentValue: string,
) => Promise<string>;

let _globalAiRewrite: GlobalAiRewriteFn | null = null;

/** Register (or unregister) the AI rewrite handler from the editor page. */
export function setInlineAiRewrite(fn: GlobalAiRewriteFn | null) {
  _globalAiRewrite = fn;
}

// ─── InlineText ──────────────────────────────────────────────────────────────

/** Threshold: show AI button if text has at least this many words. */
const AI_MIN_WORDS = 4;

/**
 * Parse CSS object-position string into { x: number, y: number }.
 * Accepts: "center", "left", "center 20%", "30% 20%", "30%", "left 50%" etc.
 * Clamps to 0-100, rounds to nearest integer.
 */
function parseObjectPosition(str: string): { x: number; y: number } {
  if (!str) return { x: 50, y: 50 };
  const s = str.trim().toLowerCase();
  // Single value: applies to both x and y
  const singleMatch = s.match(/^(-?\d+\.?\d*|\w+)$/);
  if (singleMatch) {
    const val = singleMatch[1];
    if (isNaN(Number(val))) {
      // Keyword
      const keywords: Record<string, number> = { left: 0, center: 50, right: 100, top: 0, bottom: 100 };
      const v = keywords[val] ?? 50;
      return { x: v, y: v };
    }
    const n = Math.max(0, Math.min(100, Math.round(Number(val))));
    return { x: n, y: n };
  }
  // Two values
  const parts = s.split(/\s+/);
  if (parts.length >= 2) {
    const parseVal = (p: string): number => {
      const n = Math.max(0, Math.min(100, Math.round(Number(p.replace('%', '')))));
      return n;
    };
    const x = parseVal(parts[0]);
    const y = parseVal(parts[1]);
    return { x, y };
  }
  // Fallback
  return { x: 50, y: 50 };
}

/**
 * Format { x, y } into CSS object-position string "X% Y%").
 * Falls back to "center 50%" if both are 50.
 */
function formatObjectPosition(x: number, y: number): string {
  const xs = Math.max(0, Math.min(100, x)) + '%';
  const ys = Math.max(0, Math.min(100, y)) + '%';
  return xs + ' ' + ys;
}

export { parseObjectPosition, formatObjectPosition };


function cleanAiText(raw: string): string {
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

export interface InlineTextProps {
  section: string;
  fieldKey: string;
  value?: string | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  as?: React.ElementType;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  placeholder?: string;
  /** Placeholder adalah isi contoh: tampil normal, berchip, bisa diklik di preview wizard. */
  example?: boolean;
  children?: React.ReactNode;
  /**
   * Callback AI rewrite. Jika disediakan dan field cukup panjang (multiline
   * atau ≥ AI_MIN_WORDS kata), SparkleIcon akan muncul di pojok kanan atas.
   * Parent bertanggung jawab atas token/siteId — cukup return string hasil.
   * Throw error jika gagal, InlineText akan handle toast-nya sendiri.
   */
  onAiRewrite?: (currentValue: string) => Promise<string>;
  /** Class tambahan untuk wrapper luar <span> (mis. "self-start", "w-fit") */
  wrapperClassName?: string;
  /**
   * Render affordance pensil/AI sebagai <span role="button"> instead of <button>.
   * Pakai ini ketika InlineText berada DI DALAM <button> lain — <button> bersarang
   * tidak valid dan memicu hydration error. Perilaku klik tetap sama.
   */
  pencilAs?: "button" | "span";
  /** Selalu tampilkan ikon pensil tanpa menunggu hover/tap (mis. di dalam tombol CTA). */
  alwaysShowPencil?: boolean;
  /**
   * Callback regenerate untuk wizard preview (editorChrome=false).
   * Jika disediakan, icon Refresh akan muncul saat focus/klik teks.
   * Digunakan untuk memberi tahu user bahwa fitur AI regen butuh login.
   */
  onRegen?: () => void;
  /** Batas panjang teks saat commit/paste. Default: 4000 multiline, 400 satu baris. */
  maxLength?: number;
}

export function InlineText({
  section,
  fieldKey,
  value,
  onUpdateField: onUpdateFieldProp,
  isEditorMode: isEditorModeProp,
  isSelected,
  multiline = false,
  className = "",
  style,
  id,
  as: Component = "span",
  collapseSheetForInlineEdit,
  onEditingStateChange: onEditingStateChangeProp,
  placeholder,
  example = false,
  children,
  onAiRewrite,
  onRegen: onRegenProp,
  wrapperClassName = "",
  pencilAs = "button",
  alwaysShowPencil = false,
  maxLength,
}: InlineTextProps) {
  const { t, locale } = useI18n();
  const onRegen = onRegenProp;
  // Preview wizard: teks yang sudah ada isinya bisa diedit; yang kosong tetap tersembunyi.
  const previewEdit = usePreviewEdit();
  const isSampleText = useIsSampleText(section, fieldKey);
  const inPreview = !isEditorModeProp && !!previewEdit && !!(value || (typeof children === "string" && children) || (example && placeholder));
  const isEditorMode = isEditorModeProp || inPreview;
  // Prop didahulukan: sebagian komponen memakai adapter (indeks slide, daftar terfilter).
  const onUpdateField = inPreview ? onUpdateFieldProp ?? previewEdit?.onUpdateField : onUpdateFieldProp;
  const onEditingStateChange = inPreview ? previewEdit?.onEditingStateChange : onEditingStateChangeProp;
  const elementRef = useRef<HTMLElement | null>(null);
  const wrapperRef = useRef<HTMLElement | null>(null);
  const savedTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [aiWriting, setAiWriting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  // Touch devices: pensil hanya muncul setelah teks di-tap murni (bukan saat scroll)
  const [badgeRevealed, setBadgeRevealed] = useState(false);
  const [textRightOffset, setTextRightOffset] = useState<number | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchCoordsRef = useRef<{ startX: number; startY: number } | null>(null);
  const isTouchScrollingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const measureTextRightOffset = React.useCallback(() => {
    if (!multiline || !isEditorMode) return;
    const el = elementRef.current;
    const wrapper = wrapperRef.current;
    if (!el || !wrapper) return;
    try {
      const range = ownerDoc(el).createRange();
      range.selectNodeContents(el);
      const textRect = range.getBoundingClientRect();
      const wrapperRect = wrapper.getBoundingClientRect();
      if (textRect.width > 0 && wrapperRect.width > 0) {
        const offset = Math.max(0, wrapperRect.right - textRect.right);
        setTextRightOffset(offset);
      } else {
        setTextRightOffset(null);
      }
    } catch {
      setTextRightOffset(null);
    }
  }, [multiline, isEditorMode]);

  useEffect(() => {
    measureTextRightOffset();
  }, [measureTextRightOffset, value, isFocused]);

  // Dismiss badge saat scroll (pantau window dokumen tempat elemen berada; iframe ≠ window induk)
  useEffect(() => {
    if (!badgeRevealed) return;
    const win = ownerWin(wrapperRef.current);
    const handleDismiss = () => setBadgeRevealed(false);
    win.addEventListener("scroll", handleDismiss, { passive: true, capture: true });
    return () => win.removeEventListener("scroll", handleDismiss, { capture: true });
  }, [badgeRevealed]);

  const hasValue =
    (value !== undefined && value !== null && value !== "") ||
    (typeof children === "string" && children !== "");
  const currentDisplay = hasValue
    ? value ?? (typeof children === "string" ? children : "")
    : placeholder ?? "";

  // Resolve AI rewrite fn: prop takes priority, then global singleton
  const resolvedOnAiRewrite = onAiRewrite ?? (
    _globalAiRewrite
      ? (currentValue: string) => _globalAiRewrite!(section, fieldKey, currentValue)
      : undefined
  );

  // Show AI button when: editor mode, ai rewrite available, field is multiline OR has enough words
  const wordCount = (currentDisplay || "").trim().split(/\s+/).filter(Boolean).length;
  const showAiButton = !!(isEditorMode && onUpdateField && resolvedOnAiRewrite && (multiline || wordCount >= AI_MIN_WORDS));

  // Show Regen button (wizard preview): editor mode, onUpdateField, onRegen provided, NO AI rewrite
  // This gives users a taste of the feature but gates it behind login.
  const showRegenButton = !!(
    isEditorMode &&
    onUpdateField &&
    onRegen &&
    !resolvedOnAiRewrite &&
    (multiline || wordCount >= AI_MIN_WORDS)
  );

  // Keep DOM in sync when value changes from outside (e.g. undo, AI regen)
  useEffect(() => {
    if (elementRef.current && !isFocused) {
      elementRef.current.innerText = currentDisplay;
    }
  }, [currentDisplay, isFocused]);

  // Auto-clear AI error after 3s
  useEffect(() => {
    if (!aiError) return;
    const t = setTimeout(() => setAiError(null), 3000);
    return () => clearTimeout(t);
  }, [aiError]);

  // Clean up auto-save flash timer
  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const triggerJustSaved = () => {
    setJustSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => {
      setJustSaved(false);
    }, 1500);
  };

  // Auto-focus, place cursor at end, and scroll into view when isFocused transitions to true
  useEffect(() => {
    if (isFocused && elementRef.current) {
      const el = elementRef.current;
      const doc = el.ownerDocument;
      if (doc?.body) {
        doc.body.classList.add("inline-editing-active");
      }

      el.focus();
      try {
        const range = doc.createRange();
        const sel = doc.getSelection();
        range.selectNodeContents(el);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {
        // fallback
      }

      const scrollToActiveText = () => scrollEditableIntoVisibleViewport(el);

      // Immediate scroll
      scrollToActiveText();

      // Keyboard virtual: gulir ulang tiap visual viewport berubah (bukan hanya
      // timer tetap), dan perbarui --inline-keyboard-inset untuk padding canvas.
      const stopWatchingKeyboard = watchKeyboardWhileEditing(el);

      // Fallback timer untuk browser tanpa event visualViewport yang andal
      const t1 = setTimeout(scrollToActiveText, 150);
      const t2 = setTimeout(scrollToActiveText, 350);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        stopWatchingKeyboard();
        if (doc?.body) {
          doc.body.classList.remove("inline-editing-active");
        }
      };
    }
  }, [isFocused]);

  // Refs + effect unmount/mode-off agar status "sedang mengedit" tidak menggantung.
  const isFocusedRef = useRef(false);
  useEffect(() => {
    isFocusedRef.current = isFocused;
  }, [isFocused]);
  const onEditingStateChangeRef = useRef(onEditingStateChange);
  useEffect(() => {
    onEditingStateChangeRef.current = onEditingStateChange;
  }, [onEditingStateChange]);

  useEffect(
    () => () => {
      if (isFocusedRef.current) onEditingStateChangeRef.current?.(false);
    },
    [],
  );

  useEffect(() => {
    if (!isEditorMode && isFocusedRef.current) {
      setIsFocused(false);
      onEditingStateChangeRef.current?.(false);
    }
  }, [isEditorMode]);

  const Comp = (Component || "span") as React.ElementType;

  // `example`: placeholder adalah isi contoh, tampil redup dengan garis bawah putus-putus tanpa badge kuning.
  const showsExample = example && !hasValue && !!placeholder;
  const exampleTitle = locale === "en" ? "Example: not published until you change it" : "Contoh: tidak ikut terbit sampai Anda ganti";

  if (!isEditorMode || !onUpdateField) {
    if (showsExample) {
      return (
        <Comp
          id={id}
          data-sample-chip="true"
          title={exampleTitle}
          className={`${className ?? ""} opacity-60 underline decoration-dashed underline-offset-4 hover:opacity-100 hover:decoration-solid transition-opacity`}
          style={style}
        >
          {placeholder}
        </Comp>
      );
    }
    return (
      <Comp id={id} className={className} style={style}>
        {children ?? value ?? placeholder}
      </Comp>
    );
  }

  const handleFocus = () => {
    setJustSaved(false);
    setIsFocused(true);
    collapseSheetForInlineEdit?.();
    onEditingStateChange?.(true);
    if (!hasValue && placeholder && elementRef.current) {
      elementRef.current.innerText = "";
    }
  };

  const commitText = () => {
    const el = elementRef.current;
    if (!el || !onUpdateField) return;
    const limit = maxLength ?? (multiline ? 4000 : 400);
    const newText = el.innerText.trim().slice(0, limit);
    const oldText = (value || "").trim();
    if (newText === "" && inPreview) {
      // Di preview, teks kosong tidak bisa diklik lagi: kembalikan isi semula.
      el.innerText = currentDisplay;
    } else if (newText === "") {
      if (hasValue) {
        onUpdateField(section, fieldKey, "");
        triggerJustSaved();
      }
      if (placeholder && elementRef.current) el.innerText = placeholder;
    } else if (newText !== oldText && !(!hasValue && !!placeholder && newText === placeholder.trim())) {
      // (teks yang sama dengan placeholder = tidak ada perubahan, mis. setelah Escape)
      onUpdateField(section, fieldKey, newText);
      triggerJustSaved();
    }
  };

  const finishEditing = () => {
    commitText();
    setIsFocused(false);
    onEditingStateChange?.(false);
  };

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    // Fokus pindah ke tombol aksi milik field ini (pensil/AI/regen): jangan akhiri edit,
    // tombol itu sendiri yang akan mengakhirinya (lihat onBlur ActionTag).
    const next = e.relatedTarget as Node | null;
    if (next && wrapperRef.current?.contains(next)) return;
    finishEditing();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (!multiline && e.key === "Enter") {
      e.preventDefault();
      finishEditing();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (elementRef.current) {
        elementRef.current.innerText = currentDisplay;
      }
      finishEditing();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    // If already in edit mode, allow placing text cursor
    if (isFocused) {
      e.stopPropagation();
      return;
    }
    // When not focused: prevent link navigation (e.g. inside <a>), but let
    // click bubble to parent <button> (e.g. category tabs, FAQ accordions).
    // Text editing only activates when clicking the pencil icon.
    e.preventDefault();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (isFocused) {
      e.stopPropagation();
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    if (isFocused) {
      e.stopPropagation();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    // If already editing, allow touching inside text to reposition cursor
    if (isFocused) {
      e.stopPropagation();
      return;
    }
    // When not focused: do nothing so user can scroll naturally without triggering text pointer
  };

  const handlePencilClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isFocused) return;
    setIsFocused(true);
    collapseSheetForInlineEdit?.();
    onEditingStateChange?.(true);
    if (!hasValue && placeholder && elementRef.current) {
      elementRef.current.innerText = "";
    }
  };

  const handleAiRewrite = async (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!resolvedOnAiRewrite || aiWriting) return;
    // Grab current DOM text (may be more up-to-date than `value` prop)
    const liveText = elementRef.current?.innerText?.trim() || value || "";
    setAiWriting(true);
    setAiError(null);
    try {
      let result = await resolvedOnAiRewrite(liveText);
      if (typeof result === "string" && result.trim()) {
        result = cleanAiText(result);
        rememberAutoValue(result);
        onUpdateField(section, fieldKey, result);
        triggerJustSaved();
        // Sync DOM immediately
        if (elementRef.current) {
          elementRef.current.innerText = result;
        }
      }
    } catch (err: any) {
      setAiError(err?.message || inlineStrings(locale)("aiRewriteFailed"));
    } finally {
      setAiWriting(false);
    }
  };

  const isShowingPlaceholder = !hasValue && !!placeholder && !isFocused;

  const editableEl = (
    <Comp
      id={id}
      ref={elementRef}
      contentEditable={isFocused ? (PLAINTEXT_OK ? "plaintext-only" : true) : false}
      suppressContentEditableWarning={true}
      role={isFocused ? "textbox" : undefined}
      aria-multiline={isFocused ? multiline : undefined}
      aria-label={isFocused ? t("dashboard.sitesEditor.inlineEditingField", "Mengedit teks") : undefined}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onPaste={(e: React.ClipboardEvent<HTMLElement>) => {
        e.preventDefault();
        const limit = maxLength ?? (multiline ? 4000 : 400);
        const raw = e.clipboardData.getData("text/plain");
        const text = (multiline ? raw : raw.replace(/\s*\n\s*/g, " ")).slice(0, limit);
        insertPlainText(text);
      }}
      className={`${
        isFocused
          ? "ring-1 ring-sky-400/80 rounded-[2px] cursor-text select-text"
          : "outline-none select-none"
      } ${isShowingPlaceholder && !example ? "opacity-50 italic" : ""} ${className}`}
      style={{
        cursor: isFocused ? "text" : "inherit",
        ...style,
        touchAction: "manipulation",
        WebkitUserSelect: isFocused ? "text" : "none",
        ...(!currentDisplay
          ? {
              minWidth: "1.5rem",
              minHeight: "1.25em",
              display: style?.display || (multiline ? "block" : "inline-block"),
            }
          : {}),
        // Label "Contoh" sebaris dengan teksnya, juga bila elemennya <p>.
        ...(showsExample && !isFocused ? { display: "inline-block" } : {}),
        // Contoh dikosongkan saat mulai mengetik: kotaknya jangan ikut menciut.
        ...(example && isFocused && !hasValue
          ? { minWidth: "14ch", minHeight: "1.25em", display: style?.display || "inline-block" }
          : {}),
      }}
      title={isFocused ? undefined : t("dashboard.sitesEditor.inlineClickToEdit")}
    >
      {currentDisplay}
    </Comp>
  );

  // Affordance pensil/AI boleh dirender sebagai <span> bila InlineText berada
  // di dalam <button> lain — <button> bersarang invalid & merusak hidrasi.
  const ActionTag: React.ElementType = pencilAs === "span" ? "span" : "button";

  return (
    <span
      ref={wrapperRef}
      className={`relative group/inline ${multiline ? "block" : "inline-block"} max-w-full ${wrapperClassName}`}
      onMouseEnter={measureTextRightOffset}
      onTouchStart={(e) => {
        isTouchScrollingRef.current = false;
        const touch = e.touches[0];
        if (touch) {
          touchCoordsRef.current = { startX: touch.clientX, startY: touch.clientY };
        }
      }}
      onTouchMove={(e) => {
        const touch = e.touches[0];
        const coords = touchCoordsRef.current;
        if (touch && coords) {
          if (
            Math.abs(touch.clientX - coords.startX) > 8 ||
            Math.abs(touch.clientY - coords.startY) > 8
          ) {
            isTouchScrollingRef.current = true;
          }
        } else {
          isTouchScrollingRef.current = true;
        }
      }}
      onTouchEnd={(e) => {
        const coords = touchCoordsRef.current;
        touchCoordsRef.current = null;
        if (isTouchScrollingRef.current) return;
        const touch = e.changedTouches[0];
        if (touch && coords) {
          if (
            Math.abs(touch.clientX - coords.startX) > 8 ||
            Math.abs(touch.clientY - coords.startY) > 8
          ) {
            return; // Jari bergeser, ini gesture scroll, abaikan
          }
        }
        setBadgeRevealed(true);
        if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
        badgeTimerRef.current = setTimeout(() => setBadgeRevealed(false), 3500);
      }}
    >
      {editableEl}
      {showsExample && !isFocused && (
        <span data-sample-chip="true" title={exampleTitle} className="sr-only">
          {exampleTitle}
        </span>
      )}
      {isSampleText && isEditorMode && !isFocused && (
        <span
          data-sample-chip="true"
          title={locale === "en" ? "Example: not published until you change it" : "Contoh: tidak ikut terbit sampai Anda ganti"}
          className="absolute -top-2.5 left-0 z-20 rounded-full bg-amber-400 px-1.5 text-[9px] font-bold not-italic normal-case leading-[14px] tracking-normal text-slate-900 shadow-sm whitespace-nowrap"
        >
          {locale === "en" ? "Sample" : "Contoh"}
        </span>
      )}

      {/* Dynamic Corner Action Button:
          - Idle on Mobile: Reveals Pencil icon after tap (not scroll)
          - Idle on Desktop: Subtle Pencil shown on hover
          - When Focused: Morphs into high-contrast glowing AI Regen [✨] (or Check [✓] for short text)
          - When Saved: Morphs into green Check [✓] for 1.5s (Auto-save confirmation)
      */}
      <ActionTag
        data-inline-pencil={!isFocused && !justSaved && !aiWriting ? "true" : undefined}
        {...(pencilAs === "span"
          ? { role: "button", tabIndex: 0, "aria-disabled": aiWriting }
          : { type: "button", disabled: aiWriting })}
        onKeyDown={pencilAs === "span" ? (e: React.KeyboardEvent<HTMLElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            (e.currentTarget as HTMLElement).click();
          }
        } : undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
        }}
        onBlur={(e: React.FocusEvent<HTMLElement>) => {
          const next = e.relatedTarget as Node | null;
          if (isFocusedRef.current && !(next && wrapperRef.current?.contains(next))) finishEditing();
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (justSaved || aiWriting) return;
          if (isFocused) {
            if (showAiButton) {
              handleAiRewrite(e);
            } else if (showRegenButton) {
              finishEditing(); // simpan teks dulu, baru minta login/regen
              onRegen?.();
            } else {
              finishEditing();
            }
          } else {
            handlePencilClick(e);
          }
        }}
        aria-label={
          justSaved
            ? t("dashboard.sitesEditor.inlineSaved", "Tersimpan")
            : isFocused
            ? showAiButton
              ? t("dashboard.sitesEditor.inlineAiRewrite")
              : showRegenButton
              ? t("dashboard.sitesEditor.inlineAiRegenLoginRequired")
              : t("dashboard.sitesEditor.inlineClickToSave", "Selesai")
            : t("dashboard.sitesEditor.inlineClickToEdit", "Edit teks")
        }
        title={
          justSaved
            ? t("dashboard.sitesEditor.inlineSaved", "Tersimpan")
            : aiWriting
            ? t("dashboard.sitesEditor.inlineAiWriting")
            : isFocused
            ? showAiButton
              ? t("dashboard.sitesEditor.inlineAiRewrite")
              : showRegenButton
              ? t("dashboard.sitesEditor.inlineAiRegenLoginRequired")
              : t("dashboard.sitesEditor.inlineClickToSave", "Selesai")
            : t("dashboard.sitesEditor.inlineClickToEdit", "Edit teks")
        }
        style={{
          borderRadius: "9999px",
          ...(multiline && textRightOffset !== null
            ? { right: `${textRightOffset - 10}px` }
            : {}),
        }}
        className={`absolute -top-3 -right-3 sm:-top-2.5 sm:-right-2.5 z-30 flex items-center justify-center w-7 h-7 sm:w-5 sm:h-5 rounded-full shadow-md border transition-all duration-150 cursor-pointer
          before:absolute before:-inset-2 before:content-['']
          ${
            justSaved
              ? "bg-emerald-600 border-emerald-400 text-white opacity-100 scale-105 shadow-emerald-950/40"
              : aiWriting
              ? "bg-white text-slate-950 border-white/20 cursor-wait opacity-100 scale-100"
              : isFocused
              ? "bg-slate-900/95 text-white border-white/40 shadow-lg shadow-black/50 ring-2 ring-white/20 opacity-100 scale-110"
              : badgeRevealed || (alwaysShowPencil && !inPreview)
              ? "bg-slate-900/90 text-white border-white/20 opacity-100 scale-100"
              : "bg-slate-900/90 text-white border-white/20 opacity-0 pointer-events-none [@media(hover:hover)]:pointer-events-auto [@media(hover:hover)]:group-hover/inline:opacity-100 focus-visible:opacity-100 focus-visible:pointer-events-auto active:scale-95"
          }
        `}
      >
        {justSaved ? (
          <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-white stroke-[3] animate-in zoom-in-75 duration-150" style={{ width: 14, height: 14 }} />
        ) : aiWriting ? (
          <Loader2 className="w-3.5 h-3.5 sm:w-3 sm:h-3 animate-spin text-white" style={{ width: 14, height: 14 }} />
        ) : isFocused ? (
          showAiButton || showRegenButton ? (
            <AiRefreshIcon className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-white animate-in zoom-in-75 duration-150" style={{ width: 14, height: 14 }} />
          ) : (
            <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-white stroke-[2.5]" style={{ width: 14, height: 14 }} />
          )
        ) : (
          <Pencil className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 text-white stroke-[2.2]" style={{ width: 14, height: 14 }} />
        )}
      </ActionTag>

      {/* Error tooltip */}
      {aiError && (
        <div className="absolute -bottom-6 right-0 max-w-[85vw] sm:max-w-xs z-40 text-[10px] text-red-400 bg-slate-900/95 px-2 py-0.5 rounded shadow-lg whitespace-normal border border-red-500/30 pointer-events-none">
          {aiError}
        </div>
      )}
    </span>
  );
}

// ─── InlineImage ─────────────────────────────────────────────────────────────

export interface InlineImageProps {
  section: string;
  fieldKey: string;
  src?: string | null;
  alt?: string;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  className?: string;
  style?: React.CSSProperties;
  collapseSheetForInlineEdit?: () => void;
  compact?: boolean;
  fallbackIcon?: React.ReactNode;
  isBackground?: boolean;
  overlayPosition?: "center" | "top-right" | "bottom-right" | "bottom-left" | "top-left";
  positionFieldKey?: string; // fieldKey untuk object-position (mis. "image_position")
  creditFieldKey?: string; // fieldKey untuk kredit fotografer (mis. "image_credit")
  orientation?: StockPhotoOrientation;
}

export const DEFAULT_IMAGE_POOL = [
  "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&auto=format&fit=crop&q=80",
];

export function InlineImage({
  section,
  fieldKey,
  src,
  alt = "",
  onUpdateField: onUpdateFieldProp,
  isEditorMode: isEditorModeProp,
  isSelected,
  className = "",
  style,
  collapseSheetForInlineEdit,
  compact,
  fallbackIcon,
  isBackground = false,
  overlayPosition: explicitOverlayPosition,
  positionFieldKey, // fieldKey untuk object-position (mis. "image_position")
  creditFieldKey,
  orientation,
}: InlineImageProps) {
  const { t, locale } = useI18n();
  const s = inlineStrings(locale);
  const imageCtx = useImageContext();
  // Preview wizard: foto yang sudah ada bisa diganti.
  const previewEdit = usePreviewEdit();
  const inPreview = !isEditorModeProp && !!previewEdit && !!src;
  const isEditorMode = isEditorModeProp || inPreview;
  const onUpdateField = inPreview ? onUpdateFieldProp ?? previewEdit?.onUpdateField : onUpdateFieldProp;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [isPickingRandom, setIsPickingRandom] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  // Touch device: tap to reveal overlay, auto-dismiss after 2.5s
  const [isTouched, setIsTouched] = useState(false);
  const touchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // opacity/blend/filter dimensi FOTO saja. Bila dipasang di wrapper root, tombol
  // editor (Ganti Foto, URL) di dalamnya ikut pudar, mis. hero dengan foto samar.
  const { opacity: imgOpacity, mixBlendMode: imgBlend, filter: imgFilter, ...rootStyle } = style ?? {};
  const imgEffects: React.CSSProperties = {
    ...(imgOpacity !== undefined ? { opacity: imgOpacity } : {}),
    ...(imgBlend !== undefined ? { mixBlendMode: imgBlend } : {}),
    ...(imgFilter !== undefined ? { filter: imgFilter } : {}),
  };

  // Satu aturan untuk editor dan preview wizard: kanan bawah dipakai kontrol
  // slide / tombol mengambang, jadi tombol foto latar ada di kanan atas.
  const overlayPos = explicitOverlayPosition ?? (isBackground ? "top-right" : "center");
  const positionClasses = {
    center: "items-center justify-center p-4",
    "top-right": "items-start justify-end p-4 sm:p-6",
    "bottom-right": "items-end justify-end p-4 sm:p-6",
    "bottom-left": "items-end justify-start p-4 sm:p-6",
    "top-left": "items-start justify-start p-4 sm:p-6",
  }[overlayPos];

  const backdropClass = isBackground
    ? "bg-transparent pointer-events-none"
    : "bg-black/40 backdrop-blur-[1.5px]";

  const pointerEventsClass = isBackground
    ? "pointer-events-none"
    : isSelected || showUrlInput || isTouched
      ? "pointer-events-auto"
      : "group-hover/inline-img:pointer-events-auto";

  const handleTouchReveal = () => {
    if (showUrlInput) return;
    if (isTouched) {
      setIsTouched(false);
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    } else {
      setIsTouched(true);
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
      touchTimerRef.current = setTimeout(() => setIsTouched(false), 2500);
    }
  };

  const resetPosition = () => {
    if (positionFieldKey && onUpdateField) onUpdateField(section, positionFieldKey, "");
  };

  const isCompact =
    compact ??
    (fieldKey.toLowerCase().includes("logo") ||
      fieldKey.toLowerCase().includes("avatar") ||
      fieldKey.toLowerCase().includes("icon"));

  // Catatan: blob URL yang dipakai preview TIDAK di-revoke saat unmount,
  // karena nilainya tersimpan di `content` dan bisa dipakai lagi saat
  // komponen remount (ganti device/template) atau saat materialize di akhir.
  // Browser akan membersihkannya sendiri ketika dokumen ditutup.

  // Wizard (editorChrome=false) menunda upload ke Cloudinary sampai "Buat
  // Situs"; dashboard editor tetap upload langsung agar aman walau halaman
  // ditutup sebelum menyimpan.
  const chromeEnabled = useEditorChromeEnabled();
  const deferUpload = !chromeEnabled;
  const { pushToast } = useToast();

  if (!isEditorMode || !onUpdateField) {
    if (!src) return null;
    // Gambar gagal dimuat: tampilkan placeholder, bukan ikon rusak dan teks alt.
    if (failedSrc === src) {
      return (
        <span role="img" aria-label={alt} className={className} style={{ ...style, display: "flex", alignItems: "center", justifyContent: "center", background: "color-mix(in srgb, currentColor 8%, transparent)" }}>
          {fallbackIcon}
        </span>
      );
    }
    
    // Read initial objectPosition from style, or positionFieldKey if provided,
    // or default for hero section
    let resolvedPosition = style?.objectPosition;
    if (!resolvedPosition && positionFieldKey) {
      // In non-editor mode, we can't read the content state directly.
      // The positionFieldKey will be used when the editor reads the content.
      // For now, use default.
      resolvedPosition = "center 20%";
    } else if (!resolvedPosition) {
      resolvedPosition = section === "hero" ? "center 20%" : undefined;
    }
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailedSrc(src)}
        // Error yang terjadi sebelum hydration tidak memicu onError.
        ref={(el) => { if (el && el.complete && el.naturalWidth === 0 && !/\.svg|^data:/i.test(src)) setFailedSrc(src); }}
        className={className}
        style={{
          ...style,
          ...(resolvedPosition ? { objectPosition: resolvedPosition } : {}),
        }}
      />
    );
  }

  const handleTriggerUpload = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    e.preventDefault();
    collapseSheetForInlineEdit?.();
    fileInputRef.current?.click();
  };

  const handleRandomPhoto = async (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (isPickingRandom) return;
    collapseSheetForInlineEdit?.();
    setIsPickingRandom(true);
    try {
      const industryQuery = imageCtx.industryId
        ? imageCtx.industryId.replace(/^[^.]+\./, "").replace(/_/g, " ")
        : undefined;
      const picked = await pickStockPhoto({
        siteId: imageCtx.siteId,
        archetype: imageCtx.archetype,
        section,
        field: fieldKey,
        query: industryQuery,
        orientation,
        currentUrl: src ?? undefined,
      });
      onUpdateField(section, fieldKey, picked.url);
      if (creditFieldKey) {
        onUpdateField(section, creditFieldKey, picked.credit);
      }
      resetPosition();
    } catch (err) {
      console.error("Random stock photo error:", err);
      pushToast((err as Error)?.message || t("dashboard.toast.imageProcessingFailed"), "error");
    } finally {
      setIsPickingRandom(false);
    }
  };

  const handleOpenUrlInput = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    e.preventDefault();
    collapseSheetForInlineEdit?.();
    setUrlInput(src || "");
    setShowUrlInput(true);
    setTimeout(() => {
      urlInputRef.current?.focus();
      urlInputRef.current?.select();
    }, 50);
  };

  const handleSaveUrl = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    const normalized = normalizeWebUrl(urlInput);
    if (normalized === null || (normalized && !/^https:\/\//i.test(normalized))) {
      setUrlError(s("invalidImageUrl"));
      return;
    }
    if (normalized) {
      onUpdateField(section, fieldKey, normalized);
      if (creditFieldKey) onUpdateField(section, creditFieldKey, null);
      resetPosition();
    }
    setUrlError(null);
    setShowUrlInput(false);
  };

  const handleCancelUrl = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    setShowUrlInput(false);
    setUrlInput("");
    setUrlError(null);
  };

  const processUploadFile = async (file: File) => {
    try {
      setUploading(true);
      if (deferUpload) {
        const blobUrl = await createDeferredImageUrl(file, 1600, 0.8, src);
        onUpdateField(section, fieldKey, blobUrl);
      } else {
        const secureUrl = await uploadImageFile(file);
        onUpdateField(section, fieldKey, secureUrl);
      }
      if (creditFieldKey) {
        onUpdateField(section, creditFieldKey, null);
      }
      resetPosition();
    } catch (err) {
      console.error("Upload image error:", err);
      pushToast((err as Error)?.message || t("dashboard.toast.imageProcessingFailed"), "error");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (!file) return;
    setPendingCropFile(file);
  };

  // Placeholder gambar (belum ada foto) juga harus bisa diaktifkan via keyboard.
  const handlePlaceholderKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    collapseSheetForInlineEdit?.();
    fileInputRef.current?.click();
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => {
        const tc = e.touches[0];
        touchStartRef.current = tc ? { x: tc.clientX, y: tc.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        const tc = e.changedTouches[0];
        if (!start || !tc || Math.hypot(tc.clientX - start.x, tc.clientY - start.y) > 8) return; // scroll, abaikan
        handleTouchReveal();
      }}
      className={`relative group/inline-img overflow-hidden ${className}`}
      style={src ? rootStyle : style}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={`w-full h-full ${isCompact ? "object-contain" : "object-cover"}`}
          style={{
            objectFit: style?.objectFit,
            objectPosition:
              style?.objectPosition ||
              (section === "hero" ? "center 20%" : undefined),
            ...imgEffects,
          }}
        />
      ) : isCompact ? (
        <div
          onClick={handleTriggerUpload}
          onKeyDown={handlePlaceholderKeyDown}
          role="button"
          tabIndex={0}
          aria-label={t("dashboard.sitesEditor.addPhoto")}
          title={t("dashboard.sitesEditor.addPhoto")}
          className="w-full h-full min-h-[32px] flex items-center justify-center cursor-pointer group/compact-ph"
        >
          {fallbackIcon ? (
            <div className="relative flex items-center justify-center">
              {fallbackIcon}
              <div
                className={`absolute inset-0 flex items-center justify-center bg-black/50 rounded-full transition-opacity ${
                  isTouched
                    ? "opacity-100"
                    : "opacity-0 group-hover/inline-img:opacity-100"
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-muted/40 border border-dashed border-border flex items-center justify-center text-primary">
              <Camera className="w-4 h-4" />
            </div>
          )}
        </div>
      ) : (
        <div
          onClick={handleTriggerUpload}
          onKeyDown={handlePlaceholderKeyDown}
          role="button"
          tabIndex={0}
          aria-label={t("dashboard.sitesEditor.addPhoto")}
          className="w-full h-full min-h-[140px] flex flex-col items-center justify-center p-4 bg-muted/40 text-muted-foreground border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/60 transition-colors"
        >
          <Camera className="w-6 h-6 mb-1 opacity-60 text-primary" />
          <span className="text-[11px] font-semibold text-foreground">
            {t("dashboard.sitesEditor.addPhoto")}
          </span>
          <span className="text-[10px] text-muted-foreground mt-0.5 mb-2">
            {s("clickToUpload")}
          </span>
          <div
            className="flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleRandomPhoto}
              disabled={isPickingRandom}
              aria-busy={isPickingRandom}
              title={s("randomPhotoTip")}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-background/80 hover:bg-background border border-border shadow-xs text-foreground transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isPickingRandom ? (
                <Loader2 className="w-3 h-3 text-foreground animate-spin" />
              ) : (
                <SparkleGenAI className="w-3 h-3 text-foreground" />
              )}
              <span>{s("randomPhoto")}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenUrlInput}
              title={s("enterUrl")}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-background/80 hover:bg-background border border-border shadow-xs text-foreground transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Link2 className="w-3 h-3 text-muted-foreground" />
              <span>URL</span>
            </button>
          </div>
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <ImageCropModal
        file={pendingCropFile}
        defaultAspect={orientation === "portrait" ? 3 / 4 : orientation === "landscape" ? 16 / 9 : 1}
        onConfirm={(cropped) => {
          setPendingCropFile(null);
          void processUploadFile(cropped);
        }}
        onCancel={() => setPendingCropFile(null)}
      />

      {/* Hover overlay or URL input – position/backdrop driven by isBackground/overlayPosition */}
      {(src || showUrlInput) && (
        <div
          className={`absolute inset-0 ${isBackground ? "z-[100]" : "z-30"} flex ${positionClasses} ${isBackground && section === "hero" ? "wj-hero-photo-tools" : ""} ${backdropClass} transition-all duration-200 pointer-events-none ${
            isBackground
              ? "opacity-100 pointer-events-none"
              : showUrlInput || isTouched
                ? "opacity-100 pointer-events-auto"
                : `opacity-0 group-hover/inline-img:opacity-100 group-hover/inline-img:pointer-events-auto group-focus-within/inline-img:opacity-100 group-focus-within/inline-img:pointer-events-auto${
                    isSelected ? " pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto" : ""
                  }`
          }`}
        >
          {showUrlInput ? (
            <div
              className="flex flex-col gap-1 items-end max-w-[92%] w-72 sm:w-80 pointer-events-auto animate-in fade-in zoom-in-95 duration-150 z-10 relative"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1.5 p-1 bg-slate-900/95 border border-white/20 rounded-full shadow-2xl backdrop-blur-md w-full">
                <div className="pl-2.5 text-slate-400 shrink-0">
                  <Link2 className="w-3.5 h-3.5" />
                </div>
                <input
                  ref={urlInputRef}
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSaveUrl();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      handleCancelUrl();
                    }
                  }}
                  placeholder={s("urlPlaceholder")}
                  aria-label={s("enterUrl")}
                  aria-invalid={urlError ? true : undefined}
                  className="flex-1 bg-transparent text-white text-xs px-1 py-1 focus:outline-none placeholder:text-slate-400 min-w-0"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveUrl}
                  title={s("saveUrl")}
                  aria-label={s("saveUrl")}
                  className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 transition-colors active:scale-95 cursor-pointer shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelUrl}
                  title={s("cancel")}
                  aria-label={s("cancel")}
                  className="flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white shrink-0 transition-colors active:scale-95 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {urlError && (
                <p
                  role="alert"
                  className="text-[10px] font-medium text-rose-200 bg-slate-900/95 border border-rose-400/40 rounded-md px-2 py-1 shadow-xl backdrop-blur-md"
                >
                  {urlError}
                </p>
              )}
            </div>
          ) : isCompact ? (
            <div className="flex items-center justify-center p-0.5 pointer-events-auto relative z-10">
              <button
                type="button"
                onClick={handleTriggerUpload}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                disabled={uploading}
                title={
                  src
                    ? t("dashboard.sitesEditor.changePhoto")
                    : t("dashboard.sitesEditor.addPhoto")
                }
                aria-label={
                  src
                    ? t("dashboard.sitesEditor.changePhoto")
                    : t("dashboard.sitesEditor.addPhoto")
                }
                className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900/90 text-white shadow-xl border border-white/20 hover:bg-slate-950 hover:scale-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50 backdrop-blur-md"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-white" />
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 p-1 max-w-[90%] pointer-events-auto relative z-10">
              {/* Main Change Photo Button */}
              <button
                type="button"
                data-edu="change-photo"
                onClick={handleTriggerUpload}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                disabled={uploading}
                title={t("dashboard.sitesEditor.changePhoto")}
                aria-label={
                  src
                    ? t("dashboard.sitesEditor.changePhoto")
                    : t("dashboard.sitesEditor.addPhoto")
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-xl border border-white/20 hover:bg-slate-950 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 backdrop-blur-md"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-white" />
                )}
                <span className="whitespace-nowrap">
                  {uploading
                    ? t("dashboard.sitesEditor.uploadingPhoto")
                    : src
                      ? t("dashboard.sitesEditor.changePhoto")
                      : t("dashboard.sitesEditor.addPhoto")}
                </span>
              </button>

              {/* Quick Random Photo Button with Webjoz SparkleGenAI */}
              <button
                type="button"
                onClick={handleRandomPhoto}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                disabled={uploading || isPickingRandom}
                aria-busy={isPickingRandom}
                title={s("changeRandomTip")}
                aria-label={s("changeRandomTip")}
                className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900/90 text-slate-300 hover:text-white shadow-xl border border-white/20 hover:bg-slate-950 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 backdrop-blur-md"
              >
                {isPickingRandom ? (
                  <Loader2 className="w-3.5 h-3.5 text-slate-300 animate-spin" />
                ) : (
                  <SparkleGenAI className="w-3.5 h-3.5 text-slate-300" />
                )}
              </button>

              {/* Quick URL Input Button */}
              <button
                type="button"
                onClick={handleOpenUrlInput}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                disabled={uploading}
                title={s("enterUrlQuick")}
                aria-label={s("enterUrlQuick")}
                className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900/90 text-white/90 hover:text-white shadow-xl border border-white/20 hover:bg-slate-950 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 backdrop-blur-md"
              >
                <Link2 className="w-3.5 h-3.5 text-slate-300" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
