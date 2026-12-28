"use client";

import React, { ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LayoutGrid, Home, Bell, Globe, Link2, Inbox, BarChart2, Settings, CreditCard, Activity, Megaphone, Building2, ChevronLeft, ChevronDown, Plus, Palette, Users, DollarSign, Share2, Percent, Menu, X, Receipt, Cpu, Shield, Sparkles, Tag, LogOut, } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Separator, MoonIcon, SunIcon, MOTION, Drawer } from "webjoz-ui";
import { clearAuthSession, useAuthReady, useAuthToken, useStoredEmail } from "@/lib/auth-store";
import { ENV_NAME } from "@/lib/config";
import { DASHBOARD_NAVIGATION } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/components/toast-provider";
import { logoutCurrentSession } from "@/lib/api";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { getWhatsAppUrl } from "@/lib/site-config";
import { isPaidPlan } from "@/lib/plan";
import { NotificationsBell } from "@/components/notifications-bell";
import { SiteSidebarNav } from "@/components/site-sidebar-nav";
import { siteNavItems } from "@/lib/site-navigation";
import { decodeSiteId } from "@/lib/sqids";
import { BottomNavBar } from "webjoz-ui";

const NAV_LABEL_KEYS: Record<string, string> = {
  overview: "dashboard.nav.overview",
  notifications: "dashboard.nav.notifications",
  plans: "dashboard.nav.plans",
  promos: "dashboard.nav.promos",
  health: "dashboard.nav.health",
  announcements: "dashboard.nav.announcements",
  "admin-commissions": "dashboard.nav.commissions",
  "admin-payments": "dashboard.nav.adminPayments",
  "admin-reports": "dashboard.nav.adminReports",
  tenants: "dashboard.nav.tenants",
  users: "dashboard.nav.users",
  templates: "dashboard.nav.templates",
  "design-assets": "dashboard.nav.designAssets",
  "section-showcase": "dashboard.nav.sectionShowcase",
  metrics: "dashboard.nav.metrics",
  "ai-settings": "dashboard.nav.aiSettings",
  "industry-custom": "dashboard.nav.industryCustom",
  "admin-sites": "dashboard.nav.adminSites",
  "showcase-sites": "dashboard.nav.showcaseSites",
  sites: "dashboard.nav.sites",
  domains: "dashboard.nav.domains",
  leads: "dashboard.nav.leads",
  orders: "dashboard.nav.orders",
  analytics: "dashboard.nav.analytics",
  "sales-referral": "dashboard.nav.salesReferral",
  "sales-commissions": "dashboard.nav.salesCommissions",
  team: "dashboard.nav.team",
  usage: "dashboard.nav.usage",
  billing: "dashboard.nav.billing",
  upgrade: "dashboard.nav.upgrade",
  settings: "dashboard.nav.settings",
};

