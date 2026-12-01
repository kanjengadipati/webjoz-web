"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";

export interface EditableActionLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Aktifkan perilaku editor (popover touch Edit Teks / Buka Link & group/inline). */
  editable?: boolean;
  /** Bahasa UI untuk label popover ("id" | "en"). */
  language?: string;
  children: React.ReactNode;
}

/**
 * Wrapper untuk tombol aksi (<a href=...>) yang berisi InlineText.
 * - Di preview/live (!editable): merender <a> biasa tanpa wrapper tambahan.
 * - Di editor (editable): menambahkan mini popover (Edit Teks | Buka Link) saat
 *   tap di perangkat sentuh (hover: none) agar tidak salah tap ke link.
 */
export function EditableActionLink({
  editable = false,
  language,
  href = "",
  target,
  className = "",
  onClick,
  children,
  ...rest
}: EditableActionLinkProps) {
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

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || !editable) return;

    const isTouchDevice =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none), (max-width: 767px)").matches;
    if (!isTouchDevice) return;

    const active = document.activeElement as HTMLElement | null;
    if (active && containerRef.current?.contains(active) && active.isContentEditable) {
      return;
    }

    e.preventDefault();
    setTouchMenuOpen((prev) => !prev);
  };

  const triggerEditText = () => {
    setTouchMenuOpen(false);
    const el = containerRef.current?.querySelector<HTMLElement>("[contenteditable]");
    el?.focus();
  };

  const triggerOpenLink = () => {
    setTouchMenuOpen(false);
    if (!href) return;
    if (target === "_blank") {
      window.open(href, "_blank", "noopener");
      return;
    }
    if (href.startsWith("#")) {
      const targetEl = document.getElementById(href.slice(1));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.location.href = href;
  };

  if (!editable) {
    return (
      <a href={href} target={target} className={className} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <span ref={containerRef} className="relative inline-flex items-center">
      <a
        href={href}
        target={target}
        className={`${className} !overflow-visible group/inline${touchMenuOpen ? " [&_[data-inline-pencil]]:hidden" : ""}`}
        onClick={handleLinkClick}
        {...rest}
      >
        {children}
      </a>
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
            onClick={triggerOpenLink}
            aria-label={isEN ? "Open Link" : "Buka Link"}
            title={isEN ? "Open Link" : "Buka Link"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-900/95 text-slate-200 shadow-md hover:bg-slate-800 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </span>
  );
}
