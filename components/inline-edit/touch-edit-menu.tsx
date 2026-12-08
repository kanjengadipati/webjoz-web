"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Mode "sentuh" untuk editor: perangkat tanpa hover ATAU viewport sempit.
 * Dipakai bersama oleh EditableActionLink & EditableControlButton supaya
 * popover dan penyembunyian badge pensil selalu konsisten.
 */
export const TOUCH_EDIT_QUERY = "(hover: none), (max-width: 767px)";

/**
 * SAKELAR POPOVER SENTUH. `false` (sementara): di mobile, tombol/link editable
 * berperilaku seperti desktop — tap pada teks memunculkan pensil (InlineText),
 * tap di luar teks menjalankan link/aksi. Ubah ke `true` untuk mengaktifkan lagi
 * popover "Edit Teks | Buka Link/Pilih" dan penyembunyian badge pensil.
 */
export const ENABLE_TOUCH_EDIT_MENU = false;

export function useTouchEditMode(anchorRef?: React.RefObject<HTMLElement | null>): boolean {
  const [touchMode, setTouchMode] = useState(false);
  useEffect(() => {
    if (!ENABLE_TOUCH_EDIT_MENU) return;
    const win = (anchorRef?.current?.ownerDocument?.defaultView ?? (typeof window !== "undefined" ? window : null)) as (Window & typeof globalThis) | null;
    if (!win || !win.matchMedia) return;
    const mq = win.matchMedia(TOUCH_EDIT_QUERY);
    const update = () => setTouchMode(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [anchorRef]);
  return touchMode;
}

/** True bila fokus saat ini ada di dalam teks contentEditable milik `container`. */
export function isEditingInside(container: HTMLElement | null): boolean {
  if (!container) return false;
  // Pakai dokumen milik container: di preview wizard konten ada di <iframe>,
  // sehingga document.activeElement milik halaman induk hanyalah elemen iframe.
  const active = container.ownerDocument.activeElement as HTMLElement | null;
  return !!active && container.contains(active) && active.isContentEditable;
}

/** Badge pensil milik InlineText di dalam `container` (ada hanya saat tidak sedang diedit). */
export function findInlinePencil(container: HTMLElement | null): HTMLElement | null {
  return container?.querySelector<HTMLElement>("[data-inline-pencil]") ?? null;
}

/** Aktifkan mode edit InlineText lewat badge pensilnya (satu-satunya jalur yang valid). */
export function startInlineEdit(container: HTMLElement | null): boolean {
  const pencil = findInlinePencil(container);
  if (!pencil) return false;
  pencil.click();
  return true;
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

interface TouchEditMenuProps {
  /** Elemen yang menjadi jangkar posisi popover (biasanya span pembungkus tombol/link). */
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Popover aksi untuk perangkat sentuh. Dirender lewat portal ke <body> dengan
 * position: fixed agar tidak terpotong container `overflow-x-auto` (tab bar)
 * dan tetap berada di dalam viewport (di-clamp, flip ke atas bila tidak muat).
 *
 * Semua akses document/window memakai dokumen milik jangkar (`anchor.ownerDocument`),
 * bukan global: di preview wizard konten dirender di dalam <iframe>, jadi portal,
 * koordinat, dan listener scroll harus berada di dokumen iframe yang sama.
 */
export function TouchEditMenu({ anchorRef, onClose, children }: TouchEditMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const place = useCallback(() => {
    const anchor = anchorRef.current;
    const menu = menuRef.current;
    if (!anchor || !menu) return;
    const win = anchor.ownerDocument.defaultView ?? window;
    const rect = anchor.getBoundingClientRect();
    const vv = win.visualViewport;
    const vw = vv?.width ?? win.innerWidth;
    const vh = vv?.height ?? win.innerHeight;
    const gap = 6;
    const pad = 8;
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const left = Math.min(Math.max(pad, rect.right - w), Math.max(pad, vw - w - pad));
    let top = rect.bottom + gap;
    if (top + h > vh - pad) top = Math.max(pad, rect.top - h - gap);
    setPos({ top, left });
  }, [anchorRef]);

  useLayoutEffect(() => {
    place();
  }, [place]);

  useEffect(() => {
    const anchor = anchorRef.current;
    const doc = anchor?.ownerDocument ?? document;
    const win = doc.defaultView ?? window;
    // Dokumen induk (bila jangkar di dalam iframe) juga dipantau: tap/scroll di luar
    // iframe harus menutup popover.
    const docs = doc === document ? [doc] : [doc, document];
    const wins = win === window ? [win] : [win, window];

    const handleOutside = (e: Event) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };
    const handleDismiss = () => onClose();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    docs.forEach((d) => {
      d.addEventListener("pointerdown", handleOutside);
      d.addEventListener("keydown", handleKey as EventListener);
    });
    wins.forEach((w) => {
      w.addEventListener("scroll", handleDismiss, { passive: true, capture: true });
      w.addEventListener("resize", handleDismiss);
    });
    return () => {
      docs.forEach((d) => {
        d.removeEventListener("pointerdown", handleOutside);
        d.removeEventListener("keydown", handleKey as EventListener);
      });
      wins.forEach((w) => {
        w.removeEventListener("scroll", handleDismiss, { capture: true });
        w.removeEventListener("resize", handleDismiss);
      });
    };
  }, [anchorRef, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      // Klik/sentuh di popover tidak boleh memilih section / memicu handler canvas.
      onClick={stop}
      onPointerDown={stop}
      onTouchStart={stop}
      style={{
        position: "fixed",
        top: pos?.top ?? 0,
        left: pos?.left ?? 0,
        visibility: pos ? "visible" : "hidden",
        zIndex: 2147483000,
      }}
      className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-150"
    >
      {children}
    </div>,
    (anchorRef.current?.ownerDocument ?? document).body,
  );
}

/** Tombol ikon bulat di dalam TouchEditMenu (target sentuh 36px). */
export function TouchEditMenuButton({
  label,
  onClick,
  children,
  muted = false,
}: {
  label: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-slate-900/95 px-3 text-xs font-medium shadow-lg active:scale-95 transition-all cursor-pointer ${
        muted ? "text-slate-200" : "text-white"
      }`}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}
