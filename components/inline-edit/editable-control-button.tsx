"use client";

import React, { useCallback, useRef, useState } from "react";
import { MousePointerClick, Pencil } from "lucide-react";
import {
  TouchEditMenu,
  TouchEditMenuButton,
  findInlinePencil,
  isEditingInside,
  startInlineEdit,
  useTouchEditMode,
} from "./touch-edit-menu";

export interface EditableControlButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Aktifkan perilaku editor (popover touch Edit Teks / Jalankan & group/inline). */
  editable?: boolean;
  /** Bahasa UI untuk label popover ("id" | "en"). */
  language?: string;
  /** Label tombol aksi kedua pada popover (default: "Pilih" / "Select"). */
  actionLabel?: string;
  children: React.ReactNode;
}

/**
 * Wrapper untuk tombol kontrol (<button>) seperti tab, filter pill, accordion,
 * atau submit button yang berisi InlineText.
 * - Di preview/live (!editable) atau desktop (hover:hover, lebar ≥ 768): <button> biasa.
 * - Di editor sentuh/sempit: tap memunculkan popover (Edit Teks | Pilih) agar user
 *   tidak salah tap saat ingin mengedit label.
 * - Saat teks sedang diedit, tap di dalam teks hanya memindahkan kursor — aksi/submit
 *   tombol TIDAK dijalankan.
 */
export function EditableControlButton({
  editable = false,
  language,
  actionLabel,
  className = "",
  onClick,
  type = "button",
  children,
  ...rest
}: EditableControlButtonProps) {
  const isEN = language === "en";
  const containerRef = useRef<HTMLSpanElement>(null);
  const touchMode = useTouchEditMode(containerRef);
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setTouchMenuOpen(false), []);

  // Cegah submit/aksi bawaan saat user hanya memindahkan kursor di teks yang diedit.
  const handleClickCapture = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (editable && isEditingInside(containerRef.current)) e.preventDefault();
  };

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!editable || !touchMode) {
      onClick?.(e);
      return;
    }
    if (isEditingInside(containerRef.current)) return;
    // Tidak ada teks yang bisa diedit di dalam tombol ini → perilaku tombol normal.
    if (!findInlinePencil(containerRef.current)) {
      onClick?.(e);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setTouchMenuOpen((prev) => !prev);
  };

  const triggerEditText = () => {
    setTouchMenuOpen(false);
    startInlineEdit(containerRef.current);
  };

  const triggerAction = (e: React.MouseEvent<HTMLButtonElement>) => {
    setTouchMenuOpen(false);
    onClick?.(e);
    // Tombol submit: popover menahan klik asli, jadi submit form dijalankan manual.
    if (type === "submit" && !e.defaultPrevented) {
      containerRef.current?.closest("form")?.requestSubmit();
    }
  };

  if (!editable) {
    return (
      <button type={type} className={className} onClick={onClick} {...rest}>
        {children}
      </button>
    );
  }

  return (
    <span ref={containerRef} className="relative inline-flex items-center">
      <button
        type={type}
        className={`${className} !overflow-visible group/inline ${
          touchMode ? "[&_[data-inline-pencil]]:hidden" : ""
        }`}
        onClickCapture={handleClickCapture}
        onClick={handleButtonClick}
        {...rest}
      >
        {children}
      </button>
      {touchMenuOpen && (
        <TouchEditMenu anchorRef={containerRef} onClose={closeMenu}>
          <TouchEditMenuButton label={isEN ? "Edit Text" : "Edit Teks"} onClick={triggerEditText}>
            <Pencil className="h-4 w-4" />
          </TouchEditMenuButton>
          <TouchEditMenuButton
            label={actionLabel || (isEN ? "Select" : "Pilih")}
            onClick={triggerAction}
            muted
          >
            <MousePointerClick className="h-4 w-4" />
          </TouchEditMenuButton>
        </TouchEditMenu>
      )}
    </span>
  );
}
