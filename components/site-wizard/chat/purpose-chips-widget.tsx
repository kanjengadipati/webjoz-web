"use client";

import React from "react";
import {
  Briefcase,
  Building2,
  Landmark,
  User,
  Handshake,
  Layers,
  UserStar,
  MoreHorizontal,
  UtensilsCrossed,
  ShoppingBag,
  CalendarCheck,
  BedDouble,
  Store,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PortfolioGoal, SitePurpose } from "../types";
import type { ArchetypeChip } from "../archetype-meta";

interface PurposeChipsWidgetProps {
  isLocked: boolean;
  selectedPurpose: SitePurpose | null;
  t: (key: string, fallback?: string) => string;
  onSelect: (purpose: SitePurpose) => void;
}

export const PURPOSE_OPTIONS: {
  value: SitePurpose;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "business", labelKey: "dashboard.wizard.purposeBusiness", fallback: "Usaha", icon: Briefcase },
  { value: "company_profile", labelKey: "dashboard.wizard.purposeCompany", fallback: "Profil perusahaan", icon: Building2 },
  { value: "institution", labelKey: "dashboard.wizard.purposeInstitution", fallback: "Instansi", icon: Landmark },
  { value: "personal", labelKey: "dashboard.wizard.purposePersonal", fallback: "Pribadi / Portofolio", icon: User },
  { value: "other", labelKey: "dashboard.wizard.purposeOther", fallback: "Lainnya", icon: MoreHorizontal },
];

export const PERSONAL_SUB_OPTIONS: {
  goal: PortfolioGoal;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { goal: "hire", labelKey: "dashboard.wizard.purposePersonalHire", fallback: "Cari kerja", icon: Briefcase },
  { goal: "clients", labelKey: "dashboard.wizard.purposePersonalClients", fallback: "Cari klien & proyek", icon: Handshake },
  { goal: "both", labelKey: "dashboard.wizard.purposePersonalBoth", fallback: "Kerja & klien", icon: Layers },
  { goal: "brand", labelKey: "dashboard.wizard.purposePersonalBrand", fallback: "Bangun personal brand", icon: UserStar },
];

/**
 * Chat ke-2: "Untuk apa website ini?"
 * Memunculkan 5 chip utama. Klik "Pribadi" langsung call onSelect("personal")
 * tanpa expand lokal — sub-goal personal muncul sebagai AI bubble terpisah.
 */
export function PurposeChipsWidget({
  isLocked,
  selectedPurpose,
  t,
  onSelect,
}: PurposeChipsWidgetProps) {
  const [clickedPurpose, setClickedPurpose] = React.useState<SitePurpose | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const locked = isLocked;
  const activeSelected = selectedPurpose ?? clickedPurpose;

  if (activeSelected && !expanded) {
    const selectedOpt = PURPOSE_OPTIONS.find((o) => o.value === activeSelected);
    if (selectedOpt) {
      const Icon = selectedOpt.icon;
      return (
        <div className="animate-in motion-reduce:animate-none fade-in duration-200 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={locked}
            onClick={() => !locked && setExpanded(true)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-white bg-white text-slate-950 px-3.5 py-2 text-[13px] font-semibold shadow-sm transition-all duration-200 focus:outline-none",
              locked ? "cursor-default" : "cursor-pointer hover:bg-white/90"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{t(selectedOpt.labelKey, selectedOpt.fallback)}</span>
            {!locked && (
              <span className="text-[11px] font-medium text-slate-500 ml-0.5">
                · {t("dashboard.wizard.changeChoice", "Ubah")}
              </span>
            )}
          </button>
        </div>
      );
    }
  }

  return (
    <div className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex flex-wrap gap-2">
        {PURPOSE_OPTIONS
          .map((opt) => {
            const Icon = opt.icon;
            const isSelected = activeSelected === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={locked}
                onClick={() => {
                  if (locked) return;
                  setExpanded(false);
                  setClickedPurpose(opt.value);
                  onSelect(opt.value);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 focus:outline-none",
                  isSelected
                    ? "border-white bg-white text-slate-950 shadow-sm"
                    : locked
                    ? "border-white/10 bg-white/[0.03] text-slate-500 opacity-50 cursor-not-allowed"
                    : "border-white/[0.10] bg-white/[0.05] text-slate-100 hover:bg-white/[0.10] hover:border-white/25 cursor-pointer active:scale-[0.98]"
                )}
              >
                <Icon className={cn("h-3.5 w-3.5 shrink-0", isSelected ? "text-slate-950" : "text-slate-400")} aria-hidden="true" />
                <span>{t(opt.labelKey, opt.fallback)}</span>
              </button>
            );
          })}
      </div>
    </div>
  );
}

