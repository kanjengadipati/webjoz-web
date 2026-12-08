"use client";

import React from "react";
import { Briefcase, Building2, Landmark, User, Handshake, Award, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PortfolioGoal, SitePurpose } from "../types";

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
  { value: "personal", labelKey: "dashboard.wizard.purposePersonal", fallback: "Pribadi", icon: User },
  { value: "other", labelKey: "dashboard.wizard.purposeOther", fallback: "Lainnya", icon: MoreHorizontal },
];

export const PERSONAL_SUB_OPTIONS: {
  goal: PortfolioGoal;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { goal: "hire", labelKey: "dashboard.wizard.purposePersonalHire", fallback: "Cari Kerja", icon: Briefcase },
  { goal: "clients", labelKey: "dashboard.wizard.purposePersonalClients", fallback: "Freelance & Klien", icon: Handshake },
  { goal: "both", labelKey: "dashboard.wizard.purposePersonalBrand", fallback: "Personal Brand", icon: Award },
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
  const locked = isLocked || clickedPurpose !== null;
  const activeSelected = selectedPurpose ?? clickedPurpose;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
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
  const locked = isLocked || clickedGoal !== null;
  const activeGoal = selectedGoal ?? clickedGoal;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-wrap gap-2">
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
