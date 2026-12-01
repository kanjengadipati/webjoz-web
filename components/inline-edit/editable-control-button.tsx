"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Pencil } from "lucide-react";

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
 * - Di preview/live (!editable) atau desktop (hover:hover): berperilaku seperti <button> biasa.
 * - Di editor mobile/touch (hover: none): tap memunculkan mini popover (Edit Teks | Pilih)
 *   agar user tidak salah tap saat ingin mengedit label.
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
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);

  useEffect(() => {
    if (!touchMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setTouchMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [touchMenuOpen]);

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!editable) {
      onClick?.(e);
      return;
    }

    const isTouchDevice =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none), (max-width: 767px)").matches;
    if (!isTouchDevice) {
      onClick?.(e);
      return;
    }

    const active = document.activeElement as HTMLElement | null;
    if (active && containerRef.current?.contains(active) && active.isContentEditable) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    setTouchMenuOpen((prev) => !prev);
  };

  const triggerEditText = () => {
    setTouchMenuOpen(false);
    const el = containerRef.current?.querySelector<HTMLElement>("[contenteditable]");
    el?.focus();
  };

  const triggerAction = (e: React.MouseEvent<HTMLButtonElement>) => {
    setTouchMenuOpen(false);
    onClick?.(e);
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
        className={`${className} !overflow-visible group/inline${touchMenuOpen ? " [&_[data-inline-pencil]]:hidden" : ""}`}
        onClick={handleButtonClick}
        {...rest}
      >
        {children}
      </button>
      {touchMenuOpen && (
        <div
          role="menu"
          className="absolute -top-3.5 -right-2 z-50 flex items-center gap-1 animate-in fade-in zoom-in-95 duration-150"
        >
          <button
            type="button"
            onClick={triggerEditText}
            aria-label={isEN ? "Edit Text" : "Edit Teks"}
            title={isEN ? "Edit Text" : "Edit Teks"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-900/95 text-white shadow-md hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={triggerAction}
            aria-label={actionLabel || (isEN ? "Select" : "Pilih")}
            title={actionLabel || (isEN ? "Select" : "Pilih")}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-900/95 text-slate-200 shadow-md hover:bg-slate-800 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </span>
  );
}