/** Chip-only sub-goal widget untuk "Pribadi" – inline, tanpa card wrapper */
export function PersonalSubgoalChipsWidget({
  isLocked,
  selectedGoal,
  t,
  onSelect,
}: {
  isLocked: boolean;
  selectedGoal: PortfolioGoal | null;
  t: (key: string, fallback?: string) => string;
  onSelect: (goal: PortfolioGoal) => void;
}) {
  const [clickedGoal, setClickedGoal] = React.useState<PortfolioGoal | null>(null);
  const locked = isLocked;
  const activeGoal = selectedGoal ?? clickedGoal;

  return (
    <div className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-300 flex flex-wrap gap-2">
      {PERSONAL_SUB_OPTIONS
        .map((sub) => {
          const SubIcon = sub.icon;
          const isSubSelected = activeGoal === sub.goal;
          return (
            <button
              key={sub.goal}
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) return;
                setClickedGoal(sub.goal);
                onSelect(sub.goal);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 focus:outline-none",
                isSubSelected
                  ? "border-white bg-white text-slate-950 shadow-sm"
                  : locked
                  ? "border-white/10 bg-white/[0.03] text-slate-500 opacity-50 cursor-not-allowed"
                  : "border-white/[0.10] bg-white/[0.05] text-slate-100 hover:bg-white/[0.10] hover:border-white/25 cursor-pointer active:scale-[0.98]"
              )}
            >
              <SubIcon className={cn("h-3.5 w-3.5 shrink-0", isSubSelected ? "text-slate-950" : "text-slate-400")} aria-hidden="true" />
              <span>{t(sub.labelKey, sub.fallback)}</span>
            </button>
          );
        })}
    </div>
  );
}

/** Ikon chip jenis usaha per archetype. Archetype baru tanpa ikon memakai Store. */
const BUSINESS_KIND_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  food_venue: UtensilsCrossed,
  retail_catalog: ShoppingBag,
  booking_service: CalendarCheck,
  lodging: BedDouble,
};

/** Fallback teks chip bila terjemahan `dashboard.wizard.archetypeChip.<id>` belum ada. */
export function businessKindLabel(
  chip: ArchetypeChip,
  t: (key: string, fallback?: string) => string
): string {
  return t(`dashboard.wizard.archetypeChip.${chip.id}`, chip.label);
}

/**
 * Chip jenis usaha untuk "Usaha" (chat ke-3, hanya jalur Usaha). Daftar chip berasal dari
 * API (purpose_groups/purpose_rank). Memilih chip menyimpan archetype sebagai petunjuk
 * lunak; "Belum yakin" lanjut tanpa petunjuk dan AI menyimpulkan dari deskripsi.
 */
export function BusinessKindChipsWidget({
  isLocked,
  selectedKind,
  chips,
  t,
  onSelect,
}: {
  isLocked: boolean;
  /** Archetype yang tersimpan (petunjuk). null = belum memilih / memilih "Belum yakin". */
  selectedKind: string | null;
  chips: ArchetypeChip[];
  t: (key: string, fallback?: string) => string;
  /** archetype ID, atau "" untuk "Belum yakin". */
  onSelect: (archetypeId: string) => void;
}) {
  const [clicked, setClicked] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const locked = isLocked;
  const active = clicked ?? selectedKind;

  const options: { id: string; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    ...chips.flatMap((c) => {
      const base = { id: c.id, label: businessKindLabel(c, t), Icon: BUSINESS_KIND_ICONS[c.id] ?? Store };
      if (c.id === "retail_catalog") {
        return [
          base,
          { id: "retail_catalog_physical", label: t("dashboard.wizard.businessKindRetailPhysical", "Toko Retail"), Icon: Store },
        ];
      }
      return [base];
    }),
    { id: "", label: t("dashboard.wizard.businessKindUnsure", "Belum yakin"), Icon: HelpCircle },
  ];

  if (active !== null && !expanded) {
    const selectedOpt = options.find((o) => o.id === active);
    if (selectedOpt) {
      const { Icon, label } = selectedOpt;
      return (
        <div className="animate-in motion-reduce:animate-none fade-in duration-200 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={locked}
            onClick={() => !locked && setExpanded(true)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-white bg-white text-slate-950 px-3.5 py-2 text-[13px] font-semibold shadow-sm transition-all duration-200 focus:outline-none",
              locked ? "cursor-default" : "cursor-pointer hover:bg-white/90"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
            {!locked && (
              <span className="text-[11px] font-medium text-slate-500 ml-0.5">
                · {t("dashboard.wizard.changeChoice", "Ubah")}
              </span>
            )}
          </button>
        </div>
      );
    }
  }

  return (
    <div
      role="group"
      aria-label={t("dashboard.wizard.businessKindPrompt", "Usaha seperti apa yang Anda jalankan?")}
      className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-300 flex flex-wrap gap-2"
    >
      {options.map(({ id, label, Icon }) => {
        const isSelected = active !== null && active === id;
        return (
          <button
            key={id || "unsure"}
            type="button"
            disabled={locked}
            onClick={() => {
              if (locked) return;
              setExpanded(false);
              setClicked(id);
              onSelect(id);
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 focus:outline-none",
              isSelected
                ? "border-white bg-white text-slate-950 shadow-sm"
                : locked
                ? "border-white/10 bg-white/[0.03] text-slate-500 opacity-50 cursor-not-allowed"
                : "border-white/[0.10] bg-white/[0.05] text-slate-100 hover:bg-white/[0.10] hover:border-white/25 cursor-pointer active:scale-[0.98]"
            )}
          >
            <Icon className={cn("h-3.5 w-3.5 shrink-0", isSelected ? "text-slate-950" : "text-slate-400")} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
