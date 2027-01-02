"use client";

import React from "react";
import { Sparkles, Briefcase, Check, Handshake, Layers } from "lucide-react";
import { SparkleGenAI } from "webjoz-ui";
import { cn } from "@/lib/utils";
import type { PortfolioGoal } from "./types";

interface PortfolioGoalWidgetProps {
  isLocked: boolean;
  selectedGoal: PortfolioGoal;
  recommendedGoal: PortfolioGoal | null;
  labels: Record<PortfolioGoal, string>;
  badgeText: string;
  hint: string;
  chosenText: string;
  detailsText: string;
  skipText: string;
  continueText: string;
  hasDetails: boolean;
  onSelect: (goal: PortfolioGoal) => void;
  onOpenDetails: () => void;
  onContinue: () => void;
}

const GOAL_ICONS: Record<PortfolioGoal, React.ComponentType<{ className?: string }>> = {
  hire: Briefcase,
  clients: Handshake,
  both: Layers,
  brand: Sparkles,
};

/** Widget pilihan tujuan portofolio. Hanya tampil untuk portofolio perorangan. */
export function PortfolioGoalWidget({
  isLocked,
  selectedGoal,
  recommendedGoal,
  labels,
  badgeText,
  hint,
  chosenText,
  detailsText,
  skipText,
  continueText,
  hasDetails,
  onSelect,
  onOpenDetails,
  onContinue,
}: PortfolioGoalWidgetProps) {
  const goals: PortfolioGoal[] = ["hire", "clients", "both", "brand"];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {goals.map((goal) => {
          const Icon = GOAL_ICONS[goal];
          const isSelected = selectedGoal === goal;
          const isRecommended = recommendedGoal === goal;
          return (
            <button
              key={goal}
              type="button"
              disabled={isLocked}
              onClick={() => !isLocked && onSelect(goal)}
              className={cn(
                "group relative inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-left transition-all duration-200 focus:outline-none",
                isSelected
                  ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-md shadow-primary/15"
                  : isLocked
                  ? "border-border/50 bg-muted/30 opacity-50 cursor-not-allowed"
                  : "border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/20 cursor-pointer active:scale-[0.99]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0 text-zinc-200" aria-hidden="true" />
              <span className="text-[13px] font-semibold text-white leading-snug">{labels[goal]}</span>
              {isRecommended && !isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-zinc-200 ring-1 ring-white/15">
                  <SparkleGenAI className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  {badgeText}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isLocked && <p className="text-[10px] text-slate-500 px-0.5">{chosenText}</p>}

      {!isLocked && (
        <>
          <p className="text-[10px] text-slate-500 px-0.5">{hint}</p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onOpenDetails}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-white/15 bg-white/[0.04] text-[11px] font-semibold text-white hover:bg-white/[0.09] transition-colors cursor-pointer"
            >
              {hasDetails && <Check className="h-3 w-3" aria-hidden="true" />}
              {detailsText}
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="h-8 px-3 rounded-lg bg-white/90 text-[11px] font-bold text-slate-900 hover:bg-white transition-colors cursor-pointer"
            >
              {continueText}
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="h-8 px-2 text-[11px] font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              {skipText}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
