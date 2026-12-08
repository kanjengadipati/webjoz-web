"use client";

import React, { useCallback, useRef, useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import {
  TouchEditMenu,
  TouchEditMenuButton,
  findInlinePencil,
  isEditingInside,
  startInlineEdit,
  useTouchEditMode,
} from "./touch-edit-menu";
import { ownerDoc } from "@/lib/frame-dom";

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
 * - Di editor (editable) desktop: klik teks mengedit lewat pensil, link tidak ikut terbuka.
 * - Di editor (editable) sentuh/sempit: tap memunculkan popover (Edit Teks | Buka Link)
 *   sehingga edit teks dan membuka link bisa dipilih tanpa salah tap.
 * - Saat teks sedang diedit, tap di dalam teks hanya memindahkan kursor — link TIDAK terbuka.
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
  const touchMode = useTouchEditMode(containerRef);
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setTouchMenuOpen(false), []);

  // Tap kursor di dalam teks yang sedang diedit: InlineText hanya stopPropagation,
  // aksi default <a> (navigasi/buka tab) tetap jalan kecuali dicegah di sini (capture).
  const handleClickCapture = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (editable && isEditingInside(containerRef.current)) e.preventDefault();
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!editable || !touchMode) {
      onClick?.(e);
      return;
    }
    if (isEditingInside(containerRef.current)) {
      e.preventDefault();
      return;
    }
    // Tidak ada teks yang bisa diedit di dalam link ini → perilaku link normal.
    if (!findInlinePencil(containerRef.current)) {
      onClick?.(e);
      return;
    }
    e.preventDefault();
    setTouchMenuOpen((prev) => !prev);
  };

  const triggerEditText = () => {
    setTouchMenuOpen(false);
    startInlineEdit(containerRef.current);
  };

  const triggerOpenLink = () => {
    setTouchMenuOpen(false);
    if (!href) return;
    const doc = ownerDoc(containerRef.current);
    const inFrame = doc !== document; // preview wizard
    if (target === "_blank" || (inFrame && !href.startsWith("#"))) {
      window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    if (href.startsWith("#")) {
      doc.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" });
      return; // anchor tidak ada: jangan navigasi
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
        className={`${className} !overflow-visible group/inline ${
          touchMode ? "[&_[data-inline-pencil]]:hidden" : ""
        }`}
        onClickCapture={handleClickCapture}
        onClick={handleLinkClick}
        {...rest}
      >
        {children}
      </a>
      {touchMenuOpen && (
        <TouchEditMenu anchorRef={containerRef} onClose={closeMenu}>
          <TouchEditMenuButton label={isEN ? "Edit Text" : "Edit Teks"} onClick={triggerEditText}>
            <Pencil className="h-4 w-4" />
          </TouchEditMenuButton>
          <TouchEditMenuButton
            label={isEN ? "Open Link" : "Buka Link"}
            onClick={triggerOpenLink}
            muted
          >
            <ExternalLink className="h-4 w-4" />
          </TouchEditMenuButton>
        </TouchEditMenu>
      )}
    </span>
  );
}
