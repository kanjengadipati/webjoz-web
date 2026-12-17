"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, SectionTitle, SkeletonBlock } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { fetchProfile } from "@/lib/api";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isTenantSuspended } from "@/lib/plan-status";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import { fetchMyCommissions, CommissionSummary, getCommissionConfig, CommissionConfig } from "@/lib/api/commissions";
import { fetchMyBonuses, BonusSummary } from "@/lib/api/bonuses";
import { fetchMyReferralCode } from "@/lib/api/referral";
import { SectionState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import {
  Building2, Users, Globe, CreditCard, Activity, Megaphone, TrendingUp,
  Loader2, Calendar, Zap, Database, Server, Cpu, ChevronRight,
  BarChart3, ShieldCheck, TicketCheck, UserPlus, ArrowUpRight,
  LayoutDashboard, DollarSign, Award, Clock, Share2,
  Copy, Check, ArrowRight, Gift, Target,
} from "lucide-react";
import { UsageMeter } from "@/components/dashboard/usage-meter";
import {
  OverviewHero,
  HeroIconBadge,
  HeroTitle,
  HeroDescription,
  HeroStatusPill,
  HeroSolidButton,
  HeroGhostButton,
  HeroButtonGlyph,
} from "@/components/dashboard/overview-hero";
import { SparkleIcon } from "@/components/sparkle-icon";
import { StoreTodayCard } from "@/components/dashboard/store-today-card";
import { WebsiteWeekCard } from "@/components/dashboard/website-week-card";
import { EmailPromptBanner } from "@/components/dashboard/email-prompt-banner";
import type { Profile } from "@/lib/types";

interface PlatformStats {
  total_tenants: number;
  total_users: number;
  total_sites: number;
  new_tenants_7d: number;
  new_users_7d: number;
}

interface SystemHealth {
  database: string;
  cache: string;
  ai: string;
  version: string;
}

interface TenantItem {
  id: number;
  name: string;
  slug: string;
  plan: string;
  owner_id: number;
  owner_email: string;
  member_count: number;
  site_count: number;
  created_at: string;
}

interface PlanItem {
  id: number;
  name: string;
  slug: string;
}

interface Site {
  id: number;
  name: string;
  status: "draft" | "published";
  created_at?: string;
  updated_at?: string;
}

interface PlanDetail {
  id: number;
  name: string;
  slug: string;
  max_sites: number;
  max_ai_generates: number;
  max_section_regens: number;
  max_design_regens: number;
  max_members: number;
}

interface Lead {
  id: number;
  created_at: string;
  name: string;
  email: string;
  site_id: number;
}

interface PageViewStat {
  date: string;
  count: number;
}

interface AnalyticsData {
  total_pageviews: number;
  pageviews_by_date: PageViewStat[];
}

const DASHBOARD_CONFIG = {
  INITIAL_PAGE: 1,
  ITEMS_PER_PAGE: 24,
  TREND_WINDOW_DAYS: 7,
} as const;

const TINT_CLASSES: Record<string, string> = {
  "text-blue-500": "bg-blue-500/10",
  "text-emerald-500": "bg-emerald-500/10",
  "text-amber-500": "bg-amber-500/10",
  "text-green-500": "bg-green-500/10",
  "text-primary": "bg-primary/10",
  "text-rose-500": "bg-rose-500/10",
};

function StatCard({ label, value, icon: Icon, href, color, sub }: { label: string; value: string | number; icon: any; href: string; color: string; sub?: string }) {
  return (
    <Link href={href}>
      <div className="group bg-card border border-border/60 shadow-sm rounded-3xl p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:-translate-y-0.5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">{label}</span>
          <div className={`size-10 rounded-2xl ${TINT_CLASSES[color] ?? "bg-muted"} flex items-center justify-center`}>
            <Icon className={`size-5 ${color}`} />
          </div>
        </div>
        <p className="text-4xl font-bold tracking-tight text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1.5">{sub}</p>}
      </div>
    </Link>
  );
}

function QuickLink({ href, label, icon: Icon, desc }: { href: string; label: string; icon: any; desc: string }) {
  return (
    <Link href={href} className="group flex items-center gap-4 p-4 rounded-2xl border border-border/40 bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-300">
      <div className="size-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
        <Icon className="size-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
      <ChevronRight className="size-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
    </Link>
  );
}

