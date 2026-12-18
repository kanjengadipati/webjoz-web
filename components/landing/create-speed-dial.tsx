"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Building2, Briefcase, Landmark, Plus, Store } from "lucide-react";
import type { ComponentType } from "react";
import { SparkleIcon } from "@/components/sparkle-icon";

export type SpeedDialLang = "id" | "en";

interface DialItem {
  id: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  label: Record<SpeedDialLang, string>;
}

/** "Buat" menu of the mobile bottom nav: each item opens the wizard with that preset. */
export const CREATE_DIAL_ITEMS: DialItem[] = [
  { id: "other", href: "/create", icon: SparkleIcon, label: { id: "Mulai dari awal", en: "Start from scratch" } },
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
          {/* Anchor: centered above the nav's "+" button. */}
          <div
            role="menu"
            className="fixed z-[55] left-1/2 w-0"
            style={{ bottom: "calc(env(safe-area-inset-bottom) + 5.6rem)" }}
          >
            {CREATE_DIAL_ITEMS.map((item, i) => {
              const Icon = item.icon;
              const x = ARC_X[i] ?? 0;
              return (
                <motion.div
                  key={item.id}
                  className="absolute right-0 flex items-center gap-3"
                  style={{ bottom: i * STEP, marginRight: -(x + 24) }}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.4, rotate: -10 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.4, rotate: -10 }}
                  transition={
                    reduce
                      ? { duration: 0.12 }
                      : { ...SPRING, delay: i * 0.045 }
                  }
                >
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={onClose}
                    className="group"
                  >
                    <motion.span
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      className="inline-flex items-center gap-3 whitespace-nowrap rounded-full bg-[#1c1c1e] pl-5 pr-2 py-2 text-base font-semibold text-white shadow-xl ring-1 ring-white/15"
                    >
                      <span>{item.label[lang]}</span>
                      <span className="size-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        <Icon className="size-4.5 text-white" />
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
