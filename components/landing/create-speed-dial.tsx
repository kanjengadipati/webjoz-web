"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Building2, Briefcase, Landmark, Plus, Store } from "lucide-react";
import type { ComponentType } from "react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

export type SpeedDialLang = "id" | "en";

interface DialItem {
  id: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  label: Record<SpeedDialLang, string>;
}

/** "Buat" menu of the mobile bottom nav: each item opens the wizard with that preset. */
export const CREATE_DIAL_ITEMS: DialItem[] = [
  { id: "other", href: "/create", icon: SparkleIcon, label: { id: "Custom", en: "Custom" } },
  { id: "institution", href: "/create?for=institution", icon: Landmark, label: { id: "Instansi", en: "Institution" } },
  { id: "company", href: "/create?for=company", icon: Building2, label: { id: "Company profile", en: "Company profile" } },
  { id: "portfolio", href: "/create?for=portfolio", icon: Briefcase, label: { id: "Portofolio", en: "Portfolio" } },
  { id: "store", href: "/create?for=store", icon: Store, label: { id: "Toko online", en: "Online store" } },
];

// Horizontal drift per item (px) so the stack bends into an arc rather than a column.
const ARC_X = [0, 10, 22, 36, 52];
const STEP = 68; // vertical distance between items (px)

const SPRING = { type: "spring", stiffness: 420, damping: 28, mass: 0.8 } as const;

/** The "+" button for the bottom nav: rotates into an "x" while the menu is open. */
export function CreateDialButton({
  open,
  label,
  onToggle,
}: {
  open: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      className="flex flex-col items-center group cursor-pointer"
    >
      <motion.div
        whileTap={{ scale: 0.92 }}
        className="size-12 rounded-full flex items-center justify-center shadow-lg ring-4 ring-[#1c1c1e] bg-white text-black"
      >
        <motion.span animate={{ rotate: open ? 135 : 0 }} transition={SPRING} className="flex">
          <Plus className="size-6" strokeWidth={2.5} />
        </motion.span>
      </motion.div>
      <span className="text-[10px] font-bold text-white mt-0.5 leading-none">{label}</span>
    </button>
  );
}

export function CreateSpeedDial({
  open,
  onClose,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  lang: SpeedDialLang;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="md:hidden">
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          {/* Anchor: centered uniform-width pills stacked above the nav's "+" button. */}
          <div
            role="menu"
            className="fixed z-[55] left-1/2 -translate-x-1/2 flex flex-col-reverse items-center gap-2.5"
            style={{ bottom: "calc(env(safe-area-inset-bottom) + 5.6rem)" }}
          >
            {CREATE_DIAL_ITEMS.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.id}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.9 }}
                  transition={
                    reduce
                      ? { duration: 0.12 }
                      : { ...SPRING, delay: i * 0.04 }
                  }
                >
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={onClose}
                    className="group"
                  >
                    <motion.span
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex w-52 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#1c1c1e] pl-3 pr-2 py-2 text-sm font-semibold text-white shadow-xl ring-1 ring-white/15"
                    >
                      <span className="size-7 flex items-center justify-center shrink-0">
                        {item.id === "store" || item.id === "portfolio" || item.id === "company" || item.id === "institution" ? (
                          <SculptedPurposeIcon id={item.id} className="w-7 h-7" />
                        ) : (
                          <Icon className="size-5 text-white" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0 text-left truncate">{item.label[lang]}</span>
                      <span className="size-7 rounded-full bg-white/12 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="size-3.5 text-white" strokeWidth={2.25} />
                      </span>
                    </motion.span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
