"use client";

import { LANDING_PURPOSES, landingPurpose } from "@/lib/landing-purposes";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Badge, Button, Card } from "webjoz-ui";
import { Zap, Home, Tag, UserCircle, MessageCircle, Globe, BarChart3, Pencil, Layers, Search, Rocket, ShoppingBag, CreditCard, UtensilsCrossed, MessageSquare, ChevronRight } from "lucide-react";
import { SolutionsDrawer } from "@/components/landing/solutions-drawer";
import { CreateDialButton, CreateSpeedDial } from "@/components/landing/create-speed-dial";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { PricingCards } from "@/components/pricing-cards";
import { encodeDesignTokenParam, type DesignTokenLibraryItem } from "@/lib/design-token-library";
import { useI18n } from "@/lib/i18n/context";
import { useAuthToken, useAuthReady } from "@/lib/auth-store";
import { API_BASE_URL } from "@/lib/config";
import { getWhatsAppUrl } from "@/lib/site-config";
import { BottomNavBar } from "webjoz-ui";

/** "Mulai cepat" cards, in grid order. "service" has a wizard preset but no landing page yet. */
const QUICK_START_IDS = ["store", "service", "portfolio", "company"] as const;
const QUICK_START_SUB_KEYS = {
  store: "quickStartStoreSub",
  service: "quickStartServiceSub",
  portfolio: "quickStartPortfolioSub",
  company: "quickStartCompanySub",
} as const;

const LandingTemplateShowcase = dynamic(
  () =>
    import("@/components/landing-template-showcase").then(
      (m) => m.LandingTemplateShowcase
    ),
  { ssr: false, loading: () => <ShowcaseSkeleton /> }
);

const InteractiveMockup = dynamic(
  () =>
    import("@/components/interactive-mockup").then((m) => m.InteractiveMockup),
  { ssr: false, loading: () => <MockupSkeleton /> }
);

function MockupSkeleton() {
  return (
    <div className="w-full rounded-xl border border-border/60 dark:border-white/10 bg-card/50 overflow-hidden animate-pulse" aria-hidden>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/30">
        <div className="flex gap-1.5">
          {["bg-[#ff5f57]", "bg-[#febc2e]", "bg-[#28c840]"].map((c) => (
            <div key={c} className={`h-2.5 w-2.5 rounded-full ${c} opacity-80`} />
          ))}
        </div>
        <div className="flex-1 rounded-full bg-muted/40 h-6" />
      </div>
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="bg-background/20 min-h-[460px] md:min-h-[500px] border-b md:border-b-0 md:border-r border-border/20" />
        <div className="bg-[#0c0c0e] min-h-[360px] sm:min-h-[440px] md:min-h-[500px]" />
      </div>
    </div>
  );
}

function LazyTemplateShowcase({ onStart }: { onStart: (item?: DesignTokenLibraryItem) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#examples") {
      setVisible(true);
      requestAnimationFrame(() => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);
  return (
    <div ref={ref} id="examples">
      {visible ? <LandingTemplateShowcase onStart={onStart} /> : <ShowcaseSkeleton />}
    </div>
  );
}

function ShowcaseSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse" aria-hidden>
      <div className="sm:col-span-2 lg:col-span-1 rounded-2xl bg-white/[0.04] border border-white/10 h-72 sm:h-80 lg:h-[340px]" />
      <div className="sm:col-span-2 grid grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl bg-white/[0.04] border border-white/10 h-36 sm:h-40" />
        ))}
      </div>
    </div>
  );
}

// ─── How it works steps ────────────────────────────────────────────────────────

const STEPS = [
  {
    num: "01",
    titleKey: "step1Title",
    descKey: "step1Desc",
  },
  {
    num: "02",
    titleKey: "step2Title",
    descKey: "step2Desc",
  },
  {
    num: "03",
    titleKey: "step3Title",
    descKey: "step3Desc",
  },
  {
    num: "04",
    titleKey: "step4Title",
    descKey: "step4Desc",
  },
];

