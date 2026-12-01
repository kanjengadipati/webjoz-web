"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";

interface WizardSheetProps {
  open: boolean;
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  /** Max height of the sheet, default "60dvh" */
  maxHeight?: string;
  /** Accessible dialog label, defaults to string title */
  ariaLabel?: string;
}

/**
 * Reusable bottom-sheet base for all wizard drawers.
 * Handles: backdrop tap-to-close, handle bar, header with ✕ button,
 * slide-in animation, safe-area padding.
 */
export function WizardSheet({
  open,
  title,
  onClose,
  children,
  maxHeight = "60dvh",
  ariaLabel,
}: WizardSheetProps) {
  const { locale } = useI18n();
  if (!open) return null;

  return (
    <>
      {/* Backdrop — pointer-events-none so the preview canvas behind stays scrollable.
          Tap-to-close is handled by the handle bar above. */}
      <div
        className="fixed inset-0 z-40 pointer-events-none"
        aria-hidden="true"
      />

      {/* Sheet */}
      <div
        role="dialog"
        aria-label={ariaLabel ?? (typeof title === "string" ? title : undefined)}
        className="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl bg-sidebar text-sidebar-foreground border-t border-border shadow-2xl animate-in slide-in-from-bottom duration-300"
        style={{ maxHeight, paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {/* Handle bar — tap to close */}
        <button
          type="button"
          onClick={onClose}
          className="flex flex-col items-center justify-center pt-3 pb-2 w-full shrink-0 cursor-pointer group"
          aria-label={locale === "en" ? "Close" : "Tutup"}
        >
          <div className="h-1 w-10 rounded-full bg-sidebar-muted-foreground/30 group-active:bg-sidebar-muted-foreground/60 transition-colors" />
        </button>

        {/* Header */}
        <div className="flex items-center px-4 py-2 shrink-0">
          <p className="text-sm font-bold text-sidebar-foreground flex-1">{title}</p>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 flex items-center justify-center w-7 h-7 rounded-full text-sidebar-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-muted/60 transition-colors cursor-pointer"
            aria-label={locale === "en" ? "Close" : "Tutup"}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {children}
        </div>
      </div>
    </>
  );
}
