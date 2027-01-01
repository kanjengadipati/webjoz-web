"use client";

import Link from "next/link";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isPaidPlan, hasSEO } from "@/lib/plan";
import { previewSetByPath } from "@/lib/preview-set-by-path";
import { carryAutoSample, itemizeExample, sampleKeys, sampleTextMarks } from "@/lib/sample-content";
import { SampleMarksProvider } from "@/components/sections/editor-chrome-context";
import { mergeInboxTestimonials } from "@/lib/merge-testimonials";
import { useMediaQuery } from "@/hooks/use-media-query";
import { request } from "@/lib/api/client";
import {
  Save, Loader2, Zap, Database,
  HelpCircle, AlertCircle,
  Monitor, Smartphone, Tablet, Layout, Globe, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Check, GripVertical, RotateCcw,
  Eye, EyeOff, Pencil, Send, Rocket, Copy, Sun, Moon, SlidersHorizontal, ExternalLink, Plus
} from "lucide-react";
import { SparkleIcon, SparkleGenAI } from "@/components/sparkle-icon";
import { Button, Card, Dialog, CustomSelect, Switch, Progress } from "webjoz-ui";
import {
  ColorModeFloatingToggle,
  COLOR_MODE_TOGGLE_VARIANTS,
  normalizeColorModeToggleVariant,
} from "@/components/color-mode-floating-toggle";
import { useToast } from "@/components/toast-provider";
import { getTemplate, TEMPLATE_REGISTRY } from "@/lib/template-registry";
import { getTemplateDefaultDesignToken } from "@/lib/template-defaults";
import { setEditorSiteId, getFeatureMarker, FeatureMarkerIcon, setInlineAiRewrite } from "@/components/templates/shared";
import { SectionShortcutContext, type SectionShortcutHandler, SeoPreviewSection } from "@/components/templates/editor";
import { SectionReorderProvider } from "@/components/templates/section-reorder";
import { SectionVisibilityProvider } from "@/components/templates/section-visibility";
import { getSectionStatus, addToPlan, type SectionStatus } from "@/lib/section-status";
import { moveSection } from "@/lib/section-order";
import {
  stripRegeneratedMarkers,
  BODY_SECTION_KEYS,
  EDITOR_SECTION_KEYS,
  SECTION_META,
  getSectionLabel,
  getAiSuggestions,
  getOrderedSections,
  cloneData,
  collectQualityIssues,
  summarizeDiff,
  isDesignTokenEqual,
  getAutoHiddenSections,
  deepEqual,
  getSectionScore
} from "./editor-utils";
import TemplateThumbnail from "./TemplateThumbnail";
import { loadGoogleFont, resolveSiteTheme } from "@/components/templates/helpers";
import { applyFullPalette, applyPaletteEdit, getEffectivePalette } from "@/lib/theme-overrides";
import SectionForms from "./SectionForms";
import FontPicker from "./components/FontPicker";
import PublishModal from "./modals/PublishModal";
import CongratsModal from "./modals/CongratsModal";
import { usePublishSite } from "@/hooks/use-publish-site";
import { UnpublishedBadge } from "@/components/unpublished-badge";
import { PublishHistory } from "@/components/publish-history";
import { SiteEditorNav } from "@/components/site-editor-nav";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId } from "@/lib/sqids";

import {
  type TypographyPairing,
  type ColorPattern,
  type IndustryPreset,
  getEnabledTypographyPairings,
  getEnabledColorPatterns,
  getEnabledIndustryPresets,
  getHiddenSections,
  getEnabledVariants,
} from "@/lib/design-assets-config";
import { SECTION_VARIANT_OPTIONS, HERO_STYLE_OPTIONS } from "@/components/sections/variant-registry";
import { tenantHost } from "@/lib/site-config";
import { VariantEligibilityProvider } from "@/hooks/use-variant-eligibility";
import { countDistinctHeroImages } from "@/components/sections/hero/images";

const FEATURE_MARKER_OPTIONS = (t: (k: string) => string) => [
  { value: "auto",    label: `⚡ ${t("dashboard.sitesEditor.featureMarkerAuto")}` },
  { value: "check",   label: `✓ ${t("dashboard.sitesEditor.featureMarkerCheck")}` },
  { value: "dot",     label: `• ${t("dashboard.sitesEditor.featureMarkerDot")}` },
  { value: "sparkle", label: `✦ ${t("dashboard.sitesEditor.featureMarkerSparkle")}` },
  { value: "plus",    label: `+ ${t("dashboard.sitesEditor.featureMarkerPlus")}` },
  { value: "shield",  label: `🛡 ${t("dashboard.sitesEditor.featureMarkerShield")}` },
  { value: "diamond", label: `◆ ${t("dashboard.sitesEditor.featureMarkerDiamond")}` },
  { value: "arrow",   label: `› ${t("dashboard.sitesEditor.featureMarkerArrow")}` },
  { value: "leaf",    label: `🍃 ${t("dashboard.sitesEditor.featureMarkerLeaf")}` },
];

import TypographyPairingPicker from "./components/TypographyPairingPicker";
import ColorPatternPicker from "./components/ColorPatternPicker";
import BrandLogoColorPicker from "./components/BrandLogoColorPicker";
import CompactColorPicker from "./components/CompactColorPicker";
import SiteStyleSelector from "./components/SiteStyleSelector";
import BrandStylePicker from "./components/BrandStylePicker";
import IndustryPresetPicker from "./components/IndustryPresetPicker";
import SectionVariantVisualPicker from "./components/SectionVariantVisualPicker";
import { SectionVariantBridge } from "./components/SectionVariantBridge";
import PageLayoutHub from "./components/PageLayoutHub";
import EditorOnboardingModal, { useEditorOnboarding } from "@/components/editor-onboarding-modal";
import { DesignTabHint } from "@/components/design-tab-hint";

const SectionVariantPicker = SectionVariantBridge;

// Immutably set a nested value in `obj` by a dotted path of segments where
// numeric segments index into arrays (e.g. ["categories", "0", "name"]).
// previewSetByPath imported from @/lib/preview-set-by-path (single source of truth)

/** Jumlah item (objek di dalam list), termasuk list bersarang seperti kategori menu. */
function countListItems(value: unknown): number {
  if (!value || typeof value !== "object") return 0;
  const own = Array.isArray(value) ? value.filter((v) => v && typeof v === "object").length : 0;
  return Object.values(value).reduce<number>((sum, child) => sum + countListItems(child), own);
}