const NAV_SECTION_KEYS: Record<string, string> = {
  Dashboard: "dashboard.nav.sectionDashboard",
  "Website Builder": "dashboard.nav.sectionWebsiteBuilder",
  "Sales & Referral": "dashboard.nav.sectionSalesReferral",
  Sistem: "dashboard.nav.sectionSystem",
};

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authReady = useAuthReady();
  const token = useAuthToken();
  const storedEmail = useStoredEmail();
  const { t, locale, setLocale } = useI18n();
  const { theme, accent, isMonochrome, toggleAccent, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const { hasPermission, role: userRole, profile, loading } = usePermissions();
  const { unreadCount } = useUnreadNotifications();
  const { activeTenant } = useActiveTenant();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const isAuthenticated = Boolean(token);

  const userDisplayName = profile?.name 
    || (profile?.email ? profile.email.split("@")[0] : "") 
    || (storedEmail ? storedEmail.split("@")[0] : "") 
    || (locale === "id" ? "Pengguna" : "User");
  const userInitial = (userDisplayName.slice(0, 1) || "U").toUpperCase();

  useEffect(() => {
    if (!authReady || token) return;
    clearAuthSession();

    // Preserve wizard prefill parameters before redirecting to login
    if (typeof window !== "undefined" && window.location.pathname.includes("/dashboard/sites/new") && window.location.search) {
      localStorage.setItem("webjoz_wizard_prefill", window.location.search);
    }

    window.location.replace("/login");
  }, [authReady, token]);

  // Restore prefill session after successful authentication
  useEffect(() => {
    if (!authReady || !token) return;
    if (typeof window === "undefined") return;

    const prefill = localStorage.getItem("webjoz_wizard_prefill");
    if (prefill) {
      localStorage.removeItem("webjoz_wizard_prefill");
      router.push(`/dashboard/sites/new${prefill}`);
    }
  }, [authReady, token, router]);

  // The desktop layout scrolls the content pane independently of the window;
  // reset it on navigation so each page starts at the top.
  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  async function handleLogout() {
    if (!token) {
      clearAuthSession();
      router.push("/login");
      return;
    }

    try {
      await logoutCurrentSession(token);
    } catch {
      pushToast(t("dashboard.signedOutLocally"), "info");
    } finally {
      clearAuthSession();
      router.push("/login");
    }
  }

  if (!authReady || !isAuthenticated) {
    // Untuk halaman editor fullscreen, tampilkan skeleton layout editor
    // supaya transisi terasa mulus — bukan spinner auth generik.
    const pathParts = pathname.split("/").filter(Boolean);
    const isEditorPath = pathname.startsWith("/dashboard/sites/") &&
      pathname !== "/dashboard/sites/new" &&
      pathParts.length <= 3;

    if (isEditorPath) {
      return (
        <div className="flex w-screen h-screen supports-[height:100dvh]:h-dvh overflow-hidden bg-background">
          {/* Left sidebar skeleton */}
          <div className="hidden md:flex flex-shrink-0 w-[380px] h-full flex-col bg-sidebar border-r border-sidebar-border">
            <div className="flex h-14 flex-shrink-0 items-center gap-2.5 border-b border-border px-3 animate-pulse">
              <div className="size-7 rounded-lg bg-muted/60 flex-shrink-0" />
              <div className="flex-1 min-w-0"><div className="h-3.5 w-32 rounded bg-muted/60" /></div>
            </div>
            <div className="flex border-b border-border p-1 bg-muted/30 gap-1 flex-shrink-0 animate-pulse">
              <div className="flex-1 h-7 rounded-md bg-primary/60" />
              <div className="flex-1 h-7 rounded-md bg-muted/40" />
            </div>
            <div className="px-3 pt-3 pb-1.5 flex-shrink-0 animate-pulse">
              <div className="h-2.5 w-20 rounded bg-muted/50 mb-3" />
              <div className="flex gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex-1 h-16 rounded-xl bg-muted/40 relative overflow-hidden">
                    <div className="absolute bottom-1.5 left-0 right-0 flex justify-center">
                      <div className="h-2 w-10 rounded bg-muted/60" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-3 pt-3 pb-2 flex-shrink-0 animate-pulse">
              <div className="h-2.5 w-28 rounded bg-muted/50 mb-3" />
              <div className="grid grid-cols-2 gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-muted/40 overflow-hidden relative">
                    <div className="absolute top-2 left-2 right-2 space-y-1.5">
                      <div className="h-2 w-16 rounded bg-muted/60" />
                      <div className="h-5 w-full rounded-md bg-muted/50" />
                      <div className="flex gap-1 mt-1.5">
                        {[0, 1, 2].map((j) => <div key={j} className="size-3 rounded-full bg-muted/60" />)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 h-3 w-24 rounded bg-muted/40 mx-auto" />
            </div>
            <div className="px-3 py-3 flex-shrink-0 animate-pulse">
              <div className="flex items-center gap-2.5">
                <div className="size-10 rounded-full bg-muted/50" />
                <div className="space-y-1.5">
                  <div className="h-2.5 w-20 rounded bg-muted/60" />
                  <div className="h-2 w-28 rounded bg-muted/40" />
                </div>
              </div>
            </div>
            <div className="px-3 pt-1 pb-2 border-t border-border flex-shrink-0 animate-pulse">
              <div className="h-2.5 w-28 rounded bg-muted/50 mb-3" />
              <div className="flex gap-2">
                {[1, 2].map((i) => (
                  <div key={i} className="flex-1 h-14 rounded-xl bg-muted/40 overflow-hidden relative">
                    <div className="absolute top-2 left-2 right-2 space-y-1">
                      <div className="h-2 w-10 rounded bg-muted/60" />
                      <div className="h-4 w-14 rounded bg-muted/50" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: topbar + canvas */}
          <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
            <div className="flex flex-shrink-0 h-12 items-center justify-between gap-3 border-b border-border bg-background px-3 animate-pulse">
              <div className="flex items-center gap-2">
                <div className="hidden md:flex gap-1">
                  {[1, 2, 3].map((i) => <div key={i} className="size-7 rounded-md bg-muted/50" />)}
                </div>
                <div className="h-6 w-px bg-border/60 mx-1 hidden md:block" />
                <div className="h-6 w-20 rounded-full bg-muted/50" />
                <div className="h-6 w-28 rounded-md bg-muted/50 hidden sm:block" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-7 w-24 rounded-md bg-muted/50 hidden sm:block" />
                <div className="h-7 w-28 rounded-md bg-primary/50" />
                <div className="h-7 w-28 rounded-md bg-muted/50 hidden md:block" />
              </div>
            </div>
            <div className="flex-1 overflow-hidden bg-muted/20 flex items-start justify-center p-4 md:p-6">
              <div className="w-full max-w-3xl h-full rounded-2xl bg-background shadow-xl overflow-hidden animate-pulse">
                <div className="flex items-center justify-between px-6 py-3 border-b border-border/60">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-lg bg-muted/70" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-20 rounded bg-muted/70" />
                      <div className="h-2 w-28 rounded bg-muted/50" />
                    </div>
                  </div>
                  <div className="h-8 w-32 rounded-full bg-muted/60" />
                </div>
                <div className="relative w-full" style={{ aspectRatio: "16/7" }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-muted/60 to-muted/30" />
                  <div className="absolute inset-0 flex flex-col justify-end p-8 gap-3">
                    <div className="h-3 w-28 rounded-full bg-muted/70" />
                    <div className="h-8 w-3/4 rounded-lg bg-muted/80" />
                    <div className="h-8 w-1/2 rounded-lg bg-muted/70" />
                    <div className="h-4 w-full max-w-sm rounded bg-muted/60 mt-1" />
                    <div className="h-3.5 w-72 rounded bg-muted/50" />
                    <div className="flex gap-3 mt-2">
                      <div className="h-10 w-32 rounded-xl bg-muted/70" />
                      <div className="h-10 w-28 rounded-xl bg-muted/50" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex md:hidden flex-shrink-0 h-14 items-center justify-end gap-2 border-t border-border bg-background px-4 animate-pulse">
              <div className="h-9 w-24 rounded-xl bg-muted/50" />
              <div className="h-9 w-28 rounded-xl bg-primary/50" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4 animate-in fade-in duration-500">
        <div className="relative size-12">
          {/* Outer glowing halo */}
          <div className="absolute inset-0 rounded-full border border-primary/30 animate-pulse" />
          {/* Ring track */}
          <div className="absolute inset-1 rounded-full border-3 border-primary/10" />
          {/* Spinner */}
          <div className="absolute inset-1 rounded-full border-3 border-transparent border-t-primary animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-primary/85 animate-pulse" suppressHydrationWarning>
            {t("dashboard.authenticating")}
          </p>
        </div>
      </div>
    );
  }

  const isAdmin = userRole === "superadmin" || userRole === "admin";
  const isSuperAdmin = userRole === "superadmin";
  const isSales = userRole === "sales";
  const isPremiumPlan = isPaidPlan(activeTenant?.tenant?.plan);
  const filteredNavItems = DASHBOARD_NAVIGATION.filter((item) => {
    if ("superAdminOnly" in item && item.superAdminOnly && !isSuperAdmin) return false;
    if ("adminOnly" in item && item.adminOnly && !isAdmin) return false;
    if ("salesOnly" in item && item.salesOnly && !isSales && !isAdmin) return false;
    if (!item.permission) return true;
    if (isAdmin) return true;
    return hasPermission(item.permission);
  });
  const activeNavItem = DASHBOARD_NAVIGATION.find((item) => item.href === pathname);
  const baseLabel = pathname === "/dashboard/sites/new"
    ? t("dashboard.createWebsite")
    : activeNavItem
      ? t(NAV_LABEL_KEYS[activeNavItem.id] ?? "", activeNavItem.label)
      : t("common.dashboard");

  const pathParts = pathname.split("/").filter(Boolean);
  const isEditPage = pathname.startsWith("/dashboard/sites/") && pathname !== "/dashboard/sites/new" && pathParts.length <= 3;
  const isNewSitePage = pathname === "/dashboard/sites/new";
  const isFullscreenWorkspace = isEditPage || isNewSitePage;
  const isWidePage = pathname.startsWith("/dashboard/admin");

  // Inside one site (any page but the fullscreen editor) the menu is that site's.
  const siteRoute = isFullscreenWorkspace ? null : pathname.match(/^\/dashboard\/sites\/([^/]+)(\/[^/]+)/);
  const siteContextId = siteRoute ? decodeSiteId(siteRoute[1]) : 0;
  const siteSection = siteRoute?.[2] ?? "";
  const siteSectionKey = siteContextId ? siteNavItems(null, siteSection).find((i) => i.href === siteSection)?.labelKey : undefined;

  const activeLabel = siteSectionKey ? t(siteSectionKey) : baseLabel;
  const SITE_SUB_KEYS: Record<string, string> = {
    "/orders": "dashboard.subSiteOrders",
    "/leads": "dashboard.subSiteLeads",
    "/seo": "dashboard.subSiteSeo",
    "/domain": "dashboard.subSiteDomain",
    "/blog": "dashboard.subSiteBlog",
    "/testimonials": "dashboard.subSiteTestimonials",
    "/integrations": "dashboard.subSiteIntegrations",
    "/store": "dashboard.subStore",
    "/portfolio": "dashboard.subPortfolio",
  };
  const siteSubKey = siteContextId ? SITE_SUB_KEYS[siteSection] : undefined;

  const NAV_ICON_MAP: Record<string, React.ElementType> = {
    layout: LayoutDashboard,
    bell: Bell,
    globe: Globe,
    link: Link2,
    inbox: Inbox,
    chart: BarChart2,
    settings: Settings,
    "credit-card": CreditCard,
    activity: Activity,
    megaphone: Megaphone,
    building: Building2,
    palette: Palette,
    users: Users,
    dollar: DollarSign,
    share: Share2,
    percent: Percent,
    gauge: Activity,
    "bar-chart": BarChart2,
    receipt: Receipt,
    cpu: Cpu,
    shield: Shield,
    tag: Tag,
  };

  return (
    <div className={cn("min-h-screen bg-background", !isFullscreenWorkspace && "lg:h-screen lg:overflow-hidden")}>
      {/* Mobile Bottom Navigation */}
      {!isFullscreenWorkspace && (() => {
        const overviewItem = filteredNavItems.find(i => i.id === "overview");
        const sitesItem = filteredNavItems.find(i => i.id === "sites");
        const leadsItem = filteredNavItems.find(i => i.id === "leads");
        if (!overviewItem || !sitesItem || !leadsItem) return null;
        const OverviewIcon = Home;
        const SitesIcon = NAV_ICON_MAP[sitesItem.icon] ?? LayoutDashboard;
        const LeadsIcon = NAV_ICON_MAP[leadsItem.icon] ?? LayoutDashboard;
        const isOtherPageActive = pathname !== overviewItem.href && pathname !== sitesItem.href && pathname !== leadsItem.href;
        return (
          <BottomNavBar
            showLabels={false}
            centerLabel={t("dashboard.bottomNavCreate", "Buat")}
            onCenterPress={() => router.push("/create")}
            centerActive={false}
            items={[
              { id: overviewItem.id, href: overviewItem.href, icon: OverviewIcon, label: t(NAV_LABEL_KEYS[overviewItem.id] ?? "", overviewItem.label), active: pathname === overviewItem.href && !mobileMenuOpen },
              { id: sitesItem.id, href: sitesItem.href, icon: SitesIcon, label: t(NAV_LABEL_KEYS[sitesItem.id] ?? "", sitesItem.label), active: pathname === sitesItem.href && !mobileMenuOpen },
              { id: leadsItem.id, href: leadsItem.href, icon: LeadsIcon, label: t(NAV_LABEL_KEYS[leadsItem.id] ?? "", leadsItem.label), active: pathname === leadsItem.href && !mobileMenuOpen },
              {
                id: "menu",
                icon: LayoutGrid,
                label: t("common.menu", "Menu"),
                active: mobileMenuOpen || isOtherPageActive,
                badge: unreadCount,
                onClick: () => setMobileMenuOpen(prev => !prev),
              },
            ]}
          />
        );
      })()}

      {/* Mobile Drawer Sheet — pakai Drawer dari webjoz-ui */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="bottom"
        maxHeight="85dvh"
        mobileOnly={true}
        noPadding
        className="overflow-hidden"
        footer={
          isAuthenticated ? (
            <Button variant="secondary" className="w-full rounded-xl text-xs font-semibold" onClick={() => void handleLogout()}>
              {t("dashboard.logout")}
            </Button>
          ) : undefined
        }
      >
        <div className="overflow-y-auto space-y-5 px-5 pb-2">
          {/* Custom Header — avatar + nama + plan + role + upgrade */}
          <div className="flex items-center gap-3 pt-1 pb-3 border-b border-border/40">
            {/* Avatar with status dot */}
            <div className="relative shrink-0">
              <div className="size-12 rounded-full bg-muted border border-border/40 flex items-center justify-center text-foreground font-bold text-lg shadow-md">
                {userInitial}
              </div>
              <span className="absolute bottom-0 right-0 size-3.5 rounded-full bg-emerald-500 ring-2 ring-background shadow-sm" aria-hidden="true" />
            </div>

            {/* Nama + OWNER satu baris, Plan + UPGRADE satu baris — dijamin sejajar */}
            <div className="flex flex-col flex-1 min-w-0 gap-1.5">
              {/* Baris 1: nama + role */}
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm text-foreground leading-none truncate flex-1">{userDisplayName}</p>
                <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-1 rounded-full bg-foreground text-background leading-none shrink-0">
                  {userRole || "Owner"}
                </span>
              </div>
              {/* Baris 2: plan + upgrade */}
              <div className="flex items-center gap-2">
                <p className="text-[11px] text-muted-foreground leading-none flex-1">
                  {(activeTenant?.tenant?.plan || "free").charAt(0).toUpperCase() + (activeTenant?.tenant?.plan || "free").slice(1)} Plan
                </p>
                {!isPremiumPlan && (
                  <Link
                    href="/dashboard/billing"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-1 rounded-full border border-border text-foreground hover:bg-muted transition leading-none shrink-0"
                  >
                    Upgrade
                  </Link>
                )}
              </div>
            </div>
          </div>
          {/* Navigation Groups */}
          {siteContextId ? (
            <SiteSidebarNav siteId={siteContextId} current={siteSection} onNavigate={() => setMobileMenuOpen(false)} />
          ) : (
          <div className="space-y-4">
            {Array.from(new Set(filteredNavItems.map(item => item.section))).map((sectionName) => {
              const sectionItems = filteredNavItems.filter(item => item.section === sectionName);
              if (sectionItems.length === 0) return null;
              return (
                <div key={sectionName} className="space-y-1.5">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground/70 px-1">
                    {t(NAV_SECTION_KEYS[sectionName] ?? "", sectionName)}
                  </h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {sectionItems.map((item) => {
                      const active = pathname === item.href;
                      const Icon = NAV_ICON_MAP[item.icon] ?? LayoutDashboard;
                      const label = t(NAV_LABEL_KEYS[item.id] ?? "", item.label);
                      const showBadge = item.id === "notifications" && unreadCount > 0;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "relative flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border",
                            active
                              ? "border-primary bg-primary/12 text-primary shadow-inner font-bold"
                              : "bg-muted/30 border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          )}
                          aria-current={active ? "page" : undefined}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{label}</span>
                          {showBadge && (
                            <span className="ml-auto flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-primary/15 text-primary text-[9px] font-bold leading-none shrink-0">
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                          )}
                          {active && !showBadge && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 size-1.5 rounded-full bg-primary shadow-[0_0_8px_currentColor]" aria-hidden="true" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          )}

          {/* Settings & Appearance Dock — single layer, clean, tanpa double card */}
          <div className="flex items-center justify-between pt-3 pb-1 border-t border-border/40">
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full border border-border/50 bg-muted/30 hover:bg-muted/70 transition-all cursor-pointer"
                aria-label={isMonochrome ? t("dashboard.switchAccentBlue") : t("dashboard.switchAccentMonochrome")}
                aria-pressed={!isMonochrome}
                onClick={toggleAccent}
              >
                <div className={cn(
                  "size-3.5 rounded-full border-2",
                  MOTION.slow,
                  accent === "monochrome" ? "bg-slate-500 border-slate-300" : "bg-primary border-primary/80 shadow-[0_0_6px_color-mix(in_srgb,var(--primary)_50%,transparent)]"
                )} aria-hidden="true" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full border border-border/50 bg-muted/30 hover:bg-muted/70 transition-all cursor-pointer"
                aria-label={theme === "dark" ? t("dashboard.switchLight") : t("dashboard.switchDark")}
                aria-pressed={theme === "dark"}
                onClick={toggleTheme}
              >
                <ThemeIcon mode={theme} />
              </Button>
            </div>

            <div className="inline-flex items-center rounded-full border border-border/50 bg-muted/30 p-0.5 text-[10px] font-semibold">
              {(["id", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-label={`Switch language to ${code === "id" ? "Bahasa Indonesia" : "English"}`}
                  aria-pressed={locale === code}
                  onClick={() => setLocale(code)}
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-all cursor-pointer font-bold",
                    locale === code
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {code === "id" ? "ID" : "EN"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Drawer>

      <div className={cn(
        "mx-auto grid min-h-screen",
        isFullscreenWorkspace 
          ? "max-w-none w-full grid-cols-1 p-0 gap-0" 
          : cn(
              isWidePage ? "max-w-[1600px]" : "max-w-7xl",
              "gap-6 px-4 py-6 pb-28 lg:h-full lg:min-h-0 lg:px-8 lg:pb-6 lg:grid-cols-[290px_minmax(0,1fr)] lg:overflow-hidden"
            )
      )}>
        {!isFullscreenWorkspace && (
          <aside className="hidden lg:flex lg:flex-col lg:h-full lg:min-h-0 lg:overflow-hidden">
            <Card className="flex flex-col h-full min-h-0 overflow-hidden border-border/40 shadow-xl shadow-primary/5 bg-card dark:bg-card/90 backdrop-blur-md">
              {/* Fixed Top: Logo, Title & User Badge */}
              <div className="shrink-0 border-b border-border/40 bg-gradient-to-br from-primary/10 via-transparent to-transparent">
                <CardHeader className="p-4 pb-2">
                  <div className="space-y-1">
                    <Link href="/" className="flex items-center gap-3 hover:opacity-85 transition-opacity">
                      <Image
                        src="https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067895/giwangan/logo2.png"
                        alt="Webjoz logo"
                        width={120}
                        height={72}
                        className="h-8 w-auto object-contain"
                        priority
                      />
                      <CardTitle className="text-2xl font-bold tracking-tighter">{t("dashboard.consoleTitle")}</CardTitle>
                    </Link>
                  </div>
                </CardHeader>

                <div className="px-3 pb-2">
                  <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-card/90 via-card/50 to-muted/20 dark:from-white/[0.04] dark:to-white/[0.01] px-3 py-2 shadow-sm hover:border-border/80 transition-all">
                    <div className="flex items-center gap-3">
                      {/* Avatar with status indicator */}
                      <div className="relative shrink-0">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/25 text-xs font-bold text-primary shadow-inner">
                          {userInitial}
                        </div>
                        <span
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card",
                            isAuthenticated ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" : "bg-amber-500"
                          )}
                          aria-hidden="true"
                        />
                      </div>

                      {/* User identity & Role */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-bold text-foreground truncate leading-tight">
                            {userDisplayName}
                          </p>
                          <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase bg-primary/10 text-primary border border-primary/20 leading-none">
                            {userRole}
                          </span>
                        </div>

                        {/* Plan & Upgrade */}
                        <div className="mt-1 flex items-center justify-between text-[11px]">
                          <span className="text-[10.5px] font-medium text-muted-foreground capitalize">
                            {(activeTenant?.tenant?.plan || "free")} Plan
                          </span>
                          {activeTenant?.tenant?.plan === "free" && (
                            <Link href="/dashboard/upgrade">
                              <Badge className="px-2 py-0.5 text-[9.5px] font-bold tracking-wide uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-xs leading-none">
                                {t("dashboard.upgradeLabel")}
                              </Badge>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Scrollable Middle: Navigation Menu only */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
                {siteContextId ? (
                  <SiteSidebarNav siteId={siteContextId} current={siteSection} />
                ) : (
                <nav className="space-y-5">
                  {Array.from(new Set(filteredNavItems.map(item => item.section))).map((sectionName) => {
                    const sectionItems = filteredNavItems.filter(item => item.section === sectionName);
                    if (sectionItems.length === 0) return null;

                    return (
                      <div key={sectionName} className="space-y-2">
                        <h3 className="px-4 text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground/40">
                          {t(NAV_SECTION_KEYS[sectionName] ?? "", sectionName)}
                        </h3>
                        <div className="grid gap-1">
                          {sectionItems.map((item) => {
                            const active = pathname === item.href;
                            const showBadge = item.id === "notifications" && unreadCount > 0;
                            const label = t(NAV_LABEL_KEYS[item.id] ?? "", item.label);
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                  "group relative flex items-center rounded-xl border-l-2 px-4 py-2.5 text-sm transition-all duration-300",
                                  active
                                    ? "border-primary bg-primary/12 text-primary shadow-inner font-bold"
                                    : "border-transparent font-medium text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
                                )}
                                aria-current={active ? "page" : undefined}
                              >
                                <span className={cn(MOTION.transform, active ? "translate-x-1" : "group-hover:translate-x-1")}>
                                  {label}
                                </span>
                  {(item as any).premium && !isPremiumPlan && (
                                  <span className="ml-auto text-[8px] px-1.5 py-0.5 bg-primary text-primary-foreground rounded font-extrabold uppercase tracking-wider leading-none">
                                    {t("dashboard.pro")}
                                  </span>
                                )}
                                {showBadge && (
                                  <span className="ml-auto mr-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary/15 text-primary text-[10px] font-bold leading-none">
                                    {unreadCount > 99 ? "99+" : unreadCount}
                                  </span>
                                )}
                                {active && !showBadge && (
                                  <div className="absolute right-3 top-1/2 -translate-y-1/2 size-1.5 rounded-full bg-primary shadow-[0_0_8px_currentColor]" aria-hidden="true" />
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </nav>
                )}
              </div>

              {/* Fixed Bottom: Dock & Logout */}
              <div className="shrink-0 p-3 border-t border-border/40 bg-card/60 dark:bg-card/90">
                <div className="flex items-center justify-between gap-1">
                  {/* Left: Accent & Theme toggles */}
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-xl border border-border/40 bg-card/60 hover:bg-primary/10 transition-all cursor-pointer"
                      aria-label={isMonochrome ? t("dashboard.switchAccentBlue") : t("dashboard.switchAccentMonochrome")}
                      aria-pressed={!isMonochrome}
                      onClick={toggleAccent}
                    >
                      <div className={cn(
                        "size-4 rounded-full border-2",
                        MOTION.slow,
                        accent === "monochrome" ? "bg-slate-500 border-slate-300" : "bg-primary border-primary/80 shadow-[0_0_8px_color-mix(in_srgb,var(--primary)_50%,transparent)]"
                      )} aria-hidden="true" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-xl border border-border/40 bg-card/60 hover:bg-primary/10 transition-all cursor-pointer"
                      aria-label={theme === "dark" ? t("dashboard.switchLight") : t("dashboard.switchDark")}
                      aria-pressed={theme === "dark"}
                      onClick={toggleTheme}
                    >
                      <ThemeIcon mode={theme} />
                    </Button>
                  </div>

                  {/* Right: Language Pill */}
                  <div className="inline-flex items-center rounded-full border border-border/60 bg-card/60 p-0.5 text-[11px] font-semibold shadow-inner">
                    {(["id", "en"] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        aria-label={`Switch language to ${code === "id" ? "Bahasa Indonesia" : "English"}`}
                        aria-pressed={locale === code}
                        onClick={() => setLocale(code)}
                        className={cn(
                          "rounded-full px-2.5 py-1 transition-all cursor-pointer font-bold",
                          locale === code
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {code === "id" ? "ID" : "EN"}
                      </button>
                    ))}
                  </div>

                  {isAuthenticated && (
                    <Button
                      variant="secondary"
                      size="icon"
                      className="size-8 rounded-xl cursor-pointer"
                      aria-label={t("dashboard.logout")}
                      title={t("dashboard.logout")}
                      onClick={() => void handleLogout()}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </aside>
        )}

        <div ref={contentScrollRef} className={cn("flex min-w-0 flex-col gap-6", !isFullscreenWorkspace && "lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overflow-x-hidden")}>
          {/* Katalog punya header sendiri; dua judul bertumpuk hanya memakan tempat. */}
          {!isFullscreenWorkspace && siteSection !== "/katalog" && (
            <header className="sticky top-0 z-20 rounded-3xl border border-border/80 bg-card/90 px-4 py-4 lg:px-6 backdrop-blur-xl shadow-lg shadow-slate-900/10 dark:border-border/40 dark:bg-background/60 dark:shadow-black/5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-2xl font-bold tracking-tighter">
                    {pathname === "/dashboard/sites/new" && (
                      <Link
                        href="/dashboard/sites"
                        className="inline-flex items-center justify-center p-1.5 rounded-xl hover:bg-primary/10 transition text-muted-foreground hover:text-primary"
                        aria-label={t("dashboard.backToWebsites")}
                      >
                        <ChevronLeft className="size-6" />
                      </Link>
                    )}
                    <span>{activeLabel}</span>
                  </div>
                  {(pathname === "/dashboard" || pathname === "/dashboard/sites" || pathname === "/dashboard/domains" || pathname === "/dashboard/leads" || pathname === "/dashboard/analytics" || pathname === "/dashboard/settings" || pathname === "/dashboard/admin/templates" || pathname === "/dashboard/sales" || pathname === "/dashboard/sales/commissions" || siteSubKey) && (
                    <p className="text-xs text-muted-foreground">
                      {pathname === "/dashboard" && t("dashboard.subDashboard")}
                      {pathname === "/dashboard/sites" && t("dashboard.subSites")}
                      {pathname === "/dashboard/domains" && t("dashboard.subDomains")}
                      {pathname === "/dashboard/leads" && t("dashboard.subLeads")}
                      {pathname === "/dashboard/analytics" && t("dashboard.subAnalytics")}
                      {pathname === "/dashboard/settings" && t("dashboard.subSettings")}
                      {pathname === "/dashboard/admin/templates" && t("dashboard.adminTemplates.subtitle")}
                      {pathname === "/dashboard/sales" && t("dashboard.sales.pageDesc")}
                      {pathname === "/dashboard/sales/commissions" && t("dashboard.salesCommissions.pageDescShort")}
                      {siteSubKey && t(siteSubKey)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="hidden md:inline-flex">
                    <NotificationsBell />
                  </span>
                  {pathname === "/dashboard/sites" && (
                    <Link href="/dashboard/sites/new">
                      <button className="flex items-center gap-2 bg-primary text-primary-foreground hover:brightness-110 active:scale-98 transition-all px-4 py-2.5 rounded-full font-medium text-[13.5px] cursor-pointer shadow-lg shadow-primary/30">
                        <Plus className="w-4 h-4" /> {t("dashboard.newWebsiteAi")}
                      </button>
                    </Link>
                  )}
                  {pathname === "/dashboard/sales" && (
                    <Link href="/dashboard/sales/commissions">
                      <button className="flex items-center gap-1.5 bg-card hover:bg-muted text-foreground border border-border/80 transition-all px-3.5 py-2 rounded-full font-semibold text-xs cursor-pointer shadow-sm">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-500" /> {t("dashboard.sales.viewCommissions")}
                      </button>
                    </Link>
                  )}
                  {pathname === "/dashboard/sales/commissions" && (
                    <Link href="/dashboard/sales">
                      <button className="flex items-center gap-1.5 bg-card hover:bg-muted text-foreground border border-border/80 transition-all px-3.5 py-2 rounded-full font-semibold text-xs cursor-pointer shadow-sm">
                        <Share2 className="w-3.5 h-3.5 text-primary" /> {t("dashboard.salesCommissions.linkReferralCode")}
                      </button>
                    </Link>
                  )}
                </div>
              </div>
            </header>
          )}

          <div className={cn(
            "animate-in fade-in slide-in-from-bottom-2 duration-500",
            isFullscreenWorkspace && "h-full"
          )}>
            {loading && !isFullscreenWorkspace ? (
              <div className="flex flex-col items-center justify-center h-80 gap-4">
                <div className="relative size-12 animate-in zoom-in duration-300">
                  {/* Outer glowing halo */}
                  <div className="absolute inset-0 rounded-full border border-primary/30 animate-pulse" />
                  {/* Ring track */}
                  <div className="absolute inset-1 rounded-full border-3 border-primary/10" />
                  {/* Spinner */}
                  <div className="absolute inset-1 rounded-full border-3 border-transparent border-t-primary animate-spin" />
                </div>
                <div className="text-center animate-in fade-in slide-in-from-bottom-2 duration-500 delay-150 fill-mode-both">
                  <p className="text-xs font-semibold tracking-[0.2em] uppercase text-primary/85 animate-pulse">
                    {t("dashboard.loadingConsole")}
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground/60 tracking-wider">
                    {t("dashboard.preparingWorkspace")}
                  </p>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </div>
      </div>

      {/* Pusat Bantuan floating button (bottom-right) - Only on non-fullscreen workspace pages */}
      {!isFullscreenWorkspace && (
        <Link
          href="/help"
          className="inline-flex fixed bottom-20 right-5 md:bottom-6 md:right-6 z-[70] items-center justify-center gap-2 rounded-full border border-border/60 bg-card/95 hover:bg-muted text-foreground hover:text-primary shadow-lg shadow-slate-900/10 backdrop-blur-xl transition-all hover:brightness-105 active:scale-95 p-0 size-8 md:size-auto md:px-4 md:py-3 text-sm font-semibold"
          title={t("landing.footerHelp")}
          aria-label={t("landing.footerHelp")}
        >
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
            <path d="M12 17h.01"/>
          </svg>
          <span className="hidden md:inline">{t("landing.navHelp")}</span>
        </Link>
      )}
    </div>
  );
}

function ThemeIcon({ mode }: { mode: string }) {
  if (mode === "dark") {
    return <SunIcon size="sm" />;
  }

  return <MoonIcon size="sm" />;
}