export default function DashboardOverviewPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const { role, loading: roleLoading } = usePermissions();
  const isAdmin = role === "superadmin" || role === "admin";
  const isSales = !isAdmin && (role === "sales");

  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [planCount, setPlanCount] = useState<number>(0);

  // Regular user state
  const [sites, setSites] = useState<Site[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [plans, setPlans] = useState<PlanDetail[]>([]);
  const [tenantUsage, setTenantUsage] = useState<{
    usage: { generate_count: number; section_regen_count: number; design_regen_count: number };
    max_ai_generates: number;
    max_section_regens: number;
    max_design_regens: number;
  } | null>(null);
  const [state, setState] = useState<SectionState>(SectionState.IDLE);

  // ── Sales-specific state ──────────────────────────────────────────────────
  const [commSummary, setCommSummary] = useState<CommissionSummary>({ total_earned: 0, total_pending: 0, total_voided: 0 });
  const [bonusSummary, setBonusSummary] = useState<BonusSummary>({ total_earned: 0, total_pending: 0, total_voided: 0, total_paid: 0, onboarding_count: 0, milestone_count: 0 });
  const [commConfig, setCommConfig] = useState<CommissionConfig | null>(null);
  const [referralCode, setReferralCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const fetchIdRef = useRef(0);

  const refresh = useCallback(async (showToast = false) => {
    if (!token) return;
    const myFetchId = ++fetchIdRef.current;
    setState(SectionState.LOADING);

    if (isAdmin) {
      const [profileRes, statsRes, healthRes, tenantsRes, plansRes] = await Promise.allSettled([
        fetchProfile(token),
        request<PlatformStats>("/tenants/admin/stats", {}, token),
        request<SystemHealth>("/health/system", {}, token),
        request<TenantItem[]>("/tenants/admin", {}, token),
        request<PlanItem[]>("/admin/plans", {}, token),
      ]);

      if (myFetchId !== fetchIdRef.current) return;
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (healthRes.status === "fulfilled") setHealth(healthRes.value.data);
      if (tenantsRes.status === "fulfilled") {
        // Dedup by ID before slicing — guards against double-fetch races where
        // the same tenant record may appear more than once in the response.
        const raw = tenantsRes.value.data || [];
        const deduped = [...new Map(raw.map((x) => [x.id, x])).values()];
        setTenants(deduped.slice(0, 5));
      }
      if (plansRes.status === "fulfilled") setPlanCount((plansRes.value.data || []).length);
    } else if (isSales) {
      const [profileRes, commRes, bonusRes, configRes, refRes] = await Promise.allSettled([
        fetchProfile(token),
        fetchMyCommissions(token, new URLSearchParams({ page: "1", limit: "1" })),
        fetchMyBonuses(token, new URLSearchParams({ page: "1", limit: "1" })),
        getCommissionConfig(token),
        fetchMyReferralCode(token),
      ]);

      if (myFetchId !== fetchIdRef.current) return;
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (commRes.status === "fulfilled") setCommSummary(commRes.value.data?.summary ?? { total_earned: 0, total_pending: 0, total_voided: 0 });
      if (bonusRes.status === "fulfilled") setBonusSummary(bonusRes.value.data?.summary ?? { total_earned: 0, total_pending: 0, total_voided: 0, total_paid: 0, onboarding_count: 0, milestone_count: 0 });
      if (configRes.status === "fulfilled") setCommConfig(configRes.value.data);
      if (refRes.status === "fulfilled") setReferralCode(refRes.value.data?.referral_code ?? "");
    } else {
      const fromDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      const toDate = new Date().toISOString().split("T")[0];
      const tenantHeaders: Record<string, string> = activeTenantId
        ? { "X-Tenant-ID": activeTenantId.toString() }
        : {};

      const [profileRes, sitesRes, leadsRes, analyticsRes, plansRes, usageRes] = await Promise.allSettled([
        fetchProfile(token),
        activeTenantId
          ? request<Site[]>("/sites", { headers: tenantHeaders }, token)
          : Promise.reject(new Error("No tenant")),
        activeTenantId
          ? request<Lead[]>("/leads", { headers: tenantHeaders }, token)
          : Promise.reject(new Error("No tenant")),
        activeTenantId
          ? request<AnalyticsData>(`/analytics?from=${fromDate}&to=${toDate}`, { headers: tenantHeaders }, token)
          : Promise.reject(new Error("No tenant")),
        request<PlanDetail[]>("/plans/active", {}, token),
        activeTenantId
          ? request<any>(`/tenants/${activeTenantId}/usage`, {}, token)
          : Promise.reject(new Error("No tenant")),
      ]);

      if (myFetchId !== fetchIdRef.current) return;
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (sitesRes.status === "fulfilled") setSites(sitesRes.value.data || []);
      if (leadsRes.status === "fulfilled") setLeads(leadsRes.value.data || []);
      if (analyticsRes.status === "fulfilled") setAnalytics(analyticsRes.value.data);
      if (plansRes.status === "fulfilled") setPlans(plansRes.value.data || []);
      if (usageRes.status === "fulfilled" && usageRes.value.data) setTenantUsage(usageRes.value.data);
    }

    if (myFetchId !== fetchIdRef.current) return;
    setState(SectionState.SUCCESS);
    if (showToast) pushToast(t("dashboard.refreshed"), "success");
  }, [pushToast, token, activeTenantId, isAdmin, isSales, t]);

  useEffect(() => {
    if (!token || roleLoading || state !== SectionState.IDLE) return;
    const timeout = window.setTimeout(() => void refresh(false), 0);
    return () => window.clearTimeout(timeout);
  }, [refresh, state, token, roleLoading, isAdmin, isSales]);

  const prevKeyRef = useRef<string>("");
  useEffect(() => {
    if (!token) return;
    const key = `${isAdmin ? 1 : 0}:${isSales ? 1 : 0}:${activeTenantId ?? ""}`;
    if (prevKeyRef.current === key) return;
    prevKeyRef.current = key;
    // Role/tenant changed — invalidate any in-flight fetch and refetch.
    fetchIdRef.current += 1;
    setState(SectionState.IDLE);
  }, [token, isAdmin, isSales, activeTenantId]);

  const metrics = useMemo(() => {
    const publishedSites = sites.filter((s) => s.status === "published");
    const drafts = sites.length - publishedSites.length;
    const totalViews = analytics?.total_pageviews ?? 0;
    return { totalSites: sites.length, publishedSites: publishedSites.length, drafts, totalLeads: leads.length, totalViews };
  }, [sites, leads, analytics]);

  const currentPlan = useMemo(() => {
    if (!activeTenant?.tenant?.plan || plans.length === 0) return null;
    return plans.find((p) => p.slug === activeTenant.tenant.plan) || null;
  }, [plans, activeTenant]);

  // Wall-clock captured after mount — reading Date.now() during render is
  // disallowed by react-hooks/purity, and a direct setState in the effect body
  // by react-hooks/set-state-in-effect.
  const [nowTs, setNowTs] = useState<number | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setNowTs(Date.now()), 0);
    return () => window.clearTimeout(id);
  }, []);

  // Lapsed-subscription state derived from the tenant payload. The API sends
  // plan_renewal_at (deadline without the grace window) so the countdown never
  // goes negative; plan_expires_at remains the hard deadline shown in grace.
  const planStatus = useMemo(() => {
    const tenant = activeTenant?.tenant;
    const plan = tenant?.plan ?? "free";
    const planName = plan.replace(/^./, (c) => c.toUpperCase());
    const suspended = isTenantSuspended(tenant, nowTs);
    let daysLeft: number | null = null;
    let grace = false;
    let expireDate = "";
    if (nowTs !== null && tenant?.plan_renewal_at) {
      const renewalMs = new Date(tenant.plan_renewal_at).getTime();
      if (Number.isFinite(renewalMs)) {
        // Grace starts the moment the renewal date passes, even within the
        // first 24h: `Math.ceil(-0.5)` is `-0`, so compare timestamps instead.
        grace = !suspended && renewalMs <= nowTs;
        daysLeft = Math.max(0, Math.ceil((renewalMs - nowTs) / 86_400_000));
      }
    }
    if (tenant?.plan_expires_at) {
      const expiresMs = new Date(tenant.plan_expires_at).getTime();
      if (Number.isFinite(expiresMs)) {
        expireDate = new Date(expiresMs).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
      }
    }
    return {
      planName,
      daysLeft,
      suspended,
      grace,
      expireDate,
      warn: !suspended && !grace && plan !== "free" && daysLeft !== null && daysLeft <= 7,
    };
  }, [activeTenant, nowTs, locale]);

  const barData = useMemo(() => {
    const byDate = analytics?.pageviews_by_date || [];
    return byDate.slice(-DASHBOARD_CONFIG.TREND_WINDOW_DAYS);
  }, [analytics]);

  const recentActivity = useMemo(() => {
    const dateLocale = locale === "id" ? "id-ID" : "en-US";
    const items: Array<{ title: string; time: string; date: Date }> = [];
    leads.forEach((l) => items.push({ title: t("dashboard.leadNew", undefined, { name: l.name }), time: new Date(l.created_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), date: new Date(l.created_at) }));
    sites.forEach((s) => { if (s.updated_at) items.push({ title: t("dashboard.siteUpdated", undefined, { name: s.name }), time: new Date(s.updated_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), date: new Date(s.updated_at) }); });
    items.sort((a, b) => b.date.getTime() - a.date.getTime());
    return items.slice(0, 5);
  }, [leads, sites, t, locale]);

  if (state === SectionState.LOADING) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <SkeletonBlock className="h-40 rounded-3xl" />
        <div className="grid grid-cols-4 gap-5">
          <SkeletonBlock className="h-32 rounded-3xl" /><SkeletonBlock className="h-32 rounded-3xl" />
          <SkeletonBlock className="h-32 rounded-3xl" /><SkeletonBlock className="h-32 rounded-3xl" />
        </div>
        <div className="grid grid-cols-2 gap-5">
          <SkeletonBlock className="h-64 rounded-3xl" /><SkeletonBlock className="h-64 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (isSales) {
    const t1 = commConfig ? commConfig.tier1_rate_percent.toFixed(0) : "20";
    const t2 = commConfig ? commConfig.tier2_rate_percent.toFixed(0) : "10";
    const months = commConfig?.tier_threshold_months ?? 12;
    const grandTotal = commSummary.total_earned + bonusSummary.total_earned;
    const grandPending = commSummary.total_pending + bonusSummary.total_pending;
    const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
    const referralUrl = typeof window !== "undefined" && referralCode
      ? `${window.location.origin}/create?ref=${referralCode}`
      : "";

    const handleCopyCode = () => {
      if (!referralCode) return;
      navigator.clipboard.writeText(referralCode);
      setCodeCopied(true);
      pushToast(t("dashboard.salesOverview.codeCopied"), "success");
      setTimeout(() => setCodeCopied(false), 2000);
    };
    const handleCopyLink = () => {
      if (!referralUrl) return;
      navigator.clipboard.writeText(referralUrl);
      setLinkCopied(true);
      pushToast(t("dashboard.salesOverview.linkCopied"), "success");
      setTimeout(() => setLinkCopied(false), 2000);
    };

    return (
      <div className="space-y-8 animate-in fade-in duration-700 w-full min-w-0 max-w-full overflow-hidden">
        <EmailPromptBanner />
        {/* ── Hero header ─────────────────────────────────────────────── */}
        <OverviewHero className="p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 min-w-0">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <HeroIconBadge className="size-12 sm:size-14">
                <TrendingUp className="size-6 sm:size-7 stroke-[2.5]" />
              </HeroIconBadge>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <HeroTitle className="text-xl sm:text-2xl">
                    {t("dashboard.salesOverview.pageTitle")}
                  </HeroTitle>
                  <HeroStatusPill>Partner Active</HeroStatusPill>
                </div>
                <HeroDescription className="text-xs sm:text-[13px] max-w-xl">
                  {t("dashboard.salesOverview.pageDesc", undefined, { t1, months: String(months), t2 })}
                </HeroDescription>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto pt-2 sm:pt-0">
              <Link href="/dashboard/sales/commissions" className="w-full sm:w-auto">
                <HeroGhostButton>
                  <HeroButtonGlyph>$</HeroButtonGlyph>
                  <span className="truncate">{t("dashboard.salesOverview.linkCommissionsTitle")}</span>
                </HeroGhostButton>
              </Link>
              <Link href="/dashboard/sales" className="w-full sm:w-auto">
                <HeroGhostButton>
                  <HeroButtonGlyph>
                    <Share2 className="size-3" />
                  </HeroButtonGlyph>
                  <span className="truncate">{t("dashboard.salesOverview.linkReferralTitle")}</span>
                </HeroGhostButton>
              </Link>
            </div>
          </div>
        </OverviewHero>

        {/* ── Summary cards ────────────────────────────────────────────── */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 min-w-0">
          {[
            { label: t("dashboard.salesOverview.cardTotal"), value: fmt(grandTotal), desc: t("dashboard.salesOverview.cardTotalDesc"), icon: <SparkleIcon className="size-3.5 sm:size-4 text-primary" />, cls: "text-foreground" },
            { label: t("dashboard.salesOverview.cardCommission"), value: fmt(commSummary.total_earned), desc: t("dashboard.salesOverview.cardCommissionDesc", undefined, { t1, t2 }), icon: <DollarSign className="size-3.5 sm:size-4 text-primary" />, cls: "text-foreground" },
            { label: t("dashboard.salesOverview.cardBonus"), value: fmt(bonusSummary.total_earned), desc: t("dashboard.salesOverview.cardBonusDesc", undefined, { onboarding: String(bonusSummary.onboarding_count), milestone: String(bonusSummary.milestone_count) }), icon: <Award className="size-3.5 sm:size-4 text-muted-foreground" />, cls: "text-foreground" },
            { label: t("dashboard.salesOverview.cardPending"), value: fmt(grandPending), desc: t("dashboard.salesOverview.cardPendingDesc"), icon: <Clock className="size-3.5 sm:size-4 text-muted-foreground" />, cls: "text-foreground" },
          ].map((card) => (
            <Card key={card.label} className="border-border/40 shadow-sm bg-card min-w-0 overflow-hidden rounded-2xl">
              <CardHeader className="p-3 sm:p-4 pb-1 sm:pb-2">
                <CardTitle className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tight sm:tracking-wider flex items-center justify-between gap-1">
                  <span className="truncate">{card.label}</span>
                  <span className="shrink-0">{card.icon}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-4 pt-0 sm:pt-0">
                <div className={`text-lg sm:text-2xl font-extrabold truncate ${card.cls}`}>{card.value}</div>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5 truncate leading-tight">{card.desc}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* ── Referral code + commission scheme ───────────────────────── */}
        <section className="grid gap-4 sm:gap-5 md:grid-cols-2 min-w-0">
          {/* Referral code */}
          <Card className="border-border/40 shadow-sm bg-card min-w-0 overflow-hidden rounded-2xl">
            <CardHeader className="p-4 pb-3 border-b border-border/20">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Share2 className="size-4 text-primary" />
                {t("dashboard.salesOverview.refCardTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-4 space-y-4 min-w-0">
              <div className="flex items-center justify-between gap-2.5 min-w-0 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5 sm:px-4 sm:py-3">
                <span className="font-mono text-base sm:text-xl font-bold tracking-widest text-primary truncate min-w-0">
                  {referralCode || "—"}
                </span>
                <button
                  onClick={handleCopyCode}
                  className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border border-border/60 bg-background px-2.5 py-1.5 sm:px-3 hover:bg-muted transition cursor-pointer shadow-sm"
                >
                  {codeCopied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                  <span>{codeCopied ? t("dashboard.salesOverview.copied") : t("dashboard.salesOverview.copyCode")}</span>
                </button>
              </div>
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("dashboard.salesOverview.refLinkLabel")}
                </p>
                <div className="flex items-center gap-2 min-w-0 rounded-xl border border-border/40 bg-muted/30 p-2 sm:px-3">
                  <span className="flex-1 min-w-0 text-xs font-mono text-muted-foreground truncate block">{referralUrl || "—"}</span>
                  <button
                    onClick={handleCopyLink}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold rounded-lg border border-border/60 bg-background px-2.5 py-1 hover:bg-muted transition cursor-pointer shadow-sm"
                  >
                    <Copy className="size-3" />
                    <span>{linkCopied ? t("dashboard.salesOverview.copied") : t("dashboard.salesOverview.copyLink")}</span>
                  </button>
                </div>
              </div>
              <Link
                href="/dashboard/sales"
                className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline underline-offset-4"
              >
                {t("dashboard.salesOverview.manageRef")}
                <ArrowRight className="size-3.5" />
              </Link>
            </CardContent>
          </Card>

          {/* Commission scheme */}
          <Card className="border-border/40 bg-card shadow-sm min-w-0 overflow-hidden rounded-2xl">
            <CardHeader className="p-4 pb-3 border-b border-border/20">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Zap className="size-4" />
                {t("dashboard.salesOverview.schemeTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-4 space-y-3 min-w-0">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-3 min-w-0 rounded-xl border border-border/40 bg-muted/30 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground uppercase tracking-wider">Tier 1</p>
                    <p className="text-[11px] text-muted-foreground truncate">{t("dashboard.salesOverview.tier1Desc", undefined, { months: String(months) })}</p>
                  </div>
                  <span className="text-xl sm:text-2xl font-extrabold text-foreground shrink-0">{t1}%</span>
                </div>
                <div className="flex items-center justify-between gap-3 min-w-0 rounded-xl border border-border/40 bg-muted/30 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Tier 2</p>
                    <p className="text-[11px] text-muted-foreground truncate">{t("dashboard.salesOverview.tier2Desc", undefined, { months: String(months) })}</p>
                  </div>
                  <span className="text-xl sm:text-2xl font-extrabold text-muted-foreground shrink-0">{t2}%</span>
                </div>
              </div>
              <div className="pt-1 space-y-1.5 min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("dashboard.salesOverview.bonusSchemeTitle")}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-border/40 bg-muted/30 px-3 py-1.5 text-xs font-medium text-foreground">
                    <Gift className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{t("dashboard.salesOverview.bonusOnboarding")}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-border/40 bg-muted/30 px-3 py-1.5 text-xs font-medium text-foreground">
                    <Target className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{t("dashboard.salesOverview.bonusMilestone")}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="space-y-8 animate-in fade-in duration-700">
        <OverviewHero className="p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 lg:gap-6">
            <div className="flex items-center gap-5">
              <HeroIconBadge className="size-14 sm:size-16">
                <LayoutDashboard className="size-7 sm:size-8" />
              </HeroIconBadge>
              <div>
                <HeroTitle className="text-2xl sm:text-3xl">
                  {t("dashboard.admin.platformOverview")}
                </HeroTitle>
                <HeroDescription className="mt-1 text-sm sm:text-base">
                  {stats
                    ? t("dashboard.admin.platformStats", undefined, { tenants: String(stats.total_tenants), users: String(stats.total_users), sites: String(stats.total_sites) })
                    : t("dashboard.admin.loadingMetrics")}
                </HeroDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 w-full sm:w-auto">
              <Link href="/dashboard/tenants" className="w-full sm:w-auto">
                <HeroSolidButton className="h-11 px-5">
                  <Building2 className="size-4" />
                  {t("dashboard.admin.allTenants")}
                </HeroSolidButton>
              </Link>
              <Link href="/dashboard/admin/plans" className="w-full sm:w-auto">
                <HeroGhostButton className="h-11 px-5">
                  <CreditCard className="size-4" />
                  {t("dashboard.admin.plans")}
                </HeroGhostButton>
              </Link>
            </div>
          </div>
        </OverviewHero>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            label={t("dashboard.admin.totalTenants")}
            value={stats?.total_tenants ?? 0}
            icon={Building2}
            href="/dashboard/tenants"
            color="text-primary"
            sub={stats ? t("dashboard.admin.in7Days", undefined, { count: String(stats.new_tenants_7d) }) : undefined}
          />
          <StatCard
            label={t("dashboard.admin.totalUsers")}
            value={stats?.total_users ?? 0}
            icon={Users}
            href="/dashboard/users"
            color="text-primary"
            sub={stats ? t("dashboard.admin.in7Days", undefined, { count: String(stats.new_users_7d) }) : undefined}
          />
          <StatCard
            label={t("dashboard.admin.totalSites")}
            value={stats?.total_sites ?? 0}
            icon={Globe}
            href="/dashboard/sites"
            color="text-primary"
          />
          <StatCard
            label={t("dashboard.admin.activePlans")}
            value={planCount}
            icon={CreditCard}
            href="/dashboard/admin/plans"
            color="text-primary"
          />
          <StatCard
            label={t("dashboard.admin.newUsers7d")}
            value={stats?.new_users_7d ?? 0}
            icon={UserPlus}
            href="/dashboard/users"
            color="text-primary"
          />
        </section>

        <section className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-3xl border border-border/60 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold tracking-tight flex items-center gap-2">
                <Building2 className="size-4 text-primary" />
                {t("dashboard.admin.recentAccounts")}
              </h3>
              <Link href="/dashboard/tenants" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
                {t("dashboard.admin.viewAll")} <ArrowUpRight className="size-3" />
              </Link>
            </div>
            {tenants.length === 0 ? (
              <p className="text-sm text-muted-foreground italic py-12 text-center">{t("dashboard.admin.noAccounts")}</p>
            ) : (
              <div className="space-y-2">
                {tenants.map((t) => (
                  <Link key={t.id} href={`/dashboard/tenants/${t.id}`} className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-muted/30 transition-all duration-200 group">
                    <div className="flex items-center gap-4">
                      <div className="size-10 rounded-xl bg-primary/15 flex items-center justify-center text-primary font-bold text-sm">
                        {t.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-foreground">{t.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-border/40 px-2 py-0.5 text-[10px] font-medium capitalize">{t.plan}</span>
                          <span className="size-1 rounded-full bg-muted-foreground/30" />
                          <span>{t.owner_email}</span>
                          <span className="size-1 rounded-full bg-muted-foreground/30" />
                          <span className="inline-flex items-center gap-1"><Calendar className="size-3" />{new Date(t.created_at).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", { year: "numeric", month: "short", day: "numeric" })}</span>
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 opacity-0 group-hover:opacity-100 transition-all duration-200" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm">
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2 mb-4 uppercase tracking-wider text-muted-foreground/70">
                <Activity className="size-3.5 text-primary" />
                {t("dashboard.admin.systemHealth")}
              </h3>
              <div className="space-y-2.5">
                {[{ name: t("dashboard.admin.svcDatabase"), status: health?.database || "unknown", icon: Database },
                  { name: t("dashboard.admin.svcCache"), status: health?.cache || "disabled", icon: Server },
                  { name: t("dashboard.admin.svcAiProvider"), status: health?.ai || "unknown", icon: Cpu },
                ].map((svc) => (
                  <div key={svc.name} className="flex items-center justify-between p-3 rounded-xl bg-muted/20">
                    <div className="flex items-center gap-3">
                      <svc.icon className={`size-4 ${svc.status === "ok" ? "text-green-500" : svc.status === "error" ? "text-red-500" : "text-yellow-500"}`} />
                      <span className="text-sm font-medium">{svc.name}</span>
                    </div>
                    <span className={`text-xs font-semibold ${svc.status === "ok" ? "text-green-600" : svc.status === "error" ? "text-red-500" : "text-yellow-500"}`}>
                      {svc.status === "ok" ? t("dashboard.admin.statusHealthy") : svc.status === "error" ? t("dashboard.admin.statusDown") : svc.status === "disabled" ? t("dashboard.admin.statusDisabled") : t("dashboard.admin.statusUnknown")}
                    </span>
                  </div>
                ))}
              </div>
              <Link href="/dashboard/admin/health" className="block mt-3 text-xs font-medium text-primary hover:underline">{t("dashboard.admin.viewDetailedStatus")}</Link>
            </div>

            <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm">
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2 mb-4 uppercase tracking-wider text-muted-foreground/70">
                <Zap className="size-3.5 text-primary" />
                {t("dashboard.admin.quickActions")}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/dashboard/tenants" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.allTenants")}</Link>
                <Link href="/dashboard/admin/plans" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.plans")}</Link>
                <Link href="/dashboard/admin/health" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.qxHealth")}</Link>
                <Link href="/dashboard/admin/announcements" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.qxAnnounce")}</Link>
                <Link href="/dashboard/users" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.qxUsers")}</Link>
                <Link href="/dashboard/logs" className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors text-sm font-medium text-center">{t("dashboard.admin.qxAuditLogs")}</Link>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-lg font-bold tracking-tight mb-4 flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" />
            {t("dashboard.admin.platformManagement")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickLink href="/dashboard/tenants" label={t("dashboard.admin.allTenants")} icon={Building2} desc={t("dashboard.admin.qlTenantsDesc")} />
            <QuickLink href="/dashboard/admin/plans" label={t("dashboard.nav.plans")} icon={CreditCard} desc={t("dashboard.admin.qlPlansDesc")} />
            <QuickLink href="/dashboard/admin/health" label={t("dashboard.nav.health")} icon={Activity} desc={t("dashboard.admin.qlHealthDesc")} />
            <QuickLink href="/dashboard/admin/announcements" label={t("dashboard.nav.announcements")} icon={Megaphone} desc={t("dashboard.admin.qlAnnounceDesc")} />
          </div>
        </section>
      </div>
    );
  }

  // Regular user view
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <OverviewHero className="p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 lg:gap-6">
          <div className="min-w-0">
            <HeroTitle className="text-3xl leading-[1.1] tracking-tighter text-balance sm:text-4xl md:text-5xl lg:text-6xl">
              {t("dashboard.welcome", undefined, { name: profile?.name ? `, ${profile.name.split(" ")[0]}` : "" })}
            </HeroTitle>
            <HeroDescription className="mt-2 text-sm sm:text-base md:text-lg">
              {t("dashboard.welcomeDesc")}
            </HeroDescription>
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <Link href="/dashboard/sites/new" className="w-full sm:w-auto">
              <HeroSolidButton className="h-12 px-6 text-sm">
                <SparkleIcon className="size-4" />
                {t("dashboard.newWebsite")}
              </HeroSolidButton>
            </Link>
          </div>
        </div>
      </OverviewHero>

      <StoreTodayCard />
      <WebsiteWeekCard />

      {planStatus?.suspended && (
        <section className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">{t("dashboard.planExpiredBanner")}</p>
            <p className="text-xs text-muted-foreground">{t("dashboard.planExpiredDesc")}</p>
          </div>
          <Link href="/dashboard/upgrade" className="shrink-0">
            <Button className="h-10 rounded-xl px-5 font-bold bg-amber-500 text-amber-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20">
              {t("dashboard.renewPlan")}
            </Button>
          </Link>
        </section>
      )}

      {!planStatus?.suspended && planStatus?.grace && (
        <section className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              {t("dashboard.planInGrace", undefined, { date: planStatus.expireDate })}
            </p>
          </div>
          <Link href="/dashboard/upgrade" className="shrink-0">
            <Button className="h-10 rounded-xl px-5 font-bold bg-amber-500 text-amber-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20">
              {t("dashboard.renewPlan")}
            </Button>
          </Link>
        </section>
      )}

      {!planStatus?.suspended && planStatus?.warn && (
        <section className="bg-primary/5 border border-primary/20 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              {t("dashboard.planExpiringSoon", undefined, {
                plan: planStatus.planName,
                days: String(planStatus.daysLeft),
              })}
            </p>
            <p className="text-xs text-muted-foreground">{t("dashboard.planExpiringSoonDesc")}</p>
          </div>
          <Link href="/dashboard/upgrade" className="shrink-0">
            <Button className="h-10 rounded-xl px-5 font-bold shadow-lg shadow-primary/20">
              {t("dashboard.renewPlan")}
            </Button>
          </Link>
        </section>
      )}

      {!planStatus?.suspended && activeTenant?.tenant.plan === "free" && (
        <section className="bg-primary/5 border border-primary/20 rounded-3xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">{t("dashboard.usingFreePlan", undefined, { plan: "Free" })}</p>
            <p className="text-xs text-muted-foreground">{t("dashboard.upgradeToProDesc")}</p>
          </div>
          <Link href="/dashboard/upgrade">
            <Button className="shrink-0 h-10 rounded-xl px-5 font-bold shadow-lg shadow-primary/20">{t("dashboard.upgradeToPro")}</Button>
          </Link>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard label={t("dashboard.statWebsites")} value={metrics.totalSites} icon={Globe} href="/dashboard/sites" color="text-primary" sub={t("dashboard.sitesPublished", undefined, { count: String(metrics.publishedSites) })} />
        <StatCard label={t("dashboard.statLeads")} value={metrics.totalLeads} icon={Activity} href="/dashboard/leads" color="text-primary" sub={metrics.totalLeads > 0 ? t("dashboard.newProspects") : t("dashboard.setupLeadForm")} />
        <StatCard label={t("dashboard.statVisitors")} value={metrics.totalViews} icon={TrendingUp} href="/dashboard/analytics" color="text-primary" sub={t("dashboard.thisWeek")} />
        <StatCard label={t("dashboard.statHealth")} value="100%" icon={ShieldCheck} href="/dashboard/settings" color="text-primary" sub={t("dashboard.allSystemsNormal")} />
      </section>

      {currentPlan && tenantUsage && (
        <section>
          <h3 className="text-lg font-bold tracking-tight mb-4 flex items-center gap-2">
            <Database className="size-4 text-primary" />
            {t("dashboard.usageMeter")}
          </h3>
          <UsageMeter
            usage={{
              sites: metrics.totalSites,
              generates: tenantUsage.usage.generate_count ?? 0,
              sectionRegens: tenantUsage.usage.section_regen_count ?? 0,
              designRegens: tenantUsage.usage.design_regen_count ?? 0,
            }}
            limits={{
              maxSites: currentPlan.max_sites,
              maxGenerates: currentPlan.max_ai_generates,
              maxSectionRegens: currentPlan.max_section_regens,
              maxDesignRegens: currentPlan.max_design_regens,
            }}
            siteCount={metrics.totalSites}
          />
        </section>
      )}

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm">
          <h3 className="text-lg font-bold mb-4 tracking-tight">{t("dashboard.recentActivity")}</h3>
          <div className="space-y-4">
            {recentActivity.length > 0 ? recentActivity.map((act, i) => (
              <div key={i}>
                <p className="font-semibold text-foreground text-sm">{act.title}</p>
                <p className="text-muted-foreground text-xs mt-0.5">{act.time}</p>
              </div>
            )) : <p className="text-sm text-muted-foreground italic">{t("dashboard.noActivity")}</p>}
          </div>
        </div>
        <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm">
          <h3 className="text-lg font-bold mb-4 tracking-tight">{t("dashboard.aiInsights")}</h3>
          <div className="space-y-3">
            {metrics.totalViews > 0
              ? <div className="bg-muted/40 border border-border/40 p-3 rounded-xl text-sm font-medium">{t("dashboard.insightTraffic", undefined, { count: String(metrics.totalViews) })}</div>
              : <div className="bg-muted/40 border border-border/40 p-3 rounded-xl text-sm font-medium">{t("dashboard.insightNoTraffic")}</div>}
            {metrics.totalLeads > 0 && <div className="bg-muted/40 border border-border/40 p-3 rounded-xl text-sm font-medium">{t("dashboard.insightLeads", undefined, { count: String(metrics.totalLeads) })}</div>}
            {metrics.totalSites === 0 && <div className="bg-primary/10 text-primary border border-primary/20 p-3 rounded-xl text-sm font-medium">{t("dashboard.insightCreateSite")}</div>}
          </div>
        </div>
      </section>
    </div>
  );
}
