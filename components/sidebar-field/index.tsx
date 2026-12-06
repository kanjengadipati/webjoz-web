"use client";

import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { Loader2, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { SIDEBAR_FIELD_CLASS } from "@/lib/editor-field-class";
import { rememberAutoValue } from "@/lib/sample-content";

// ─── Registry AI rewrite (reaktif, dengan kepemilikan) ───────────────────────
type SidebarAiRewriteFn = (section: string, fieldKey: string, currentValue: string) => Promise<string>;

let current: SidebarAiRewriteFn | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

/** Daftarkan handler. Fungsi yang dikembalikan hanya menghapus bila handler masih milik pemanggil. */
export function registerSidebarAiRewrite(fn: SidebarAiRewriteFn): () => void {
  current = fn;
  emit();
  return () => {
    if (current === fn) { current = null; emit(); }
  };
}

/** @deprecated Pakai registerSidebarAiRewrite. Dipertahankan agar import lama tidak pecah. */
export function setSidebarAiRewrite(fn: SidebarAiRewriteFn | null) {
  current = fn;
  emit();
}
export function getSidebarAiRewrite(): SidebarAiRewriteFn | null {
  return current;
}

const AI_MIN_WORDS = 4;

function cleanAiText(raw: string): string {
  let cleaned = raw.trim();
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

export interface SidebarFieldProps {
  section: string;
  fieldKey: string;
  value?: string | null;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  className?: string;
  inputClassName?: string;
  needsAttention?: boolean;
  hint?: string;
  disabled?: boolean;
  id?: string;
  undoCount?: number;
  onUndo?: () => void;
  rightAction?: React.ReactNode;
  onAiRewrite?: (section: string, fieldKey: string, currentValue: string) => Promise<string>;
}

export function SidebarField({
  section, fieldKey, value = "", onChange, label, placeholder, multiline = false, rows = 3,
  maxLength, className = "", inputClassName = "", needsAttention = false, hint,
  disabled = false, id, undoCount, onUndo, rightAction, onAiRewrite,
}: SidebarFieldProps) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const aiButtonPressedRef = useRef(false);

  const globalRewrite = useSyncExternalStore(subscribe, getSidebarAiRewrite, () => null);

  const [isFocused, setIsFocused] = useState(false);
  const [aiWriting, setAiWriting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const currentValue = value ?? "";
  const wordCount = currentValue.trim().split(/\s+/).filter(Boolean).length;

  const rewriteFn = onAiRewrite || globalRewrite;
  const canRewrite = !!rewriteFn && (multiline || wordCount >= AI_MIN_WORDS);
  const showAiBadge = canRewrite && (isFocused || aiWriting);

  useEffect(() => {
    if (!aiError) return;
    const timer = setTimeout(() => setAiError(null), 6000);
    return () => clearTimeout(timer);
  }, [aiError]);

  const handleBlur = () => {
    if (aiButtonPressedRef.current) return;
    setIsFocused(false);
  };

  const handleAiRewrite = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const btn = e.currentTarget;
    aiButtonPressedRef.current = false; // selalu reset, apa pun jalur keluarnya
    if (!rewriteFn || aiWriting || disabled) return;

    const liveText = inputRef.current?.value ?? currentValue;
    setAiWriting(true);
    setAiError(null);
    try {
      const result = await rewriteFn(section, fieldKey, liveText);
      if (typeof result === "string" && result.trim()) {
        const cleaned = cleanAiText(result);
        rememberAutoValue(cleaned);
        onChange(cleaned);
      }
    } catch (err: any) {
      setAiError(err?.message || (isEN ? "AI could not rewrite this text." : "AI gagal menulis ulang teks."));
    } finally {
      setAiWriting(false);
      const active = document.activeElement;
      if (!active || active === document.body || active === btn) {
        inputRef.current?.focus({ preventScroll: true });
      }
    }
  };

  const fieldId = id || `field-${section}.${fieldKey}`;
  const baseInputStyle = `${SIDEBAR_FIELD_CLASS} ${inputClassName} ${showAiBadge ? "pr-8" : ""}`;
  const undoTitle = isEN ? `Undo changes to this field (${undoCount}×)` : `Undo perubahan field ini (${undoCount} kali)`;
  const aiLabel = isEN ? "Rewrite with AI" : "Tulis ulang dengan AI";

  return (
    <div className={`space-y-1 ${className}`}>
      {(label || onUndo || rightAction) && (
        <div className="flex items-center justify-between gap-2">
          {/* label hanya berisi teks label: tombol di luar agar nama aksesibel input bersih */}
          <label
            htmlFor={fieldId}
            className="flex items-center gap-1 text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground"
          >
            {label}
            {needsAttention && (
              <>
                <span aria-hidden="true" className="text-amber-300">⚠️</span>
                <span className="sr-only">{isEN ? "Needs attention" : "Perlu perhatian"}</span>
              </>
            )}
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            {typeof undoCount === "number" && undoCount > 0 && onUndo && (
              <button
                type="button"
                onClick={onUndo}
                title={undoTitle}
                aria-label={undoTitle}
                className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-md bg-sidebar-muted text-sidebar-muted-foreground hover:text-sidebar-foreground transition-all cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {rightAction}
          </div>
        </div>
      )}

      <div className="relative w-full">
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            id={fieldId} rows={rows} maxLength={maxLength} value={currentValue}
            placeholder={placeholder} disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setIsFocused(true)} onBlur={handleBlur}
            className={`${baseInputStyle} resize-none`}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            id={fieldId} type="text" maxLength={maxLength} value={currentValue}
            placeholder={placeholder} disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setIsFocused(true)} onBlur={handleBlur}
            className={baseInputStyle}
          />
        )}

        {canRewrite && (
          <button
            type="button"
            // Mouse: cegah input kehilangan fokus. Sentuh/pointer: tandai agar blur tidak menyembunyikan tombol.
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={() => { aiButtonPressedRef.current = true; }}
            onPointerCancel={() => { aiButtonPressedRef.current = false; }}
            onPointerLeave={() => { aiButtonPressedRef.current = false; }}
            onBlur={() => { aiButtonPressedRef.current = false; setIsFocused(false); }}
            onClick={handleAiRewrite}
            disabled={aiWriting || disabled}
            aria-label={aiLabel}
            title={aiWriting ? (isEN ? "AI is writing..." : "AI sedang menulis...") : aiLabel}
            className={`absolute top-2 right-2 z-20 flex items-center justify-center w-6 h-6 sm:w-5 sm:h-5 rounded-full shadow-md border border-amber-400/70 transition-all duration-150 cursor-pointer
              before:absolute before:-inset-2 before:content-['']
              ${showAiBadge ? "opacity-100 scale-100" : "opacity-0 scale-75 pointer-events-none"}
              ${aiWriting
                ? "bg-amber-500 text-white cursor-wait"
                : "bg-slate-900/90 hover:bg-amber-500 text-amber-400 hover:text-white hover:border-amber-500 hover:scale-110 active:scale-95"}`}
          >
            {aiWriting ? <Loader2 className="w-3.5 h-3.5 sm:w-3 sm:h-3 animate-spin" /> : <SparkleIcon className="w-3.5 h-3.5 sm:w-3 sm:h-3" />}
          </button>
        )}

        {aiError && (
          <div
            role="alert"
            className="absolute -bottom-6 right-0 max-w-[85vw] sm:max-w-xs z-30 text-[10px] text-red-400 bg-slate-900/95 px-2 py-0.5 rounded shadow-lg whitespace-normal border border-red-500/30"
          >
            {aiError}
          </div>
        )}
      </div>

      {hint && <p className="text-[10px] text-sidebar-subtle-foreground leading-relaxed">{hint}</p>}
    </div>
  );
}
