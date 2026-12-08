"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Star, Zap, Shield, Award, Heart, CheckCircle, Clock, Globe, Users, TrendingUp,
  Leaf, Flame, Lightbulb, Target, Truck, ThumbsUp, Lock, Phone, Mail, MapPin,
  Camera, Utensils, Coffee, ShoppingBag, Wrench, Stethoscope, BookOpen, Home,
  Building2, Briefcase, Sparkles, Compass, Layers, Palette, Code2, Smile,
  Gift, Music, Dumbbell, Scissors, Car, Plane, Search, X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useEditCapabilities } from "@/components/sections/editor-chrome-context";
import { inlineStrings } from "./inline-strings";
import { ownerDoc, ownerWin, outsideDocs } from "@/lib/frame-dom";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Star, Zap, Shield, Award, Heart, CheckCircle, Clock, Globe, Users, TrendingUp,
  Leaf, Flame, Lightbulb, Target, Truck, ThumbsUp, Lock, Phone, Mail, MapPin,
  Camera, Utensils, Coffee, ShoppingBag, Wrench, Stethoscope, BookOpen, Home,
  Building2, Briefcase, Sparkles, Compass, Layers, Palette, Code2, Smile,
  Gift, Music, Dumbbell, Scissors, Car, Plane,
};

const ICON_NAMES = Object.keys(ICON_MAP);

export interface InlineIconProps {
  section: string;
  fieldKey: string;
  iconName?: string | null;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function InlineIcon({
  section,
  fieldKey,
  iconName,
  onUpdateField,
  isEditorMode = false,
  className = "",
  children,
}: InlineIconProps) {
  const { locale } = useI18n();
  const s = inlineStrings(locale);
  // Icon picker is dashboard-only (its popover portals to the top document,
  // which misplaces it inside the wizard's iframe preview).
  const { icon: canPickIcon } = useEditCapabilities();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = containerRef.current;
    const win = ownerWin(el);
    const rect = el?.getBoundingClientRect();
    if (rect) {
      const left = Math.min(rect.left, win.innerWidth - 272);
      const top = Math.min(rect.bottom + 8, win.innerHeight - 260);
      setPos({ top: Math.max(8, top), left: Math.max(8, left) });
    }
    const docs = outsideDocs(el);
    const onDown = (e: Event) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onScroll = () => setOpen(false);
    docs.forEach((d) => {
      d.addEventListener("pointerdown", onDown);
      d.addEventListener("keydown", onKey as EventListener);
    });
    win.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      docs.forEach((d) => {
        d.removeEventListener("pointerdown", onDown);
        d.removeEventListener("keydown", onKey as EventListener);
      });
      win.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [open]);

  if (!isEditorMode || !canPickIcon || !onUpdateField) {
    return <>{children}</>;
  }

  const filtered = query.trim()
    ? ICON_NAMES.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase()))
    : ICON_NAMES;

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title={s("changeIcon")}
        aria-label={s("changeIcon")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex items-center justify-center rounded-lg transition-all cursor-pointer hover:ring-2 hover:ring-primary/60 focus:outline-none focus:ring-2 focus:ring-primary"
      >
        {children}
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={s("changeIcon")}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-[9999] w-64 rounded-xl border border-border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-2.5 space-y-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={s("searchIcon")}
              className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 gap-1 max-h-44 overflow-y-auto">
            {filtered.map((name) => {
              const IconComp = ICON_MAP[name];
              const active = iconName?.toLowerCase() === name.toLowerCase();
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  onClick={() => {
                    onUpdateField(section, fieldKey, name);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <IconComp className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>,
        // eslint-disable-next-line react-hooks/refs -- portal butuh node dokumen pemilik saat render
        ownerDoc(containerRef.current).body,
      )}
    </div>
  );
}