export default function SiteEditorPage() {
  const params = useParams();
  const router = useRouter();
  const { t, locale } = useI18n();
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const isPremium = isPaidPlan(activeTenant?.tenant?.plan);

  const siteId = params.id ? decodeSiteId(params.id as string) || null : null;

  const [previewToken, setPreviewToken] = useState<string | null>(null);

  useEffect(() => {
    if (!siteId || !token || !activeTenantId) return;
    const fetchPreviewToken = async () => {
      try {
        const res = await request<{ token: string }>(`/sites/${siteId}/preview-token`, {
          headers: { "X-Tenant-ID": activeTenantId.toString() },
        }, token);
        if (res.status === "success" && res.data?.token) {
          setPreviewToken(res.data.token);
        }
      } catch {
        // Silently fail — link tetap mengarah ke /preview/[id] tanpa token,
        // backend akan menolak untuk draft tapi tidak crash apa pun.
      }
    };
    fetchPreviewToken();
    // Token berlaku 10 menit; diperbarui sebelum habis agar link Preview tetap jalan.
    const timer = setInterval(fetchPreviewToken, 8 * 60 * 1000);
    return () => clearInterval(timer);
  }, [siteId, token, activeTenantId]);

  const previewHref = previewToken
    ? `/preview/${siteId}?preview_token=${encodeURIComponent(previewToken)}`
    : `/preview/${siteId}`;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [templateSaving, setTemplateSaving] = useState(false);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [sectionDropdownOpen, setSectionDropdownOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("header");
  const [editorTab, setEditorTab] = useState<"content" | "design">("content");
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [draggingSection, setDraggingSection] = useState<string | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  // Override tema HANYA untuk preview (tombol gelap/terang di kanvas & header). Tidak
  // masuk design token, undo stack, maupun yang disimpan/dipublish. Default tema situs
  // diubah lewat kontrol "Gelap/Terang" di panel Tampilan.
  const [previewThemeOverride, setPreviewThemeOverride] = useState<"light" | "dark" | null>(null);
  const [colorModePopoverOpen, setColorModePopoverOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetCollapsed, setSheetCollapsed] = useState(true);
  const [qualityModalOpen, setQualityModalOpen] = useState(false);
  const [sectionNavCollapsed, setSectionNavCollapsed] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [navScrollUp, setNavScrollUp] = useState(false);
  const [navScrollDown, setNavScrollDown] = useState(false);
  const sectionNavRef = useRef<HTMLDivElement>(null);

  const checkNavScroll = useCallback(() => {
    const el = sectionNavRef.current;
    if (!el) return;
    const hasOverflow = el.scrollHeight > el.clientHeight + 2;
    setNavScrollUp(hasOverflow && el.scrollTop > 3);
    setNavScrollDown(hasOverflow && el.scrollTop < el.scrollHeight - el.clientHeight - 3);
  }, []);

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(false);
  const { isOpen: onboardingOpen, openGuide, handleClose: closeOnboarding } = useEditorOnboarding();

  const isInlineEditingRef = useRef(false);
  const collapseSheetForInlineEdit = useCallback(() => {
    setSheetCollapsed(true);
    setSheetExpanded(false);
  }, []);
  const [aiPromptCollapsed, setAiPromptCollapsed] = useState(true);
  const [usageMeterCollapsed, setUsageMeterCollapsed] = useState(true);
  const activeTabRef = useRef(activeTab);
  const shouldScrollToActiveRef = useRef(false);
  const templatePickerRef = useRef<HTMLDivElement | null>(null);
  const sectionDropdownRef = useRef<HTMLDivElement | null>(null);
  const colorRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const designContentRef = useRef<HTMLDivElement | null>(null);

  // Site details & content
  const [siteDetails, setSiteDetails] = useState<any>(null);
  const [content, setContent] = useState<any>(null);
  const [designToken, setDesignToken] = useState<any>(null);
  const contentRef = useRef<any>(null);
  const designTokenRef = useRef<any>(null);
  const [latestAiDesignToken, setLatestAiDesignToken] = useState<any>(null);
  const [undoStack, setUndoStack] = useState<Array<{ section: string; previousContent: any; previousDesignToken: any }>>([]);

  const [globalUndo, setGlobalUndo] = useState<any[]>([]);
  const [designOnlyUndo, setDesignOnlyUndo] = useState<any[]>([]);
  const [fieldUndoStacks, setFieldUndoStacks] = useState<Record<string, string[]>>({});
  const [designTokenScore, setDesignTokenScore] = useState(0);
  const [pendingDiff, setPendingDiff] = useState<{
    section: string;
    before: any;
    after: any;
    previousDesignToken: any;
    nextDesignToken: any;
    rows: Array<{ label: string; before: string; after: string }>;
  } | null>(null);

  // Autosave states & refs
  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error" | "conflict">("idle");
  const [conflictOpen, setConflictOpen] = useState(false);
  const contentVersionRef = useRef<number | null>(null);
  const [hasUnpublished, setHasUnpublished] = useState(false);
  const autosaveTimerRef = useRef<any>(null);
  const lastSavedRef = useRef<{ content: any; designToken: any; siteDetails: any } | null>(null);
  const initialLoadedRef = useRef(false);

  const [customTemplates, setCustomTemplates] = useState<any[]>([]);
  const [customTemplatesTotal, setCustomTemplatesTotal] = useState(0);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const {
    publishing,
    violations: moderationViolations,
    appealSubmitting,
    appealed,
    publish,
    appeal,
    resetModeration,
  } = usePublishSite();
  const [showCongrats, setShowCongrats] = useState(false);

  const fetchCustomTemplates = async (reset = false) => {
    if (!token || !activeTenantId || !siteId) return;
    // Only superadmin can access template library
    const role = (() => { try { return JSON.parse(atob(token.split(".")[1]))?.role } catch { } })();
    setIsSuperadmin(role === "superadmin");
    if (role !== "superadmin") return;
    try {
      setLoadingTemplates(true);
      const currentOffset = reset ? 0 : customTemplates.length;
      const templatesRes = await request<any>(`/ai/templates?limit=10&offset=${currentOffset}`, {
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);

      if (templatesRes.status === "success" && templatesRes.data) {
        const items = templatesRes.data.items || [];
        const total = templatesRes.data.total || 0;
        setCustomTemplates(prev => reset ? items : [...prev, ...items]);
        setCustomTemplatesTotal(total);
      }
    } catch (err) {
      console.warn("Failed to fetch template library:", err);
    } finally {
      setLoadingTemplates(false);
    }
  };

  // AI instructions state
  const [aiInstructions, setAiInstructions] = useState("");
  const [recentInstructions, setRecentInstructions] = useState<string[]>([]);
  const [aiDesignPromptOpen, setAiDesignPromptOpen] = useState(false);
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);
  const [upgradeContext, setUpgradeContext] = useState<"ai_regenerate" | "ai_design" | "ai_suggestion">("ai_regenerate");
  const [aiDesignInstructions, setAiDesignInstructions] = useState("");

  // Usage meter
  const [tenantUsage, setTenantUsage] = useState<{
    usage: { generate_count: number; section_regen_count: number; design_regen_count: number };
    max_ai_generates: number;
    max_section_regens: number;
    max_design_regens: number;
    max_sites: number;
  } | null>(null);

  const UPGRADE_COPY: Record<string, { titleKey: string; bodyKey: string }> = {
    ai_regenerate: {
      titleKey: "dashboard.sitesEditor.upgradeRegenTitle",
      bodyKey: "dashboard.sitesEditor.upgradeRegenBody",
    },
    ai_design: {
      titleKey: "dashboard.sitesEditor.upgradeDesignTitle",
      bodyKey: "dashboard.sitesEditor.upgradeDesignBody",
    },
    ai_suggestion: {
      titleKey: "dashboard.sitesEditor.upgradeSuggestionTitle",
      bodyKey: "dashboard.sitesEditor.upgradeSuggestionBody",
    },
  };

  const requirePremium = useCallback(async (context: "ai_regenerate" | "ai_design" | "ai_suggestion", action: () => any) => {
    try {
      await action();
    } catch (err: any) {
      if (err?.code === "ERR_PLAN_LIMIT" || err?.code === "ERR_USAGE_LIMIT") {
        setUpgradeContext(context);
        setUpgradePromptOpen(true);
        return;
      }
      throw err;
    }
  }, []);

  // ── Inline AI prompt modal (replaces window.prompt) ─────────────────────────
  const [aiPromptModal, setAiPromptModal] = useState<{
    section: string;
    resolve: (value: string | null) => void;
  } | null>(null);
  const [aiPromptInput, setAiPromptInput] = useState("");

  const fetchData = async () => {
    if (!token || !activeTenantId || !siteId) return;
    initialLoadedRef.current = false;
    try {
      setLoading(true);
      // Fetch site details
      const siteRes = await request<any>(`/sites/${siteId}`, {
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);
      setSiteDetails(siteRes.data);

      // Fetch site content
      const contentRes = await request<any>(`/sites/${siteId}/content`, {
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);

      // Fetch blog posts
      let blogPosts: any[] = [];
      try {
        const blogRes = await request<any>(`/sites/${siteId}/blog-posts`, {
          headers: { "X-Tenant-ID": activeTenantId.toString() }
        }, token);
        if (blogRes.status === "success" && Array.isArray(blogRes.data)) {
          blogPosts = blogRes.data;
        }
      } catch (e) {
        console.warn("Failed to load blog posts:", e);
      }

      // Fallback empty content scaffold if empty
      const data = stripRegeneratedMarkers(contentRes.data?.content || {});
      const fetchedDesignToken = contentRes.data?.design_token || null;
      contentVersionRef.current = typeof contentRes.data?.content_version === "number" ? contentRes.data.content_version : null;
      setHasUnpublished(contentRes.data?.has_unpublished_changes === true);
      const defaultTileStyle = (() => {
        if (!fetchedDesignToken) return "default";
        const mood = (fetchedDesignToken.mood || "").toLowerCase();
        const bg = fetchedDesignToken.palette?.background || "";
        const isDark = (() => {
          if (!bg.startsWith("#") || bg.length < 7) return false;
          const r = parseInt(bg.slice(1, 3), 16) / 255;
          const g = parseInt(bg.slice(3, 5), 16) / 255;
          const b = parseInt(bg.slice(5, 7), 16) / 255;
          const lin = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
          const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          return lum < 0.3;
        })();
        const isDarkMood = ["dark-premium", "bold-dark", "futuristic"].includes(mood) ||
                           mood.includes("dark") || mood.includes("premium") || mood.includes("futuristic");
        if (isDark || isDarkMood) return "dark";
        if (mood.includes("natural") || mood.includes("warm") || mood.includes("earthy") || mood.includes("fresh")) return "light";
        return "default";
      })();
      const fallback = {
        header: { brand_name: "", nav_cta_text: "", logo_url: "", icon: "" },
        hero: { headline: "", subheadline: "", cta_text: "", cta_url: "", image_url: "", eyebrow: "", badge_text: "", cta_secondary_text: "", opening_hours: "", launch_label: "" },
        about: { title: "", body: "", image_url: "", icon: "" },
        benefits: { title: "", items: [] },
        testimonials: { title: "", items: [] },
        // NOTE: faq is intentionally NOT in the fallback — it is an optional section.
        cta: { headline: "", button_text: "", button_url: "" },
        contact: { title: "", address: "", phone: "", email: "", show_lead_form: true, show_map: true, show_whatsapp_card: true, map_tile_style: defaultTileStyle },
        footer: { brand_name: "", tagline: "", copyright_text: "" },
        seo: { title: "", description: "", favicon_url: "", og_image_url: "" }
      };

      const siteName: string = siteRes.data?.name || "Bisnis Kami";
      // Teks cadangan ini bisa ikut tayang, jadi tidak boleh memuat klaim
      // (pengalaman, jumlah pelanggan, jam layanan, dan semacamnya).
      const siteIsEnglish = String(siteRes.data?.language || "").toLowerCase().startsWith("en");
      const finalContent = {
        ...fallback,
        ...data,
        header: { ...fallback.header, ...data.header },
        hero: { ...fallback.hero, ...data.hero },
        about: {
          ...fallback.about,
          ...data.about,
          // Defensive: ensure body is never blank after DB load
          body: data.about?.body || (siteIsEnglish
            ? `Welcome to ${siteName}. Contact us for more information.`
            : `Selamat datang di ${siteName}. Hubungi kami untuk informasi lebih lanjut.`),
        },
        benefits: {
          ...fallback.benefits,
          ...data.benefits,
          // Defensive: ensure benefit cards are never empty after DB load
          items: (data.benefits?.items && data.benefits.items.length > 0)
            ? data.benefits.items
            : siteIsEnglish
              ? [
                { title: "Our Services", description: `Ask about the services and options available at ${siteName}.`, icon: "shield" },
                { title: "Consultation", description: "Tell us what you need and we will point you in the right direction.", icon: "star" },
                { title: "Get in Touch", description: "Reach us through the contact details on this page.", icon: "message-circle" },
              ]
              : [
                { title: "Layanan Kami", description: `Tanyakan layanan dan pilihan yang tersedia di ${siteName}.`, icon: "shield" },
                { title: "Konsultasi", description: "Sampaikan kebutuhan Anda, kami bantu arahkan.", icon: "star" },
                { title: "Hubungi Kami", description: "Gunakan kontak yang tersedia di halaman ini.", icon: "message-circle" },
              ],
        },
        // Preserve optional sections as-is (only include when present in fetched data)
        ...(data.faq ? { faq: { title: "", items: [], ...data.faq } } : {}),
        cta: { ...fallback.cta, ...data.cta },
        contact: { ...fallback.contact, ...data.contact },
        footer: {
          ...fallback.footer,
          ...data.footer,
          tagline: data.footer?.tagline || (siteIsEnglish ? `Welcome to ${siteName}.` : `Selamat datang di ${siteName}.`),
        },
        seo: { ...fallback.seo, ...data.seo },
        // Preserve optional sections as-is
        ...(data.testimonials ? { testimonials: data.testimonials } : {}),
        ...(data.menu ? { menu: data.menu } : {}),
        ...(data.catalog ? { catalog: data.catalog } : {}),
        blog: blogPosts.length > 0 ? { posts: blogPosts } : undefined,
      };

      setContent(finalContent);

      // Load design token if available
      let resolvedDesignToken = fetchedDesignToken;
      if (fetchedDesignToken) {
        // Auto-hide optional sections (FAQ, Gallery, Testimoni, etc.) whose
        // content arrays are empty, so the editor canvas stays uncluttered.
        // The user can reveal any section via the eye icon in the sidebar.
        // NOTE: We don't auto-hide based on section_order alone — a user who
        // deliberately reveals a section and adds content must not lose it
        // on reload. section_order is enforced by filterEmptySections on
        // the live site, not here.
        const existingHidden: string[] = fetchedDesignToken?.layout?.hidden_sections ?? [];
        const autoHide = getAutoHiddenSections(finalContent, existingHidden);
        if (autoHide.length > 0) {
          resolvedDesignToken = {
            ...fetchedDesignToken,
            layout: {
              ...(fetchedDesignToken.layout ?? {}),
              hidden_sections: [...existingHidden, ...autoHide],
            },
          };
        }
        setDesignToken(resolvedDesignToken);
        setLatestAiDesignToken(resolvedDesignToken);
      }
      setDesignTokenScore(contentRes.data?.design_token_score ?? (fetchedDesignToken ? 100 : 0));

      // Save initial loaded state for comparison
      lastSavedRef.current = {
        content: finalContent,
        designToken: resolvedDesignToken,
        siteDetails: siteRes.data
      };

      // Fetch custom templates library
      void fetchCustomTemplates(true);

      // Fetch usage data
      try {
        const usageRes = await request<any>(`/tenants/${activeTenantId}/usage`, {}, token);
        if (usageRes.status === "success" && usageRes.data) {
          setTenantUsage(usageRes.data);
        }
      } catch {
        // silently fail — usage meter is non-critical
      }

    } catch (err: any) {
      pushToast(err.message || t("dashboard.sitesEditor.loadFailed"), "error");
    } finally {
      setLoading(false);
    }
  };

  /** Ganti isi editor dengan draf yang ada di server. */
  const reloadLatest = async () => {
    if (!token || !activeTenantId || !siteId) return;
    const res = await request<any>(`/sites/${siteId}/content`, {
      headers: { "X-Tenant-ID": activeTenantId.toString() },
    }, token);
    const nextContent = stripRegeneratedMarkers(res.data?.content || {});
    const nextDesignToken = res.data?.design_token ?? designTokenRef.current;
    contentVersionRef.current = typeof res.data?.content_version === "number" ? res.data.content_version : null;
    setContent(nextContent);
    if (res.data?.design_token) setDesignToken(res.data.design_token);
    lastSavedRef.current = { content: nextContent, designToken: nextDesignToken, siteDetails };
    setHasUnpublished(res.data?.has_unpublished_changes === true);
    setGlobalUndo([]);
    setAutosaveStatus("saved");
    setConflictOpen(false);
  };

  /** Simpan perubahan yang masih menunggu autosave; versinya, atau null bila gagal. */
  const saveDraftNow = async () => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    return (await requestSaveRef.current()) ? contentVersionRef.current : null;
  };

  const handlePublishWithSubdomain = async (subdomain: string, contentVerified?: boolean) => {
    if (!siteDetails) return;
    const result = await publish(siteDetails, subdomain, contentVerified, async () => {
      // Simpan dulu perubahan yang masih menunggu autosave.
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      if (await requestSaveRef.current()) return { baseVersion: contentVersionRef.current ?? undefined };
      return { error: lastSaveErrorRef.current || t("dashboard.sitesEditor.saveFailed") };
    });
    if (result.status === "conflict") {
      // Pilihan muat ulang atau timpa sudah ada di dialog konflik.
      setPublishModalOpen(false);
      setConflictOpen(true);
    }
    if (result.status === "needs-modal") setPublishModalOpen(true);
    if (result.status !== "published") return;
    pushToast(t("dashboard.sitesEditor.publishSuccess"), "success");
    setPublishModalOpen(false);
    if (result.site) setSiteDetails(result.site);
    setHasUnpublished(false);
    setShowCongrats(true);
  };

  const handleAppealSubmit = async (message: string) => {
    if (siteDetails) await appeal(siteDetails.id, message);
  };

  useEffect(() => {
    if (activeTenantId && siteId) {
      fetchData();
    }
  }, [activeTenantId, siteId]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  // Sync page title for editor preview (favicon not shown during preview)
  useEffect(() => {
    if (!content) return;

    const siteTitle = content?.seo?.title || siteDetails?.name;

    const originalTitle = document.title;
    if (siteTitle) {
      document.title = `${siteTitle} — Edit`;
    }

    return () => {
      document.title = originalTitle;
    };
  }, [content?.seo?.title, siteDetails?.name]);

  useEffect(() => {
    designTokenRef.current = designToken;
  }, [designToken]);

  useEffect(() => {
    if (!templatePickerOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!templatePickerRef.current?.contains(event.target as Node)) {
        setTemplatePickerOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [templatePickerOpen]);

  useEffect(() => {
    if (!sectionDropdownOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!sectionDropdownRef.current?.contains(event.target as Node)) {
        setSectionDropdownOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [sectionDropdownOpen]);

  // Flag: true saat programmatic scroll sedang berjalan — scrollspy tidak boleh override.
  // Di-clear 150ms setelah scroll event terakhir (scroll berhenti = idle).
  const programmaticScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectSection = useCallback((section: string, scrollToPreview = true) => {
    shouldScrollToActiveRef.current = scrollToPreview;
    activeTabRef.current = section;
    setActiveTab(section);
    if (scrollToPreview) {
      // Bekukan scrollspy sampai scroll benar-benar berhenti
      programmaticScrollRef.current = true;
      clearTimeout(programmaticScrollTimerRef.current ?? undefined);
      // Fallback: kalau tidak ada scroll event (misal target sudah visible),
      // reset flag setelah 500ms agar scrollspy tidak frozen selamanya
      programmaticScrollTimerRef.current = setTimeout(() => {
        programmaticScrollRef.current = false;
      }, 500);
    }
  }, []);

  // Scroll preview to active section
  useEffect(() => {
    if (!shouldScrollToActiveRef.current) return;
    shouldScrollToActiveRef.current = false;
    if (!activeTab) return;

    // Find the section element inside the preview
    const sectionEl = document.getElementById(`section-preview-${activeTab}`);
    const containerEl = document.getElementById("preview-scroll-container");

    if (sectionEl && containerEl) {
      requestAnimationFrame(() => {
        sectionEl.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }, [activeTab]);

  // Keep the sidebar section in sync while the user scrolls the preview.
  useEffect(() => {
    if (pendingDiff) return; // Disable scrollspy sync when review is active
    const containerEl = document.getElementById("preview-scroll-container");
    if (!containerEl) return;

    let frame = 0;
    const syncActiveSection = () => {
      frame = 0;
      // Jangan override activeTab saat programmatic scroll masih berjalan
      if (programmaticScrollRef.current) return;
      const containerRect = containerEl.getBoundingClientRect();
      let nextSection = activeTabRef.current;
      let bestTop = Number.NEGATIVE_INFINITY;

      for (const section of EDITOR_SECTION_KEYS) {
        const sectionEl = document.getElementById(`section-preview-${section}`);
        if (!sectionEl) continue;
        const top = sectionEl.getBoundingClientRect().top - containerRect.top;
        if (top <= 60 && top > bestTop) {
          bestTop = top;
          nextSection = section;
        }
      }

      if (bestTop === Number.NEGATIVE_INFINITY) {
        let nearestDistance = Number.POSITIVE_INFINITY;
        for (const section of EDITOR_SECTION_KEYS) {
          const sectionEl = document.getElementById(`section-preview-${section}`);
          if (!sectionEl) continue;
          const distance = Math.abs(sectionEl.getBoundingClientRect().top - containerRect.top);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nextSection = section;
          }
        }
      }

      if (nextSection !== activeTabRef.current) {
        shouldScrollToActiveRef.current = false;
        activeTabRef.current = nextSection;
        setActiveTab(nextSection);
      }
    };

    const handleScroll = () => {
      // Perpanjang lock jika programmatic scroll masih berjalan
      if (programmaticScrollRef.current) {
        clearTimeout(programmaticScrollTimerRef.current ?? undefined);
        programmaticScrollTimerRef.current = setTimeout(() => {
          programmaticScrollRef.current = false;
          // Setelah scroll selesai, biarkan activeTab tetap seperti yang user klik.
          // Tidak perlu syncActiveSection di sini — user sudah memilih section yang tepat.
        }, 150);
        return; // jangan schedule syncActiveSection selama lock aktif
      }
      if (frame) return;
      frame = requestAnimationFrame(syncActiveSection);
    };

    containerEl.addEventListener("scroll", handleScroll, { passive: true });
    // Run once on mount or device change (tidak perlu freeze check di sini)
    syncActiveSection();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      containerEl.removeEventListener("scroll", handleScroll);
    };
  }, [device, pendingDiff]);

  // Cleanup programmaticScrollTimer hanya saat unmount — jangan di effect
  // scrollspy yang bisa re-run saat pendingDiff berubah (akan membunuh lock yang aktif)
  useEffect(() => () => clearTimeout(programmaticScrollTimerRef.current ?? undefined), []);

  // Open sidebar editor when requested (e.g. from SEO preview banner)
  useEffect(() => {
    const handleOpenSeo = () => {
      setActiveTab("seo");
      activeTabRef.current = "seo";
      if (window.innerWidth < 768) {
        setSheetCollapsed(false);
      } else {
        setDesktopSidebarOpen(true);
      }
    };

    window.addEventListener("webjoz:open-seo-editor", handleOpenSeo);
    return () => {
      window.removeEventListener("webjoz:open-seo-editor", handleOpenSeo);
    };
  }, []);

  // Scroll preview to pending diff section when it changes
  useEffect(() => {
    if (!pendingDiff?.section) return;

    const sectionEl = document.getElementById(`section-preview-${pendingDiff.section}`);
    const containerEl = document.getElementById("preview-scroll-container");

    if (sectionEl && containerEl) {
      requestAnimationFrame(() => {
        sectionEl.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    }
  }, [pendingDiff?.section]);

  const latestRef = useRef<{ content: any; designToken: any; siteDetails: any }>({
    content: null, designToken: null, siteDetails: null,
  });
  latestRef.current = { content, designToken, siteDetails };

  const saveChainRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const saveDirtyRef = useRef(false);
  const saveInFlightRef = useRef(false);
  const retryRef = useRef(0);
  const lastSaveErrorRef = useRef<string | null>(null);
  const RETRY_DELAYS_MS = [2000, 5000, 15000];

  const isDirtyAgainstSaved = (snap: { content: any; designToken: any; siteDetails: any }) =>
    JSON.stringify(snap) !== JSON.stringify(lastSavedRef.current);

  const performAutosave = async (snap: { content: any; designToken: any; siteDetails: any }): Promise<boolean> => {
    if (!token || !activeTenantId || !siteId || !snap.content || !snap.siteDetails) return false;
    try {
      setAutosaveStatus("saving");
      const last = lastSavedRef.current?.siteDetails;
      const metaChanged =
        !last ||
        last.name !== snap.siteDetails.name ||
        last.template_id !== snap.siteDetails.template_id ||
        last.subdomain !== snap.siteDetails.subdomain;
      const headers = { "X-Tenant-ID": activeTenantId.toString() };

      const patchPromise = metaChanged
        ? request<any>(`/sites/${siteId}`, {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              name: snap.siteDetails.name,
              template_id: snap.siteDetails.template_id,
              subdomain: snap.siteDetails.subdomain,
            }),
          }, token)
        : Promise.resolve(null as any);

      const putPromise = request<any>(`/sites/${siteId}/content`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          content: snap.content,
          design_token: snap.designToken ?? undefined,
          base_version: contentVersionRef.current ?? undefined,
        }),
      }, token);

      const [patchRes, putRes] = await Promise.all([patchPromise, putPromise]);
      if (typeof putRes?.data?.content_version === "number") {
        contentVersionRef.current = putRes.data.content_version;
      }
      setHasUnpublished(putRes?.data?.has_unpublished_changes === true);
      const nextSiteDetails = patchRes?.data ?? snap.siteDetails;
      if (patchRes?.data) setSiteDetails(patchRes.data);

      lastSavedRef.current = { content: snap.content, designToken: snap.designToken, siteDetails: nextSiteDetails };
      lastSaveErrorRef.current = null;
      retryRef.current = 0;
      setAutosaveStatus("saved");
      return true;
    } catch (err) {
      if ((err as any)?.code === "ERR_CONTENT_CONFLICT") {
        retryRef.current = RETRY_DELAYS_MS.length;
        lastSaveErrorRef.current = null;
        setAutosaveStatus("conflict");
        setConflictOpen(true);
        return false;
      }
      console.error("Autosave error:", err);
      lastSaveErrorRef.current = (err as any)?.message ?? null;
      setAutosaveStatus("error");
      return false;
    }
  };

  /** Semua save lewat antrean ini: tidak pernah ada dua request simpan yang berjalan bersamaan. */
  const requestSave = (): Promise<boolean> => {
    saveDirtyRef.current = true;
    saveChainRef.current = saveChainRef.current.then(async () => {
      if (!saveDirtyRef.current) return true;
      saveDirtyRef.current = false;
      const snap = { ...latestRef.current }; // ambil state TERBARU saat giliran tiba
      if (!isDirtyAgainstSaved(snap)) return true;
      saveInFlightRef.current = true;
      const ok = await performAutosave(snap);
      saveInFlightRef.current = false;
      if (!ok && retryRef.current < RETRY_DELAYS_MS.length) {
        saveDirtyRef.current = true;
        const delay = RETRY_DELAYS_MS[retryRef.current++];
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = setTimeout(() => void requestSaveRef.current(), delay);
      }
      return ok;
    });
    return saveChainRef.current;
  };
  const requestSaveRef = useRef(requestSave);
  requestSaveRef.current = requestSave;

  useEffect(() => {
    if (loading || !content || !siteDetails) return;
    if (!initialLoadedRef.current) {
      initialLoadedRef.current = true;
      return;
    }
    // Cek murah berbasis referensi. Referensi sama dengan yang tersimpan = tidak ada perubahan.
    const saved = lastSavedRef.current;
    if (saved && saved.content === content && saved.designToken === designToken && saved.siteDetails === siteDetails) return;

    retryRef.current = 0; // edit baru = siklus retry baru
    setAutosaveStatus("idle");
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => void requestSaveRef.current(), 2000);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [content, designToken, siteDetails, loading]);

  // Flush saat tab disembunyikan/ditutup + peringatan bila masih ada yang belum tersimpan.
  useEffect(() => {
    const flush = () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      void requestSaveRef.current();
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const snap = latestRef.current;
      if (saveInFlightRef.current || (snap.content && isDirtyAgainstSaved(snap))) {
        flush();
        e.preventDefault();
        e.returnValue = "";
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  // Scroll active pill into center view
  useEffect(() => {
    const pill = document.querySelector(`[data-section-key="${activeTab}"]`) as HTMLElement | null;
    if (pill) {
      pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeTab]);

  const handleSaveContent = async () => {
    if (!token || !activeTenantId || !siteId || !content || !siteDetails) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    try {
      setSaving(true);
      const ok = await requestSaveRef.current();
      if (ok) pushToast(t("dashboard.sitesEditor.saveSuccess"), "success");
      else pushToast(lastSaveErrorRef.current || t("dashboard.sitesEditor.saveFailed"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleTemplateChange = (templateId: string, customDesignToken?: any) => {
    if (!siteDetails) return;

    // Skip if template_id is matching and no new design token is provided
    if (templateId === siteDetails.template_id && !customDesignToken) return;

    setSiteDetails({ ...siteDetails, template_id: templateId });

    if (customDesignToken) {
      setDesignToken(customDesignToken);
    } else if (templateId !== "TEMPLATE_DYNAMIC") {
      // Static preset selected without an explicit design token (e.g. picking
      // "Noir Prestige" / "Bumi Lestari" / "Pop Riot" / "White Space" from the
      // picker) — apply that template's own default palette/typography/layout
      // instead of silently keeping the previous template's design token.
      setDesignToken(getTemplateDefaultDesignToken(templateId));
    }
  };

  const rememberInstruction = (instruction: string) => {
    const clean = instruction.trim();
    if (!clean) return;
    setRecentInstructions((current) => [clean, ...current.filter((item) => item !== clean)].slice(0, 5));
  };

  const applyRegeneratedSection = () => {
    if (!pendingDiff || !content) return;
    setUndoStack((current) => [
      {
        section: pendingDiff.section,
        previousContent: cloneData(content),
        previousDesignToken: cloneData(designToken),
      },
      ...current,
    ].slice(0, 3));

    if (pendingDiff.section !== "design") {
      setContent({
        ...content,
        [pendingDiff.section]: pendingDiff.after,
      });
    } else if (siteDetails) {
      setSiteDetails({
        ...siteDetails,
        template_id: "TEMPLATE_DYNAMIC",
      });
    }

    if (pendingDiff.nextDesignToken) {
      setDesignToken(pendingDiff.nextDesignToken);
      setLatestAiDesignToken(pendingDiff.nextDesignToken);
    }
    setPendingDiff(null);
    pushToast(t("dashboard.sitesEditor.aiApplied", undefined, { label: pendingDiff.section === "design" ? t("dashboard.sitesEditor.siteStyle") : pendingDiff.section }), "success");
  };

  const restorePendingDiff = () => {
    if (!pendingDiff) return;
    if (pendingDiff.previousDesignToken) {
      setDesignToken(pendingDiff.previousDesignToken);
    }
    setPendingDiff(null);
    pushToast(t("dashboard.sitesEditor.aiCancelled"), "info");
  };

  const undoLastRegen = () => {
    const latest = undoStack[0];
    if (!latest) return;
    setContent(latest.previousContent);
    setDesignToken(latest.previousDesignToken);
    setUndoStack((current) => current.slice(1));
    selectSection(latest.section, true);
    pushToast(t("dashboard.sitesEditor.aiReverted", undefined, { label: latest.section }), "success");
  };

  const handleReorderSection = (source: string, target: string) => {
    if (pendingDiff) return;
    if (!BODY_SECTION_KEYS.includes(source) || !BODY_SECTION_KEYS.includes(target)) return;
    const currentOrder = getOrderedSections(designToken, content, getHiddenSections()).filter((key) => BODY_SECTION_KEYS.includes(key));
    const nextOrder = moveSection(currentOrder, source, target);
    if (!nextOrder) return;
    pushGlobalUndo({ force: true, scope: "design" });
    setDesignToken({
      ...(designToken || {}),
      layout: {
        ...(designToken?.layout || {}),
        section_order: nextOrder,
      },
    });
  };

  const hiddenSections: string[] = designToken?.layout?.hidden_sections ?? [];

  const refreshTenantUsage = useCallback(async () => {
    if (!token || !activeTenantId) return;
    try {
      const usageRes = await request<any>(`/tenants/${activeTenantId}/usage`, {}, token);
      if (usageRes.status === "success" && usageRes.data) {
        setTenantUsage(usageRes.data);
      }
    } catch {
      // silently fail — usage meter is non-critical
    }
  }, [token, activeTenantId]);

  const onSectionTabKeyDown = (key: string) => (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (pendingDiff) return;

    const tabs = SECTIONS.map((s) => s.key);
    const idx = tabs.indexOf(key);
    if (idx < 0) return;

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectSection(key, true);
      return;
    }

    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      if (!BODY_SECTION_KEYS.includes(key)) return;
      e.preventDefault();
      const bodyKeys = tabs.filter((k) => BODY_SECTION_KEYS.includes(k));
      const i = bodyKeys.indexOf(key);
      const target = bodyKeys[e.key === "ArrowUp" ? i - 1 : i + 1];
      if (target) {
        handleReorderSection(key, target);
        requestAnimationFrame(() =>
          (document.getElementById(`section-tab-${key}`) as HTMLElement | null)?.focus());
      }
      return;
    }

    let next = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    const nextKey = tabs[next];
    selectSection(nextKey, true);
    (document.getElementById(`section-tab-${nextKey}`) as HTMLElement | null)?.focus();
  };

  const toggleSectionVisibility = (key: string) => {
    // header, footer, seo cannot be hidden
    if (["header", "footer", "seo"].includes(key)) return;
    if (pendingDiff) return;
    pushGlobalUndo({ force: true, scope: "design" });
    const current: string[] = designToken?.layout?.hidden_sections ?? [];
    const showing = current.includes(key);
    const next = showing ? current.filter((k) => k !== key) : [...current, key];
    const order = designToken?.layout?.section_order;
    const nextOrder = showing && Array.isArray(order) && !order.includes(key) ? addToPlan(order, key) : order;
    setDesignToken({
      ...(designToken || {}),
      layout: {
        ...(designToken?.layout || {}),
        hidden_sections: next,
        ...(nextOrder ? { section_order: nextOrder } : {}),
      },
    });
  };

  const addSectionToPlan = (key: string) => {
    if (pendingDiff || !BODY_SECTION_KEYS.includes(key)) return;
    const order = designToken?.layout?.section_order;
    if (!Array.isArray(order)) return;
    pushGlobalUndo({ force: true });
    setDesignToken({
      ...(designToken || {}),
      layout: { ...(designToken?.layout || {}), section_order: addToPlan(order, key) },
    });
    selectSection(key, true);
  };

  // Dari preview: "Tampilkan dan isi" langsung membuka form section bila kosong.
  const handleToggleFromPreview = (key: string) => {
    const wasEmpty = getSectionStatus(key, designToken, content) === "hidden-empty";
    toggleSectionVisibility(key);
    if (wasEmpty) selectSection(key, true);
  };

  const handleAiRegenerateForSection = useCallback(async (section: string, customInstructions?: string) => {
    const currentContent = contentRef.current;
    if (!token || !activeTenantId || !siteId || !currentContent) return;

    let instructions = customInstructions || aiInstructions;
    if (!instructions.trim()) {
      const input = await new Promise<string | null>((resolve) => {
        setAiPromptInput("");
        setAiPromptModal({ section, resolve });
      });
      if (!input || !input.trim()) return;
      instructions = input;
    }

    try {
      setAiLoading(true);
      const currentVariant = designTokenRef.current?.layout?.section_variants?.[section];
      const res = await request<any>("/ai/regenerate-section", {
        method: "POST",
        body: JSON.stringify({
          site_id: siteId,
          section: section,
          instructions: instructions,
          tenant_id: activeTenantId,
          section_variant: currentVariant || "",
        }),
      }, token);

      if (res.status === "success" && res.data) {
        const sectionData = stripRegeneratedMarkers(res.data.section !== undefined ? res.data.section : res.data);
        const newDesignToken = res.data.design_token;
        const diffRows = summarizeDiff(currentContent[section], sectionData);
        if (diffRows.length === 0) {
          pushToast(t("dashboard.sitesEditor.aiNoChange"), "info", {
            message: t("dashboard.sitesEditor.aiNoChangeHint"),
          });
          return;
        }
        rememberInstruction(instructions);
        setPendingDiff({
          section,
          before: cloneData(currentContent[section]),
          after: sectionData,
          previousDesignToken: cloneData(designTokenRef.current),
          nextDesignToken: newDesignToken || null,
          rows: diffRows,
        });
        pushToast(t("dashboard.sitesEditor.aiSectionDone", undefined, { label: section }), "success");
        setAiInstructions("");
        void refreshTenantUsage();
      } else {
        throw new Error(res.message || t("dashboard.sitesEditor.aiProcessFailed"));
      }
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sitesEditor.aiSectionFailed"), "error");
    } finally {
      setAiLoading(false);
    }
  }, [activeTenantId, aiInstructions, pushToast, siteId, token]);

  const handlePreviewSelectSection = useCallback((section: string) => {
    selectSection(section, false);
    if (section === "seo") {
      if (typeof window !== "undefined" && (window.innerWidth < 768 || device === "mobile")) {
        setSheetCollapsed(false);
      } else {
        setDesktopSidebarOpen(true);
      }
    }
  }, [selectSection, device]);

  const handleAiRegenerateSection = () => handleAiRegenerateForSection(activeTab);
  const handleRegenWithPremiumCheck = useCallback((section: string) => {
    requirePremium("ai_regenerate", () => handleAiRegenerateForSection(section));
  }, [requirePremium, handleAiRegenerateForSection]);

  const handleAiRegenerateDesign = async () => {
    if (!token || !activeTenantId || !siteId) return;
    if (!aiDesignInstructions.trim()) return;

    try {
      setAiLoading(true);
      const res = await request<any>("/ai/regenerate-design", {
        method: "POST",
        body: JSON.stringify({
          site_id: siteId,
          instructions: aiDesignInstructions,
          tenant_id: activeTenantId,
          mood_hint: designTokenRef.current?.mood || undefined,
        }),
      }, token);

      if (res.status === "success" && res.data?.design_token) {
        const newDesignToken = res.data.design_token;
        const diffRows = summarizeDiff(designTokenRef.current || {}, newDesignToken);
        if (diffRows.length === 0) {
          pushToast(t("dashboard.sitesEditor.aiStyleNoChange"), "info");
          return;
        }

        setPendingDiff({
          section: "design",
          before: cloneData(designTokenRef.current),
          after: newDesignToken,
          previousDesignToken: cloneData(designTokenRef.current),
          nextDesignToken: newDesignToken,
          rows: diffRows,
        });

        // Snapshot before applying AI result
        pushGlobalUndo({ force: true, scope: "design" });
        pushDesignUndo();

        // Temporarily apply the design token in preview
        setDesignToken(newDesignToken);
        setLatestAiDesignToken(newDesignToken);
        if (res.data.design_token_score != null) {
          setDesignTokenScore(res.data.design_token_score);
        }

        pushToast(t("dashboard.sitesEditor.aiStyleDone"), "success");
        setAiDesignInstructions("");
        setAiDesignPromptOpen(false);
        void refreshTenantUsage();
      } else {
        throw new Error(res.message || t("dashboard.sitesEditor.aiDesignFailed"));
      }
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sitesEditor.aiStyleFailed"), "error");
    } finally {
      setAiLoading(false);
    }
  };

  // Helper updates for form fields
  const lastFieldUndoPushRef = useRef<Record<string, { val: string; time: number }>>({});

  /** Hapus stack undo field untuk semua path di bawah prefix (indeks array sudah tidak valid). */
  const clearFieldUndoUnder = (prefix: string) => {
    setFieldUndoStacks((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k.startsWith(prefix)) { delete next[k]; changed = true; }
      }
      return changed ? next : prev;
    });
    for (const k of Object.keys(lastFieldUndoPushRef.current)) {
      if (k.startsWith(prefix)) delete lastFieldUndoPushRef.current[k];
    }
  };

  const readContentPath = (section: string, segs: string[]) => {
    let node: any = contentRef.current?.[section];
    for (const seg of segs) {
      if (node == null) return undefined;
      node = node[seg];
    }
    return node;
  };

  const pushFieldUndo = (section: string, key: string, currentVal: string) => {
    const fieldPath = `${section}.${key}`;
    const now = Date.now();
    const last = lastFieldUndoPushRef.current[fieldPath];

    if (!last || now - last.time > 1500) {
      setFieldUndoStacks(prev => {
        const stack = prev[fieldPath] || [];
        if (stack[0] === currentVal) return prev;
        return {
          ...prev,
          [fieldPath]: [currentVal, ...stack].slice(0, 3)
        };
      });
      lastFieldUndoPushRef.current[fieldPath] = { val: currentVal, time: now };
    }
  };

  const undoField = (section: string, key: string) => {
    const fieldPath = `${section}.${key}`;
    const stack = fieldUndoStacks[fieldPath];
    if (!stack || stack.length === 0) return;

    const [prevVal, ...rest] = stack;

    if (key.includes(".")) {
      const segs = key.split(".");
      setContent((prev: any) => {
        const root = previewSetByPath(prev?.[section] ?? {}, segs, prevVal);
        return { ...prev, [section]: root };
      });
    } else {
      setContent((prev: any) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [key]: prevVal
        }
      }));
    }

    setFieldUndoStacks(prev => ({
      ...prev,
      [fieldPath]: rest
    }));
  };

  const updateField = (section: string, key: string, val: any) => {
    const segs = key.split(".");
    const prevVal = readContentPath(section, segs);

    if (typeof val === "string") {
      const prevStr = typeof prevVal === "string" ? prevVal : "";
      if (val !== prevStr) {
        pushFieldUndo(section, key, prevStr);
        pushGlobalUndo({ scope: "content" });
      }
    } else if (!deepEqual(prevVal, val)) {
      // boolean/angka/objek/array: hapus item, reorder, toggle, dsb.
      pushGlobalUndo({ force: true, scope: "content" });
      const lenChanged = Array.isArray(prevVal) && Array.isArray(val) && prevVal.length !== val.length;
      if (lenChanged || (Array.isArray(prevVal) !== Array.isArray(val))) {
        clearFieldUndoUnder(`${section}.${key}.`);
      }
    }

    const removed = typeof val !== "string" && countListItems(val) < countListItems(prevVal);
    let sectionBefore: unknown;
    let sectionAfter: unknown;

    setContent((prev: any) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- sama dengan `prev` di atas
      const before: any = itemizeExample(section, prev?.[section] ?? {});
      const next = segs.length > 1 ? previewSetByPath(before, segs, val) : { ...before, [key]: val };
      sectionBefore = prev?.[section];
      sectionAfter = carryAutoSample(section, before, next);
      return { ...prev, [section]: sectionAfter };
    });

    // Hapus item dari canvas/sidebar tanpa dialog konfirmasi: selalu tawarkan batal.
    if (removed) {
      pushToast(locale === "en" ? "Item removed" : "Item dihapus", "info", {
        durationMs: 6000,
        actionLabel: locale === "en" ? "Undo" : "Urungkan",
        onAction: () => {
          if (contentRef.current?.[section] !== sectionAfter) {
            pushToast(
              locale === "en" ? "This section has changed since. Use the undo button at the top." : "Section ini sudah berubah lagi. Pakai tombol undo di bagian atas.",
              "info",
            );
            return;
          }
          setContent((prev: typeof content) => ({ ...prev, [section]: sectionBefore }));
        },
      });
    }
  };

  // Opens the Contact form in the sidebar and brings the maps field into view.
  // Stable identity so the memoised preview wrappers keep their bailout.
  // Business context for the variant picker (which variants suit this business).
  const heroImageCount = useMemo(
    () => (content?.hero ? countDistinctHeroImages(content.hero) : 0),
    [content?.hero],
  );
  const variantEligibilityCtx = useMemo(
    () => ({
      archetype: (siteDetails?.business_archetype as string | undefined) || undefined,
      industryId: (siteDetails?.business_industry_id as string | undefined) || undefined,
      heroImageCount,
    }),
    [siteDetails?.business_archetype, siteDetails?.business_industry_id, heroImageCount],
  );

  const editContactShortcut = useMemo<SectionShortcutHandler>(() => () => {
    selectSection("contact");
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSheetCollapsed(false);
    } else {
      setDesktopSidebarOpen(true);
    }
    setTimeout(() => {
      const el = document.getElementById("field-contact.maps_url");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
  }, [selectSection]);

  type UndoScope = "content" | "design" | "both";
  const globalUndoLastPushRef = useRef<number>(0);
  const designUndoLastPushRef = useRef<number>(0);

  const pushGlobalUndo = (opts?: { force?: boolean; scope?: UndoScope }) => {
    const scope = opts?.scope ?? "both";
    if (scope !== "content" && !designTokenRef.current) return;
    const now = Date.now();
    if (now - globalUndoLastPushRef.current < 50) return; // satu aksi = satu snapshot
    if (!opts?.force && now - globalUndoLastPushRef.current < 1500) return;
    globalUndoLastPushRef.current = now;
    const snapContent = scope !== "design" && contentRef.current ? cloneData(contentRef.current) : null;
    const snapDesign = scope !== "content" && designTokenRef.current ? cloneData(designTokenRef.current) : null;
    if (snapContent === null && snapDesign === null) return;
    setGlobalUndo((prev) => [{ content: snapContent, designToken: snapDesign }, ...prev].slice(0, 10));
  };

  const handleGlobalUndo = () => {
    if (!globalUndo.length) return;
    const [prev, ...rest] = globalUndo;
    if (prev.content !== null) setContent(prev.content);
    if (prev.designToken !== null) setDesignToken(prev.designToken);
    setGlobalUndo(rest);
  };

  const pushDesignUndo = (opts?: { force?: boolean }) => {
    if (!designTokenRef.current) return;
    const now = Date.now();
    if (!opts?.force && now - designUndoLastPushRef.current < 1500) return;
    designUndoLastPushRef.current = now;
    setDesignOnlyUndo(prev => [JSON.parse(JSON.stringify(designTokenRef.current)), ...prev].slice(0, 5));
  };

  const handleDesignUndo = () => {
    if (!designOnlyUndo.length) return;
    const [prev, ...rest] = designOnlyUndo;
    setDesignToken(prev);
    setDesignOnlyUndo(rest);
  };

  const updateDesignTokenField = (group: "palette" | "typography" | "layout", key: string, value: any) => {
    pushGlobalUndo({ scope: "design" });
    pushDesignUndo();
    setDesignToken((prev: any) => {
      let next = { ...(prev || {}) };

      // Switch to TEMPLATE_DYNAMIC and prefill defaults if we edit manual styles on static templates
      if (siteDetails.template_id !== "TEMPLATE_DYNAMIC") {
        const defaults = getTemplateDefaultDesignToken(siteDetails.template_id);
        next = {
          ...defaults,
          ...next,
          palette: { ...defaults.palette, ...(next.palette || {}) },
          typography: { ...defaults.typography, ...(next.typography || {}) },
          layout: { ...defaults.layout, ...(next.layout || {}) }
        };
        setSiteDetails({ ...siteDetails, template_id: "TEMPLATE_DYNAMIC" });
      }

      if (group === "palette") {
        // Sadar dark_palette: edit di mode gelap harus tampil di preview/publish.
        next = applyPaletteEdit(next, { [key]: value });
      } else {
        next[group] = {
          ...(next[group] || {}),
          [key]: value
        };
      }

      if (group === "layout" && key === "hero_style") {
        next.layout.section_variants = {
          ...(next.layout?.section_variants || {}),
          hero: value,
        };
      }

      return next;
    });
    if (group === "layout" && key === "hero_style") {
      clearStockHeroImageIfProfileCutout(value);
    }
  };

  // Saat berpindah ke varian profile-cutout, ganti foto stock otomatis (berkredit Unsplash/Pexels)
  // kembali ke default cutout portrait agar tidak menampilkan foto landscape non-potret.
  // Foto unggahan pengguna sendiri (tanpa image_credit) tetap dipertahankan.
  const clearStockHeroImageIfProfileCutout = (heroStyle: string) => {
    if (heroStyle !== "profile-cutout") return;
    setContent((prev: any) => {
      if (!prev?.hero?.image_credit?.name) return prev;
      return {
        ...prev,
        hero: {
          ...prev.hero,
          image_url: "",
          image_credit: null,
        },
      };
    });
  };

  const updateDesignTokenBatch = (updates: Array<{ group: "palette" | "typography" | "layout"; key: string; value: any }>) => {
    pushGlobalUndo();
    pushDesignUndo();
    setDesignToken((prev: any) => {
      let next = { ...(prev || {}) };

      if (siteDetails.template_id !== "TEMPLATE_DYNAMIC") {
        const defaults = getTemplateDefaultDesignToken(siteDetails.template_id);
        next = {
          ...defaults,
          ...next,
          palette: { ...defaults.palette, ...(next.palette || {}) },
          typography: { ...defaults.typography, ...(next.typography || {}) },
          layout: { ...defaults.layout, ...(next.layout || {}) }
        };
        setSiteDetails({ ...siteDetails, template_id: "TEMPLATE_DYNAMIC" });
      }

      for (const u of updates) {
        if (u.group === "palette") {
          next = applyPaletteEdit(next, { [u.key]: u.value });
          continue;
        }
        next[u.group] = {
          ...(next[u.group] || {}),
          [u.key]: u.value
        };
        if (u.group === "layout" && u.key === "hero_style") {
          next.layout.section_variants = {
            ...(next.layout?.section_variants || {}),
            hero: u.value,
          };
        }
      }

      return next;
    });
    const heroStyleUpdate = updates.find((u) => u.group === "layout" && u.key === "hero_style");
    if (heroStyleUpdate) {
      clearStockHeroImageIfProfileCutout(heroStyleUpdate.value);
    }
  };

  const updateSectionVariant = (section: string, value: string) => {
    pushGlobalUndo();
    pushDesignUndo();
    setDesignToken((prev: any) => {
      const next = prev ? JSON.parse(JSON.stringify(prev)) : {};
      next.layout = {
        ...(next.layout || {}),
        section_variants: {
          ...(next.layout?.section_variants || {}),
          [section]: value,
        },
      };
      if (section === "hero") {
        next.layout.hero_style = value;
      } else {
        // Tandai pilihan manual agar tidak tertimpa saat desain digenerate ulang.
        next.layout.section_variants_manual = {
          ...(next.layout?.section_variants_manual || {}),
          [section]: true,
        };
      }
      return next;
    });
    if (section === "hero") {
      clearStockHeroImageIfProfileCutout(value);
    }

    // If using a legacy template, switch to dynamic engine so the section component renders the variant
    if (siteDetails.template_id !== "TEMPLATE_DYNAMIC") {
      const defaults = getTemplateDefaultDesignToken(siteDetails.template_id);
      setDesignToken((prev: any) => {
        const next = prev ? JSON.parse(JSON.stringify(prev)) : {};
        next.palette = { ...defaults.palette, ...(next.palette || {}) };
        next.typography = { ...defaults.typography, ...(next.typography || {}) };
        next.theme_mode = defaults.theme_mode;
        return next;
      });
      setSiteDetails({ ...siteDetails, template_id: "TEMPLATE_DYNAMIC" });
    }
  };

  // Tanpa pindah ke TEMPLATE_DYNAMIC: semua template sudah membaca varian cart.
  const selectCartVariant = (variant: string) => {
    pushGlobalUndo({ scope: "design" });
    pushDesignUndo();
    setDesignToken((prev: any) => ({
      ...(prev || {}),
      layout: {
        ...(prev?.layout || {}),
        section_variants: { ...(prev?.layout?.section_variants || {}), cart: variant },
        section_variants_manual: { ...(prev?.layout?.section_variants_manual || {}), cart: true },
      },
    }));
  };

  const applyTypographyBatch = (fields: Record<string, any>) => {
    pushGlobalUndo();
    pushDesignUndo();
    setDesignToken((prev: any) => {
      const next = { ...(prev || {}) };
      next.typography = { ...(next.typography || {}), ...fields };
      return next;
    });
  };

  const applyColorPattern = (pattern: ColorPattern) => {
    pushGlobalUndo({ force: true });
    pushDesignUndo({ force: true });
    setDesignToken((prev: any) => applyFullPalette(prev, pattern.palette as Record<string, string>, pattern.theme_mode));
  };

  const applyBrandLogoPalette = (
    palette: Record<string, string>,
    themeMode?: "light" | "dark",
    newLogoUrl?: string
  ) => {
    pushGlobalUndo({ force: true });
    pushDesignUndo({ force: true });
    setDesignToken((prev: any) => applyFullPalette(prev, palette, themeMode));
    if (newLogoUrl) {
      updateField("header", "logo_url", newLogoUrl);
      updateField("seo", "favicon_url", newLogoUrl);
    }
  };

  const applyIndustryPreset = (preset: IndustryPreset) => {
    const pairing = getEnabledTypographyPairings().find((p) => p.id === preset.pairing_id);
    const pattern = getEnabledColorPatterns().find((p) => p.id === preset.pattern_id);
    if (!pairing || !pattern) return;
    pushGlobalUndo({ force: true });
    pushDesignUndo({ force: true });
    setDesignToken((prev: any) => {
      const next = applyFullPalette(prev, pattern.palette as Record<string, string>, pattern.theme_mode);
      next.typography = {
        ...(next.typography || {}),
        heading_font: pairing.heading_font,
        body_font: pairing.body_font,
        heading_weight: pairing.heading_weight,
        heading_size_hero: pairing.heading_size_hero,
        heading_style: pairing.heading_style ?? "normal",
        heading_transform: pairing.heading_transform ?? "none",
        heading_tracking: pairing.heading_tracking ?? "normal",
      };
      return next;
    });
  };

  const handleColorChange = (colorKey: string, value: string) => {
    updateDesignTokenField("palette", colorKey, value);
  };

  // Inform shared NavMenu of the current siteId so the Blog nav link
  // resolves to /preview/[id]/blog instead of an absolute /blog.
  // Must be unconditional — placed before any early returns.
  React.useEffect(() => {
    setEditorSiteId(siteId);
    return () => setEditorSiteId(null);
  }, [siteId]);

  // Register global AI rewrite handler for inline editing in preview
  React.useEffect(() => {
    if (!token || !activeTenantId || !siteId) {
      setInlineAiRewrite(null);
      return;
    }

    setInlineAiRewrite(async (section: string, fieldKey: string, currentValue: string) => {
      try {
        // Tulis ulang SATU field saja lewat endpoint khusus (bukan regenerate
        // seluruh section) supaya field lain tidak ikut berubah.
        const res = await request<{ value: string }>(
          "/ai/rewrite-field",
          {
            method: "POST",
            body: JSON.stringify({
              site_id: siteId,
              tenant_id: activeTenantId,
              section,
              field_path: fieldKey,
              current_value: currentValue,
              instruction:
                locale === "en"
                  ? "Make it more engaging, natural, and professional."
                  : "Buat lebih menarik, alami, dan profesional.",
            }),
          },
          token
        );

        const value = res.data?.value;
        if (typeof value !== "string" || !value.trim()) {
          throw new Error(
            t("dashboard.sitesEditor.aiProcessFailed") || "AI gagal menulis ulang teks."
          );
        }

        void refreshTenantUsage();
        return stripRegeneratedMarkers(value);
      } catch (err: any) {
        if (err?.code === "ERR_PLAN_LIMIT" || err?.code === "ERR_USAGE_LIMIT") {
          setUpgradeContext("ai_regenerate");
          setUpgradePromptOpen(true);
          throw new Error(t("dashboard.sitesEditor.upgradeRegenTitle") || "Batas AI tercapai. Silakan upgrade paket.");
        }
        if (err?.code === "ERR_AI_UNAVAILABLE") {
          throw new Error(
            locale === "en" ? "AI is currently unavailable." : "AI sedang tidak tersedia."
          );
        }
        throw err;
      }
    });

    return () => {
      setInlineAiRewrite(null);
    };
  }, [token, activeTenantId, siteId, refreshTenantUsage, t]);

  useEffect(() => {
    const t = setTimeout(checkNavScroll, 60);
    return () => clearTimeout(t);
  }, [sectionNavCollapsed, editorTab, checkNavScroll, content, designToken]);

  // Derived: resolve the effective dark/light state of the site design token.
  // When theme_mode is set explicitly, use it. When undefined (AI didn't set it),
  // infer from the background color so the toggle button reflects reality.
  // Default tema situs (yang disimpan & dipublish) vs tema yang sedang di-preview.
  const effectiveThemeIsDark = resolveSiteTheme(designToken) === "dark";
  const previewThemeIsDark = previewThemeOverride
    ? previewThemeOverride === "dark"
    : effectiveThemeIsDark;
  const previewDesignToken =
    previewThemeOverride && designToken
      ? { ...designToken, theme_mode: previewThemeOverride }
      : designToken;
  const togglePreviewTheme = () => {
    const next: "light" | "dark" = previewThemeIsDark ? "light" : "dark";
    // Kembali ke tema default = hapus override.
    setPreviewThemeOverride(next === (effectiveThemeIsDark ? "dark" : "light") ? null : next);
  };
  // Default berubah (sidebar, undo, color pattern, dsb.) → override preview tidak relevan lagi.
  useEffect(() => {
    setPreviewThemeOverride(null);
  }, [designToken?.theme_mode]);

  if (loading) {
    return (
      <div className="flex w-screen h-screen supports-[height:100dvh]:h-dvh overflow-hidden bg-background">
        {/* ── Left sidebar skeleton (desktop only) ── */}
        <div className="hidden md:flex flex-shrink-0 w-[380px] h-full flex-col bg-sidebar border-r border-sidebar-border">
          {/* Site identity row */}
          <div className="flex h-14 flex-shrink-0 items-center gap-2.5 border-b border-border px-3 animate-pulse">
            <div className="size-7 rounded-lg bg-muted/60 flex-shrink-0" />
            <div className="h-px w-px bg-transparent flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="h-3.5 w-32 rounded bg-muted/60" />
            </div>
          </div>

          {/* Content / Design tab strip */}
          <div className="flex border-b border-border p-1 bg-muted/30 gap-1 flex-shrink-0 animate-pulse">
            <div className="flex-1 h-7 rounded-md bg-primary/60" />
            <div className="flex-1 h-7 rounded-md bg-muted/40" />
          </div>

          {/* Visual style label */}
          <div className="px-3 pt-3 pb-1.5 flex-shrink-0 animate-pulse">
            <div className="h-2.5 w-20 rounded bg-muted/50 mb-3" />
            {/* Style cards row */}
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

          {/* Color patterns label + grid */}
          <div className="px-3 pt-3 pb-2 flex-shrink-0 animate-pulse">
            <div className="h-2.5 w-28 rounded bg-muted/50 mb-3" />
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-muted/40 overflow-hidden relative">
                  <div className="absolute top-2 left-2 right-2 space-y-1.5">
                    <div className="h-2 w-16 rounded bg-muted/60" />
                    <div className="h-5 w-full rounded-md bg-muted/50" />
                    <div className="flex gap-1 mt-1.5">
                      {[0, 1, 2].map((j) => (
                        <div key={j} className="size-3 rounded-full bg-muted/60" />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* See all link */}
            <div className="mt-2 h-3 w-24 rounded bg-muted/40 mx-auto" />
          </div>

          {/* Brand color row */}
          <div className="px-3 py-3 flex-shrink-0 animate-pulse">
            <div className="flex items-center gap-2.5">
              <div className="size-10 rounded-full bg-muted/50" />
              <div className="space-y-1.5">
                <div className="h-2.5 w-20 rounded bg-muted/60" />
                <div className="h-2 w-28 rounded bg-muted/40" />
              </div>
            </div>
          </div>

          {/* Typography label + options */}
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

        {/* ── Right panel: topbar + canvas ── */}
        <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
          {/* Topbar */}
          <div className="flex flex-shrink-0 h-12 items-center justify-between gap-3 border-b border-border bg-background px-3 animate-pulse">
            {/* Left — device toggles + dark toggle */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex gap-1">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="size-7 rounded-md bg-muted/50" />
                ))}
              </div>
              <div className="h-6 w-px bg-border/60 mx-1 hidden md:block" />
              <div className="h-6 w-20 rounded-full bg-muted/50" />
              <div className="h-6 w-28 rounded-md bg-muted/50 hidden sm:block" />
            </div>
            {/* Right — action buttons */}
            <div className="flex items-center gap-2">
              <div className="h-7 w-24 rounded-md bg-muted/50 hidden sm:block" />
              <div className="h-7 w-28 rounded-md bg-primary/50" />
              <div className="h-7 w-28 rounded-md bg-muted/50 hidden md:block" />
            </div>
          </div>

          {/* Canvas area */}
          <div className="flex-1 overflow-hidden bg-muted/20 flex items-start justify-center p-4 md:p-6">
            <div className="w-full max-w-3xl h-full rounded-2xl bg-background shadow-xl overflow-hidden animate-pulse">
              {/* Fake site nav */}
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
              {/* Fake hero */}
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

          {/* Mobile bottom bar skeleton */}
          <div className="flex md:hidden flex-shrink-0 h-14 items-center justify-end gap-2 border-t border-border bg-background px-4 animate-pulse">
            <div className="h-9 w-24 rounded-xl bg-muted/50" />
            <div className="h-9 w-28 rounded-xl bg-primary/50" />
          </div>
        </div>
      </div>
    );
  }

  if (!siteDetails || !content) {
    return (
      <Card className="max-w-md mx-auto p-6 text-center border-dashed">
        <HelpCircle className="w-12 h-12 text-primary mx-auto mb-4 opacity-70" />
        <h2 className="text-lg font-bold mb-2">{t("dashboard.sitesEditor.notFoundTitle")}</h2>
        <p className="text-xs text-muted-foreground mb-4">
          {t("dashboard.sitesEditor.notFoundDesc")}
        </p>
        <Button onClick={() => router.push("/dashboard/sites")} className="rounded-xl">
          {t("dashboard.sitesEditor.back")}
        </Button>
      </Card>
    );
  }

  const orderedSectionKeys = getOrderedSections(designToken, content, getHiddenSections());
  const previewBodyOrder = orderedSectionKeys.filter((k) => BODY_SECTION_KEYS.includes(k));
  const SECTIONS = orderedSectionKeys
    .filter((key) => {
      // Only show menu/catalog tabs when content actually has them
      if (key === "menu") return !!content?.menu;
      if (key === "catalog") return !!content?.catalog;
      return true;
    })
    .map((key, idx) => ({
      key,
      label: getSectionLabel(key, locale),
      icon: SECTION_META[key]?.icon ?? Layout,
      num: idx + 1,
    }));

  const pageOrderSections = SECTIONS;
  const quality = collectQualityIssues(content, locale);
  const issuePaths = new Set(quality.issues.map((issue) => issue.path));
  const activeSuggestions = getAiSuggestions(locale, activeTab);
  const aiPlaceholder = activeSuggestions[0] || t("dashboard.sitesEditor.aiPlaceholder");
  const fieldClass = (path: string, base: string) => `${base} ${issuePaths.has(path)
    ? "!border-amber-500 !bg-amber-500/10 focus:!border-amber-600 dark:!border-amber-400 dark:!bg-amber-400/10 dark:focus:!border-amber-300"
    : ""
    }`;
  const needsAttention = (path: string) => issuePaths.has(path);
  const currentTemplate = getTemplate(siteDetails.template_id) ?? getTemplate("TEMPLATE_DYNAMIC")!;
  const TemplateComponent = currentTemplate.component;
  const renderPreviewColorModeButton = (posClass: string) =>
    designToken?.layout?.show_color_mode_toggle !== false ? (
      <div className={`${posClass} group/cm-toggle flex items-center gap-1.5`}>
        {colorModePopoverOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-full left-0 mb-2 w-48 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl z-50"
          >
            <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {siteDetails?.language === "en" ? "Toggle Style" : "Gaya Tombol"}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {COLOR_MODE_TOGGLE_VARIANTS.map((v) => {
                const active =
                  normalizeColorModeToggleVariant(designToken?.layout?.color_mode_toggle_variant) === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => updateDesignTokenField("layout", "color_mode_toggle_variant", v.id)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/60 text-foreground hover:bg-muted"
                    }`}
                  >
                    {siteDetails?.language === "en" ? v.labelEn : v.labelId}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setColorModePopoverOpen(false);
                updateDesignTokenField("layout", "show_color_mode_toggle", false);
              }}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-border/70 px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors cursor-pointer"
            >
              <EyeOff className="w-3 h-3" />
              {siteDetails?.language === "en" ? "Hide button" : "Sembunyikan"}
            </button>
          </div>
        )}
        <ColorModeFloatingToggle
          variant={designToken?.layout?.color_mode_toggle_variant}
          isDark={previewThemeIsDark}
          onToggle={togglePreviewTheme}
          isEN={siteDetails?.language === "en"}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setColorModePopoverOpen((v) => !v);
          }}
          title={siteDetails?.language === "en" ? "Edit toggle style or hide" : "Ubah gaya atau sembunyikan"}
          aria-label={siteDetails?.language === "en" ? "Edit toggle style or hide" : "Ubah gaya atau sembunyikan"}
          className={`flex h-7 w-7 items-center justify-center rounded-full border border-border bg-popover/95 text-popover-foreground shadow-md backdrop-blur-md transition-all hover:scale-105 cursor-pointer ${
            colorModePopoverOpen
              ? "opacity-100"
              : "opacity-0 group-hover/cm-toggle:opacity-100 focus-visible:opacity-100"
          }`}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>
    ) : null;
  const dynamicTemplate = TEMPLATE_REGISTRY.find(t => t.id === "TEMPLATE_DYNAMIC");

  // Controls that only make sense for TEMPLATE_DYNAMIC (section variant picker,
  // hero_style selector) are hidden for fixed branded templates where those
  // settings are intentionally ignored.
  const isDynamic = siteDetails.template_id === "TEMPLATE_DYNAMIC";

  // Find if active template is one of the custom ones from the library
  const activeCustomTemplate = siteDetails.template_id === "TEMPLATE_DYNAMIC" && customTemplates.find(ct =>
    isDesignTokenEqual(designToken, ct.design_token)
  );

  const activeDesignToken = activeCustomTemplate ? activeCustomTemplate.design_token : (siteDetails.template_id === "TEMPLATE_DYNAMIC" ? designToken : null);

  let activeTemplateName = currentTemplate.name;
  let activeTemplateCategory = currentTemplate.category;
  let activeTemplateAccent = currentTemplate.accent;
  let activeTemplatePreviewType = currentTemplate.previewType;

  if (activeCustomTemplate) {
    activeTemplateName = t("dashboard.sitesEditor.aiTemplateName", undefined, { businessType: activeCustomTemplate.business_type });
    activeTemplateCategory = t("dashboard.sitesEditor.aiTemplateCategory", undefined, { mood: activeCustomTemplate.mood });
    activeTemplateAccent = activeCustomTemplate.design_token?.palette?.primary || "#7C3AED";
    activeTemplatePreviewType = "dynamic";
  } else if (siteDetails.template_id === "TEMPLATE_DYNAMIC") {
    activeTemplateName = t("dashboard.sitesEditor.aiDesignEngine");
    activeTemplateCategory = t("dashboard.sitesEditor.latestAiGenerated");
    activeTemplateAccent = designToken?.palette?.primary || "#7C3AED";
    activeTemplatePreviewType = "dynamic";
  }

  return (
    <div className="flex w-screen h-screen supports-[height:100dvh]:h-dvh overflow-hidden bg-background text-slate-100">
      {/* ── Main editor split ── */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">

        {/* ════ LEFT SIDEBAR + HANDLE STRIP (Desktop) ════ */}
        <div
          data-desktop-drawer
          className="hidden md:flex flex-shrink-0 h-full select-none z-20"
        >
          {/* Main 380px Collapsible Drawer Body */}
          <div
            className={`h-full flex-shrink-0 flex flex-col overflow-hidden bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-[width] duration-300 ease-in-out ${
              desktopSidebarOpen ? "w-[380px]" : "w-0 border-r-0"
            }`}
            style={{ borderColor: "var(--sidebar-border)" }}
          >
            <div className="w-[380px] h-full flex-shrink-0 flex flex-col overflow-hidden">
              {/* Site identity */}
              <div className="flex h-14 flex-shrink-0 items-center gap-2.5 border-b border-border px-3">
              <button
                onClick={() => router.push("/dashboard/sites")}
                className="flex items-center justify-center rounded-lg p-2 text-sidebar-muted-foreground transition-colors hover:bg-sidebar-muted hover:text-sidebar-foreground active:scale-95"
                aria-label={t("dashboard.sitesEditor.backToSites")}
              >
                <ChevronLeft className="h-5 w-5 flex-shrink-0" />
              </button>
              <div className="h-5 w-px bg-sidebar-muted flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[13px] font-bold tracking-tight text-sidebar-foreground">{siteDetails.name}</h1>
              </div>
              {/* Close Drawer Button inside header */}
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-sidebar-muted-foreground hover:bg-sidebar-muted hover:text-sidebar-foreground transition-colors cursor-pointer"
                title={t("dashboard.sitesEditor.closeEditorPanel")}
                aria-label={t("dashboard.sitesEditor.closeEditorPanel")}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

          {/* Tab Switcher: Konten vs Desain */}
          <div className="flex border-b border-border p-1 bg-muted/30 flex-shrink-0">
            <button
              onClick={() => setEditorTab("content")}
              className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-all ${editorTab === "content"
                ? "bg-primary text-primary-foreground shadow-sm font-bold"
                : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                }`}
            >
              {t("dashboard.sitesEditor.contentTab")}
            </button>
            <button
              onClick={() => setEditorTab("design")}
              className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-all ${editorTab === "design"
                ? "bg-primary text-primary-foreground shadow-sm font-bold"
                : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                }`}
            >
              {t("dashboard.sitesEditor.designTab")}
            </button>
          </div>

          {/* Visual style selector */}
          {editorTab === "design" && (
            <div ref={templatePickerRef} className="flex-shrink-0 border-b border-border p-2.5">
              <SiteStyleSelector
                siteDetails={siteDetails}
                designToken={designToken}
                latestAiDesignToken={latestAiDesignToken}
                customTemplates={customTemplates}
                isSuperadmin={isSuperadmin}
                customTemplatesTotal={customTemplatesTotal}
                loadingTemplates={loadingTemplates}
                templateSaving={templateSaving}
                pendingDiff={pendingDiff}
                designOnlyUndo={designOnlyUndo}
                handleDesignUndo={handleDesignUndo}
                handleTemplateChange={handleTemplateChange}
                fetchCustomTemplates={fetchCustomTemplates}
                aiLoading={aiLoading}
                requirePremium={requirePremium}
                aiDesignInstructions={aiDesignInstructions}
                setAiDesignInstructions={setAiDesignInstructions}
                handleAiRegenerateDesign={handleAiRegenerateDesign}
                templatePickerOpen={templatePickerOpen}
                setTemplatePickerOpen={setTemplatePickerOpen}
                aiDesignPromptOpen={aiDesignPromptOpen}
                setAiDesignPromptOpen={setAiDesignPromptOpen}
                isDesignTokenEqual={isDesignTokenEqual}
                locale={locale}
              />
            </div>
          )}

          {/* Section nav — persistent compact list */}
          {editorTab === "content" && (
            <div className="flex-shrink-0 border-b border-border hidden md:block bg-sidebar-muted/60">
              <div
                onClick={() => setSectionNavCollapsed((v) => !v)}
                className="group px-2.5 py-1.5 flex items-center justify-between cursor-pointer hover:bg-sidebar-muted transition-colors select-none"
                title={sectionNavCollapsed ? t("dashboard.sitesEditor.showPageSections") : t("dashboard.sitesEditor.expandEditArea")}
              >
                <div className="flex items-center gap-1.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-sidebar-muted-foreground group-hover:text-sidebar-foreground">{t("dashboard.sitesEditor.pageSections")}</p>
                  <span className="text-[8px] font-semibold text-sidebar-muted-foreground px-1 py-0.2 rounded bg-sidebar-muted">
                    {SECTIONS.length}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-sidebar-muted-foreground hover:text-sidebar-foreground">
                  <span className="text-[8px] font-medium tracking-wide">
                    {sectionNavCollapsed ? t("dashboard.sitesEditor.show") : t("dashboard.sitesEditor.hide")}
                  </span>
                  <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${sectionNavCollapsed ? "" : "rotate-180"}`} />
                </div>
              </div>
              <div className="relative">
                {/* Top overflow shadow */}
                <div
                  className={`pointer-events-none absolute top-0 left-0 right-0 h-3 bg-gradient-to-b from-sidebar to-transparent z-10 transition-opacity duration-200 ${
                    navScrollUp ? "opacity-100" : "opacity-0"
                  }`}
                />

                {/* Right edge scroll overflow indicators */}
                <div className="absolute right-1 top-1 bottom-1 flex flex-col justify-between items-center z-20 pointer-events-none py-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sectionNavRef.current?.scrollBy({ top: -35, behavior: "smooth" });
                    }}
                    title={t("dashboard.sitesEditor.scrollUp")}
                    className={`w-3.5 h-3.5 rounded-full bg-sidebar-muted border border-primary/40 flex items-center justify-center text-primary shadow-xs transition-all duration-200 ${
                      navScrollUp ? "opacity-100 scale-100 pointer-events-auto hover:bg-primary hover:text-primary-foreground cursor-pointer" : "opacity-0 scale-75 pointer-events-none"
                    }`}
                  >
                    <ChevronUp className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sectionNavRef.current?.scrollBy({ top: 35, behavior: "smooth" });
                    }}
                    title={t("dashboard.sitesEditor.scrollDown")}
                    className={`w-3.5 h-3.5 rounded-full bg-sidebar-muted border border-primary/40 flex items-center justify-center text-primary shadow-xs transition-all duration-200 ${
                      navScrollDown ? "opacity-100 scale-100 pointer-events-auto hover:bg-primary hover:text-primary-foreground cursor-pointer" : "opacity-0 scale-75 pointer-events-none"
                    }`}
                  >
                    <ChevronDown className="w-2.5 h-2.5" />
                  </button>
                </div>

                {/* Scroll container (fits ~3 items, maxHeight: 78px) */}
                <div
                  ref={sectionNavRef}
                  onScroll={checkNavScroll}
                  role="tablist"
                  aria-label={t("dashboard.sitesEditor.pageSections")}
                  className="flex flex-col overflow-y-auto transition-all duration-300 ease-in-out pr-4.5 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-sidebar-foreground/[0.03] [&::-webkit-scrollbar-thumb]:bg-sidebar-foreground/40 hover:[&::-webkit-scrollbar-thumb]:bg-primary/80 [&::-webkit-scrollbar-thumb]:rounded-full"
                  style={{ maxHeight: sectionNavCollapsed ? 0 : "min(40vh, 220px)", overflow: sectionNavCollapsed ? "hidden" : "auto" }}
                >
                {SECTIONS.map(({ key, label, icon: Icon, num }) => (
                  <div
                    key={key}
                    role="presentation"
                    draggable={BODY_SECTION_KEYS.includes(key) && !pendingDiff}
                    onDragStart={(event) => {
                      if (!BODY_SECTION_KEYS.includes(key) || pendingDiff) return;
                      setDraggingSection(key);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", key);
                    }}
                    onDragOver={(event) => {
                      if (!draggingSection || !BODY_SECTION_KEYS.includes(key) || pendingDiff) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      if (key !== draggingSection) setDragOverSection(key);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const source = event.dataTransfer.getData("text/plain") || draggingSection;
                      if (source) handleReorderSection(source, key);
                      setDraggingSection(null);
                      setDragOverSection(null);
                    }}
                    onDragEnd={() => { setDraggingSection(null); setDragOverSection(null); }}
                    className={`group flex items-center gap-1.5 px-2.5 py-1 cursor-pointer transition-colors ${activeTab === key
                      ? "bg-primary/15 text-primary"
                      : dragOverSection === key
                        ? "bg-primary/20 ring-1 ring-primary/40"
                        : draggingSection === key
                          ? "opacity-40"
                          : hiddenSections.includes(key)
                            ? "opacity-40 hover:opacity-60"
                            : "hover:bg-sidebar-muted"
                      }`}
                  >
                    <div
                      id={`section-tab-${key}`}
                      role="tab"
                      aria-selected={activeTab === key}
                      tabIndex={activeTab === key ? 0 : -1}
                      onClick={() => { if (!pendingDiff && !draggingSection) selectSection(key, true); }}
                      onKeyDown={onSectionTabKeyDown(key)}
                      className="flex min-w-0 flex-1 items-center gap-1.5"
                    >
                    <GripVertical className={`h-2.5 w-2.5 shrink-0 ${BODY_SECTION_KEYS.includes(key) ? "text-sidebar-muted-foreground group-hover:text-sidebar-foreground" : "text-sidebar-foreground"}`} />
                    <Icon className={`w-3 h-3 shrink-0 ${activeTab === key ? "text-primary" : "text-sidebar-muted-foreground group-hover:text-sidebar-foreground"}`} />
                    {(() => {
                      const sectionStatus: SectionStatus = BODY_SECTION_KEYS.includes(key) ? getSectionStatus(key, designToken, content) : "visible";
                      const isNotInPlan = sectionStatus === "not-in-plan";
                      const isHidden = hiddenSections.includes(key);
                      const STATUS_BADGE: Partial<Record<SectionStatus, { key: string; fallback: string; cls: string }>> = {
                        "hidden-empty": { key: "dashboard.sitesEditor.statusEmpty", fallback: "Kosong", cls: "bg-amber-500/15 text-amber-500" },
                        "not-in-plan":  { key: "dashboard.sitesEditor.statusNotInPlan", fallback: "Tidak dipilih AI", cls: "bg-sky-500/15 text-sky-400" },
                      };
                      const badge = STATUS_BADGE[sectionStatus];
                      return (
                        <>
                          <span className={`flex-1 text-[11px] truncate ${
                            activeTab === key ? "text-sidebar-foreground font-medium"
                            : isHidden ? "line-through text-sidebar-subtle-foreground"
                            : isNotInPlan ? "italic text-sidebar-subtle-foreground"
                            : "text-sidebar-muted-foreground group-hover:text-sidebar-foreground"
                          }`}>
                            {label}
                          </span>
                          {badge && (
                            <span className={`shrink-0 rounded px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide leading-none ${badge.cls}`}>
                              {t(badge.key as any) || badge.fallback}
                            </span>
                          )}
                          {key === "seo" && !hasSEO(activeTenant?.tenant?.plan) && (
                            <span className="text-[7px] px-1 py-0.5 bg-primary/30 text-primary rounded font-extrabold uppercase tracking-wider leading-none ml-1">
                              Pro
                            </span>
                          )}
                        </>
                      );
                    })()}
                    </div>
                    {!["header", "footer", "seo"].includes(key) && (() => {
                      const sectionStatus: SectionStatus = BODY_SECTION_KEYS.includes(key) ? getSectionStatus(key, designToken, content) : "visible";
                      const isNotInPlan = sectionStatus === "not-in-plan";
                      const isHidden = hiddenSections.includes(key);
                      return isNotInPlan ? (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addSectionToPlan(key); }}
                          aria-label={t("dashboard.sitesEditor.addToPage")}
                          title={t("dashboard.sitesEditor.addToPage")}
                          className="p-0.5 rounded transition-colors cursor-pointer shrink-0 text-sky-400 hover:text-sky-300"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleSectionVisibility(key); }}
                          aria-label={isHidden ? t("dashboard.sitesEditor.show") : t("dashboard.sitesEditor.hide")}
                          title={isHidden ? t("dashboard.sitesEditor.show") : t("dashboard.sitesEditor.hide")}
                          className="p-0.5 rounded transition-colors cursor-pointer shrink-0"
                        >
                          {isHidden
                            ? <EyeOff className="w-2.5 h-2.5 text-sidebar-muted-foreground" />
                            : <Eye className="w-2.5 h-2.5 text-sidebar-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          }
                        </button>
                      );
                    })()}
                    <div className="flex items-center gap-1 shrink-0">
                      {["header", "footer", "seo"].includes(key) ? null : (() => {
                        const score = getSectionScore(content, key);
                        if (score >= 100) return null;
                        const color = score >= 85
                          ? "bg-emerald-600 dark:bg-emerald-500"
                          : score >= 65
                            ? "bg-amber-700 dark:bg-amber-500"
                            : "bg-red-600 dark:bg-red-500";
                        return <div className={`w-1.5 h-1.5 rounded-full ${color}`} title={t("dashboard.sitesEditor.qualityScore", undefined, { score: String(score) })} />;
                      })()}
                      <span className={`text-[8px] px-1 py-0.2 rounded-full font-medium ${activeTab === key ? "bg-primary/30 text-primary" : "bg-sidebar-muted text-sidebar-muted-foreground group-hover:text-sidebar-foreground"
                        }`}>{num}</span>
                    </div>
                  </div>
                ))}
                </div>

                {/* Bottom overflow shadow */}
                <div
                  className={`pointer-events-none absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-t from-sidebar to-transparent z-10 transition-opacity duration-200 ${
                    navScrollDown ? "opacity-100" : "opacity-0"
                  }`}
                />
              </div>
            </div>
          )}

          {/* ── Field Panel (scrollable) ── */}
          <div
            className="flex-1 border-t border-border flex flex-col overflow-hidden [&_input]:!border-border [&_textarea]:!border-border [&_select]:!border-border [&_input]:!bg-sidebar-input [&_textarea]:!bg-sidebar-input [&_select]:!bg-sidebar-input [&_input]:!text-sidebar-foreground [&_textarea]:!text-sidebar-foreground [&_select]:!text-sidebar-foreground [&_input::placeholder]:!text-sidebar-subtle-foreground [&_textarea::placeholder]:!text-sidebar-subtle-foreground"
            style={{ minHeight: 0 }}
          >
            {editorTab === "design" ? (
              <>
                <div className="px-3.5 py-2 border-b border-border flex-shrink-0">
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-sidebar-muted-foreground">
                    {t("dashboard.sitesEditor.visualCustomization")}
                  </p>
                </div>
                <div ref={designContentRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 relative bg-sidebar text-sidebar-foreground">
                  <DesignTabHint />
                  {/* Brand Style: Quick consistent font & accent color picker */}
                  <BrandStylePicker
                    designToken={designToken}
                    onUpdateField={updateDesignTokenField}
                    locale={locale}
                  />

                  {/* Theme Mode Toggle (Segmented: Terang / Gelap) */}
                  <div className="flex items-center justify-between p-2 rounded-xl border border-border bg-sidebar-muted/30">
                    <span className="text-[11px] font-semibold text-sidebar-foreground">
                      {t("dashboard.sitesEditor.themeMode")}
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg border border-border bg-sidebar-muted/60">
                      <button
                        type="button"
                        onClick={() => {
                          if (!effectiveThemeIsDark) { setPreviewThemeOverride(null); return; }
                          pushGlobalUndo({ force: true });
                          pushDesignUndo();
                          setDesignToken((prev: any) => ({
                            ...(prev || {}),
                            theme_mode: "light",
                          }));
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                          !effectiveThemeIsDark
                            ? "bg-sidebar text-foreground shadow-2xs border border-border/60"
                            : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                        }`}
                        title={t("dashboard.sitesEditor.switchLight")}
                      >
                        <Sun className={`w-3 h-3 ${!effectiveThemeIsDark ? "text-amber-500" : ""}`} />
                        <span>{t("dashboard.sitesEditor.light")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (effectiveThemeIsDark) { setPreviewThemeOverride(null); return; }
                          pushGlobalUndo({ force: true });
                          pushDesignUndo();
                          setDesignToken((prev: any) => ({
                            ...(prev || {}),
                            theme_mode: "dark",
                          }));
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                          effectiveThemeIsDark
                            ? "bg-sidebar text-foreground shadow-2xs border border-border/60"
                            : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                        }`}
                        title={t("dashboard.sitesEditor.switchDark")}
                      >
                        <Moon className={`w-3 h-3 ${effectiveThemeIsDark ? "text-primary" : ""}`} />
                        <span>{t("dashboard.sitesEditor.dark")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Color Mode Toggle Visibility & Variant */}
                  <div className="p-2 rounded-xl border border-border bg-sidebar-muted/30 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[11px] font-semibold text-sidebar-foreground leading-snug">
                          {locale === "en" ? "Dark/Light Button" : "Tombol Gelap / Terang"}
                        </span>
                        <span className="text-[10px] text-muted-foreground leading-snug">
                          {locale === "en" ? "Show toggle on public site" : "Tampilkan tombol switch di website"}
                        </span>
                      </div>
                      <Switch
                        size="sm"
                        checked={designToken?.layout?.show_color_mode_toggle !== false}
                        onCheckedChange={(checked) =>
                          updateDesignTokenField("layout", "show_color_mode_toggle", checked)
                        }
                        aria-label={locale === "en" ? "Dark/Light Button" : "Tombol Gelap / Terang"}
                      />
                    </div>
                    {designToken?.layout?.show_color_mode_toggle !== false && (
                      <div className="grid grid-cols-4 gap-1 pt-1 border-t border-border/60">
                        {COLOR_MODE_TOGGLE_VARIANTS.map((v) => {
                          const active =
                            normalizeColorModeToggleVariant(designToken?.layout?.color_mode_toggle_variant) === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                updateDesignTokenField("layout", "color_mode_toggle_variant", v.id)
                              }
                              className={`px-1.5 py-1 rounded-md text-[10px] font-medium transition text-center cursor-pointer border ${
                                active
                                  ? "bg-sidebar text-foreground border-border shadow-2xs font-semibold"
                                  : "border-transparent text-sidebar-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-muted/50"
                              }`}
                            >
                              {locale === "en" ? v.labelEn : v.labelId}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Palet Warna */}
                  <div className="space-y-3">
                    <BrandLogoColorPicker
                      designToken={designToken}
                      currentLogoUrl={content?.header?.logo_url}
                      onApplyPalette={applyBrandLogoPalette}
                    />

                    <ColorPatternPicker
                      designToken={designToken}
                      aiDesignToken={latestAiDesignToken}
                      designTokenScore={designTokenScore}
                      onApply={applyColorPattern}
                      onRestoreAi={() => {
                        if (!latestAiDesignToken?.palette) return;
                        pushGlobalUndo({ force: true, scope: "design" });
                        pushDesignUndo();
                        setDesignToken((prev: any) => {
                          const next = { ...(prev || {}) };
                          next.palette = { ...(next.palette || {}), ...latestAiDesignToken.palette };
                          if (latestAiDesignToken.theme_mode) {
                            next.theme_mode = latestAiDesignToken.theme_mode;
                          }
                          // Kembalikan juga varian gelap bawaan AI (atau buang yang basi).
                          if (latestAiDesignToken.dark_palette) {
                            next.dark_palette = { ...latestAiDesignToken.dark_palette };
                          } else {
                            delete next.dark_palette;
                          }
                          return next;
                        });
                      }}
                    />

                    <div className="border-t border-border my-2" />

                    {/* Compact 5-Color Picker */}
                    <CompactColorPicker
                      palette={getEffectivePalette(designToken)}
                      onChange={handleColorChange}
                    />
                  </div>

                  <div className="border-t border-border my-2" />

                  {/* Tipografi */}
                  <TypographyPairingPicker
                    designToken={designToken}
                    aiDesignToken={latestAiDesignToken}
                    designTokenScore={designTokenScore}
                    onApply={(pairing) => {
                      applyTypographyBatch({
                        heading_font: pairing.heading_font,
                        body_font: pairing.body_font,
                        heading_weight: pairing.heading_weight,
                        heading_size_hero: pairing.heading_size_hero,
                        heading_style: pairing.heading_style ?? "normal",
                        heading_transform: pairing.heading_transform ?? "none",
                        heading_tracking: pairing.heading_tracking ?? "normal",
                      });
                    }}
                    onRestoreAi={() => {
                      if (!latestAiDesignToken?.typography) return;
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => {
                        const next = { ...(prev || {}) };
                        next.typography = { ...(next.typography || {}), ...latestAiDesignToken.typography };
                        return next;
                      });
                    }}
                    onFieldChange={(section, field, value) => updateDesignTokenField(section as any, field, value)}
                  />

                  <div className="border-t border-border my-2" />

                  {/* Paket Tampilan */}
                  <IndustryPresetPicker
                    designToken={designToken}
                    aiDesignToken={latestAiDesignToken}
                    designTokenScore={designTokenScore}
                    onApply={applyIndustryPreset}
                    onRestoreAi={() => {
                      if (!latestAiDesignToken?.palette || !latestAiDesignToken?.typography) return;
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => {
                        const next = { ...(prev || {}) };
                        next.palette = { ...(next.palette || {}), ...latestAiDesignToken.palette };
                        if (latestAiDesignToken.theme_mode) {
                          next.theme_mode = latestAiDesignToken.theme_mode;
                        }
                        next.typography = { ...(next.typography || {}), ...latestAiDesignToken.typography };
                        return next;
                      });
                    }}
                  />

                  <div className="border-t border-border my-2" />

                  {/* Tata Letak & Gaya */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-sidebar-subtle-foreground">{t("dashboard.sitesEditor.layoutStyle")}</p>

                    <div className="space-y-1">
                      <label className="text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">{t("dashboard.sitesEditor.cornerRadius")}</label>
                      <CustomSelect
                        value={designToken?.layout?.corner_radius || "soft"}
                        onChange={(val) => updateDesignTokenField("layout", "corner_radius", val)}
                        size="sm"
                        triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[12px] h-9"
                        options={[
                          { value: "sharp", label: t("dashboard.sitesEditor.cornerSharp") },
                          { value: "soft", label: t("dashboard.sitesEditor.cornerSoft") },
                          { value: "rounded", label: t("dashboard.sitesEditor.cornerRounded") },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">{t("dashboard.sitesEditor.sectionSpacing")}</label>
                      <CustomSelect
                        value={designToken?.layout?.section_spacing || "normal"}
                        onChange={(val) => updateDesignTokenField("layout", "section_spacing", val)}
                        size="sm"
                        triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[12px] h-9"
                        options={[
                          { value: "compact", label: t("dashboard.sitesEditor.spacingCompact") },
                          { value: "normal", label: t("dashboard.sitesEditor.normal") },
                          { value: "relaxed", label: t("dashboard.sitesEditor.spacingRelaxed") },
                        ]}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">{t("dashboard.sitesEditor.featureMarker")}</label>
                        <span className="text-[10px] text-sidebar-subtle-foreground font-mono">
                          {!designToken?.layout?.feature_marker || designToken?.layout?.feature_marker === "auto"
                            ? `(${getFeatureMarker(designToken)})`
                            : ""}
                        </span>
                      </div>
                      <CustomSelect
                        value={designToken?.layout?.feature_marker || "auto"}
                        onChange={(val) => updateDesignTokenField("layout", "feature_marker", val === "auto" ? "" : val)}
                        size="sm"
                        triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[12px] h-9"
                        options={FEATURE_MARKER_OPTIONS(t)}
                      />
                      <div className="flex items-center gap-1 flex-wrap pt-0.5">
                        {(["check", "dot", "sparkle", "plus", "shield", "diamond", "arrow", "leaf"] as const).map((mKey) => {
                          const isExplicit = designToken?.layout?.feature_marker === mKey;
                          const isAutoCurrent = (!designToken?.layout?.feature_marker || designToken?.layout?.feature_marker === "auto") && getFeatureMarker(designToken) === mKey;
                          return (
                            <button
                              key={mKey}
                              type="button"
                              onClick={() => updateDesignTokenField("layout", "feature_marker", isExplicit ? "" : mKey)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                                isExplicit
                                  ? "bg-primary text-primary-foreground shadow-xs ring-1 ring-primary"
                                  : isAutoCurrent
                                  ? "bg-primary/10 text-primary border border-primary/40"
                                  : "bg-sidebar-input text-sidebar-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-muted/60 border border-border"
                              }`}
                              title={isExplicit ? `${mKey} (${t("dashboard.sitesEditor.colorMoodLocked")})` : isAutoCurrent ? `${mKey} (${t("dashboard.sitesEditor.colorMoodActive")})` : mKey}
                            >
                              <FeatureMarkerIcon style={mKey} className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Page Layout & Section Variants Hub */}
                    {isDynamic && (
                      <div className="pt-2 border-t border-border">
                        <PageLayoutHub
                          content={content}
                          designToken={designToken}
                          updateSectionVariant={updateSectionVariant}
                          getEnabledVariants={getEnabledVariants}
                          onSelectSection={(sec) => {
                            setActiveTab(sec);
                            setEditorTab("content");
                          }}
                          t={t}
                        />
                      </div>
                    )}


                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="px-3 py-1.5 border-b border-border flex-shrink-0 flex items-center justify-between gap-2 bg-sidebar-muted/60">
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-sidebar-muted-foreground truncate">
                    {t("dashboard.sitesEditor.editLabel", undefined, { label: SECTIONS.find(s => s.key === activeTab)?.label ?? activeTab })}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    {activeTab !== "seo" && activeTab !== "header" && activeTab !== "footer" && (() => {
                      const activeStatus = getSectionStatus(activeTab, designToken, content);
                      const isHiddenActive = hiddenSections.includes(activeTab);
                      if (activeStatus === "not-in-plan") {
                        return (
                          <button
                            type="button"
                            onClick={() => addSectionToPlan(activeTab)}
                            title={t("dashboard.sitesEditor.addToPage")}
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all hover:bg-sidebar-muted cursor-pointer"
                            style={{ color: "#38bdf8" }}
                          >
                            <Plus className="w-3 h-3" />
                            {t("dashboard.sitesEditor.addToPage")}
                          </button>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => toggleSectionVisibility(activeTab)}
                          title={isHiddenActive ? t("dashboard.sitesEditor.showSection") : t("dashboard.sitesEditor.hideSection")}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all hover:bg-sidebar-muted cursor-pointer"
                          style={{ color: isHiddenActive ? "#f87171" : "#94a3b8" }}
                        >
                          {isHiddenActive
                            ? <><EyeOff className="w-3 h-3" /> {activeStatus === "hidden-empty" ? t("dashboard.sitesEditor.statusEmpty") : t("dashboard.sitesEditor.hidden")}</>
                            : <><Eye className="w-3 h-3" /> {t("dashboard.sitesEditor.hide")}</>
                          }
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => setSectionNavCollapsed(v => !v)}
                      title={sectionNavCollapsed ? t("dashboard.sitesEditor.showPageSections") : t("dashboard.sitesEditor.expandEditArea")}
                      className="flex items-center justify-center w-5 h-5 rounded transition-all hover:bg-sidebar-muted text-sidebar-subtle-foreground hover:text-sidebar-muted-foreground cursor-pointer"
                    >
                      {sectionNavCollapsed
                        ? <ChevronDown className="w-3 h-3" />
                        : <ChevronUp className="w-3 h-3" />
                      }
                    </button>
                  </div>
                </div>
                <div
                  className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 relative"
                  role={editorTab === "content" ? "region" : undefined}
                  aria-label={editorTab === "content" ? t("dashboard.sitesEditor.pageSections") : undefined}
                >
                  {pendingDiff ? (
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-sidebar/95 p-6 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <SparkleGenAI className="h-9 w-9 animate-pulse" />
                      </div>
                      <h4 className="text-[14px] font-bold text-sidebar-foreground">{t("dashboard.sitesEditor.aiReviewActive")}</h4>
                      <p className="mt-1 text-[11px] leading-relaxed text-sidebar-muted-foreground max-w-[200px]">
                        {t("dashboard.sitesEditor.aiReviewDesc1")}{" "}
                        <span className="font-bold text-primary">
                          {getSectionLabel(pendingDiff.section, locale)}
                        </span>{" "}
                        {t("dashboard.sitesEditor.aiReviewDesc2")}
                      </p>
                      <div className="mt-4 flex gap-2 w-full max-w-[200px]">
                        <button
                          type="button"
                          onClick={applyRegeneratedSection}
                          className="flex-1 rounded-md bg-emerald-600 py-1.5 text-[11px] font-bold text-sidebar-foreground hover:bg-emerald-500 transition active:scale-95 cursor-pointer"
                        >
                          {t("dashboard.sitesEditor.use")}
                        </button>
                        <button
                          type="button"
                          onClick={restorePendingDiff}
                          className="flex-1 rounded-md border border-border py-1.5 text-[11px] font-bold text-sidebar-muted-foreground hover:bg-sidebar-muted transition active:scale-95 cursor-pointer"
                        >
                          {t("dashboard.sitesEditor.revert")}
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {quality.issues.length > 0 && (
                    <div className="rounded-lg border-amber-500/30 bg-amber-500/10 dark:border-amber-400/25 dark:bg-amber-400/10 px-3 py-2.5 text-[11px] leading-relaxed text-amber-100 space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 dark:border-amber-400/15 pb-1.5">
                        <span className="font-bold">⚠️ {t("dashboard.sitesEditor.qualityWarning", undefined, { count: String(quality.issues.length) })}</span>
                        <span className="rounded-full bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200 px-2 py-0.5 font-semibold">{quality.score}%</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {quality.issues.map((issue) => (
                          <button
                            key={issue.path}
                            type="button"
                            onClick={() => {
                              const section = issue.path.split(".")[0];
                              selectSection(section);
                              setTimeout(() => {
                                const el = document.getElementById(`field-${issue.path}`);
                                if (el) {
                                  el.focus();
                                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                                }
                              }, 100);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25 px-2 py-0.5 text-[10px] font-medium active:scale-95 transition cursor-pointer"
                          >
                            <span>{issue.label}</span>
                            <span className="text-[9px] opacity-60">→</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Variasi tampilan per section — diletakkan di paling atas form */}
                  <SectionVariantPicker
                    sectionKey={activeTab}
                    designToken={designToken}
                    updateSectionVariant={updateSectionVariant}
                    getEnabledVariants={getEnabledVariants}
                    t={t}
                  />

                  {isDesktop && (
                  <SectionForms
                    activeTab={activeTab}
                    content={content}
                    updateField={updateField}
                    needsAttention={needsAttention}
                    fieldClass={fieldClass}
                    token={token}
                    activeTenantId={activeTenantId}
                    siteId={siteId}
                    isPremium={isPremium}
                    onUpgradeRequired={() => setUpgradePromptOpen(true)}
                    designToken={designToken}
                    updateDesignTokenLayout={(key, value) => updateDesignTokenField("layout", key, value)}
                    onSelectCartVariant={selectCartVariant}
                    onAiSuccess={refreshTenantUsage}
                    subdomain={siteDetails?.subdomain}
                    language={siteDetails?.language}
                    fieldUndoStacks={fieldUndoStacks}
                    undoField={undoField}
                    onSelectSection={selectSection}
                  />
                  )}

                </div>

                {/* ── Usage Meter (Default Collapsed / Strip) ── */}
                {tenantUsage && (
                  <div className="border-t border-border flex-shrink-0 bg-sidebar/50">
                    <button
                      type="button"
                      onClick={() => setUsageMeterCollapsed((prev) => !prev)}
                      className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-sidebar-muted transition-colors cursor-pointer select-none group"
                      title={usageMeterCollapsed ? t("dashboard.sitesEditor.openAiUsageDetails") : t("dashboard.sitesEditor.closeAiUsageDetails")}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <SparkleGenAI className="h-3 w-3 text-primary shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-hover:text-sidebar-muted-foreground transition-colors">
                          {t("dashboard.sitesEditor.aiUsage")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {usageMeterCollapsed && (
                          <span className="text-[10px] text-sidebar-muted-foreground font-medium tabular-nums">
                            {tenantUsage.usage.generate_count ?? 0}/{tenantUsage.max_ai_generates <= 0 ? "∞" : tenantUsage.max_ai_generates}
                          </span>
                        )}
                        {usageMeterCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground group-hover:text-sidebar-foreground transition-colors" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-sidebar-foreground transition-colors" />
                        )}
                      </div>
                    </button>

                    {!usageMeterCollapsed && (
                      <div className="px-3.5 pb-3 pt-1 space-y-2 animate-in fade-in duration-200">
                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-sidebar-muted-foreground">{t("dashboard.sitesEditor.generate")}</span>
                            <span className="font-semibold text-sidebar-foreground">
                              {(tenantUsage.usage.generate_count ?? 0)} / {tenantUsage.max_ai_generates <= 0 ? "∞" : tenantUsage.max_ai_generates}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-sidebar-muted mt-1 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-500"
                              style={{
                                width: tenantUsage.max_ai_generates <= 0
                                  ? 100
                                  : Math.min(((tenantUsage.usage.generate_count ?? 0) / tenantUsage.max_ai_generates) * 100, 100),
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-sidebar-muted-foreground">{t("dashboard.sitesEditor.sectionRegen")}</span>
                            <span className="font-semibold text-sidebar-foreground">
                              {(tenantUsage.usage.section_regen_count ?? 0)} / {(tenantUsage.max_section_regens ?? 0) <= 0 ? "∞" : tenantUsage.max_section_regens}
                            </span>
                          </div>
                          <Progress
                            aria-label={t("dashboard.sitesEditor.sectionRegen")}
                            value={(tenantUsage.max_section_regens ?? 0) <= 0 ? 100 : tenantUsage.usage.section_regen_count ?? 0}
                            max={(tenantUsage.max_section_regens ?? 0) <= 0 ? 100 : tenantUsage.max_section_regens}
                            className="mt-1 h-1.5! bg-sidebar-muted!"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-sidebar-muted-foreground">{t("dashboard.sitesEditor.designRegen")}</span>
                            <span className="font-semibold text-sidebar-foreground">
                              {(tenantUsage.usage.design_regen_count ?? 0)} / {(tenantUsage.max_design_regens ?? 0) <= 0 ? "∞" : tenantUsage.max_design_regens}
                            </span>
                          </div>
                          <Progress
                            aria-label={t("dashboard.sitesEditor.designRegen")}
                            value={tenantUsage.max_design_regens <= 0 ? 100 : tenantUsage.usage.design_regen_count ?? 0}
                            max={tenantUsage.max_design_regens <= 0 ? 100 : tenantUsage.max_design_regens}
                            className="mt-1 h-1.5! bg-sidebar-muted!"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </>
            )}
          </div>
        </div>
      </div>

        {/* 36px Vertical Handle Strip (facing canvas) — counterpart of mobile bottom sheet header bar */}
        <div
          onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
          className="w-9 h-full flex flex-col items-center justify-between py-2.5 bg-sidebar border-r border-border/80 shadow-[4px_0_16px_rgba(0,0,0,0.3)] cursor-pointer select-none transition-colors hover:bg-sidebar-muted flex-shrink-0"
          title={desktopSidebarOpen ? t("dashboard.sitesEditor.closeEditorPanel") : t("dashboard.sitesEditor.openEditorPanel")}
        >
          {/* Quality score badge (Top) */}
          {quality.issues.length > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQualityModalOpen(true);
              }}
              className="flex flex-col items-center justify-center p-1 rounded-xl text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 dark:border-amber-400/25 transition-all hover:bg-amber-500/20 active:scale-95 cursor-pointer"
              title={t("dashboard.sitesEditor.viewCompleteness")}
            >
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="text-[9px] font-bold mt-0.5">{quality.score}%</span>
            </button>
          ) : (
            <div className="flex flex-col items-center justify-center p-1 text-sidebar-muted-foreground">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
          )}

          {/* Drag handle pill & toggle Chevron (Center) */}
          <div className="flex flex-col items-center justify-center py-2 flex-1 group w-full">
            {/* Vertical Drag handle pill bar */}
            <div className="w-1 h-10 rounded-full bg-sidebar-foreground/55 group-hover:bg-sidebar-foreground/85 transition-colors my-2" />

            {/* Expand / Collapse toggle chevron */}
            <div className="flex h-7 w-7 items-center justify-center rounded-lg text-sidebar-muted-foreground group-hover:bg-sidebar-muted group-hover:text-sidebar-foreground transition-all">
              <ChevronRight className={`h-4 w-4 transition-transform duration-300 ${desktopSidebarOpen ? "rotate-180" : ""}`} />
            </div>

            {/* Vertical label when collapsed */}
            {!desktopSidebarOpen && (
              <span
                className="text-[9px] font-extrabold uppercase tracking-widest text-sidebar-subtle-foreground group-hover:text-sidebar-foreground transition-colors select-none mt-4"
                style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
              >
                {t("dashboard.sitesEditor.panelEditor")}
              </span>
            )}
          </div>

          {/* Active Section Indicator (Bottom) */}
          <div
            className="flex flex-col items-center justify-center p-1"
            title={t("dashboard.sitesEditor.activeSectionTitle", undefined, {
                    label: pageOrderSections.find((s) => s.key === activeTab)?.label || activeTab,
                  })}
          >
            <span
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 shadow-xs"
              style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
            >
              {pageOrderSections.findIndex(s => s.key === activeTab) + 1 || 1}
            </span>
          </div>
        </div>

      </div>

        {/* ════ RIGHT CANVAS ════ */}
        <div
          className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background text-foreground"
          style={{
            // Mobile: float above the bottom sheet drawer
            // Desktop: float just above the sticky publish footer (~56px = 3.5rem)
            "--floating-bottom-mobile": sheetCollapsed ? "4rem" : sheetExpanded ? "90vh" : "50vh",
            "--floating-bottom-desktop": "5rem",
          } as React.CSSProperties}
        >          {/* Mobile topbar */}
          <div className="flex md:hidden h-10 flex-shrink-0 items-center gap-2 border-b border-border bg-background px-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/sites")}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card/70 dark:bg-muted/50 text-slate-700 dark:text-slate-300 transition-all active:scale-95 shadow-xs"
              aria-label={t("dashboard.sitesEditor.back")}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="h-4 w-px bg-border" />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[13px] font-bold tracking-tight text-foreground">{siteDetails?.name}</h1>
            </div>
            <div data-edu="autosave" className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openGuide}
                aria-label={t("dashboard.sitesEditor.openGuideTitle")}
                title={t("dashboard.sitesEditor.openGuideTitle")}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card/70 dark:bg-muted/50 text-muted-foreground active:scale-95"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              {globalUndo.length > 0 && (
                <button
                  type="button"
                  onClick={handleGlobalUndo}
                  aria-label={t("dashboard.sitesEditor.undo")}
                  title={t("dashboard.sitesEditor.undoAllTitle")}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card/70 dark:bg-muted/50 text-muted-foreground active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              {autosaveStatus !== "idle" && (
                <span
                  title={autosaveStatus === "saving" ? t("dashboard.sitesEditor.saving") : autosaveStatus === "saved" ? t("dashboard.sitesEditor.saved") : t("dashboard.sitesEditor.autosaveFailed")}
                  aria-label={autosaveStatus === "saving" ? t("dashboard.sitesEditor.saving") : autosaveStatus === "saved" ? t("dashboard.sitesEditor.saved") : t("dashboard.sitesEditor.autosaveFailed")}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border ${autosaveStatus === "saving"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:text-amber-300"
                      : autosaveStatus === "saved"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-red-500/30 bg-red-500/10 text-red-800 dark:border-red-400/25 dark:text-red-300"
                    }`}
                >
                  {autosaveStatus === "saving" && <Loader2 className="h-3 w-3 animate-spin" />}
                  {autosaveStatus === "saved" && <Check className="h-3 w-3" />}
                  {autosaveStatus === "error" && <AlertCircle className="h-3 w-3" />}
                </span>
              )}
              {siteId && <PublishHistory compact siteId={siteId} saveDraft={saveDraftNow} onRestored={reloadLatest} />}
              {siteDetails?.status === "published" ? (
                <span className="flex items-center gap-1.5">
                  <span className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </span>
                    {t("dashboard.sitesEditor.live")}
                  </span>
                  {hasUnpublished && <UnpublishedBadge />}
                  <button
                    type="button"
                    onClick={() => {
                  setConfirmPublishOpen(true);
                  resetModeration();
                }}
                    disabled={publishing}
                    className="flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
                    style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
                  >
                    <Rocket className="w-3 h-3" />
                    {t("dashboard.sitesEditor.apply")}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                  setPublishModalOpen(true);
                  resetModeration();
                }}
                  data-edu="publish-btn"
                  className="flex h-7 items-center gap-1 rounded-lg px-3 text-[11px] font-semibold text-primary-foreground"
                  style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
                >
                  <Rocket className="w-3 h-3" />
                  {t("dashboard.sitesEditor.publishShort")}
                </button>
              )}
            </div>
          </div>

          {/* Mobile site sub-nav bar */}
          {siteId && (
            <div className="md:hidden relative flex-shrink-0 border-b border-border/70 bg-background/95 py-1.5 backdrop-blur z-30 has-[[aria-expanded=true]]:z-[500]">
              <div className="px-3">
                <SiteEditorNav siteId={siteId} placement="down" />
              </div>
            </div>
          )}

          {/* Canvas topbar */}
          <div className="hidden md:flex h-11 flex-shrink-0 items-center gap-1.5 border-b border-border/60 bg-background/95 backdrop-blur-sm px-3 z-10">
            {/* LEFT GROUP: Back + Device Switcher */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Back button */}
              <button
                type="button"
                onClick={() => router.push("/dashboard/sites")}
                className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 cursor-pointer"
                title={t("dashboard.sitesEditor.backToSites")}
                aria-label={t("dashboard.sitesEditor.backToSites")}
              >
                <ChevronLeft className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{t("dashboard.sitesEditor.back")}</span>
              </button>

              {/* Separator */}
              <div className="h-4 w-px bg-border/60" />

              {/* Device switcher */}
              <div className="flex items-center gap-0 rounded-md border border-border/70 bg-muted/40 p-0.5">
                <div className="relative group">
                  <button
                    onClick={() => setDevice("desktop")}
                    className={`flex h-6 w-7 items-center justify-center rounded text-[12px] transition-all ${device === "desktop"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                    aria-label={t("dashboard.sitesEditor.previewDesktop")}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <span className="pointer-events-none absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded bg-foreground/90 px-2 py-0.5 text-[10px] text-background opacity-0 transition-opacity group-hover:opacity-100">
                    Desktop
                  </span>
                </div>
                <div className="relative group">
                  <button
                    onClick={() => setDevice("tablet")}
                    className={`flex h-6 w-7 items-center justify-center rounded text-[12px] transition-all ${device === "tablet"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                    aria-label={t("dashboard.sitesEditor.previewTablet")}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </button>
                  <span className="pointer-events-none absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded bg-foreground/90 px-2 py-0.5 text-[10px] text-background opacity-0 transition-opacity group-hover:opacity-100">
                    Tablet
                  </span>
                </div>
                <div className="relative group">
                  <button
                    onClick={() => setDevice("mobile")}
                    className={`flex h-6 w-7 items-center justify-center rounded text-[12px] transition-all ${device === "mobile"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                    aria-label={t("dashboard.sitesEditor.previewMobile")}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                  <span className="pointer-events-none absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded bg-foreground/90 px-2 py-0.5 text-[10px] text-background opacity-0 transition-opacity group-hover:opacity-100">
                    Mobile
                  </span>
                </div>
              </div>

              {/* Separator */}
              <div className="h-4 w-px bg-border/60" />

              {/* Theme toggle */}
              <div className="relative group">
                <button
                  onClick={togglePreviewTheme}
                  className={`relative flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-all ${previewThemeOverride
                    ? 'border-amber-500/60 bg-amber-500/10 text-foreground'
                    : 'border-border/60 bg-muted/40 text-foreground'
                    }`}
                  aria-label={t("dashboard.sitesEditor.toggleDarkAria")}
                >
                  {previewThemeIsDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{previewThemeIsDark ? t("dashboard.sitesEditor.light") : t("dashboard.sitesEditor.dark")}</span>
                </button>
                <span className="pointer-events-none absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded bg-foreground/90 px-2 py-0.5 text-[10px] text-background opacity-0 transition-opacity group-hover:opacity-100">
                  {previewThemeIsDark ? t("dashboard.sitesEditor.switchLight") : t("dashboard.sitesEditor.switchDark")}
                </span>
              </div>

              {/* Guide */}
              <button
                type="button"
                onClick={openGuide}
                className="flex h-7 items-center gap-1.5 rounded-md border border-border/60 bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer active:scale-95"
                title={t("dashboard.sitesEditor.openGuideTitle")}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t("dashboard.sitesEditor.guideBtn")}</span>
              </button>

              {/* Quality score */}
              <span
                className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${quality.score >= 85
                  ? "border-border/60 bg-muted/40 text-muted-foreground"
                  : quality.score >= 65
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:text-amber-300"
                    : "border-red-500/30 bg-red-500/10 text-red-800 dark:border-red-400/25 dark:text-red-300"
                  }`}
                title={quality.issues.slice(0, 5).map((issue) => issue.label).join(", ")}
              >
                {quality.score < 100 ? "⚠" : "✓"} {quality.score}%
              </span>

              {/* Global undo */}
              {globalUndo.length > 0 && (
                <button
                  type="button"
                  onClick={handleGlobalUndo}
                  aria-label={t("dashboard.sitesEditor.undo")}
                  title={t("dashboard.sitesEditor.undoAllTitle")}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* CENTER: Site name */}
            <div className="flex-1 flex items-center justify-center min-w-0 px-4">
              <p className="text-[12px] font-semibold text-foreground/70 truncate">{siteDetails.name}</p>
            </div>

            {/* RIGHT GROUP: Autosave + Preview + Save + Publish */}
            <div data-edu="autosave" className="flex items-center gap-1.5 flex-shrink-0">
              {/* Autosave status */}
              {autosaveStatus !== "idle" && (
                <span className={`text-[10px] font-medium flex items-center gap-1 transition-all ${autosaveStatus === "saving" ? "text-muted-foreground" :
                  autosaveStatus === "saved" ? "text-muted-foreground" :
                    "text-red-700 dark:text-red-400"
                  }`}>
                  {autosaveStatus === "saving" && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                  {autosaveStatus === "saved" && <Check className="w-2.5 h-2.5" />}
                  {autosaveStatus === "error" && <AlertCircle className="w-2.5 h-2.5" />}
                  {autosaveStatus === "saving" ? t("dashboard.sitesEditor.saving") :
                    autosaveStatus === "saved" ? t("dashboard.sitesEditor.saved") :
                      t("dashboard.sitesEditor.autosaveFailed")}
                </span>
              )}

              {/* Preview link */}
              <a
                href={previewHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-7 items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Globe className="h-3.5 w-3.5" />
                {t("dashboard.sitesEditor.preview")}
              </a>

              {/* Save button */}
              <button
                onClick={handleSaveContent}
                disabled={saving}
                className="flex h-7 items-center gap-1.5 rounded-md border border-border/70 bg-foreground px-3 text-[11px] font-semibold text-background transition-all hover:opacity-80 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {t("dashboard.sitesEditor.save")}
              </button>

              {/* Publish / Live */}
              {siteDetails?.status === "published" ? (
                <button
                  type="button"
                  data-edu="publish-btn"
                  onClick={() => {
                    if (!siteDetails?.subdomain) return;
                    const host = typeof window !== "undefined" ? window.location.host : "webjoz.com";
                    const domainPart = host.includes("localhost") || host.includes("127.0.0.1")
                      ? "webjoz.com"
                      : host.substring(host.indexOf(".") + 1);
                    window.open(`https://${siteDetails.subdomain}.${domainPart}`, "_blank");
                  }}
                  className="flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                  title={t("dashboard.sitesEditor.viewLiveSite")}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                  Live
                  <ExternalLink className="w-3 h-3" />
                </button>
              ) : (
                <button
                  type="button"
                  data-edu="publish-btn"
                  onClick={() => {
                    setPublishModalOpen(true);
                    resetModeration();
                  }}
                  className="flex h-7 items-center gap-1.5 rounded-md border border-border/70 bg-foreground px-3 text-[11px] font-semibold text-background transition-all hover:opacity-80 disabled:opacity-50"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  {t("dashboard.sitesEditor.publish")}
                </button>
              )}
            </div>
          </div>

          {pendingDiff && (
            <div className="hidden md:flex flex-shrink-0 border-b border-primary/20 bg-[#0b0f1a] px-3 py-2">
              <div className="flex items-start gap-3 w-full">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SparkleGenAI className="h-5 w-5 text-primary" />
                    <p className="text-[12px] font-bold text-slate-100">
                      {t("dashboard.sitesEditor.diffAi", undefined, { label: getSectionLabel(pendingDiff.section, locale) })}
                    </p>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {t("dashboard.sitesEditor.diffChanges", undefined, { count: String(pendingDiff.rows.length || 0) })}
                    </span>
                  </div>
                  <div className="mt-2 grid max-h-40 gap-2 overflow-y-auto pr-1 md:grid-cols-2">
                    {(pendingDiff.rows.length ? pendingDiff.rows : [{ label: t("dashboard.sitesEditor.content"), before: JSON.stringify(pendingDiff.before), after: JSON.stringify(pendingDiff.after) }]).map((row, idx) => (
                      <div key={`${row.label}-${idx}`} className="rounded-md border border-border bg-muted/40 p-2 text-[11px]">
                        <p className="mb-1 font-semibold text-slate-300">{row.label}</p>
                        <div className="grid gap-1">
                          <p className="line-clamp-2 rounded bg-red-400/10 px-2 py-1 text-red-100">
                            <span className="font-bold">{t("dashboard.sitesEditor.old")}</span> {row.before || "-"}
                          </p>
                          <p className="line-clamp-2 rounded bg-emerald-400/10 px-2 py-1 text-emerald-100">
                            <span className="font-bold">{t("dashboard.sitesEditor.new")}</span> {row.after || "-"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-shrink-0 flex-col gap-2">
                  <button
                    type="button"
                    onClick={applyRegeneratedSection}
                    className="rounded-md bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-400"
                  >
                    {t("dashboard.sitesEditor.useThis")}
                  </button>
                  <button
                    type="button"
                    onClick={restorePendingDiff}
                    className="rounded-md border border-border px-3 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-sidebar-muted"
                  >
                    {t("dashboard.sitesEditor.revert")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── AI Loading bar ── */}
          {aiLoading && !pendingDiff && (
            <div className="flex-shrink-0 border-b border-primary/20 bg-[#0b0f1a] px-4 py-2.5 flex items-center gap-3">
              <Loader2 className="w-4 h-4 text-primary animate-spin flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-slate-200">{t("dashboard.sitesEditor.aiProcessing")}</p>
                <div className="h-1 rounded-full bg-white/10 mt-1.5 overflow-hidden max-w-xs">
                  <div className="h-full rounded-full bg-primary animate-pulse" style={{ width: "40%" }} />
                </div>
              </div>
            </div>
          )}

          {/* Canvas body — edge-to-edge white on dark bg, like the wizard right panel */}
          <div id="preview-scroll-container" data-edu="canvas" className="flex-1 min-h-0 overflow-y-auto bg-background flex items-start justify-center pb-[48vh] md:pb-24"
            onClick={(e) => {
              // Collapse sheet when user taps the preview area on mobile
              const target = e.target as HTMLElement;
              const isSheet = target.closest('[data-mobile-sheet]');
              const isInlineEdit = target.closest('[contenteditable="true"]');
              if (!isSheet && !isInlineEdit && window.innerWidth < 768 && !sheetCollapsed) {
                setSheetCollapsed(true);
                setSheetExpanded(false);
              }
            }}
            onScroll={() => {
              if (isInlineEditingRef.current) return;
              if (sheetExpanded) { setSheetExpanded(false); return; }
              const container = document.getElementById("preview-scroll-container");
              if (!container) return;
              const scrollTop = container.scrollTop;
              const containerHeight = container.clientHeight;
              const centerY = scrollTop + containerHeight / 2;
              let bestSection = activeTab;
              let bestDistance = Infinity;
              for (const sec of pageOrderSections) {
                const el = document.querySelector(`[id^="section-preview-${sec.key}"]`) as HTMLElement | null;
                if (el) {
                  const rect = el.getBoundingClientRect();
                  const elCenter = rect.top + rect.height / 2;
                  const dist = Math.abs(elCenter - containerHeight / 2);
                  if (dist < bestDistance) { bestDistance = dist; bestSection = sec.key; }
                }
              }
              if (bestSection !== activeTab && bestDistance < containerHeight * 0.6) {
                setActiveTab(bestSection);
              }
            }}
          >
            {pendingDiff && (
              <style dangerouslySetInnerHTML={{
                __html: `
                #preview-scroll-container div[id^="section-preview-"] {
                  transition: all 0.3s ease-in-out;
                }
                #preview-scroll-container div[id^="section-preview-"]:not(#section-preview-${pendingDiff.section}) {
                  opacity: 0.35;
                  filter: grayscale(40%) blur(0.5px);
                  pointer-events: none !important;
                  cursor: not-allowed;
                }
                #preview-scroll-container div[id="section-preview-${pendingDiff.section}"] {
                  position: relative;
                  outline: 3px solid var(--primary);
                  outline-offset: -3px;
                  box-shadow: 0 0 25px color-mix(in srgb, var(--primary) 35%, transparent);
                  z-index: 10;
                }
              `}} />
            )}

            <VariantEligibilityProvider value={variantEligibilityCtx}>
            <SectionShortcutContext.Provider value={editContactShortcut}>
              <SectionVisibilityProvider
                enabled={!pendingDiff}
                hideable={BODY_SECTION_KEYS}
                hidden={hiddenSections}
                onToggle={handleToggleFromPreview}
                statusOf={(k) => getSectionStatus(k, designToken, content)}
              >
              <SectionReorderProvider
                enabled={!pendingDiff}
                order={previewBodyOrder}
                getLabel={(k) => getSectionLabel(k, locale)}
                onMove={handleReorderSection}
              >
                {(() => {
                  const canvasSite = (
                    <SampleMarksProvider value={sampleTextMarks(content)}>
                      <TemplateComponent
                        content={content}
                        design_token={previewDesignToken ?? null}
                        viewMode="editor"
                        isEditorMode={true}
                        editorSiteId={siteId}
                        activeSection={activeTab}
                        onSelectSection={handlePreviewSelectSection}
                        onRegenSection={handleRegenWithPremiumCheck}
                        onUpdateField={updateField}
                        onUpdateSectionVariant={updateSectionVariant}
                        collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                        onEditingStateChange={(editing) => { isInlineEditingRef.current = editing; }}
                        onSubmitLead={async () => { }}
                        tenantDomain={siteDetails?.subdomain ? tenantHost(siteDetails.subdomain) : ""}
                        isPremium={hasSEO(activeTenant?.tenant?.plan)}
                        language={siteDetails?.language}
                      />
                      <SeoPreviewSection
                        seo={content?.seo}
                        activeSection={activeTab}
                        onSelectSection={handlePreviewSelectSection}
                        tenantDomain={siteDetails?.subdomain ? tenantHost(siteDetails.subdomain) : ""}
                      />
                    </SampleMarksProvider>
                  );

                  if (device === "mobile") {
                    return (
                      <div className="relative mx-auto my-6 h-[760px] w-[375px] flex-shrink-0 rounded-[40px] border-[12px] border-slate-900 bg-slate-950 shadow-2xl ring-4 ring-slate-800 transition-all duration-300">
                        <div className="absolute left-1/2 top-3 z-50 h-4 w-28 -translate-x-1/2 rounded-full bg-slate-900" />
                        <div
                          className="h-full w-full overflow-hidden rounded-[28px] bg-white relative z-10"
                          style={{ transform: "translate3d(0, 0, 0)", isolation: "isolate" }}
                        >
                          <div
                            style={{
                              width: "181.81%",
                              height: "181.81%",
                              transform: "scale(0.55)",
                              transformOrigin: "top left"
                            }}
                            className="overflow-y-auto h-full"
                          >
                            {canvasSite}
                          </div>
                          {renderPreviewColorModeButton("absolute left-3 bottom-3 z-40 scale-[0.75] origin-bottom-left")}
                        </div>
                        <div className="absolute bottom-2 left-1/2 z-50 h-1 w-24 -translate-x-1/2 rounded-full bg-slate-700" />
                      </div>
                    );
                  }

                  if (device === "tablet") {
                    return (
                      <div className="relative mx-auto my-6 h-[900px] w-[768px] flex-shrink-0 rounded-[24px] border-[10px] border-slate-900 bg-slate-950 shadow-2xl ring-4 ring-slate-800 transition-all duration-300">
                        <div className="absolute left-1/2 top-2 z-50 h-3 w-16 -translate-x-1/2 rounded-full bg-slate-900" />
                        <div
                          className="h-full w-full overflow-hidden rounded-[14px] bg-white relative z-10"
                          style={{ transform: "translate3d(0, 0, 0)", isolation: "isolate" }}
                        >
                          <div
                            style={{
                              width: "150%",
                              height: "150%",
                              transform: "scale(0.667)",
                              transformOrigin: "top left"
                            }}
                            className="overflow-y-auto h-full"
                          >
                            {canvasSite}
                          </div>
                          {renderPreviewColorModeButton("absolute left-4 bottom-4 z-40 scale-[0.85] origin-bottom-left")}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="w-full overflow-hidden">
                      {canvasSite}
                    </div>
                  );
                })()}
            </SectionReorderProvider>
            </SectionVisibilityProvider>
            </SectionShortcutContext.Provider>
            </VariantEligibilityProvider>
          </div>

          {device === "desktop" && (
            <div className="hidden md:block">
              {renderPreviewColorModeButton("absolute left-5 bottom-[var(--floating-bottom-desktop,5rem)] z-40")}
            </div>
          )}

          {/* Mobile bottom sheet */}
          <div
            data-mobile-sheet
            className="md:hidden absolute bottom-0 left-0 right-0 z-50 flex flex-col bg-sidebar text-sidebar-foreground border-t border-sidebar-border rounded-t-[22px] shadow-[0_-20px_60px_rgba(0,0,0,0.5)] transition-all duration-300 ease-out overflow-hidden pb-[env(safe-area-inset-bottom)]"
            style={{
              display: device === "mobile" ? "flex" : undefined,
              maxHeight: sheetCollapsed ? "calc(36px + env(safe-area-inset-bottom))" : sheetExpanded ? "88%" : "48%",
            }}
          >
            {/* Drag handle & header bar */}
            <div className="flex items-center justify-between px-3 pt-1.5 pb-1 flex-shrink-0 select-none">
              {/* Quality score badge (Left) */}
              {quality.issues.length > 0 ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQualityModalOpen(true);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 dark:border-amber-400/25 transition-all hover:bg-amber-500/20 active:scale-95"
                  title={t("dashboard.sitesEditor.viewCompleteness")}
                >
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  <span>{quality.score}%</span>
                </button>
              ) : (
                <div className="w-12 flex-shrink-0" />
              )}

              {/* Drag handle bar (Center) */}
              <div
                className="flex items-center justify-center py-1 cursor-pointer flex-1"
                onClick={() => {
                  if (sheetCollapsed) {
                    setSheetCollapsed(false);
                    setSheetExpanded(false);
                  } else {
                    setSheetExpanded(!sheetExpanded);
                  }
                }}
              >
                <div className="w-9 h-1 rounded-full bg-sidebar-foreground/20" />
                {sheetCollapsed && (
                  <span className="ml-2 text-[10px] font-extrabold uppercase tracking-widest text-sidebar-muted-foreground select-none">
                    {t("dashboard.sitesEditor.panelEditor")}
                  </span>
                )}
              </div>

              {/* Expand / Collapse toggle button (Right) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (sheetCollapsed) {
                    setSheetCollapsed(false);
                    setSheetExpanded(false);
                  } else {
                    setSheetCollapsed(true);
                    setSheetExpanded(false);
                  }
                }}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-sidebar-muted-foreground hover:bg-sidebar-muted hover:text-sidebar-foreground transition-colors flex-shrink-0"
                aria-label={sheetCollapsed ? t("dashboard.sitesEditor.openSheet") : t("dashboard.sitesEditor.closeSheet")}
              >
                <ChevronUp className={`h-3.5 w-3.5 transition-transform ${sheetCollapsed ? "" : "rotate-180"}`} />
              </button>
            </div>

            {/* Consolidated Section Dropdown + Tab Switcher Bar */}
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 flex-shrink-0 border-b border-border/50 bg-muted/30">
              {/* Active Section Chip / Native Dropdown */}
              <div className="relative flex items-center min-w-0">
                <div className="flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-border bg-muted/50 text-xs font-semibold text-sidebar-foreground min-w-0">
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                    style={{
                      background: "var(--primary)",
                      color: "var(--primary-foreground)"
                    }}
                  >
                    {pageOrderSections.findIndex(s => s.key === activeTab) + 1 || 1}
                  </span>
                  <span className="max-w-[110px] truncate text-[11px] font-semibold text-sidebar-foreground">
                    {getSectionLabel(activeTab, locale)}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-sidebar-muted-foreground flex-shrink-0" />
                </div>
                <select
                  value={activeTab}
                  onChange={(e) => selectSection(e.target.value)}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer text-xs"
                  aria-label={t("dashboard.sitesEditor.selectSectionAria")}
                >
                  {pageOrderSections.map((sec) => (
                    <option key={sec.key} value={sec.key} className="bg-sidebar-input text-sidebar-foreground">
                      {sec.num}. {sec.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Segmented Konten / Desain Tab Switcher */}
              <div className="flex items-center rounded-lg p-0.5 bg-muted/50 border border-border/50 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setEditorTab("content")}
                  className={`h-6 px-2.5 rounded-md text-[10px] font-bold transition-all ${editorTab === "content" ? "bg-primary text-primary-foreground shadow-sm" : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                    }`}
                >
                  {t("dashboard.sitesEditor.contentTab")}
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab("design")}
                  className={`h-6 px-2.5 rounded-md text-[10px] font-bold transition-all ${editorTab === "design" ? "bg-primary text-primary-foreground shadow-sm" : "text-sidebar-muted-foreground hover:text-sidebar-foreground"
                    }`}
                >
                  {t("dashboard.sitesEditor.designTab")}
                </button>
                {editorTab === "design" && designOnlyUndo.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDesignUndo}
                    aria-label={t("dashboard.sitesEditor.undoDesign")}
                    title={t("dashboard.sitesEditor.undoDesignTitle")}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-sidebar-muted-foreground hover:text-sidebar-foreground transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Form scrollable area */}
            <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-2.5 scrollbar-none">
              {editorTab === "content" ? (
                <>
                  {/* Show/Hide section toggle */}
                  {activeTab !== "seo" && activeTab !== "header" && activeTab !== "footer" && (
                    <div className="flex items-center justify-between py-1 border-b border-border">
                      <span className="text-[10px] font-semibold text-sidebar-muted-foreground uppercase tracking-wider">
                        {SECTIONS.find(s => s.key === activeTab)?.label ?? activeTab}
                      </span>
                      {(() => {
                        const activeStatus = getSectionStatus(activeTab, designToken, content);
                        const isHiddenActive = hiddenSections.includes(activeTab);
                        if (activeStatus === "not-in-plan") {
                          return (
                            <button
                              type="button"
                              onClick={() => addSectionToPlan(activeTab)}
                              className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-all hover:bg-sidebar-muted"
                              style={{ color: "#38bdf8" }}
                            >
                              <Plus className="w-3 h-3" />
                              {t("dashboard.sitesEditor.addToPage")}
                            </button>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => toggleSectionVisibility(activeTab)}
                            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-all hover:bg-sidebar-muted"
                            style={{ color: isHiddenActive ? "#f87171" : "#94a3b8" }}
                          >
                            {isHiddenActive
                              ? <><EyeOff className="w-3 h-3" /> {activeStatus === "hidden-empty" ? t("dashboard.sitesEditor.statusEmpty") : t("dashboard.sitesEditor.hidden")}</>
                              : <><Eye className="w-3 h-3" /> {t("dashboard.sitesEditor.hide")}</>
                            }
                          </button>
                        );
                      })()}
                    </div>
                  )}

                  {/* Quality issues detail */}
                  {quality.issues.length > 0 && (
                    <div className="rounded-lg border-amber-500/30 bg-amber-500/10 dark:border-amber-400/25 dark:bg-amber-400/10 px-3 py-2 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-800 dark:text-amber-300">⚠️ {t("dashboard.sitesEditor.qualityWarning", undefined, { count: String(quality.issues.length) })}</span>
                        <span className="rounded-full bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200 px-2 py-0.5 font-semibold">{quality.score}%</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {quality.issues.map((issue) => (
                          <button
                            key={issue.path}
                            type="button"
                            onClick={() => {
                              const section = issue.path.split(".")[0];
                              selectSection(section);
                              setTimeout(() => {
                                const el = document.getElementById(`field-${issue.path}`);
                                if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
                              }, 100);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25 px-2 py-0.5 text-[10px] font-medium active:scale-95 transition"
                          >
                            {issue.label} <span className="text-[9px] opacity-60">→</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section reorder — up/down arrows */}
                  {BODY_SECTION_KEYS.includes(activeTab) && (
                    <div className="flex items-center gap-2 py-1 border-b border-border">
                      <span className="text-[10px] text-sidebar-subtle-foreground flex-1">{t("dashboard.sitesEditor.sectionOrder")}</span>
                      {(() => {
                        const order = getOrderedSections(designToken, content, getHiddenSections()).filter(k => BODY_SECTION_KEYS.includes(k));
                        const idx = order.indexOf(activeTab);
                        return (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={idx <= 0 || !!pendingDiff}
                              onClick={() => handleReorderSection(activeTab, order[idx - 1])}
                              className="w-6 h-6 flex items-center justify-center rounded border border-border bg-muted/50 text-sidebar-muted-foreground hover:bg-sidebar-muted disabled:opacity-30"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx >= order.length - 1 || !!pendingDiff}
                              onClick={() => handleReorderSection(activeTab, order[idx + 1])}
                              className="w-6 h-6 flex items-center justify-center rounded border border-border bg-muted/50 text-sidebar-muted-foreground hover:bg-sidebar-muted disabled:opacity-30"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Variasi tampilan per section — diletakkan di paling atas form */}
                  <SectionVariantPicker
                    sectionKey={activeTab}
                    designToken={designToken}
                    updateSectionVariant={updateSectionVariant}
                    getEnabledVariants={getEnabledVariants}
                    t={t}
                  />

                  {!isDesktop && (
                  <SectionForms
                    activeTab={activeTab}
                    content={content}
                    updateField={updateField}
                    needsAttention={needsAttention}
                    fieldClass={fieldClass}
                    token={token}
                    activeTenantId={activeTenantId}
                    siteId={siteId}
                    isPremium={isPremium}
                    onUpgradeRequired={() => setUpgradePromptOpen(true)}
                    designToken={designToken}
                    updateDesignTokenLayout={(key, value) => updateDesignTokenField("layout", key, value)}
                    onSelectCartVariant={selectCartVariant}
                    onAiSuccess={refreshTenantUsage}
                    subdomain={siteDetails?.subdomain}
                    language={siteDetails?.language}
                    fieldUndoStacks={fieldUndoStacks}
                    undoField={undoField}
                    onSelectSection={selectSection}
                  />
                  )}
                </>
              ) : (
                <div className="space-y-3 pb-2">
                  <DesignTabHint />
                  {/* Dark/Light mode toggle */}
                  <button
                    onClick={() => {
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => ({
                        ...(prev || {}),
                        theme_mode: effectiveThemeIsDark ? 'light' : 'dark',
                      }));
                    }}
                    className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${effectiveThemeIsDark
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300'
                      : 'border-border bg-sidebar-muted text-sidebar-muted-foreground hover:bg-sidebar-muted'}`}
                  >
                    {effectiveThemeIsDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    {effectiveThemeIsDark ? t("dashboard.sitesEditor.switchLight") : t("dashboard.sitesEditor.switchDark")}
                  </button>

                  {/* Gaya Situs */}
                  <SiteStyleSelector
                    siteDetails={siteDetails}
                    designToken={designToken}
                    latestAiDesignToken={latestAiDesignToken}
                    customTemplates={customTemplates}
                    isSuperadmin={isSuperadmin}
                    customTemplatesTotal={customTemplatesTotal}
                    loadingTemplates={loadingTemplates}
                    templateSaving={templateSaving}
                    pendingDiff={pendingDiff}
                    designOnlyUndo={designOnlyUndo}
                    handleDesignUndo={handleDesignUndo}
                    handleTemplateChange={handleTemplateChange}
                    fetchCustomTemplates={fetchCustomTemplates}
                    aiLoading={aiLoading}
                    requirePremium={requirePremium}
                    aiDesignInstructions={aiDesignInstructions}
                    setAiDesignInstructions={setAiDesignInstructions}
                    handleAiRegenerateDesign={handleAiRegenerateDesign}
                    templatePickerOpen={templatePickerOpen}
                    setTemplatePickerOpen={setTemplatePickerOpen}
                    aiDesignPromptOpen={aiDesignPromptOpen}
                    setAiDesignPromptOpen={setAiDesignPromptOpen}
                    isDesignTokenEqual={isDesignTokenEqual}
                    locale={locale}
                  />

                  <div className="border-t border-border" />

                  {/* Brand Style: Quick consistent font & accent color picker */}
                  <BrandStylePicker
                    designToken={designToken}
                    onUpdateField={updateDesignTokenField}
                    locale={locale}
                  />

                  <div className="border-t border-border" />

                  {/* Brand Logo Palette Extractor */}
                  <BrandLogoColorPicker
                    designToken={designToken}
                    currentLogoUrl={content?.header?.logo_url}
                    onApplyPalette={applyBrandLogoPalette}
                  />

                  {/* ColorPatternPicker */}
                  <ColorPatternPicker
                    designToken={designToken}
                    aiDesignToken={latestAiDesignToken}
                    designTokenScore={designTokenScore}
                    onApply={applyColorPattern}
                    onRestoreAi={() => {
                      if (!latestAiDesignToken?.palette) return;
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => {
                        const next = { ...(prev || {}) };
                        next.palette = { ...(next.palette || {}), ...latestAiDesignToken.palette };
                        if (latestAiDesignToken.theme_mode) next.theme_mode = latestAiDesignToken.theme_mode;
                        return next;
                      });
                    }}
                  />

                  {/* Compact Color Picker */}
                  <CompactColorPicker
                    palette={getEffectivePalette(designToken)}
                    onChange={handleColorChange}
                  />

                  <div className="border-t border-border" />

                  {/* TypographyPairingPicker */}
                  <TypographyPairingPicker
                    designToken={designToken}
                    aiDesignToken={latestAiDesignToken}
                    designTokenScore={designTokenScore}
                    onApply={(pairing) => applyTypographyBatch({
                      heading_font: pairing.heading_font,
                      body_font: pairing.body_font,
                      heading_weight: pairing.heading_weight,
                      heading_size_hero: pairing.heading_size_hero,
                      heading_style: pairing.heading_style ?? "normal",
                      heading_transform: pairing.heading_transform ?? "none",
                      heading_tracking: pairing.heading_tracking ?? "normal",
                    })}
                    onRestoreAi={() => {
                      if (!latestAiDesignToken?.typography) return;
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => {
                        const next = { ...(prev || {}) };
                        next.typography = { ...(next.typography || {}), ...latestAiDesignToken.typography };
                        return next;
                      });
                    }}
                    onFieldChange={(section, field, value) => updateDesignTokenField(section as any, field, value)}
                  />

                  <div className="border-t border-border" />

                  {/* IndustryPresetPicker */}
                  <IndustryPresetPicker
                    designToken={designToken}
                    aiDesignToken={latestAiDesignToken}
                    designTokenScore={designTokenScore}
                    onApply={applyIndustryPreset}
                    onRestoreAi={() => {
                      if (!latestAiDesignToken?.palette || !latestAiDesignToken?.typography) return;
                      pushGlobalUndo({ force: true });
                      pushDesignUndo();
                      setDesignToken((prev: any) => {
                        const next = { ...(prev || {}) };
                        next.palette = { ...(next.palette || {}), ...latestAiDesignToken.palette };
                        if (latestAiDesignToken.theme_mode) next.theme_mode = latestAiDesignToken.theme_mode;
                        next.typography = { ...(next.typography || {}), ...latestAiDesignToken.typography };
                        return next;
                      });
                    }}
                  />

                  <div className="border-t border-border" />

                  {/* Tata Letak */}
                  <div className="space-y-2">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-sidebar-subtle-foreground">{t("dashboard.sitesEditor.layoutLabel")}</p>
                    <CustomSelect
                      value={designToken?.layout?.corner_radius || "soft"}
                      onChange={(val) => updateDesignTokenField("layout", "corner_radius", val)}
                      size="sm"
                      triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[11px] h-8"
                      options={[
                        { value: "sharp", label: t("dashboard.sitesEditor.cornerSharp") },
                        { value: "soft", label: t("dashboard.sitesEditor.cornerSoft") },
                        { value: "rounded", label: t("dashboard.sitesEditor.cornerRounded") },
                      ]}
                    />
                    <CustomSelect
                      value={designToken?.layout?.section_spacing || "normal"}
                      onChange={(val) => updateDesignTokenField("layout", "section_spacing", val)}
                      size="sm"
                      triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[11px] h-8"
                      options={[
                        { value: "compact", label: t("dashboard.sitesEditor.spacingCompactShort") },
                        { value: "normal", label: t("dashboard.sitesEditor.normal") },
                        { value: "relaxed", label: t("dashboard.sitesEditor.spacingRelaxedShort") },
                      ]}
                    />
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">{t("dashboard.sitesEditor.featureMarker")}</label>
                        <span className="text-[9px] text-sidebar-subtle-foreground font-mono">
                          {!designToken?.layout?.feature_marker || designToken?.layout?.feature_marker === "auto"
                            ? `(${getFeatureMarker(designToken)})`
                            : ""}
                        </span>
                      </div>
                      <CustomSelect
                        value={designToken?.layout?.feature_marker || "auto"}
                        onChange={(val) => updateDesignTokenField("layout", "feature_marker", val === "auto" ? "" : val)}
                        size="sm"
                        triggerClassName="bg-sidebar-input text-sidebar-foreground border-border text-[11px] h-8"
                        options={FEATURE_MARKER_OPTIONS(t)}
                      />
                    </div>
                    {isDynamic && (
                      <div className="pt-2 border-t border-border">
                        <PageLayoutHub
                          content={content}
                          designToken={designToken}
                          updateSectionVariant={updateSectionVariant}
                          getEnabledVariants={getEnabledVariants}
                          onSelectSection={(sec) => {
                            setActiveTab(sec);
                            setEditorTab("content");
                          }}
                          t={t}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* AI Usage meter — mobile drawer */}
            {tenantUsage && (
              <div className="flex-shrink-0 border-t border-border px-3.5 py-2 bg-sidebar">
                <div className="flex items-center gap-2.5">
                  <span className="text-[9px] font-medium text-muted-foreground shrink-0">{t("dashboard.sitesEditor.aiUsage")}</span>
                  <div className="flex flex-1 items-center gap-3">
                    {[
                      { label: t("dashboard.sitesEditor.usageLabelGen"), count: tenantUsage.usage.generate_count ?? 0, max: tenantUsage.max_ai_generates, color: "bg-primary" },
                      { label: t("dashboard.sitesEditor.usageLabelSection"), count: tenantUsage.usage.section_regen_count ?? 0, max: tenantUsage.max_section_regens ?? 0, color: "bg-primary" },
                      { label: t("dashboard.sitesEditor.usageLabelDesign"), count: tenantUsage.usage.design_regen_count ?? 0, max: tenantUsage.max_design_regens ?? 0, color: "bg-primary" },
                    ].map(({ label, count, max, color }) => (
                      <div key={label} className="flex-1 flex items-center gap-1.5 min-w-0">
                        <span className="text-[9px] text-sidebar-subtle-foreground shrink-0">{label}</span>
                        <div className="flex-1 h-1 rounded-full bg-sidebar-muted overflow-hidden">
                          <div className={`h-full rounded-full ${color} transition-all duration-500`}
                            style={{ width: `${max <= 0 ? 100 : Math.min((count / max) * 100, 100)}%` }} />
                        </div>
                        <span className="text-[9px] font-semibold text-sidebar-muted-foreground shrink-0">{count}/{max <= 0 ? "∞" : max}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Desktop sticky publish footer — inside canvas */}
          <div className="hidden md:flex relative z-30 has-[[aria-expanded=true]]:z-[500] h-[52px] flex-shrink-0 items-center justify-between gap-3 border-t border-border bg-background/95 backdrop-blur px-6 py-1">
            <SiteEditorNav siteId={siteId!} placement="up" />
            <div className="flex items-center gap-3 flex-shrink-0">
              {siteDetails?.status === "published" && hasUnpublished && <UnpublishedBadge />}
              {siteId && <PublishHistory siteId={siteId} saveDraft={saveDraftNow} onRestored={reloadLatest} />}
              {siteDetails?.status === "published" ? (
                <button
                  type="button"
                  onClick={() => {
                  setConfirmPublishOpen(true);
                  resetModeration();
                }}
                  disabled={publishing}
                  className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  )}
                  {publishing ? t("dashboard.sitesEditor.applying") : t("dashboard.sitesEditor.applyLive")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                  setPublishModalOpen(true);
                  resetModeration();
                }}
                  className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  <Rocket className="w-4 h-4" />
                  {t("dashboard.sitesEditor.publish")}
                </button>
              )}
            </div>
          </div>
        </div>
        {publishModalOpen && siteDetails && (
          <PublishModal
            site={siteDetails}
            siteId={String(siteDetails.id)}
            sampleSections={sampleKeys(content)}
            onConfirm={handlePublishWithSubdomain}
            onCancel={() => {
              setPublishModalOpen(false);
              resetModeration();
            }}
            loading={publishing}
            violations={moderationViolations ?? undefined}
            onAppealSubmit={handleAppealSubmit}
            appealLoading={appealSubmitting}
            appealDone={appealed}
          />
        )}

        {confirmPublishOpen && siteDetails && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-sidebar p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15">
                  <Rocket className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-sidebar-foreground">{t("dashboard.sitesEditor.confirmPublishTitle")}</h3>
                  <p className="text-[11px] text-sidebar-muted-foreground mt-0.5">{t("dashboard.sitesEditor.confirmPublishDesc")}</p>
                </div>
              </div>
              <p className="text-[12px] text-sidebar-muted-foreground leading-relaxed">
                {t("dashboard.sitesEditor.confirmPublishBody", undefined, { subdomain: siteDetails.subdomain })}.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmPublishOpen(false)}
                  className="flex-1 rounded-xl border border-border py-2 text-[12px] font-semibold text-sidebar-muted-foreground hover:bg-sidebar-muted transition-colors"
                >
                  {t("dashboard.sitesEditor.cancel")}
                </button>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={async () => {
                    setConfirmPublishOpen(false);
                    await handlePublishWithSubdomain(siteDetails.subdomain);
                  }}
                  className="flex-1 rounded-xl bg-primary py-2 text-[12px] font-bold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {publishing ? t("dashboard.sitesEditor.applying") : t("dashboard.sitesEditor.confirmApply")}
                </button>
              </div>
            </div>
          </div>
        )}

        {showCongrats && siteDetails && (
          <CongratsModal
            site={siteDetails}
            siteId={siteId ?? undefined}
            onContinueEditing={() => setShowCongrats(false)}
            onClose={() => {
              setShowCongrats(false);
              router.push("/dashboard/sites");
            }}
          />
        )}

        {/* ── Upgrade Prompt Modal ── */}
        <Dialog
          open={upgradePromptOpen}
          onOpenChange={setUpgradePromptOpen}
          title={UPGRADE_COPY[upgradeContext] ? t(UPGRADE_COPY[upgradeContext].titleKey) : t("dashboard.sitesEditor.upgradeDefaultTitle")}
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl h-11 text-[13.5px] border-border hover:bg-muted/50"
                onClick={() => setUpgradePromptOpen(false)}
              >
                {t("dashboard.sitesEditor.later")}
              </Button>
              <Button
                type="button"
                className="flex-1 rounded-xl h-11 text-[13.5px] font-bold bg-primary text-primary-foreground hover:bg-primary/90 border-0 cursor-pointer shadow-[0_4px_14px_color-mix(in_srgb,var(--primary)_30%,transparent)] flex items-center justify-center gap-2"
                onClick={() => { setUpgradePromptOpen(false); router.push("/dashboard/upgrade"); }}
              >
                <Zap className="w-4 h-4" /> {t("dashboard.sitesEditor.upgradeToPro")}
              </Button>
            </>
          }
        >
          <div className="text-center space-y-4 py-2">
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center">
                <Zap className="w-8 h-8 text-primary" />
              </div>
            </div>
            <div>
              <p className="text-[14px] font-semibold text-sidebar-foreground">{UPGRADE_COPY[upgradeContext] ? t(UPGRADE_COPY[upgradeContext].bodyKey) : t("dashboard.sitesEditor.upgradeDefaultBody")}</p>
              <p className="text-[12px] text-sidebar-muted-foreground mt-1">{t("dashboard.sitesEditor.upgradeProDesc")}</p>
            </div>
          </div>
        </Dialog>

        {/* ── AI Prompt Modal (replaces window.prompt) ── */}
        {aiPromptModal && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 animate-in fade-in duration-150"
            onClick={() => { aiPromptModal.resolve(null); setAiPromptModal(null); }}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-border bg-sidebar shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15">
                  <SparkleGenAI className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-sidebar-foreground leading-tight">
                    {t("dashboard.sitesEditor.aiInstructionsTitle")}
                  </h3>
                  <p className="text-[11px] text-sidebar-muted-foreground mt-0.5">
                    {t("dashboard.sitesEditor.aiPromptDesc", undefined, { label: getSectionLabel(aiPromptModal.section, locale) })}
                  </p>
                </div>
              </div>

              {/* Input */}
              <div className="space-y-2">
                <input
                  autoFocus
                  type="text"
                  value={aiPromptInput}
                  onChange={(e) => setAiPromptInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && aiPromptInput.trim()) {
                      aiPromptModal.resolve(aiPromptInput.trim());
                      setAiPromptModal(null);
                    }
                    if (e.key === "Escape") {
                      aiPromptModal.resolve(null);
                      setAiPromptModal(null);
                    }
                  }}
                  placeholder={t("dashboard.sitesEditor.aiPromptPlaceholder")}
                  className="w-full px-4 py-3 border border-border bg-sidebar-input text-sidebar-foreground rounded-xl text-[13px] outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 placeholder:text-sidebar-subtle-foreground transition-all"
                />
                {/* Quick suggestion chips */}
                <div className="flex flex-wrap gap-1.5">
                  {getAiSuggestions(locale, aiPromptModal.section).slice(0, 3).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setAiPromptInput(chip)}
                      className="px-2.5 py-1 rounded-full border border-primary/20 bg-primary/10 text-[10px] font-medium text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { aiPromptModal.resolve(null); setAiPromptModal(null); }}
                  className="flex-1 h-10 rounded-xl border border-border text-[13px] font-semibold text-sidebar-muted-foreground hover:bg-sidebar-muted hover:text-sidebar-foreground transition-all cursor-pointer"
                >
                  {t("dashboard.sitesEditor.cancel")}
                </button>
                <button
                  type="button"
                  disabled={!aiPromptInput.trim()}
                  onClick={() => {
                    if (!aiPromptInput.trim()) return;
                    aiPromptModal.resolve(aiPromptInput.trim());
                    setAiPromptModal(null);
                  }}
                  className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_14px_color-mix(in_srgb,var(--primary)_30%,transparent)]"
                >
                  <SparkleGenAI className="h-5 w-5" />
                  {t("dashboard.sitesEditor.generateAi")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Quality Issues Modal ── */}
        <Dialog
          open={qualityModalOpen}
          onOpenChange={setQualityModalOpen}
          title={t("dashboard.sitesEditor.qualityTitle", undefined, { score: String(quality.score) })}
        >
          <div className="space-y-3 py-1">
            <p className="text-xs text-sidebar-muted-foreground">
              {t("dashboard.sitesEditor.qualityDesc", undefined, { count: String(quality.issues.length) })}
            </p>
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {quality.issues.map((issue, idx) => {
                const secKey = issue.path.split(".")[0];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:border-amber-400/25 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">{issue.label}</p>
                      <p className="text-[10px] text-amber-800/90 dark:text-amber-200/90 truncate">{t("dashboard.sitesEditor.qualityFieldHint")}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (secKey) {
                          selectSection(secKey);
                          if (window.innerWidth < 768) {
                            setSheetCollapsed(false);
                          } else {
                            setDesktopSidebarOpen(true);
                          }
                          setTimeout(() => {
                            const el = document.getElementById(`field-${issue.path}`);
                            if (el) {
                              el.focus();
                              el.scrollIntoView({ behavior: "smooth", block: "center" });
                            }
                          }, 150);
                        }
                        setQualityModalOpen(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold transition-all hover:bg-amber-300"
                    >
                      {t("dashboard.sitesEditor.fill")}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </Dialog>

        {/* ── Content Version Conflict Dialog ── */}
        <Dialog
          open={conflictOpen}
          onOpenChange={setConflictOpen}
          title={locale === "en" ? "Content changed elsewhere" : "Konten diubah di sesi lain"}
        >
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              {locale === "en"
                ? "This site was updated in another tab or by another user. Choose whether to load the latest version or overwrite it with your current edits. Newly received testimonials are kept."
                : "Situs ini telah diperbarui di tab lain atau oleh pengguna lain. Pilih untuk memuat versi terbaru atau menimpanya dengan perubahan Anda saat ini. Testimoni yang baru masuk tetap dipertahankan."}
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  try {
                    await reloadLatest();
                  } catch {
                    pushToast(t("dashboard.sitesEditor.saveFailed"), "error");
                  }
                }}
              >
                {locale === "en" ? "Load latest version" : "Muat versi terbaru"}
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  if (!token || !activeTenantId || !siteId) return;
                  try {
                    const res = await request<any>(`/sites/${siteId}/content`, {
                      headers: { "X-Tenant-ID": activeTenantId.toString() },
                    }, token);
                    // Testimoni yang masuk sejak sinkron terakhir ikut dipertahankan.
                    const mine = latestRef.current.content;
                    const merged = mergeInboxTestimonials(lastSavedRef.current?.content, mine, res.data?.content || {});
                    if (merged !== mine) {
                      // latestRef diisi langsung: penyimpanan di bawah bisa jalan sebelum render ulang.
                      latestRef.current = { ...latestRef.current, content: merged };
                      contentRef.current = merged;
                      setContent(merged);
                      setGlobalUndo([]);
                    }
                    contentVersionRef.current = typeof res.data?.content_version === "number" ? res.data.content_version : null;
                    setConflictOpen(false);
                    await requestSaveRef.current();
                  } catch {
                    pushToast(t("dashboard.sitesEditor.saveFailed"), "error");
                  }
                }}
              >
                {locale === "en" ? "Overwrite with mine" : "Timpa dengan versi saya"}
              </Button>
            </div>
          </div>
        </Dialog>

        {/* ── Editor Onboarding Modal ── */}
        <EditorOnboardingModal
          isOpen={onboardingOpen}
          onClose={closeOnboarding}
        />
      </div>
    </div>
  );
}


