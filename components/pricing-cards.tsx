"use client";

import { Button, Card } from "webjoz-ui";

import React from "react";

import { Check, Loader2, X } from "lucide-react";
import { BillingCycleSwitcher, BillingCycle } from "@/components/billing-cycle-switcher";
import { useI18n } from "@/lib/i18n/context";
import { getLocalizedPlanName, hasSEO, isPaidPlan } from "@/lib/plan";

export interface PlanItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  promo_price_monthly: number;
  promo_price_yearly: number;
  promo_duration_months: number;
  promo_label: string;
  max_sites: number;
  max_ai_generates: number;
  max_section_regens: number;
  max_design_regens: number;
  max_members: number;
  max_custom_domain: number;
  features: string;
  price_monthly_usd: number;
  price_yearly_usd: number;
  promo_price_monthly_usd: number;
  promo_price_yearly_usd: number;
}

interface PricingCardsProps {
  plans: PlanItem[];
  loading?: boolean;
  billingCycle: BillingCycle;
  onCycleChange: (cycle: BillingCycle) => void;
  currentPlanSlug?: string;
  payingPlanId?: number | null;
  onSelectPlan: (plan: PlanItem) => void;
  currency?: "IDR" | "USD";
  // ── Billing toggle labels ──────────────────────────────────────────────────
  monthlyLabel?: string;
  yearlyLabel?: string;
  saveBadgeLabel?: string;
  saveText?: string;
  // ── Card badge labels ──────────────────────────────────────────────────────
  popularBadgeLabel?: string;
  activeBadgeLabel?: string;
  // ── Free plan display ──────────────────────────────────────────────────────
  priceFreeLabel?: string;
  priceFreePeriodLabel?: string;
  freePlanButtonLabel?: string;
  // ── Paid plan price labels ─────────────────────────────────────────────────
  promoLabel?: string;               // fallback when promo_label is empty
  perYearLabel?: string;             // e.g. "/ tahun" or "/ year"
  monthlyEqLabel?: string;           // e.g. "Setara Rp {value}/bln" — use {value} placeholder
  yearlySavingsLabel?: string;       // e.g. "🎉 Hemat Rp {value}/tahun" — use {value} placeholder
  perMonthLabel?: string;            // e.g. "/ bulan" or "/ month"
  perYearShortLabel?: string;        // appended after yearly price on monthly view, e.g. "/tahun"
  // ── Feature list labels ────────────────────────────────────────────────────
  websiteCountLabel?: string;        // e.g. "{n} Website" — use {n} placeholder
  aiGenerateLabel?: string;          // e.g. "AI Generate {n}x/bulan"
  aiRegenLabel?: string;             // e.g. "AI Regenerasi {n}x/bulan"
  aiDesignLabel?: string;            // e.g. "AI Design {n}x/bulan"
  noCustomDomainLabel?: string;      // e.g. "Tidak ada custom domain"
  customDomainLabel?: string;        // e.g. "Custom Domain"
  customDomainSubtext?: string;      // e.g. "tidak termasuk domain"
  seoLabel?: string;                 // e.g. "SEO Booster"
  subdomainLabel?: string;           // e.g. "Subdomain .webjoz.com"
  hostingLabel?: string;             // e.g. "Hosting & SSL gratis"
  onlinePaymentLabel?: string;       // paid plans only
  autoShippingLabel?: string;        // paid plans only
  gatewayFeeNote?: string;           // footnote under the cards
  // ── CTA label ─────────────────────────────────────────────────────────────
  currentPlanLabel?: string;
  choosePlanLabel?: string;
  downgradePlanLabel?: string;
}

const PLAN_TIER_RANK: Record<string, number> = {
  free: 0,
  starter: 10,
  pro: 20,
  enterprise: 30,
  agency: 40,
};

export function getPlanRank(plan: PlanItem): number {
  if (plan.slug && PLAN_TIER_RANK[plan.slug.toLowerCase()] !== undefined) {
    return PLAN_TIER_RANK[plan.slug.toLowerCase()];
  }
  return plan.price_monthly || 0;
}

