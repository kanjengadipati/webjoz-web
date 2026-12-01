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
      typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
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
        className={`${className} !overflow-visible group/inline`}
        onClick={handleButtonClick}
        {...rest}
      >
        {children}
      </button>
      {touchMenuOpen && (
        <div
          role="menu"
          className="absolute left-0 top-full mt-2 z-50 flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/95 p-1 text-xs font-medium text-white shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 whitespace-nowrap"
        >
          <button
            type="button"
            onClick={triggerEditText}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-white/15 active:scale-95 transition-all cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
            <span>{isEN ? "Edit Text" : "Edit Teks"}</span>
          </button>
          <button
            type="button"
            onClick={triggerAction}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <Check className="h-3 w-3" />
            <span>{actionLabel || (isEN ? "Select" : "Pilih")}</span>
          </button>
        </div>
      )}
    </span>
  );
}
