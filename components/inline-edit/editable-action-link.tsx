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
      typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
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
        className={`${className} !overflow-visible group/inline`}
        onClick={handleLinkClick}
        {...rest}
      >
        {children}
      </a>
      {touchMenuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-50 flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/95 p-1 text-xs font-medium text-white shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 whitespace-nowrap"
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
            onClick={triggerOpenLink}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <ExternalLink className="h-3 w-3" />
            <span>{isEN ? "Open Link" : "Buka Link"}</span>
          </button>
        </div>
      )}
    </span>
  );
}