// ─── Features ─────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: <MessageCircle className="size-5" />,
    titleKey: "featureChatTitle",
    descKey: "featureChatDesc",
  },
  {
    icon: <Globe className="size-5" />,
    titleKey: "featureDomainTitle",
    descKey: "featureDomainDesc",
  },
  {
    icon: <BarChart3 className="size-5" />,
    titleKey: "featureAnalyticsTitle",
    descKey: "featureAnalyticsDesc",
  },
  {
    icon: <Pencil className="size-5" />,
    titleKey: "featureEditTitle",
    descKey: "featureEditDesc",
  },
  {
    icon: <Layers className="size-5" />,
    titleKey: "featureCustomTitle",
    descKey: "featureCustomDesc",
  },
  {
    icon: <MessageSquare className="size-5" />,
    titleKey: "featureWaTitle",
    descKey: "featureWaDesc",
  },
  {
    icon: <Search className="size-5" />,
    titleKey: "featureSeoTitle",
    descKey: "featureSeoDesc",
  },
  {
    icon: <Rocket className="size-5" />,
    titleKey: "featureSubTitle",
    descKey: "featureSubDesc",
  },
  {
    icon: <ShoppingBag className="size-5" />,
    titleKey: "featureCatalogTitle",
    descKey: "featureCatalogDesc",
  },
  {
    icon: <UtensilsCrossed className="size-5" />,
    titleKey: "featureMenuTitle",
    descKey: "featureMenuDesc",
  },
  {
    icon: <CreditCard className="size-5" />,
    titleKey: "featureOrdersTitle",
    descKey: "featureOrdersDesc",
  },
];

// ─── Plan data type ───────────────────────────────────────────────────────────

interface PlanItem {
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
  active: boolean;
  price_monthly_usd: number;
  price_yearly_usd: number;
  promo_price_monthly_usd: number;
  promo_price_yearly_usd: number;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LandingPageClient() {
  const router = useRouter();
  const token = useAuthToken();
  const authReady = useAuthReady();
  const { t, translations, locale } = useI18n();
  const isLoggedIn = authReady && !!token;

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);

  // Waktu input scroll terakhir. Scroll (wheel/trackpad desktop, touch di
  // mobile) berjalan dalam deretan event cepat; tap tak sengaja yang jatuh
  // segera setelahnya (momen scroll) bisa "mengklik" tombol yang kebetulan
  // berada di bawah jari/kursor → navigasi tak terduga (mis. ke /create atau
  // webjoz.com). Guard ini menahan navigasi dari CTA selama bleed window,
  // lebih lama untuk touch karena iOS masih memompa momentum scroll + 300ms
  // tap delay. Klik disengaja (setelah jeda membaca halaman) tetap jalan.
  const SCROLL_BLEED_MS_WHEEL = 350;
  const SCROLL_BLEED_MS_TOUCH = 650;
  const lastScrollInputRef = useRef<{ time: number; kind: "wheel" | "touch" }>({ time: 0, kind: "wheel" });
  useEffect(() => {
    const mark = (kind: "wheel" | "touch") => { lastScrollInputRef.current = { time: performance.now(), kind }; };
    const markWheel = () => mark("wheel");
    const markTouch = () => mark("touch");
    window.addEventListener("wheel", markWheel, { passive: true });
    window.addEventListener("touchmove", markTouch, { passive: true });
    return () => {
      window.removeEventListener("wheel", markWheel);
      window.removeEventListener("touchmove", markTouch);
    };
  }, []);

  useEffect(() => {
    fetch(`${API_BASE_URL}/plans/public`)
      .then((res) => res.json())
      .then((body) => {
        if (body?.status === "success" && Array.isArray(body?.data)) {
          setPlans(body.data);
        }
      })
      .catch(() => {/* keep empty, will use fallback labels */})
      .finally(() => setPlansLoading(false));
  }, []);