/** Replace {n} or {value} placeholder in a label string. */
function fill(template: string, value: string | number): string {
  return template.replace(/\{n\}|\{value\}/g, String(value));
}

export function PricingCards({
  plans,
  loading = false,
  billingCycle,
  onCycleChange,
  currentPlanSlug,
  payingPlanId = null,
  onSelectPlan,
  currency = "IDR",
  monthlyLabel = "Bulanan",
  yearlyLabel = "Tahunan",
  saveBadgeLabel = "Gratis 2 bulan",
  saveText,
  popularBadgeLabel = "Terpopuler",
  activeBadgeLabel = "Aktif",
  priceFreeLabel = "Gratis",
  priceFreePeriodLabel = "Selamanya",
  freePlanButtonLabel = priceFreeLabel,
  promoLabel = "Promo",
  perYearLabel = "/ tahun",
  monthlyEqLabel = "Setara Rp {value}/bln",
  yearlySavingsLabel = "Hemat Rp {value}/tahun",
  perMonthLabel = "/ bulan",
  perYearShortLabel = "/tahun",
  websiteCountLabel = "{n} Website",
  aiGenerateLabel = "AI Generate {n}x/bulan",
  aiRegenLabel = "AI Regenerasi {n}x/bulan",
  aiDesignLabel = "AI Design {n}x/bulan",
  noCustomDomainLabel = "Tidak ada custom domain",
  customDomainLabel = "Custom Domain",
  customDomainSubtext = "tidak termasuk domain",
  seoLabel = "SEO Booster",
  subdomainLabel = "Subdomain .webjoz.com",
  hostingLabel = "Hosting & SSL gratis",
  onlinePaymentLabel = "Pembayaran online (akun Midtrans sendiri)",
  autoShippingLabel = "Ongkir otomatis",
  gatewayFeeNote = "Pembayaran online memakai akun Midtrans Anda sendiri. Biaya gateway ditanggung penjual.",
  currentPlanLabel = "Paket Saat Ini",
  choosePlanLabel = "Pilih {plan} ({cycle})",
  downgradePlanLabel = "Downgrade",
}: PricingCardsProps) {
  const { t } = useI18n();
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Billing Cycle Switcher */}
      <BillingCycleSwitcher
        billingCycle={billingCycle}
        onCycleChange={onCycleChange}
        monthlyLabel={monthlyLabel}
        yearlyLabel={yearlyLabel}
        saveBadgeLabel={saveBadgeLabel}
        showSaveText={true}
        saveText={saveText}
      />

      {/* Pricing Cards Grid */}
      <div
        className={`grid gap-4 mx-auto ${
          plans.length >= 4
            ? "sm:grid-cols-2 lg:grid-cols-4 max-w-7xl"
            : "md:grid-cols-3 max-w-5xl"
        }`}
      >
        {plans.map((plan) => {
          const isFree = !isPaidPlan(plan.slug);
          const isPro = plan.slug === "pro";
          const planHasSEO = hasSEO(plan.slug);
          const displayName = getLocalizedPlanName(plan.slug, plan.name, t);
          const isCurrent = currentPlanSlug === plan.slug;
          const isYearly = billingCycle === "yearly";

          const currentPlanItem = plans.find((p) => p.slug.toLowerCase() === currentPlanSlug?.toLowerCase());
          const currentRank = currentPlanItem
            ? getPlanRank(currentPlanItem)
            : currentPlanSlug
            ? (PLAN_TIER_RANK[currentPlanSlug.toLowerCase()] ?? 0)
            : 0;
          const planRank = getPlanRank(plan);
          const isDowngrade = !isCurrent && currentRank > planRank && currentRank > 0;

          // ── Price calculation ──────────────────────────────────────────────
          const isUSD = currency === "USD";
          const normalYearly = isUSD
            ? (plan.price_yearly_usd > 0 ? plan.price_yearly_usd : plan.price_monthly_usd * 12)
            : (plan.price_yearly > 0 ? plan.price_yearly : plan.price_monthly * 12);
          const effectiveYearly = isUSD
            ? (plan.promo_price_yearly_usd > 0 ? plan.promo_price_yearly_usd : normalYearly)
            : (plan.promo_price_yearly > 0 ? plan.promo_price_yearly : normalYearly);
          const effectiveMonthly = isUSD
            ? (plan.promo_price_monthly_usd > 0 && plan.promo_duration_months > 0
                ? plan.promo_price_monthly_usd
                : plan.price_monthly_usd)
            : (plan.promo_price_monthly > 0 && plan.promo_duration_months > 0
                ? plan.promo_price_monthly
                : plan.price_monthly);
          const monthlyEquivalent = Math.round(effectiveYearly / 12);
          const yearlySavings = (isUSD ? plan.price_monthly_usd * 12 : plan.price_monthly * 12) - effectiveYearly;

          // ── Feature list (localised via props) ────────────────────────────
          const domainLine =
            plan.max_custom_domain > 0
              ? `${plan.max_custom_domain} ${customDomainLabel}`
              : noCustomDomainLabel;
          const featureList = [
            plan.max_sites > 0 && fill(websiteCountLabel, plan.max_sites),
            plan.max_ai_generates > 0 && fill(aiGenerateLabel, plan.max_ai_generates),
            plan.max_section_regens > 0 && fill(aiRegenLabel, plan.max_section_regens),
            plan.max_design_regens > 0 && fill(aiDesignLabel, plan.max_design_regens),
            domainLine,
            !isFree && onlinePaymentLabel,
            !isFree && autoShippingLabel,
            planHasSEO && seoLabel,
            subdomainLabel,
            hostingLabel,
          ].filter(Boolean) as string[];

          return (
            <Card
              key={plan.id}
              className={`px-5 py-6 text-center shadow-lg relative flex flex-col justify-between transition-all ${
                isCurrent
                  ? "border-emerald-600/40 ring-2 ring-emerald-600/20 bg-emerald-500/5 dark:bg-emerald-950/30 shadow-emerald-500/10"
                  : isPro
                  ? "border-primary ring-1 ring-primary/30 bg-card shadow-primary/5 md:scale-[1.02] md:z-10"
                  : "border-border/60 bg-card/60 shadow-primary/5"
              }`}
            >
              {/* Popular / Active badge */}
              {isPro && !isCurrent && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm whitespace-nowrap">
                  {popularBadgeLabel}
                </div>
              )}
              {isCurrent && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                  {activeBadgeLabel}
                </div>
              )}

              <div>
                <div
                  className={`text-xs font-bold uppercase tracking-widest mb-2 ${
                    isPro ? "text-muted-foreground" : "text-primary"
                  }`}
                >
                  {displayName}
                </div>

                {/* ── Price display ──────────────────────────────────────── */}
                {isFree ? (
                  <div className="mb-5">
                    <div className="text-3xl font-bold text-foreground mb-1 whitespace-nowrap">{priceFreeLabel}</div>
                    <p className="text-xs text-muted-foreground">{priceFreePeriodLabel}</p>
                  </div>
                ) : isYearly ? (
                  <div className="mb-5">
                    <div className="text-3xl font-bold text-foreground mb-1 whitespace-nowrap">
                      {isUSD ? "$" : "Rp "}{isUSD
                        ? effectiveYearly.toLocaleString("en-US", { maximumFractionDigits: 0 })
                        : (effectiveYearly / 1000).toLocaleString("id-ID", { maximumFractionDigits: 0 })
                      }{isUSD ? "" : <span className="text-base font-semibold">.000</span>}
                    </div>
                    {(isUSD ? plan.promo_price_yearly_usd : plan.promo_price_yearly) > 0 && (
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <span className="text-sm text-muted-foreground line-through">
                          {isUSD ? "$" : "Rp "}{isUSD
                            ? normalYearly.toLocaleString("en-US")
                            : normalYearly.toLocaleString("id-ID")
                          }
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide bg-emerald-500/15 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-500/40 shrink-0">
                          {plan.promo_label || promoLabel}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {perYearLabel} ·{" "}
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {isUSD
                          ? `$${monthlyEquivalent}/mo`
                          : fill(monthlyEqLabel, monthlyEquivalent.toLocaleString("id-ID"))
                        }
                      </span>
                    </p>
                    {yearlySavings > 0 && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400/80 font-semibold mt-0.5">
                        {isUSD
                          ? `Save $${yearlySavings}/year`
                          : fill(yearlySavingsLabel, yearlySavings.toLocaleString("id-ID"))
                        }
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mb-5">
                    <div className="text-3xl font-bold text-foreground mb-1 whitespace-nowrap">
                      {isUSD ? "$" : "Rp "}{isUSD
                        ? effectiveMonthly.toLocaleString("en-US", { maximumFractionDigits: 0 })
                        : (effectiveMonthly / 1000).toLocaleString("id-ID", { maximumFractionDigits: 0 })
                      }{isUSD ? "" : <span className="text-base font-semibold">.000</span>}
                    </div>
                    {(isUSD ? plan.promo_price_monthly_usd : plan.promo_price_monthly) > 0 && plan.promo_duration_months > 0 && (
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <span className="text-sm text-muted-foreground line-through">
                          {isUSD ? "$" : "Rp "}{isUSD
                            ? plan.price_monthly_usd.toLocaleString("en-US")
                            : plan.price_monthly.toLocaleString("id-ID")
                          }
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide bg-emerald-500/15 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-500/40 shrink-0">
                          {isUSD ? (plan.promo_label || promoLabel) : (plan.promo_label || `${promoLabel} ${plan.promo_duration_months} bln`)}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {isUSD
                        ? `${perMonthLabel} · $${normalYearly}/yr`
                        : `${perMonthLabel} · Rp ${normalYearly.toLocaleString("id-ID")}${perYearShortLabel}`
                      }
                    </p>
                  </div>
                )}

                {/* ── Feature list ───────────────────────────────────────── */}
                <ul className="space-y-2 text-[13px] leading-snug text-left mb-6">
                  {featureList.map((item) => {
                    const isCustomDomain = item === domainLine && !isFree;
                    const isNegative = item === noCustomDomainLabel && isFree;
                    return (
                      <li key={item} className="flex items-start gap-2">
                        {isNegative ? (
                          <X className="w-4 h-4 text-muted-foreground/40 shrink-0 mt-0.5" />
                        ) : (
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        )}
                        <div className="flex flex-col">
                          <span className={isNegative ? "text-muted-foreground/60" : ""}>{item}</span>
                          {isCustomDomain && customDomainSubtext && (
                            <span className="text-[11px] text-muted-foreground/80 font-normal">
                              ({customDomainSubtext})
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* ── CTA button ─────────────────────────────────────────────── */}
              {isCurrent ? (
                <span className="block w-full py-2.5 rounded-full text-sm font-semibold text-center bg-emerald-500/15 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-500/40">
                  {currentPlanLabel}
                </span>
              ) : isDowngrade ? (
                <Button
                  disabled
                  variant="outline"
                  className="w-full rounded-full font-medium text-xs bg-muted/20 text-muted-foreground/50 border-border/40 cursor-not-allowed opacity-60"
                >
                  {isFree ? freePlanButtonLabel : downgradePlanLabel}
                </Button>
              ) : (
                <Button
                  onClick={() => onSelectPlan(plan)}
                  disabled={payingPlanId !== null}
                  className="w-full rounded-full font-bold shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {payingPlanId === plan.id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : isFree ? (
                    freePlanButtonLabel
                  ) : (
                    choosePlanLabel
                      .replace("{plan}", displayName)
                      .replace("{cycle}", isYearly ? yearlyLabel : monthlyLabel)
                  )}
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      {onlinePaymentLabel && (
        <p className="text-center text-xs text-muted-foreground">{gatewayFeeNote}</p>
      )}
    </div>
  );
}
