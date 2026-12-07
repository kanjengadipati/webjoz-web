"use client";

import React, { useState, useRef, useEffect } from "react";
import { Plus, Trash2, Link2, Check, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { normalizeWebUrl } from "@/lib/safe-url";

export interface SocialLinkItem {
  platform: string;
  url: string;
}

export interface InlineSocialLinksProps {
  section: string;
  fieldKey?: string;
  links: SocialLinkItem[];
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  className?: string;
  children: React.ReactNode;
}

const PLATFORMS = ["instagram", "facebook", "tiktok", "youtube", "twitter", "linkedin", "whatsapp", "website"];

export function InlineSocialLinks({
  section,
  fieldKey = "social_links",
  links,
  onUpdateField,
  isEditorMode = false,
  className = "",
  children,
}: InlineSocialLinksProps) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SocialLinkItem[]>(links);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [draft, open]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(links);
  }, [links]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!isEditorMode || !onUpdateField) {
    return <>{children}</>;
  }

  const handleSave = () => {
    const cleaned: SocialLinkItem[] = [];
    for (const l of draft) {
      if (l.url.trim() === "") continue;
      const normalized = normalizeWebUrl(l.url);
      if (!normalized) {
        setError(isEN ? "Invalid URL. Use an http:// or https:// address." : "URL tidak valid. Gunakan alamat http:// atau https://.");
        return;
      }
      cleaned.push({ ...l, url: normalized });
    }
    onUpdateField(section, fieldKey, cleaned);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`group/social relative inline-flex items-center gap-1.5 ${className}`} onClick={(e) => e.stopPropagation()}>
      {children}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={isEN ? "Edit social links" : "Edit link sosial"}
        aria-label={isEN ? "Edit social links" : "Edit link sosial"}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-900/85 text-slate-200 hover:text-white border border-white/15 shadow-sm cursor-pointer transition-all hover:scale-105 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none group-hover/social:opacity-100 group-hover/social:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto"}`}
      >
        <Link2 className="w-3 h-3" />
      </button>

      {open && (
        <div
          className="absolute left-0 top-full mt-2 z-50 w-72 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl p-3 space-y-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">{isEN ? "Social Links" : "Link Sosial"}</span>
            <button
              type="button"
              onClick={() => setDraft((prev) => [...prev, { platform: "instagram", url: "" }])}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              {isEN ? "Add" : "Tambah"}
            </button>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {draft.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <select
                  value={item.platform}
                  onChange={(e) =>
                    setDraft((prev) => prev.map((x, i) => (i === idx ? { ...x, platform: e.target.value } : x)))
                  }
                  className="h-7 rounded-md border border-border bg-background px-1.5 text-[11px] outline-none"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  value={item.url}
                  onChange={(e) =>
                    setDraft((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                  }
                  placeholder="https://..."
                  className="h-7 flex-1 min-w-0 rounded-md border border-border bg-background px-2 text-[11px] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setDraft((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-muted-foreground hover:text-red-500 cursor-pointer"
                  aria-label={isEN ? "Remove" : "Hapus"}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          {error && (
            <p role="alert" className="text-[11px] text-red-500">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border border-border hover:bg-muted cursor-pointer"
            >
              <X className="w-3 h-3" />
              {isEN ? "Cancel" : "Batal"}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <Check className="w-3 h-3" />
              {isEN ? "Save" : "Simpan"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
