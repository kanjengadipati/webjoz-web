"use client";

import React, { useState, useEffect } from "react";
import { normalizeWebUrl } from "@/lib/safe-url";
import { Link2, Check, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

export interface InlineEmbedProps {
  section: string;
  fieldKey: string;
  url?: string | null;
  placeholder?: string;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function InlineEmbed({
  section,
  fieldKey,
  url,
  placeholder = "https://...",
  onUpdateField,
  isEditorMode = false,
  className = "",
  children,
}: InlineEmbedProps) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(url || "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [draft, editing]);

  if (!isEditorMode || !onUpdateField) {
    return <div className={className}>{children}</div>;
  }

  const handleSave = () => {
    const normalized = normalizeWebUrl(draft);
    if (normalized === null) {
      setError(isEN ? "Invalid URL. Use an http:// or https:// address." : "URL tidak valid. Gunakan alamat http:// atau https://.");
      return;
    }
    onUpdateField(section, fieldKey, normalized);
    setEditing(false);
  };

  return (
    <div className={`group/embed relative ${className}`} onClick={(e) => e.stopPropagation()}>
      {children}

      {!editing ? (
        <button
          type="button"
          onClick={() => {
            setDraft(url || "");
            setEditing(true);
          }}
          title={isEN ? "Edit embed URL" : "Edit URL embed"}
          aria-label={isEN ? "Edit embed URL" : "Edit URL embed"}
          className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-full bg-slate-900/90 text-slate-200 hover:text-white border border-white/15 px-2.5 py-1 text-[11px] font-medium shadow-lg backdrop-blur-md opacity-0 pointer-events-none group-hover/embed:opacity-100 group-hover/embed:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-opacity cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          <span>{isEN ? "Edit URL" : "Ubah URL"}</span>
        </button>
      ) : (
        <div className="absolute top-2.5 right-2.5 left-2.5 z-30 flex items-center gap-1.5 rounded-xl bg-slate-900/95 text-white border border-white/20 p-2 shadow-xl backdrop-blur-md">
          <input
            type="url"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") setEditing(false);
            }}
            placeholder={placeholder}
            autoFocus
            className="flex-1 min-w-0 bg-white/10 rounded-lg px-2.5 py-1 text-xs text-white placeholder:text-slate-400 outline-none"
          />
          <button
            type="button"
            onClick={handleSave}
            aria-label={isEN ? "Save" : "Simpan"}
            className="p-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            aria-label={isEN ? "Cancel" : "Batal"}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          {error && (
            <div role="alert" className="absolute left-0 right-0 top-full mt-1 rounded-md bg-red-600/95 px-2 py-1 text-[10px] text-white shadow-lg">
              {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
