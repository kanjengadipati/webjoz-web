"use client";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

interface InlineContactDialogProps {
  field: "email" | "phone";
  initialValue: string;
  language?: string;
  onSave: (value: string) => void;
  onClose: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-()]{6,}$/;

export function InlineContactDialog({
  field,
  initialValue,
  language = "id",
  onSave,
  onClose,
}: InlineContactDialogProps) {
  const isEN = language === "en";
  const isEmail = field === "email";
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSave = () => {
    const trimmed = value.trim();
    if (trimmed) {
      if (isEmail && !EMAIL_RE.test(trimmed)) {
        setError(isEN ? "Please enter a valid email address." : "Masukkan alamat email yang valid.");
        return;
      }
      if (!isEmail && !PHONE_RE.test(trimmed)) {
        setError(isEN ? "Use digits only (may include +, space, -)." : "Gunakan angka saja (boleh +, spasi, -).");
        return;
      }
    }
    onSave(trimmed);
    onClose();
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {isEmail
              ? isEN ? "Edit Email" : "Edit Email"
              : isEN ? "Edit WhatsApp / Phone" : "Edit WhatsApp / Telepon"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEN ? "Close" : "Tutup"}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={inputRef}
          type={isEmail ? "email" : "tel"}
          inputMode={isEmail ? "email" : "tel"}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder={isEmail ? "nama@email.com" : "0812-3456-7890"}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-sky-400"
        />

        {error && <p className="mt-1.5 text-xs font-medium text-red-500">{error}</p>}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isEN ? "Cancel" : "Batal"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400"
          >
            <Check className="h-3.5 w-3.5" />
            {isEN ? "Save" : "Simpan"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