  function startWizard(item?: DesignTokenLibraryItem) {
    // Tahan tap yang "ikut terbawa" momen scroll (wheel/trackpad desktop atau
    // touch di mobile) supaya tidak langsung melempar pengguna ke /create.
    const { time, kind } = lastScrollInputRef.current;
    const bleed = kind === "touch" ? SCROLL_BLEED_MS_TOUCH : SCROLL_BLEED_MS_WHEEL;
    if (performance.now() - time < bleed) return;
    // Hard navigation agar WebKit iOS melepas memori landing page sebelum memuat /create (mencegah OOM crash).
    if (!item) { window.location.assign("/create"); return; }
    // Hanya bawa design token (visual/style) — kategori bisnis tidak di-prefill
    // agar chat wizard tetap berjalan natural dari awal tanpa pre-selected type.
    const dtParam = encodeDesignTokenParam(item.design_token);
    const params = new URLSearchParams();
    if (dtParam) params.set("dt", dtParam);
    window.location.assign(`/create?${params.toString()}`);
  }

  const [dialOpen, setDialOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  return (
    <main className="min-h-screen pb-20 bg-background text-foreground selection:bg-foreground/15 selection:text-foreground transition-colors">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "Webjoz",
            "url": "https://www.webjoz.com"
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": "Webjoz",
            "url": "https://www.webjoz.com",
            "logo": "https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067895/giwangan/logo2.png",
            "description": "Platform AI Website Builder untuk bisnis Indonesia. Buat website profesional dalam 5 menit tanpa coding.",
            "areaServed": "Indonesia",
            "contactPoint": {
              "@type": "ContactPoint",
              "contactType": "customer support",
              "availableLanguage": "Indonesian",
              "url": getWhatsAppUrl()
            },
            "sameAs": [
              "https://www.webjoz.com"
            ]
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "Webjoz",
            "operatingSystem": "Web",
            "applicationCategory": "BusinessApplication",
            "description": "AI website builder untuk UMKM dan bisnis Indonesia. Buat website profesional dalam 5 menit tanpa coding.",
            "url": "https://www.webjoz.com",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "IDR",
              "description": "Mulai gratis, upgrade kapan saja"
            }
          }),
        }}
      />
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="https://www.webjoz.com" className="flex shrink-0 items-center gap-2">
            <Image
              src="https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067895/giwangan/logo2.png"
              alt="Webjoz"
              width={120}
              height={72}
              className="h-8 sm:h-9 w-auto object-contain"
              priority
            />
          </Link>

          {/* ── Desktop Center Nav Links (Clean & Simple) ── */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 min-w-0">
            <a
              href="#how-it-works"
              className="whitespace-nowrap text-[13px] xl:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("landing.navHowItWorks")}
            </a>
            <a
              href="#features"
              className="whitespace-nowrap text-[13px] xl:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("landing.navFeatures")}
            </a>
            <a
              href="#pricing"
              className="whitespace-nowrap text-[13px] xl:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("landing.navPricing")}
            </a>
            {LANDING_PURPOSES.map((p) => (
              <Link
                key={p.id}
                href={p.path[locale === "en" ? "en" : "id"]}
                className="whitespace-nowrap text-[13px] xl:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {p.copy[locale === "en" ? "en" : "id"].linkLabel}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle showAccent />
            <LanguageSwitcher />

            {/* Pusat Bantuan Header Link (Visible on Mobile & Desktop) */}
            <Link
              href="/help"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-1.5 py-1"
              title={t("landing.navHelp")}
            >
              <svg className="size-4 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                <path d="M12 17h.01"/>
              </svg>
              <span className="hidden xs:inline">{t("landing.navHelp")}</span>
            </Link>

            {authReady && (
              isLoggedIn ? (
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-block text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
                >
                  {t("landing.navDashboard")}
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="hidden sm:inline-block text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
                >
                  {t("landing.navLogin")}
                </Link>
              )
            )}
            <div className="hidden sm:block">
              <Button onClick={() => startWizard()} className="inline-flex rounded-xl bg-primary text-primary-foreground font-semibold px-4 py-2 text-xs sm:px-5 sm:py-2 text-sm shadow-md hover:bg-primary/90 transition-all cursor-pointer">
                {isLoggedIn ? t("landing.navCreateNew") : t("landing.navStartFree")}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-3 pb-8 sm:pt-6 sm:pb-12 flex flex-col items-center justify-center lg:min-h-[calc(100dvh-64px)] lg:py-0">
        <div className="mx-auto max-w-7xl w-full grid gap-4 sm:gap-8 lg:gap-12 lg:grid-cols-2 items-center px-4 sm:px-6 lg:px-8">
          <div className="space-y-4 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 flex flex-col items-start text-left">
            {/* Main headline */}
            <h1 className="text-4xl sm:text-5xl md:text-5xl lg:text-[3.25rem] xl:text-[3.65rem] font-black leading-[1.1] tracking-tight w-full text-foreground">
              <span dangerouslySetInnerHTML={{ __html: t("landing.heroTitle") }} />
            </h1>

            {/* Subtitle — hidden on mobile to keep hero compact */}
            <p className="hidden sm:block text-sm leading-relaxed text-muted-foreground sm:text-base md:text-lg max-w-xl">
              <span dangerouslySetInnerHTML={{ __html: t("landing.heroSubtitle") }} />
            </p>

            {/* Primary CTA Button */}
            <div className="flex flex-col items-start gap-2.5 w-full pt-0.5 sm:pt-1">
              <Button
                onClick={() => startWizard()}
                variant="floating-arrow"
                size="lg"
                className="w-full sm:w-auto rounded-full"
              >
                {t("landing.ctaPrimary")}
              </Button>
            </div>

            {/* Desktop-only Quick Start Entry Points */}
            <div className="hidden md:block w-full max-w-2xl pt-2 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border/80 dark:bg-white/10" />
                <span className="rounded-full border border-border/80 dark:border-white/15 bg-muted/40 dark:bg-white/[0.04] px-3 py-0.5 text-[11px] font-medium text-muted-foreground dark:text-white/70">
                  {t("landing.quickStartLabel").replace(/:$/, "")}
                </span>
                <div className="h-px flex-1 bg-border/80 dark:bg-white/10" />
              </div>
              <div className="space-y-2.5">
                {[QUICK_START_IDS.slice(0, 3), QUICK_START_IDS.slice(3)].map((row, rowIdx) => (
                  <div key={rowIdx} className="flex flex-wrap items-center gap-2.5">
                    {row.map((id) => {
                      const lang = locale === "en" ? "en" : "id";
                      const label =
                        id === "service" ? t("landing.quickStartServiceLabel") : landingPurpose(id).copy[lang].linkLabel;
                      const sub = t(`landing.${QUICK_START_SUB_KEYS[id]}`);
                      return (
                        <Link
                          key={id}
                          href={`/create?for=${id}`}
                          className="group flex items-center gap-2.5 rounded-2xl border border-border/80 dark:border-white/12 bg-muted/30 dark:bg-white/[0.03] hover:bg-muted/70 dark:hover:bg-white/[0.07] hover:border-border dark:hover:border-white/25 px-3 py-2.5 text-left transition-all"
                        >
                          <div className="size-8 shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5">
                            <SculptedPurposeIcon id={id} />
                          </div>
                          <div className="whitespace-nowrap">
                            <div className="text-xs font-semibold text-foreground dark:text-white leading-tight">
                              {label}
                            </div>
                            <div className="text-[10.5px] text-muted-foreground dark:text-white/50 leading-tight mt-0.5">
                              {sub}
                            </div>
                          </div>
                          <ChevronRight className="size-3.5 text-muted-foreground dark:text-white/40 group-hover:text-foreground dark:group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right Panel — mockup only ────────────────────────────────────── */}
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-150 w-full">
            <InteractiveMockup />
          </div>
        </div>

      </section>

      {/* ── How It Works (Pleco-style numbered cards) ──────────────────────── */}
      <section id="how-it-works" className="px-4 py-16 sm:px-6 lg:px-10 max-w-6xl mx-auto scroll-mt-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {t("landing.howItWorksSubtitle")}
            </p>
            <h2
              className="text-3xl font-bold tracking-tight sm:text-4xl"
              dangerouslySetInnerHTML={{ __html: t("landing.howItWorksTitle") }}
            />
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="group relative border-l-2 border-border bg-card py-6 pl-6 pr-5 transition-colors hover:border-l-primary dark:border-white/10 dark:bg-[#111318] dark:hover:border-l-primary"
              >
                <div className="mb-3 font-mono text-4xl font-black leading-none text-muted-foreground/30 transition-colors group-hover:text-primary">{step.num}</div>
                <h3 className="mb-2 text-base font-bold text-foreground">{t(`landing.${step.titleKey}`)}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{t(`landing.${step.descKey}`)}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Button
              onClick={() => startWizard()}
              size="lg"
              className="rounded-full bg-primary text-primary-foreground font-bold px-8 hover:bg-primary/90 transition-all cursor-pointer dark:bg-white dark:text-black dark:hover:bg-slate-200"
            >
              {t("landing.howItWorksCta")}
            </Button>
          </div>
        </div>
      </section>

      {/* ── Key Features & Why Webjoz ────────────────────────────────────────── */}
      <section id="features" className="px-4 py-16 sm:px-6 lg:px-10 max-w-6xl mx-auto scroll-mt-16 space-y-16 sm:space-y-20">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {t("landing.featuresEyebrow")}
            </p>
            <h2
              className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground"
              dangerouslySetInnerHTML={{ __html: t("landing.featuresTitle") }}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="overflow-hidden border-border bg-card shadow-lg dark:border-white/10 dark:bg-[#111318]">
              <div className="p-8 lg:p-10">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-border/80 bg-muted/50 text-foreground font-semibold dark:border-white/15 dark:bg-white/5 dark:text-white">
                      {t("landing.dashboardBadge")}
                    </Badge>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25">
                      {t("landing.featureFreeBadge", "Gratis")}
                    </span>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold tracking-tight lg:text-3xl text-foreground">
                      {t("landing.dashboardTitle")}
                    </h3>
                    <p className="text-base leading-7 text-muted-foreground">
                      {t("landing.dashboardDesc")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {translations.landing.dashboardTags.map((tag) => (
                      <span key={tag} className="rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground/80 dark:border-white/10 dark:bg-white/5 dark:text-white/80">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden border-border bg-card shadow-lg dark:border-white/10 dark:bg-[#111318]">
              <div className="p-8 lg:p-10">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-border/80 bg-muted/50 text-foreground font-semibold dark:border-white/15 dark:bg-white/5 dark:text-white">
                      {t("landing.domainBadge")}
                    </Badge>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25">
                      {t("landing.featurePaidBadge", "Paket berbayar")}
                    </span>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold tracking-tight lg:text-3xl text-foreground">
                      {t("landing.domainTitle")}
                    </h3>
                    <p className="text-base leading-7 text-muted-foreground">
                      {t("landing.domainDesc")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {translations.landing.domainTags.map((tag) => (
                      <span key={tag} className="rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground/80 dark:border-white/10 dark:bg-white/5 dark:text-white/80">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden border-border bg-card shadow-lg dark:border-white/10 dark:bg-[#111318]">
              <div className="p-8 lg:p-10">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-border/80 bg-muted/50 text-foreground font-semibold dark:border-white/15 dark:bg-white/5 dark:text-white">
                      {t("landing.catalogBadge")}
                    </Badge>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25">
                      {t("landing.featureFreeBadge", "Gratis")}
                    </span>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold tracking-tight lg:text-3xl text-foreground">
                      {t("landing.catalogTitle")}
                    </h3>
                    <p className="text-base leading-7 text-muted-foreground">
                      {t("landing.catalogDesc")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {translations.landing.catalogTags.map((tag) => (
                      <span key={tag} className="rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground/80 dark:border-white/10 dark:bg-white/5 dark:text-white/80">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={locale === "en" ? "/en/online-store" : "/toko-online"}
                    className="inline-block text-sm font-semibold text-primary hover:underline underline-offset-4"
                  >
                    {t("landing.seeOnlineStoreWorks", locale === "en" ? "See how the online store works" : "Lihat cara kerja toko online")} →
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Why Webjoz Capabilities Grid */}
        <div className="mx-auto max-w-6xl space-y-8 pt-4">
          <div className="text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {t("landing.whyEyebrow")}
            </p>
            <h2
              className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground"
              dangerouslySetInnerHTML={{ __html: t("landing.whyTitle") }}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="rounded-xl border border-border bg-card p-6 transition-all hover:border-border/80 hover:bg-card/80 dark:border-white/10 dark:bg-[#111318] dark:hover:bg-[#151720]"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-muted dark:bg-white/[0.06]">
                  {f.icon}
                </div>
                <h3 className="mb-2 text-base font-bold text-foreground">{t(`landing.${f.titleKey}`)}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{t(`landing.${f.descKey}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Template Showcase ───────────────────────────────────────────────── */}
      <section id="templates" className="px-4 py-16 sm:px-6 lg:px-10 max-w-6xl mx-auto">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {t("landing.templatesEyebrow")}
            </p>
            <h2
              className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground"
              dangerouslySetInnerHTML={{ __html: t("landing.templatesTitle") }}
            />
            <p className="mx-auto max-w-2xl text-base text-muted-foreground">
              {t("landing.templatesDesc")}
            </p>
          </div>

          <LazyTemplateShowcase onStart={(item) => startWizard(item)} />
        </div>
      </section>



      {/* ── Pricing ───────────────────────────────────────────────────────── */}
      <section id="pricing" className="px-4 py-16 sm:px-6 lg:px-10 max-w-5xl mx-auto scroll-mt-16">
        <div className="mx-auto max-w-5xl">
          <div className="text-center space-y-3 mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl dark:text-white">{t("landing.pricingTitle")}</h2>
            <p className="text-muted-foreground text-base max-w-lg mx-auto">
              {t("landing.pricingSubtitle")}
            </p>

            <PricingCards
              plans={plans}
              loading={plansLoading}
              billingCycle={billingCycle}
              onCycleChange={setBillingCycle}
              onSelectPlan={(plan) => {
                if (plan.slug === "free") {
                  startWizard();
                } else {
                  router.push("/dashboard/upgrade");
                }
              }}
              monthlyLabel={t("landing.monthly")}
              yearlyLabel={t("landing.yearly")}
              saveBadgeLabel={t("landing.saveBadge")}
              saveText={t("landing.saveText")}
              popularBadgeLabel={t("landing.popularBadge")}
              activeBadgeLabel={t("landing.activeBadge")}
              priceFreeLabel={t("landing.priceFree")}
              priceFreePeriodLabel={t("landing.priceFreePeriod")}
              freePlanButtonLabel={t("landing.startFree")}
              choosePlanLabel={t("landing.choosePlan")}
              promoLabel={t("landing.promo")}
              perYearLabel={t("landing.perYear")}
              monthlyEqLabel={t("landing.monthlyEq")}
              yearlySavingsLabel={t("landing.yearlySavings")}
              perMonthLabel={t("landing.perMonth")}
              perYearShortLabel={t("landing.perYear2")}
              websiteCountLabel={t("landing.websiteCount")}
              aiGenerateLabel={t("landing.aiGenerate")}
              aiRegenLabel={t("landing.aiRegen")}
              aiDesignLabel={t("landing.aiDesign")}
              noCustomDomainLabel={t("landing.noCustomDomain")}
              customDomainLabel={t("landing.customDomainFeature")}
              customDomainSubtext={t("landing.customDomainSubtext")}
              onlinePaymentLabel={locale === "en" ? "Online payments (your own Midtrans account)" : undefined}
              gatewayFeeNote={locale === "en" ? "Online payments use your own Midtrans account. Gateway fees are paid by the seller." : undefined}
              autoShippingLabel={locale === "en" ? "Automatic shipping rates" : undefined}
              seoLabel={t("landing.seoBooster")}
              subdomainLabel={t("landing.subdomainFeature")}
              hostingLabel={t("landing.hostingFeature")}
            />
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────────────────── */}
      <section className="px-4 py-16 sm:px-6 lg:px-10 max-w-4xl mx-auto">
        <div className="mx-auto max-w-4xl text-center">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-8 py-12 shadow-xl dark:border-white/10 dark:bg-[#14161f]">
            <div className="space-y-4">
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl dark:text-white">
                {t("landing.ctaBannerTitle")}
              </h2>
              <p className="mx-auto max-w-xl text-base leading-8 text-muted-foreground">
                {t("landing.ctaBannerDesc")}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
              <Button
                onClick={() => startWizard()}
                size="lg"
                className="rounded-full bg-primary text-primary-foreground font-bold px-10 py-6 text-base shadow-xl hover:bg-primary/90 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all cursor-pointer"
              >
                {t("landing.ctaBannerCta")}
              </Button>
              <a
                href={getWhatsAppUrl("Halo Webjoz, saya ingin tahu lebih lanjut.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="lg" className="rounded-full border-border bg-card text-foreground font-semibold px-8 py-6 text-base hover:bg-muted dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/30">
                  {t("landing.ctaBannerWhatsapp")}
                </Button>
              </a>
            </div>

            <p className="mt-6 text-sm text-muted-foreground dark:text-slate-400">
              {t("landing.ctaBannerHelper")}{" "}
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary dark:text-white dark:hover:text-slate-300 underline-offset-4 hover:underline font-semibold"
              >
                {t("landing.ctaBannerContact")}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border px-4 py-10 sm:px-6 lg:px-8 bg-card/40 dark:bg-[#080808] dark:border-white/10">
        <div className="mx-auto max-w-6xl flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Image src="https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067895/giwangan/logo2.png" alt="Webjoz" width={80} height={48} className="h-6 w-auto object-contain" />
              <span className="text-sm font-semibold text-foreground dark:text-white">Webjoz</span>
            </div>
            <p className="text-xs text-muted-foreground dark:text-slate-400 text-center">
              {t("landing.footerCopyright", undefined, { year: String(new Date().getFullYear()) })}
            </p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground dark:text-slate-400">
              <Link href="/blog" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerBlog")}</Link>
              <Link href="/login" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerLogin")}</Link>
              <Link href="/contact" className="hover:text-foreground dark:hover:text-white transition">{t("common.contact")}</Link>
            </div>
          </div>
          <nav
            aria-label={t("landing.bottomNavSolutions", locale === "en" ? "Solutions" : "Solusi")}
            className="border-t border-border/40 dark:border-white/5 pt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground dark:text-slate-400"
          >
            <span className="font-semibold text-foreground dark:text-white">{t("landing.bottomNavSolutions", locale === "en" ? "Solutions" : "Solusi")}</span>
            {LANDING_PURPOSES.map((p) => (
              <Link
                key={p.id}
                href={p.path[locale === "en" ? "en" : "id"]}
                className="hover:text-foreground dark:hover:text-white transition"
              >
                {p.copy[locale === "en" ? "en" : "id"].linkLabel}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border/40 dark:border-white/5 pt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground dark:text-slate-400">
            <Link href="/help" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerHelp")}</Link>
            <Link href="/changelog" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerChangelog")}</Link>
            <Link href="/privacy-policy" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerPrivacy")}</Link>
            <Link href="/terms" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerTerms")}</Link>
            <Link href="/refund-policy" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerRefund")}</Link>
            <Link href="/contact" className="hover:text-foreground dark:hover:text-white transition">{t("landing.footerContact")}</Link>
          </div>
        </div>
      </footer>

      {/* ── Sticky Mobile Bottom Navigation Bar ────────────────────────────── */}
      <SolutionsDrawer open={solutionsOpen} onClose={() => setSolutionsOpen(false)} lang={locale === "en" ? "en" : "id"} />
      <CreateSpeedDial open={dialOpen} onClose={() => setDialOpen(false)} lang={locale === "en" ? "en" : "id"} />
      <BottomNavBar
        centerLabel={t("landing.bottomNavCreate")}
        centerContent={
          <CreateDialButton
            open={dialOpen}
            label={t("landing.bottomNavCreate")}
            onToggle={() => { setSolutionsOpen(false); setDialOpen((v) => !v); }}
          />
        }
        onCenterPress={() => { setSolutionsOpen(false); setDialOpen((v) => !v); }}
        items={[
          { id: "home", href: "/", icon: Home, label: t("landing.bottomNavHome"), active: true },
          { id: "solutions", icon: Layers, label: t("landing.bottomNavSolutions", locale === "en" ? "Solutions" : "Solusi"), onClick: () => { setDialOpen(false); setSolutionsOpen(true); } },
          { id: "pricing", href: "#pricing", icon: Tag, label: t("landing.bottomNavPricing") },
          { id: "account", href: isLoggedIn ? "/dashboard" : "/login", icon: UserCircle, label: t("landing.bottomNavAccount") },
        ]}
      />
    </main>
  );
}
