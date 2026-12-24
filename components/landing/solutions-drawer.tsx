"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Building2, Briefcase, LayoutGrid, Store, X } from "lucide-react";
import type { ComponentType } from "react";
import { LANDING_PURPOSES, type LandingLang } from "@/lib/landing-purposes";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  store: Store,
  portfolio: Briefcase,
  company: Building2,
};

const UI = {
  id: { title: "Solusi", close: "Tutup", learn: "Pelajari", create: "Buat", examples: "Lihat contoh template", examplesHint: "Jelajahi desain siap pakai" },
  en: { title: "Solutions", close: "Close", learn: "Learn more", create: "Create", examples: "Browse template examples", examplesHint: "Ready-made designs" },
} as const;

const SPRING = { type: "spring", stiffness: 380, damping: 36 } as const;

/**
 * Mobile "Solusi" drawer. The list comes from LANDING_PURPOSES, so a new solution only needs
 * a registry entry (plus an icon in ICONS and a `tagline` in its copy).
 */
export function SolutionsDrawer({
  open,
  onClose,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  lang: LandingLang;
}) {
  const reduce = useReducedMotion();
  const ui = UI[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="md:hidden fixed inset-0 z-[110] flex items-end">
          <motion.div
            key="backdrop"
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={ui.title}
            className="relative w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-border bg-card shadow-2xl"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0.12 } : SPRING}
            drag={reduce ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
          >
            <div className="sticky top-0 z-10 bg-card px-5 pt-3 pb-2">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{ui.title}</span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={ui.close}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <ul className="space-y-3 px-5 pt-1">
              {LANDING_PURPOSES.map((p, i) => {
                const Icon = ICONS[p.id] ?? LayoutGrid;
                const copy = p.copy[lang];
                return (
                  <motion.li
                    key={p.id}
                    className="rounded-2xl border border-border bg-background p-4"
                    initial={reduce ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reduce ? { duration: 0 } : { ...SPRING, delay: 0.05 + i * 0.05 }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 dark:bg-white/10">
                        <SculptedPurposeIcon id={p.id} className="w-6 h-6" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">{copy.linkLabel}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {copy.tagline ?? copy.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link
                        href={p.path[lang]}
                        onClick={onClose}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted/50"
                      >
                        {ui.learn}
                        <ArrowRight className="size-3.5" />
                      </Link>
                      <Link
                        href={`/create?for=${p.preset}`}
                        onClick={onClose}
                        className="flex flex-1 items-center justify-center rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background hover:opacity-90"
                      >
                        {ui.create}
                      </Link>
                    </div>
                  </motion.li>
                );
              })}
            </ul>

            <div className="px-5 pt-3">
              <Link
                href={lang === "en" ? "/en#examples" : "#examples"}
                onClick={onClose}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-3 text-foreground hover:bg-muted/50"
              >
                <LayoutGrid className="size-5 text-muted-foreground" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{ui.examples}</span>
                  <span className="block text-xs text-muted-foreground">{ui.examplesHint}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
