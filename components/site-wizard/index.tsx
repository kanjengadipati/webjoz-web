"use client";
/* eslint-disable react-hooks/refs */

import React, { useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Badge, CustomSelect, Dialog, Button, MoonIcon, SunIcon } from "webjoz-ui";
import { resolveSiteTheme } from "@/components/templates/helpers";
import { useRouter } from "next/navigation";
import { request } from "@/lib/api/client";
import {
  ArrowRight,
  Axe,
  Bot,
  Box,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Code2,
  Coffee,
  CookingPot,
  Cpu,
  Crown,
  Eye,
  Dumbbell,
  Factory,
  Flame,
  Flower2,
  GalleryHorizontal,
  Gift,
  Globe,
  GraduationCap,
  HandHeart,
  Heart,
  HelpCircle,
  Home,
  Hotel,
  Hourglass,
  Landmark,
  Leaf,
  Loader2,
  Mic,
  Mic2,
  Monitor,
  Music2,
  Package,
  Paintbrush,
  Palette,
  Pencil,
  PencilRuler,
  RefreshCw,
  RotateCcw,
  Scale,
  Scissors,
  Search,
  ShoppingBag,
  ShoppingCart,
  Shirt,
  Smartphone,
  Square,
  Snowflake,
  Stethoscope,
  Store,
  Tablet,
  Tag,
  Tractor,
  Truck,
  User,
  UtensilsCrossed,
  Video,
  Waves,
  Wheat,
  HardHat,
  Wrench,
  X,
  Maximize2,
  Minimize2,
  Handshake,
  Award,
  MoreHorizontal,
} from "lucide-react";
import { SparkleIcon, SparkleGenAI } from "@/components/sparkle-icon";
import { AudioWaveform } from "./audio-waveform";
import { MicOnboardingHint } from "./mic-onboarding-hint";
import { AudioProcessingCard } from "./audio-processing-card";
import { useToast } from "@/components/toast-provider";
import { buildFullContent } from "@/lib/build-full-content";
import { materializeContentMedia, sanitizeContentMedia } from "@/lib/materialize-content-media";
import { persistDraftMedia } from "@/lib/draft-media-store";
import { releaseAllMediaBlobs } from "@/lib/media-originals";
import { SiteWizardProps, PreviewData } from "./types";
import { PENDING_KEY, BUSINESS_TYPES, SUB_TYPES, MOOD_OPTIONS, INITIAL_MESSAGE } from "./constants";
import {
  groupIdOfIndustry,
  groupsForEntity,
  industryHasArchetype,
  industriesForEntity,
  buildSubTypeChips,
  toggleUserEntity,
  nextEntityFromArchetype,
} from "./entity";
import { fallbackArchetypeForEntity, fallbackTypeForEntity } from "./archetype-meta";
import { archetypeGroup } from "@/lib/showcase-archetypes";
import { useTaxonomy, useTaxonomyV2 } from "@/hooks/use-taxonomy";
import { selectTemplate, formatText, generateSubdomain, generateSlug, getTemplatePool, getDynamicDescriptionPlaceholder, generateDescriptionFromBusinessName, preloadTemplate, resolveBusinessName } from "./helpers";
import { sanitizeClassificationPair, categoryI18nKey, normalizeLegacyType } from "./taxonomy";
import { enrichGeneratePayloadV2 } from "./taxonomy-v2";
import {
  loadWizardSnapshot,
  saveWizardSnapshot,
  clearWizardSnapshot,
  snapshotHasProgress,
  toResumePreview,
  WizardResumeSnapshot,
  savePendingUpgradeDraft,
} from "./wizard-persistence";
import { encodeSiteId } from "@/lib/sqids";
import { WizardUpgradeModal } from "./wizard-upgrade-modal";
import { useWizardChat } from "./use-wizard-chat";
import { useWizardPreview } from "./use-wizard-preview";
import { useWizardDevice } from "./use-wizard-device";
import { useWizardGenerate } from "./use-wizard-generate";
import { useThemeDraft } from "./use-theme-draft";
import {
  stripHeavyOverrides,
  isEmptyOverrides,
  mergeThemeOverrides,
  ensureReadableText,
} from "@/lib/theme-overrides";
import { PreviewCanvas } from "./preview-canvas";
import { MobileActionBar } from "./mobile-action-bar";
import { BusinessDetailsSheet } from "./business-details-sheet";
import { LoadingModal } from "./loading-modal";
import { buildLoadingChecklist } from "./constants";
import { WizardErrorModal } from "./error-modal";
import { RecommendationDropdown } from "./recommendation-dropdown";
import { WizardSuccessToast } from "./success-toast";
import { useI18n } from "@/lib/i18n/context";
import { MoodCard, MoodBubbleIcon, preloadMoodSvgs } from "./mood-card";

export { type SiteWizardProps };
import { SUB_TYPE_ICONS, BIDANG_ICONS } from "./icons-map";
import { InferenceConfirmWidget, InferenceConfirmCard } from "./inference-confirm-widgets";
import { PreparingWebsiteLoader } from "./preparing-loader";
import { WizardStepProgressBar } from "./chat/wizard-step-progress";
import { WizardResumeBanner } from "./chat/wizard-resume-banner";
import { WizardChatFooter } from "./chat/wizard-chat-footer";
import { WizardChatInput } from "./chat/wizard-chat-input";
import { BrandLogoWidget } from "./chat/brand-logo-widget";
import { PurposeChipsWidget, PersonalSubgoalChipsWidget, BusinessKindChipsWidget } from "./chat/purpose-chips-widget";
import { archetypeChipsForPurpose } from "./archetype-meta";
import { PortfolioDetailsSheet } from "./portfolio-details-sheet";
import { isIndividualWizard, portfolioPayload, recommendPortfolioGoal } from "./portfolio-goal";

const ExampleShowcaseModal = dynamic(
  () => import("./chat/example-showcase-modal").then((m) => m.ExampleShowcaseModal),
  { ssr: false }
);
const ExampleThumbnailCard = dynamic(
  () => import("./chat/example-thumbnail-card").then((m) => m.ExampleThumbnailCard),
  { ssr: false }
);

function AnimatedCheck({ animate = true }: { animate?: boolean }) {
  return (
    <svg
      className="w-2.5 h-2.5 text-white/90 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M4.5 12.5l5 5L19.5 7"
        style={
          animate
            ? {
              strokeDasharray: 24,
              strokeDashoffset: 24,
              animation: "draw-check 0.48s cubic-bezier(0.25, 1, 0.5, 1) forwards 0.08s",
            }
            : undefined
        }
      />
    </svg>
  );
}
import { applyBrandPalette } from "@/lib/apply-brand-palette";
import { trackAdEvent } from "@/lib/ad-tracking";
import { uploadImageFile, uploadFontFile } from "@/components/file-upload";
import {
  clearCustomFontStorage,
  loadCustomFontStorage,
  syncCustomFontStorage,
  restoreCustomFontUrls,
  dataUrlToBlob,
  fontExtFromMime,
} from "@/lib/wizard-font-storage";
import { FEATURE_FLAGS } from "@/lib/feature-flags";
import { BrandPanel, BrandSheet } from "./brand-panel";
import { getRecommendedMoods, sortMoodsByRecommendation } from "./mood-recommendations";
import { getPresets } from "@/lib/theme-presets";

// Skor kualitas minimal (dari SSE done event) sebelum hasil AI ditampilkan.
// Di bawah ini dan konten masih dari AI murni (bukan mock fallback) → auto-retry.
const QUALITY_GATE_THRESHOLD = 70;
const MAX_QUALITY_RETRIES = 1;

async function persistCustomFonts(
  typography: Record<string, any> | undefined,
  baseTypography: Record<string, any> | undefined,
  notifyFail: (slot: "heading" | "body") => void
) {
  if (!typography) return typography;
  const next = { ...typography };
  for (const slot of ["heading", "body"] as const) {
    const urlKey = `${slot}_font_url`;
    const nameKey = `${slot}_font`;
    const url: string | undefined = next[urlKey];
    if (!url?.startsWith("data:")) continue;
    try {
      const blob = dataUrlToBlob(url);
      const ext = fontExtFromMime(blob.type);
      next[urlKey] = await uploadFontFile(
        new File([blob], `${slot}-font.${ext}`, { type: blob.type })
      );
    } catch (err) {
      console.error(`[wizard] failed to upload ${slot} font before save`, err);
      // Kembalikan NAMA font juga, bukan hanya URL, agar template tidak meminta
      // nama font kustom itu ke Google Fonts.
      next[urlKey] = "";
      next[nameKey] = baseTypography?.[nameKey] ?? "Inter";
      notifyFail(slot);
    }
  }
  return next;
}

/**
 * Pick section variants to carry from an inspiration style:
 * - Always carry header, hero, and footer (universal across all business types).
 * - Carry all section variants when source and target belong to the same parent group.
 */
function pickCompatibleVariants(
  variants: Record<string, any> | undefined,
  sourceArchetype?: string | null,
  targetArchetype?: string | null,
): Record<string, any> | undefined {
  if (!variants || typeof variants !== "object") return undefined;
  const sameGroup =
    Boolean(sourceArchetype && targetArchetype) &&
    archetypeGroup(sourceArchetype!).key === archetypeGroup(targetArchetype!).key;
  if (sameGroup) return { ...variants };
  const core: Record<string, any> = {};
  for (const k of ["header", "hero", "footer"]) {
    if (variants[k]) core[k] = variants[k];
  }
  return Object.keys(core).length > 0 ? core : undefined;
}

const PURPOSE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase, Building2, Landmark, User, Handshake, Award, MoreHorizontal,
};

function AnimatedEllipsis() {
  const [dots, setDots] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => {
      setDots((prev) => (prev % 3) + 1);
    }, 450);
    return () => window.clearInterval(id);
  }, []);
  return <span className="inline-block w-4 text-left">{".".repeat(dots)}</span>;
}

export function SiteWizard({
  mode,
  token,
  activeTenantId,
  createTenant,
  resolveBusinessTenant,
  onNeedAuth,
  initialBusinessType,
  initialBusinessSubType,
  initialDesignToken,
}: SiteWizardProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { t, locale, isIndonesian } = useI18n();

  const chat = useWizardChat({ businessType: initialBusinessType, businessSubType: initialBusinessSubType });
  const preview = useWizardPreview();
  const device = useWizardDevice();
  const [showExamplesModal, setShowExamplesModal] = useState(false);
  const [examplesModalInitialTab, setExamplesModalInitialTab] = useState<string | undefined>(undefined);
  const [dismissedExamplePopup, setDismissedExamplePopup] = useState(false);
  const [selectedStyleInfo, setSelectedStyleInfo] = useState<{ name: string; primaryColor?: string } | null>(null);

  const baseThemeToken =
    (preview.layoutOptionIndex > 0 && (preview.layoutOptionCount ?? 0) > 1
      ? preview.previewData?.design_token
      : null) ??
    preview.previewHistory[preview.historyIndex]?.design_token ??
    preview.previewData?.design_token ??
    null;

  // Dipanggil oleh useThemeDraft (applyMood, undo, resetAll). Hanya menyinkronkan state yang
  // dibaca UI. JANGAN menulis mood ke previewHistory: entri riwayat adalah token MENTAH dan
  // menjadi dasar Undo/Reset; mood pilihan user sudah ikut lewat applied.mood.
  const handleThemeMoodChange = React.useCallback(
    (newMood: string) => {
      chat.setMood(newMood);
      chat.moodRef.current = newMood;
      preview.setStreamedDesignToken((prev: any) =>
        prev ? { ...prev, mood: newMood } : prev
      );
    },
    [chat, preview]
  );

  const themeDraft = useThemeDraft({
    previewData: preview.previewData,
    setPreviewData: preview.setPreviewData,
    baseToken: baseThemeToken,
    enabled: preview.previewState !== "loading" && !!preview.previewData,
    resetKey: `${preview.regenCount}:${preview.historyIndex}`,
    onMoodChange: handleThemeMoodChange,
  });

  const handleThemeMoodSelect = React.useCallback(
    (newMood: string) => {
      const presets = getPresets(newMood);
      // applyMood sudah memanggil onMoodChange (handleThemeMoodChange) sekali.
      themeDraft.applyMood(newMood, presets, chat.brandLogoPalette);
    },
    [themeDraft, chat.brandLogoPalette]
  );

  const wizardLang = chat.siteLanguage || (locale === "en" ? "en" : "id");
  const uiLang = locale === "en" ? "en" : "id";
  // Hanya pilihan eksplisit pengguna yang menyaring picker; entitas turunan AI tidak.
  const pickerEntity = chat.entitySource === "user" ? chat.entity : null;
  const { businessTypes: dynamicBusinessTypes, subTypes: dynamicSubTypes } = useTaxonomy(wizardLang);
  // v2 taxonomy — industries grouped by Bidang, used for sub-type chips
  const { data: taxonomyV2, loading: taxonomyV2Loading, getIndustryLabel } = useTaxonomyV2(wizardLang);
  // Mood yang diberi badge "Disarankan" untuk kategori terpilih (advisory; semua mood tetap bisa dipilih).
  // Dihitung ulang tiap render: data taxonomy v2 yang baru dimuat memicu render lewat hook di atas.
  const recommendedMoods = getRecommendedMoods(chat.industryId, chat.archetype);

  const loadingPlan = React.useMemo(
    () =>
      buildLoadingChecklist({
        archetype: chat.archetype,
        industryId: chat.industryId,
        businessType: chat.businessType,
        taxonomyV2,
        isEN: !isIndonesian,
      }),
    [chat.archetype, chat.industryId, chat.businessType, taxonomyV2, isIndonesian],
  );
  React.useEffect(() => {
    preview.setLoadingPlan(loadingPlan);
  }, [loadingPlan, preview.setLoadingPlan]);

  const [customSubTypeOpen, setCustomSubTypeOpen] = React.useState(false);

  React.useEffect(() => {
    if (chat.industryCustom) {
      setCustomSubTextInput((prev) => prev || chat.industryCustom);
      setCustomSubTypeOpen(true);
    }
  }, [chat.industryCustom]);
  const [customSubTextInput, setCustomSubTextInput] = React.useState("");

  // Mobile transition delay ref to avoid jarring instant screen cuts
  const mobileTransitionTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const pendingMobileScreenRef = React.useRef<"preview" | "loading" | null>(null);

  // Design token dari galeri landing page — disimpan di ref agar tetap dipakai
  // pada semua generasi (dan tersedia di runGenerate yang closure-bound).
  const initialDesignTokenRef = React.useRef<Record<string, any> | null>(initialDesignToken ?? null);
  const styleSourceArchetypeRef = React.useRef<string | null>(null);

  // Preload mood SVGs early so mood chips appear instantaneously with zero latency
  React.useEffect(() => {
    preloadMoodSvgs();
  }, []);

  // Seed preview dengan design token pilihan pada mount, supaya wireframe
  // langsung menampilkan warna/brand yang dipilih sebelum generasi pertama.
  React.useEffect(() => {
    if (initialDesignToken) {
      preview.setStreamedDesignToken(initialDesignToken);
      preview.streamedTokenRef.current = initialDesignToken;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [regenModalOpen, setRegenModalOpen] = useState(false);
  // Konfirmasi buang hasil edit inline sebelum generate ulang (pengganti window.confirm).
  const [discardEditsOpen, setDiscardEditsOpen] = useState(false);
  const pendingGenerateRef = React.useRef<null | (() => void)>(null);

  // Theme panel state (opened on demand via MobileActionBar button)
  const [themeSheetOpen, setThemeSheetOpen] = useState(false);

  // Inline editing state inside preview canvas (hides mobile action bar to avoid keyboard collision)
  const [isInlineEditing, setIsInlineEditing] = useState(false);

  // One-time onboarding hint for "Coba rekomendasi lain" button
  const [showRekomendasiHint, setShowRekomendasiHint] = useState(false);

  // Full page preview modal
  const [fullPagePreviewOpen, setFullPagePreviewOpen] = useState(false);

  useEffect(() => {
    if (!fullPagePreviewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFullPagePreviewOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [fullPagePreviewOpen]);

  useEffect(() => {
    if (!fullPagePreviewOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullPagePreviewOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [fullPagePreviewOpen]);

  // Ctrl/Cmd+Z: undo edit inline terakhir. Diabaikan saat user sedang mengetik
  // di input/textarea/contentEditable agar undo bawaan browser tetap bekerja.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.shiftKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      if (preview.previewState !== "result" || !preview.canUndoEdit) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return;
      }
      e.preventDefault();
      preview.undoEdit();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [preview.previewState, preview.canUndoEdit, preview.undoEdit]);

  // Inline editing state for chat bubbles (both AI responses and user inputs)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>("");
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editingMessageId && editTextareaRef.current) {
      editTextareaRef.current.focus();
      const len = editTextareaRef.current.value.length;
      editTextareaRef.current.setSelectionRange(len, len);
    }
  }, [editingMessageId]);

  const handleStartEdit = (id: string, currentText: string) => {
    setEditingMessageId(id);
    setEditingText(currentText);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingText("");
  };

  const handleSaveEdit = (id: string) => {
    if (!editingText.trim()) return;
    chat.editMessage(id, editingText.trim());
    setEditingMessageId(null);
    setEditingText("");
  };

  // One-time edu tooltip for the "Edit & Publikasikan" button.
  // (Tombol "Lengkapi Data" tidak ada di preview pasca-generate: edit data dilakukan di sidebar Editor.)
  const [showEditPublishHint, setShowEditPublishHint] = useState(false);
  const actionHintsShownRef = React.useRef(false);

  // Client-only clock to avoid hydration mismatch with new Date()
  const [clock, setClock] = useState(() => new Date());
  React.useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const isSavingRef = React.useRef(false);
  // Flag: set to true right before clearWizardSnapshot + router.push so the
  // beforeunload handler does NOT re-write the snapshot after a successful save.
  const savedAndNavigatingRef = React.useRef(false);
  // Hitung auto-retry karena kualitas rendah (per generasi pengguna).
  const qualityRetryCountRef = React.useRef(0);
  // Resume/state persistence: offer to restore an in-progress session on mount.
  // Read localStorage in an effect (not a useState initializer) so SSR and the
  // first client render agree — otherwise the resume banner causes a hydration mismatch.
  const [resumeDraft, setResumeDraft] = useState<WizardResumeSnapshot | null>(null);

  const handleResetChat = () => {
    if (preview.previewState === "loading") {
      generate.handleCancelGenerationError();
    }
    chat.resetChat();
    preview.resetPreview();
    themeDraft.hardReset();
    savedAndNavigatingRef.current = true;
    clearWizardSnapshot();
    clearCustomFontStorage();
    setResumeDraft(null);
    setSelectedStyleInfo(null);
    initialDesignTokenRef.current = null;
    styleSourceArchetypeRef.current = null;
    setThemeSheetOpen(false);
    if (device.isMobile) {
      device.setMobileScreen("chat");
    }
  };

  React.useEffect(() => {
    // Jika wizard dibuka dari contoh template (ada prefill businessType / designToken),
    // abaikan draft resume yang mungkin masih tersimpan di localStorage — state
    // prefill baru dari URL params harus menjadi starting point yang bersih.
    const hasPrefill = Boolean(initialBusinessType) || Boolean(initialDesignToken);
    if (hasPrefill) {
      clearWizardSnapshot();
      return;
    }
    const snap = loadWizardSnapshot();
    if (snap && snapshotHasProgress(snap)) {
      setResumeDraft(snap);
    } else if (snap) {
      clearWizardSnapshot();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Ref to the preview container so confetti canvas can size itself correctly
  const previewContainerRef = React.useRef<HTMLDivElement | null>(null);

  const generate = useWizardGenerate({
    onDesignToken: (token) => {
      const withBrand = chat.brandLogoPalette
        ? applyBrandPalette(token, chat.brandLogoPalette, chat.brandLogoThemeMode ?? undefined, { identityOnly: true })
        : token;
      const mergedToken = themeDraft.mergeApplied(withBrand);
      preview.setStreamedDesignToken(mergedToken);
      preview.streamedTokenRef.current = mergedToken;
      if (token.template_id) {
        preview.setStreamedTemplateId(token.template_id);
      }
    },
    onSection: (section, data, sectionSource) => {
      let sectionData = data;
      if (section === "header" && chat.brandLogoUrl) {
        sectionData = { ...data, logo_url: chat.brandLogoUrl };
      }
      preview.streamedSectionsRef.current = { ...preview.streamedSectionsRef.current, [section]: sectionData };
      preview.setStreamedSections((prev) => ({ ...prev, [section]: sectionData }));
      if (sectionSource) {
        preview.setSectionSources((prev) => ({ ...prev, [section]: String(sectionSource) }));
      }
      preview.setArrivedSections((prev) => prev.includes(section) ? prev : [...prev, section]);
      preview.advanceLoadingStepFromSection(section);
    },
    onDone: (templateId, qualityScore, generationSource, _qualityIssues, layoutAlternatives) => {
      // Quality gate (lapisan terakhir): backend sudah meng-gate per-grup dan
      // menandai konten sebagai mock fallback (kode 2/3) saat ada grup yang jatuh ke mock.
      // Kalau konten masih AI murni tapi skornya rendah, auto-retry sekali —
      // tanpa ini, hasil jelek (mis. score 44) tetap ditampilkan.
      // Gunakan refs (bukan state) untuk menjaga closure protection yang konsisten
      // dengan seluruh file ini (L243: refs dipakai untuk mencegah stale closure).
      if (
        generationSource !== 2 &&
        qualityScore < QUALITY_GATE_THRESHOLD &&
        qualityRetryCountRef.current < MAX_QUALITY_RETRIES
      ) {
        qualityRetryCountRef.current += 1;
        console.info(`[quality_gate] client auto-retry #${qualityRetryCountRef.current} score=${qualityScore}`);
        void runGenerate(
          chat.businessNameRef.current,
          chat.businessTypeRef.current,
          { mood: chat.moodRef.current, businessSubType: chat.businessSubTypeRef.current }
        );
        return;
      }
      const mood = (preview.streamedTokenRef.current as any)?.mood ?? "";
      trackAdEvent("site_generated", {
        business_type: chat.businessTypeRef.current || chat.businessType,
        business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
        mood,
        template_id: templateId,
      });
      const pool = getTemplatePool(chat.businessType, mood);
      preview.setTemplatePool(pool);
      preview.setTemplatePoolIndex(0);
      preview.setLayoutAlternatives([], null);

      const finalContent = preview.streamedSectionsRef.current;
      let rawToken = preview.streamedTokenRef.current ?? {};
      if (chat.brandLogoPalette) {
        rawToken = applyBrandPalette(rawToken, chat.brandLogoPalette, chat.brandLogoThemeMode ?? undefined, { identityOnly: true });
      }
      // Pastikan token mentah selalu punya mood asli: dipakai Undo/Reset ganti mood.
      if (!rawToken.mood && chat.moodRef.current) {
        rawToken = { ...rawToken, mood: chat.moodRef.current };
      }
      // Token yang ditampilkan dan disimpan: sudah memuat pilihan tema user.
      const finalToken = themeDraft.mergeApplied(rawToken);
      // Alternatif layout dari server (kosong bila flag mati): tombol "Coba rekomendasi lain"
      // memakainya alih-alih menukar template.
      preview.setLayoutAlternatives(layoutAlternatives ?? [], rawToken.layout);
      if (process.env.NODE_ENV !== "production") {
        console.info("[layout-reco] done", {
          serverHero: rawToken.layout?.hero_style,
          sectionVariantsHero: rawToken.layout?.section_variants?.hero,
          alternativeHeroes: (layoutAlternatives ?? []).map((a) => a.hero_style ?? "(hero sama)"),
        });
      }

      const basePreview: PreviewData & { logo_url?: string | null } = {
        content: Object.keys(finalContent).length > 0 ? finalContent : {},
        design_token: finalToken,
        template_id: templateId,
        logo_url: chat.brandLogoUrl,
      };

      const enrichedContent = buildFullContent(
        basePreview,
        chat.businessNameRef.current,
        chat.businessSubTypeRef.current || chat.businessTypeRef.current,
        chat.descriptionRef.current,
        chat.whatsappRef.current || ""
      );

      if (chat.brandLogoUrl) {
        if (enrichedContent.header) enrichedContent.header.logo_url = chat.brandLogoUrl;
        if (enrichedContent.seo) enrichedContent.seo.favicon_url = chat.brandLogoUrl;
      }

      const mergedPreview: PreviewData = {
        content: enrichedContent,
        design_token: finalToken,
        template_id: templateId,
      };

      // Riwayat menyimpan versi MENTAH supaya Reset dan resume punya dasar yang bersih.
      const historyEntry: PreviewData = { ...mergedPreview, design_token: rawToken };

      preview.setPreviewHistory((prev) => {
        const base = prev.slice(0, preview.historyIndexRef.current + 1);
        const next = [...base, historyEntry].slice(-5);
        preview.setHistoryIndex(next.length - 1);
        return next;
      });
      preview.setPreviewData(mergedPreview);
      // Hasil generate baru = titik bersih: riwayat undo edit inline & flag
      // "belum disimpan" tidak lagi relevan (konten lama sudah tertimpa).
      preview.clearEditHistory();
      preview.setHasUnsavedEdits(false);

      // streamDoneRef is still set for the fast-path pacing check in the interval.
      preview.streamDoneRef.current = true;
      preview.setStreamDone(true);
      try {
        localStorage.setItem(
          PENDING_KEY,
          JSON.stringify({
            businessName: chat.businessNameRef.current,
            businessType: chat.businessTypeRef.current,
            businessSubType: chat.businessSubTypeRef.current,
            description: chat.descriptionRef.current,
            whatsapp: chat.whatsappRef.current || "",
            service_area: chat.serviceAreaRef.current || "",
            templateId: mergedPreview.template_id,
            previewContent: mergedPreview.content,
            previewDesignToken: mergedPreview.design_token,
            logo_url: chat.brandLogoUrl || undefined,
            brandPalette: chat.brandLogoPalette || undefined,
            brandLogoThemeMode: chat.brandLogoThemeMode || undefined,
          })
        );
      } catch (storageErr) {
        console.warn("[wizard] storage quota exceeded saving PENDING_KEY on done", storageErr);
      }
      if (device.isMobileRef.current) {
        device.setPreviewDevice("mobile");
        if (mobileTransitionTimerRef.current) {
          pendingMobileScreenRef.current = "preview";
        } else {
          if (generate.didGenerateRef.current) {
            device.setMobileScreen("preview");
          }
        }
        return;
      }
      if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
        device.setPreviewDevice("mobile");
      }
      device.setMobilePreviewOpen(true);
    },
    onError: (message) => {
      if (mobileTransitionTimerRef.current) {
        clearTimeout(mobileTransitionTimerRef.current);
        mobileTransitionTimerRef.current = null;
      }
      pendingMobileScreenRef.current = null;
      const lower = (message || "").toLowerCase();
      if (lower.includes("too many") || lower.includes("429") || lower.includes("rate limit")) {
        generate.setTooManyRequests(true);
      } else {
        generate.setGenerationError(message || "Terjadi kesalahan saat membuat preview.");
      }
      preview.setPreviewState("wireframe");
      device.setMobileScreen("chat");
    },
  });

  // Cleanup on unmount — use cancelStream (stable via useCallback) not the
  // whole `generate` object which changes every render and would cancel the
  // stream mid-flight on every re-render.
  const cancelStreamRef = React.useRef(generate.cancelStream);
  cancelStreamRef.current = generate.cancelStream;
  React.useEffect(() => {
    return () => {
      cancelStreamRef.current();
      if (mobileTransitionTimerRef.current) {
        clearTimeout(mobileTransitionTimerRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll STT live transcript to the right/latest spoken words
  const transcriptScrollRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollLeft = transcriptScrollRef.current.scrollWidth;
    }
  }, [chat.interimTranscript]);

  // Reset success modal whenever a new generation begins
  React.useEffect(() => {
    if (preview.previewState === "loading") {
      setSuccessModalOpen(false);
    }
  }, [preview.previewState]);

  // Show success notification & modal only after blur has fully cleared and scroll is done
  React.useEffect(() => {
    if (preview.resultClear && preview.previewState === "result") {
      chat.setMessages((prev) => {
        const hasDoneMsg = prev.some((m) => m.id.startsWith("ai-done-"));
        if (hasDoneMsg) return prev;
        return [
          ...prev,
          {
            id: `ai-done-${Date.now()}`,
            sender: "ai",
            text: t(
              "dashboard.wizard.websiteReady",
              "Selamat! Website Anda siap. Gunakan tombol Edit untuk kustomisasi konten, lalu klik Publish untuk mempublikasikan website Anda."
            ),
          },
        ];
      });

      // Small extra delay so the user has a moment to see the preview before the modal pops
      const timeoutId = setTimeout(() => setSuccessModalOpen(true), 400);
      return () => clearTimeout(timeoutId);
    }
  }, [preview.resultClear, preview.previewState]);

  // Sync wireframe & result-preview description saat bahasa berubah.
  // Kasus wireframe: ditangani di handleSelectLanguage (use-wizard-chat).
  // Kasus result: konten sudah ter-generate → update hero.subheadline via template lokal (0 token AI).
  React.useEffect(() => {
    if (!chat.siteLanguage) return;
    if (preview.previewState !== "result") return;
    const currentSubheadline = (preview.previewData?.content?.hero as Record<string, any> | undefined)?.subheadline as string | undefined;
    // Hanya refresh jika subheadline tampak auto-generated (English atau Bahasa Indonesia template),
    // bukan teks hasil edit manual user yang panjang/spesifik.
    const isAutoSub =
      !currentSubheadline ||
      /^(Providing|Serving|Offering|Capturing|Cinematic|Creative|Modern|Strategic|Fast|Professional|Showcasing|Freshly)/i.test(currentSubheadline) ||
      /^(Menyajikan|Melayani|Penginapan|Penyedia|Layanan|Potong|Pusat|Membuat|Jasa|Produksi|Solusi|Memproduksi|Menyediakan)/i.test(currentSubheadline);
    if (!isAutoSub) return;
    const refreshed = generateDescriptionFromBusinessName(
      chat.businessName,
      { subType: chat.businessSubType, type: chat.businessType },
      chat.siteLanguage
    );
    if (refreshed) {
      preview.updateField("hero", "subheadline", refreshed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.siteLanguage]);

  const writtenCharCount = useMemo(() => {
    return JSON.stringify(preview.streamedSections).length;
  }, [preview.streamedSections]);

  const sectionSnippet = useMemo(() => {
    const s = preview.streamedSections;
    const hero = s.hero as Record<string, any> | undefined;
    if (hero?.headline) return hero.headline as string;
    if (hero?.subheadline) return hero.subheadline as string;
    const about = s.about as Record<string, any> | undefined;
    if (about?.title) return about.title as string;
    const cta = s.cta as Record<string, any> | undefined;
    if (cta?.headline) return cta.headline as string;
    return "";
  }, [preview.streamedSections]);

  // Smart back: selalu navigasi ke target eksplisit, JANGAN router.back().
  // router.back() melempar user ke entri history sebelumnya yang sering berupa
  // halaman stale/redirect (mis. /login via window.location.replace) → blank page.
  // `mode` membedakan jalur dashboard (/dashboard/sites/new) vs public (/create).
  const handleBack = () => {
    if (mode === "dashboard") {
      router.push("/dashboard/sites");
      return;
    }
    // mode public (/create) — kembali ke landing page.
    router.push("/");
  };

  const handleLogoApplied = (
    url: string,
    paletteMap: Record<string, string>,
    themeMode: "light" | "dark"
  ) => {
    chat.setBrandLogo(url, paletteMap, themeMode);
    preview.setPreviewData((prev) =>
      prev
        ? {
          ...prev,
          content: {
            ...prev.content,
            header: { ...(prev.content?.header ?? {}), logo_url: url },
            seo: { ...(prev.content?.seo ?? {}), favicon_url: url },
          },
        }
        : prev
    );
  };

  const handleBrandColorApplied = (
    paletteMap: Record<string, string>,
    themeMode: "light" | "dark"
  ) => {
    chat.setBrandLogo(chat.brandLogoUrl || "", paletteMap, themeMode);
    preview.setStreamedDesignToken((prev: any) => ({
      ...(prev || {}),
      palette: { ...(prev?.palette || {}), ...paletteMap },
      theme_mode: themeMode,
    }));
  };

  const handleCancelGenerationError = () => {
    generate.handleCancelGenerationError();
    preview.setPreviewState("wireframe");
    device.setMobileScreen("chat");
  };

  const handleRetryGeneration = () => {
    device.setMobileScreen("loading");
    generate.handleRetryGeneration(handleGenerate);
  };

  // runGenerate menjalankan stream tanpa mereset qualityRetryCountRef — dipakai
  // oleh auto-retry kualitas. Setiap parameter default sekarang membaca dari ref
  // (chat.xxxRef.current) sebagai pengaman closure protection yang konsisten seluruh
  // file ini (L243), bukan dari state plain agar tidak terjebak nilai lama saat
  // onDone auto-retry menjalankan fungsi dengan argumen ref.
  const runGenerate = async (
    bName = chat.businessNameRef.current,
    bType = chat.businessTypeRef.current,
    overrides: {
      businessSubType?: string;
      whatsapp?: string;
      email?: string;
      serviceArea?: string;
      description?: string;
      mood?: string;
      language?: string;
      logoUrl?: string;
      brandPalette?: Record<string, string>;
      brandLogoThemeMode?: "light" | "dark";
    } = {}
  ) => {
    const nextBusinessSubType = overrides.businessSubType ?? chat.businessSubTypeRef.current;
    // Guard taksonomi: hanya pasangan {type, subType} kanonis yang boleh
    // mencapai payload generate — pair stale/tidak-valid jatuh ke type-only.
    const safePair = sanitizeClassificationPair(bType, nextBusinessSubType);
    const ent = chat.entityRef.current || chat.entity;
    let safeBusinessType = safePair.businessType;
    if (!safeBusinessType) {
      safeBusinessType = ent === "individual" ? "Portofolio" : "Layanan & Reservasi";
    }
    const safeBusinessSubType = safePair.businessSubType;
    const nextWhatsapp = overrides.whatsapp ?? chat.whatsappRef.current;
    const nextEmail = overrides.email ?? chat.emailRef.current;
    const nextServiceArea = overrides.serviceArea ?? chat.serviceAreaRef.current;
    const nextDescription = overrides.description ?? chat.descriptionRef.current;
    const nextMood = overrides.mood ?? chat.moodRef.current;
    const nextLanguage = overrides.language ?? chat.siteLanguageRef.current ?? chat.siteLanguage ?? "id";
    const nextLogoUrl = overrides.logoUrl ?? chat.brandLogoUrl ?? undefined;
    const nextBrandPalette = overrides.brandPalette ?? chat.brandLogoPalette ?? undefined;

    preview.setStreamedSections({});
    preview.setSectionSources({});
    // Pertahankan palet brand di wireframe selama generate bila user memilih logo brand
    if (!nextBrandPalette) {
      preview.setStreamedDesignToken(null);
      preview.streamedTokenRef.current = null;
    }
    preview.setArrivedSections([]);
    preview.setStreamedTemplateId("");
    preview.streamedSectionsRef.current = {};
    preview.streamDoneRef.current = false;
    preview.setPreviewState("loading");
    preview.setLoadingStep(0);
    generate.didGenerateRef.current = true;

    if (device.isMobileRef.current) {
      if (mobileTransitionTimerRef.current) {
        clearTimeout(mobileTransitionTimerRef.current);
      }
      pendingMobileScreenRef.current = "loading";
      mobileTransitionTimerRef.current = setTimeout(() => {
        const target = pendingMobileScreenRef.current || "loading";
        device.setMobileScreen(target);
        pendingMobileScreenRef.current = null;
        mobileTransitionTimerRef.current = null;
      }, 1800);
    } else {
      device.setMobileScreen("loading");
    }

    chat.syncChatRefs({
      businessName: bName,
      businessType: safeBusinessType,
      businessSubType: safeBusinessSubType,
      whatsapp: nextWhatsapp,
      email: nextEmail,
      serviceArea: nextServiceArea,
      mood: nextMood,
    });
    if (nextDescription) chat.descriptionRef.current = nextDescription;

    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({
        businessName: bName, businessType: safeBusinessType, businessSubType: safeBusinessSubType,
        description: nextDescription || "",
        whatsapp: nextWhatsapp || "", email: nextEmail || "", service_area: nextServiceArea || "", mood: nextMood || "",
        language: nextLanguage,
        ...(nextLogoUrl ? { logo_url: nextLogoUrl } : {}),
        ...(nextBrandPalette ? { brandPalette: nextBrandPalette, brandLogoThemeMode: overrides.brandLogoThemeMode ?? chat.brandLogoThemeMode } : {}),
      }));
    } catch (storageErr) {
      console.warn("[wizard] storage quota exceeded saving pending draft", storageErr);
    }

    // Biarkan backend AI men-generate token desain lengkap (tipografi, radius, layout, mood).
    // Palet warna brand akan digabungkan di klien lewat onDesignToken dan final merge.
    const targetArchForStyle =
      chat.archetypeRef.current || (!safePair.businessType ? fallbackArchetypeForEntity(ent) : undefined);
    const rawInitialToken = initialDesignTokenRef.current;
    const initialToken = rawInitialToken
      ? (() => {
        const filteredVariants = pickCompatibleVariants(
          rawInitialToken.layout?.section_variants,
          styleSourceArchetypeRef.current,
          targetArchForStyle,
        );
        if (!rawInitialToken.layout) return rawInitialToken;
        return {
          ...rawInitialToken,
          layout: {
            ...rawInitialToken.layout,
            ...(filteredVariants ? { section_variants: filteredVariants } : {}),
          },
        };
      })()
      : undefined;

    await generate.startStream({
      business_name: bName, business_type: safeBusinessType, business_sub_type: safeBusinessSubType || undefined,
      whatsapp: nextWhatsapp || "", email: nextEmail || undefined, service_area: nextServiceArea || "",
      description: nextDescription || undefined, mood: nextMood || undefined,
      language: nextLanguage,
      design_token: initialToken,
      logo_url: nextLogoUrl || undefined,
      story: nextDescription || undefined,
      tagline: chat.taglineRef.current?.trim() || undefined,
      proof: chat.proofRef.current?.trim() || undefined,
      // v2 fields: prefer direct chat state (archetype/industryId from classify v2),
      // fall back to derivation from v1 type/subType for old FE compatibility.
      ...(() => {
        const arch = chat.archetypeRef.current ||
          (!safePair.businessType ? fallbackArchetypeForEntity(ent) : undefined);
        const iid = chat.industryIdRef.current;
        const custom = chat.industryCustom || (!iid && safeBusinessSubType ? safeBusinessSubType : undefined);
        const base = (arch || iid)
          ? {
            archetype: arch || undefined,
            industry_id: iid || undefined,
            industry_custom: custom,
            industry_custom_ai: !iid && custom ? chat.aiIndustryCustom || undefined : undefined,
          }
          : enrichGeneratePayloadV2({ business_type: safeBusinessType, business_sub_type: safeBusinessSubType });
        const explicitEntity = chat.entitySourceRef.current === "user" ? ent : undefined;
        return { ...base, entity: explicitEntity || undefined };
      })(),
      // Portfolio goal & owner facts are wizard-only and individual-only.
      ...(isIndividualWizard({
        entity: ent,
        archetype: chat.archetypeRef.current,
        businessType: safeBusinessType,
      })
        ? portfolioPayload(chat.portfolioDetails, chat.portfolioGoalRef.current || "hire")
        : {
          // Non-individual: pass enriched business context data
          ...(Array.isArray(chat.sellingPointsRef.current) && chat.sellingPointsRef.current.length > 0
            ? { selling_points: chat.sellingPointsRef.current }
            : {}),
        }),
    });
  };

  const handleGenerate = async (
    bName = chat.businessName,
    bType = chat.businessType,
    overrides: { businessSubType?: string; whatsapp?: string; serviceArea?: string; description?: string; mood?: string; language?: string; logoUrl?: string; brandPalette?: Record<string, string> } = {}
  ) => {
    // Edit inline (teks/gambar) akan tertimpa hasil generate baru.
    if (preview.previewState === "result" && preview.hasUnsavedEdits) {
      pendingGenerateRef.current = () => {
        qualityRetryCountRef.current = 0;
        void runGenerate(bName, bType, overrides);
      };
      setDiscardEditsOpen(true);
      return;
    }
    qualityRetryCountRef.current = 0;
    await runGenerate(bName, bType, overrides);
  };

  // Wire up chat handlers with handleGenerate
  const onChatGenerate = (name: string, type: string, overrides: any) => {
    void handleGenerate(name, type, overrides);
  };

  const handleSendText = (e: React.FormEvent) => chat.handleSendText(e, onChatGenerate);
  const handleSelectSubType = (subType: string) => {
    chat.handleSelectSubType(subType, (name, type, overrides) => {
      preview.setRegenCount(0);
      preview.setHasUnsavedEdits(false);
      generate.didGenerateRef.current = true;
    });
  };

  const handleSelectCustomIndustry = (text: string) => {
    const clean = text.replace(/<[^>]*>?/gm, "").trim().slice(0, 80); // sama dengan batas server
    if (!clean) return;
    const fallbackArch = fallbackArchetypeForEntity(chat.entity);
    const fallbackType = fallbackTypeForEntity(chat.entity);
    chat.setIndustryId("");
    chat.industryIdRef.current = "";
    chat.setIndustryCustom(clean);
    chat.setBusinessSubType(clean);   // label tampil di bubble dan jalur v1 yang tersisa
    if (!chat.businessType) {
      chat.setBusinessType(fallbackType);
      chat.businessTypeRef.current = fallbackType;
    }
    if (!chat.archetypeRef.current) {
      chat.setArchetype(fallbackArch);
      chat.archetypeRef.current = fallbackArch;
      chat.setEntityState((prev) => nextEntityFromArchetype(prev, fallbackArch));
    }
    // Jika deskripsi belum diisi manual oleh pengguna, bangkitkan deskripsi awal dari custom industry
    if (chat.descriptionSource !== "user" || !chat.descriptionRef?.current) {
      const autoDesc = generateDescriptionFromBusinessName(
        chat.businessName || "",
        { subType: clean },
        wizardLang
      );
      if (autoDesc) {
        if (chat.descriptionRef) chat.descriptionRef.current = autoDesc;
        chat.setDescription(autoDesc);
        if (chat.setDescriptionSource) chat.setDescriptionSource("ai");
      }
    }
    // lanjut ke card konfirmasi interaktif seperti handleSelectSubType
    chat.setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), sender: "user", text: clean },
    ]);
    chat.showInferenceConfirmCard();
  };

  const recommendedPortfolioGoal = useMemo(
    () =>
      recommendPortfolioGoal(
        chat.description || "",
        (chat.siteLanguageRef.current || chat.siteLanguage || locale) === "en" ? "en" : "id"
      ),
    [chat.description, chat.siteLanguage, locale]
  );

  const portfolioGoalLabels = {
    hire: t("dashboard.wizard.portfolioGoalHire", "Cari pekerjaan"),
    clients: t("dashboard.wizard.portfolioGoalClients", "Cari klien / proyek"),
    both: t("dashboard.wizard.portfolioGoalBoth", "Keduanya"),
  };

  const handleSelectMood = (mood: string) => {
    if (initialDesignTokenRef.current?.mood && initialDesignTokenRef.current.mood !== mood) {
      initialDesignTokenRef.current = null;
      styleSourceArchetypeRef.current = null;
      setSelectedStyleInfo(null);
    }
    chat.handleSelectMood(mood, () => {
      // onGenerate is deferred — called via handleStartGeneration after brand-logo step
    });
  };

  const handleStartGeneration = () => {
    trackAdEvent("wizard_start", {
      business_type: chat.businessTypeRef.current || chat.businessType,
      business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
      mood: chat.moodRef.current || chat.mood,
    });
    preview.setRegenCount(0);
    preview.setHasUnsavedEdits(false);
    generate.didGenerateRef.current = true;
    chat.handleStartGeneration((name, type, overrides) => {
      void handleGenerate(name, type, overrides);
    });
  };

  const handleConfirmInference = (confirmed: boolean) => {
    chat.handleConfirmInference(confirmed, (name, type, overrides) => {
      preview.setRegenCount(0);
      preview.setHasUnsavedEdits(false);
      generate.didGenerateRef.current = true;
    });
  };

  const handleGoToEditor = async () => {
    if (isSavingRef.current) return; // prevent double-click / race condition
    isSavingRef.current = true;
    trackAdEvent("save_clicked", {
      business_type: chat.businessTypeRef.current || chat.businessType,
      business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
      mood: chat.moodRef.current || chat.mood,
    });

    // Simpan token yang sama persis dengan yang dirender preview.
    const renderedToken: Record<string, any> | null | undefined =
      (preview.previewState === "result" ? themeDraft.previewToken : null) ??
      preview.previewData?.design_token;

    if (!token) {
      isSavingRef.current = false;
      let contentToSave = preview.previewData?.content || preview.streamedSections;
      // Simpan gambar hasil edit (blob) ke IndexedDB supaya tidak hilang saat
      // redirect login. Kalau IndexedDB tidak tersedia, blob di-strip dan teks
      // tetap tersimpan.
      try {
        contentToSave = (await persistDraftMedia(contentToSave)).content;
      } catch {
        contentToSave = sanitizeContentMedia(contentToSave);
      }
      const tokenToSave = renderedToken || preview.streamedDesignToken;
      const templateIdToSave = preview.previewData?.template_id || preview.streamedTemplateId || (preview.streamedDesignToken as any)?.template_id || selectTemplate(chat.businessSubType || chat.businessType);

      try {
        localStorage.setItem(PENDING_KEY, JSON.stringify({
          businessName: chat.businessName,
          businessType: chat.businessType,
          businessSubType: chat.businessSubType,
          description: chat.description,
          whatsapp: chat.whatsapp || "",
          service_area: chat.serviceArea || "",
          mood: chat.mood || "",
          language: chat.siteLanguageRef.current ?? chat.siteLanguage ?? "id",
          templateId: templateIdToSave,
          previewContent: contentToSave,
          previewDesignToken: tokenToSave,
          logo_url: chat.brandLogoUrl || undefined,
          brandPalette: chat.brandLogoPalette || undefined,
          brandLogoThemeMode: chat.brandLogoThemeMode || undefined,
          savedAt: Date.now(),
        }));
        localStorage.setItem("webjoz_login_redirect", "/create?action=save");
      } catch { /* storage quota */ }

      if (onNeedAuth) {
        onNeedAuth();
      } else {
        router.push(`/login?redirect=${encodeURIComponent("/create?action=save")}`);
      }
      return;
    }

    try {
      let tenantId: number | string | null = activeTenantId;
      if (mode === "public" && resolveBusinessTenant) {
        tenantId = await resolveBusinessTenant(chat.businessName);
      } else if (!tenantId && mode === "public" && createTenant) {
        const slug = generateSlug(chat.businessName);
        const created = await createTenant(chat.businessName, slug);
        if (created?.id) tenantId = created.id;
        else throw new Error("Gagal membuat workspace.");
      }
      if (!tenantId) throw new Error("Workspace tidak ditemukan.");

      const subdomain = generateSubdomain(chat.businessName);

      const createRes = await request<any>(
        "/sites",
        {
          method: "POST",
          headers: { "X-Tenant-ID": tenantId.toString() },
          body: JSON.stringify({
            name: chat.businessName,
            template_id: preview.previewData?.template_id || selectTemplate(chat.businessSubType || chat.businessType),
            subdomain,
            language: chat.siteLanguageRef.current ?? chat.siteLanguage ?? "id",
            // v2 taxonomy — dipakai editor untuk menandai varian yang cocok.
            // Tanpa ini /sites/:id mengembalikan archetype kosong dan endpoint
            // variant-eligibility tidak pernah dipanggil.
            business_archetype: chat.archetypeRef.current || chat.archetype || undefined,
            business_industry_id: chat.industryIdRef.current || chat.industryId || undefined,
            business_industry_custom: chat.industryCustom || undefined,
          }),
        },
        token
      );
      if (createRes.status !== "success") throw new Error(createRes.message);
      const siteId = createRes.data.id;

      if (preview.previewData) {
        let logoForSave = chat.brandLogoUrl;
        if (logoForSave?.startsWith("data:")) {
          try {
            const blob = dataUrlToBlob(logoForSave);
            const ext = blob.type === "image/svg+xml" ? "svg"
              : blob.type === "image/webp" ? "webp"
                : blob.type === "image/jpeg" ? "jpg"
                  : "png";
            logoForSave = await uploadImageFile(
              new File([blob], `brand-logo.${ext}`, { type: blob.type || "image/png" }),
              { maxWidth: 512, maxHeight: 512 }
            );
          } catch (uploadErr) {
            console.error("[wizard] failed to upload logo to storage before save", uploadErr);
            logoForSave = null;
            pushToast(
              t(
                "dashboard.wizard.theme.logoUploadFailed",
                "Logo gagal diunggah ke penyimpanan dan dilewati."
              ),
              "info"
            );
          }
        }

        const baseTypo = preview.previewHistory[preview.historyIndex]?.design_token?.typography;
        const typography = await persistCustomFonts(
          renderedToken?.typography,
          baseTypo,
          (slot) => pushToast(
            t("dashboard.wizard.theme.fontUploadFailed",
              "Font {slot} gagal diunggah dan dikembalikan ke font bawaan.",
              { slot: slot === "heading" ? t("dashboard.wizard.theme.slotHeading", "judul") : t("dashboard.wizard.theme.slotBody", "isi") }),
            "info"
          )
        );
        const finalDesignToken = typography
          ? { ...renderedToken, typography }
          : renderedToken;

        // Materialize blob URL preview lokal → Cloudinary secure_url (sekali).
        // Fallback ke streamedSections (gambar AI asli) kalau upload gagal.
        const matResult = await materializeContentMedia(preview.previewData.content, preview.streamedSections);
        if (matResult.failed > 0) {
          console.warn(
            "[wizard] Beberapa gambar gagal di-upload, fallback ke gambar AI:",
            matResult.failed,
            matResult.failedPaths ?? []
          );
          pushToast(
            t("dashboard.wizard.imageUploadFailed",
              "{n} foto gagal diunggah dan diganti foto bawaan. Kamu bisa menggantinya lagi di editor.",
              { n: String(matResult.failed) }) +
            (matResult.failedPaths?.length ? ` — ${matResult.failedPaths.join(", ")}` : ""),
            "info"
          );
        }
        const contentForSave = matResult.content;

        const enrichedContent = buildFullContent(
          { content: contentForSave, design_token: finalDesignToken, logo_url: logoForSave },
          chat.businessName, chat.businessSubType || chat.businessType, chat.description, chat.whatsapp
        );
        if (logoForSave && !logoForSave.startsWith("data:")) {
          if (enrichedContent.header) enrichedContent.header.logo_url = logoForSave;
          if (enrichedContent.seo) enrichedContent.seo.favicon_url = logoForSave;
        }
        await request(
          `/sites/${siteId}/content`,
          {
            method: "PUT",
            headers: { "X-Tenant-ID": tenantId.toString() },
            body: JSON.stringify({
              content: enrichedContent,
              design_token: finalDesignToken,
            }),
          },
          token
        );
      }

      localStorage.removeItem(PENDING_KEY);
      savedAndNavigatingRef.current = true;
      clearWizardSnapshot();
      clearCustomFontStorage();
      // Simpan sukses = tidak ada lagi edit yang belum tersimpan.
      preview.clearEditHistory();
      preview.setHasUnsavedEdits(false);
      // Semua blob preview sudah diunggah/di-materialize & snapshot dibersihkan:
      // aman melepas seluruh object URL agar memori tidak menumpuk.
      releaseAllMediaBlobs();
      trackAdEvent("site_saved", {
        business_type: chat.businessTypeRef.current || chat.businessType,
        business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
        mood: chat.moodRef.current || chat.mood,
      });
      router.push(`/dashboard/sites/${encodeSiteId(siteId)}`);
    } catch (err: any) {
      if (err.statusCode === 403 && err.code === "ERR_SITE_LIMIT") {
        // Save pending upgrade draft snapshot to localStorage so it's 100% recoverable
        savePendingUpgradeDraft({
          businessName: chat.businessName,
          businessType: chat.businessType,
          businessSubType: chat.businessSubType,
          description: chat.description,
          whatsapp: chat.whatsapp,
          serviceArea: chat.serviceArea,
          mood: chat.mood,
          templateId: preview.previewData?.template_id || "TEMPLATE_DYNAMIC",
          previewContent: preview.previewData?.content,
          previewDesignToken: renderedToken,
          savedAt: Date.now(),
        });
        isSavingRef.current = false;
        setShowUpgradeModal(true);
        return;
      }
      isSavingRef.current = false; // allow retry on generic error
      pushToast(err.message || "Terjadi kesalahan. Silakan coba lagi.", "error");
    }
  };


  const handleDetailsSheetSave = (whatsapp: string, serviceArea: string, extra?: { sellingPoints?: string[]; tagline?: string; proof?: string; email?: string }) => {
    chat.setWhatsapp(whatsapp);
    if (extra?.email !== undefined) chat.setEmail(extra.email);
    chat.setServiceArea(serviceArea);
    if (extra?.tagline !== undefined) chat.setTagline(extra.tagline);
    if (extra?.proof !== undefined) chat.setProof(extra.proof);
    if (extra?.sellingPoints !== undefined) chat.setSellingPoints(extra.sellingPoints);
    setSheetOpen(false);

    if (preview.previewData) {
      preview.setPreviewData((prev) => {
        if (!prev) return prev;
        const nextContent = { ...(prev.content || {}) };
        const nextContact = { ...(nextContent.contact || {}) };
        if (whatsapp) nextContact.phone = whatsapp;
        if (extra?.email) nextContact.email = extra.email;
        if (serviceArea) nextContact.address = serviceArea;
        nextContent.contact = nextContact;
        return { ...prev, content: nextContent };
      });
      preview.setHasUnsavedEdits(true);
    }
  };

  // ── Resume/state persistence ─────────────────────────────────────────────
  const resumeSnapshotProgress =
    chat.messages.length > 1 ||
    Boolean(chat.businessName) ||
    Boolean(preview.previewData);

  const buildCurrentSnapshot = React.useCallback((): WizardResumeSnapshot | null => {
    if (!resumeSnapshotProgress) return null;
    const baseToken =
      preview.previewHistory[preview.historyIndex]?.design_token ??
      baseThemeToken ??
      preview.previewData?.design_token;

    return {
      version: 1,
      savedAt: Date.now(),
      businessName: chat.businessName,
      chat: {
        chatStage: chat.chatStage,
        messages: chat.messages.filter((m) => m.id !== "typing"),
        businessName: chat.businessName,
        businessType: chat.businessType,
        businessSubType: chat.businessSubType,
        description: chat.description,
        whatsapp: chat.whatsapp,
        email: chat.email,
        serviceArea: chat.serviceArea,
        mood: chat.mood,
        siteLanguage: chat.siteLanguageRef.current ?? chat.siteLanguage ?? null,
        awaitingNameConfirm: chat.awaitingNameConfirm,
        inferenceResult: chat.inferenceResult,
        typeWasInferred: chat.typeWasInferred,
        // v2
        archetype: chat.archetype || undefined,
        industryId: chat.industryId || undefined,
        industryCustom: chat.industryCustom || undefined,
        entity: chat.entity || undefined,
        entitySource: chat.entitySource || undefined,
        manualPicker: chat.manualPicker,
        selectedBidang: chat.selectedBidang,
        suggestedIndustryId: chat.suggestedIndustryId || undefined,
        // Brand logo & palette
        brandLogoUrl: chat.brandLogoUrl || undefined,
        brandLogoPalette: chat.brandLogoPalette || undefined,
        brandLogoThemeMode: chat.brandLogoThemeMode || undefined,
        sitePurpose: chat.sitePurpose || undefined,
        archetypeHint: chat.archetypeHint || undefined,
        portfolioGoal: chat.portfolioGoal || "hire",
        portfolioDetails: chat.portfolioDetails,
        portfolioDetailsConfirmed: chat.portfolioDetailsConfirmed,
        sellingPoints: chat.sellingPoints.length ? chat.sellingPoints : undefined,
        tagline: chat.tagline || undefined,
        proof: chat.proof || undefined,
      },
      preview: preview.previewData
        ? {
          ...toResumePreview(preview.previewData, baseToken),
          ...(preview.layoutAlternatives.length
            ? {
              layoutAlternatives: preview.layoutAlternatives,
              layoutBase: preview.getLayoutBase() ?? undefined,
              layoutOptionIndex: preview.layoutOptionIndex,
              baseHeroImage: preview.getBaseHeroImage() ?? undefined,
            }
            : {}),
        }
        : undefined,
      theme: !isEmptyOverrides(themeDraft.applied)
        ? { applied: stripHeavyOverrides(themeDraft.applied) }
        : undefined,
    };
  }, [
    resumeSnapshotProgress,
    chat.businessName,
    chat.chatStage,
    chat.messages,
    chat.businessType,
    chat.businessSubType,
    chat.description,
    chat.whatsapp,
    chat.email,
    chat.serviceArea,
    chat.mood,
    chat.siteLanguage,
    chat.awaitingNameConfirm,
    chat.inferenceResult,
    chat.typeWasInferred,
    chat.archetype,
    chat.industryId,
    chat.industryCustom,
    chat.entity,
    chat.manualPicker,
    chat.selectedBidang,
    chat.suggestedIndustryId,
    chat.brandLogoUrl,
    chat.brandLogoPalette,
    chat.brandLogoThemeMode,
    chat.sitePurpose,
    chat.archetypeHint,
    chat.portfolioGoal,
    chat.portfolioDetails,
    chat.portfolioDetailsConfirmed,
    chat.sellingPoints,
    chat.tagline,
    chat.proof,
    preview.previewData,
    preview.previewHistory,
    preview.historyIndex,
    preview.layoutAlternatives,
    preview.layoutOptionIndex,
    baseThemeToken,
    themeDraft.applied,
  ]);

  // Debounced autosave for general chat typing / step progression
  React.useEffect(() => {
    if (!resumeSnapshotProgress) return;
    const timeoutId = setTimeout(() => {
      const snapshot = buildCurrentSnapshot();
      if (snapshot) saveWizardSnapshot(snapshot);
    }, 600);
    return () => clearTimeout(timeoutId);
  }, [resumeSnapshotProgress, buildCurrentSnapshot]);

  // Immediate snapshot save on theme override change so selected palette/font
  // is instantly persisted and never lost if user refreshes right away
  const prevAppliedRef = React.useRef(themeDraft.applied);
  React.useEffect(() => {
    if (prevAppliedRef.current !== themeDraft.applied) {
      prevAppliedRef.current = themeDraft.applied;
      syncCustomFontStorage(themeDraft.applied.typography);
      const snapshot = buildCurrentSnapshot();
      if (snapshot) {
        saveWizardSnapshot(snapshot);
        // Also keep PENDING_KEY in sync with the applied design token
        try {
          const raw = localStorage.getItem(PENDING_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            const appliedToken = snapshot.preview?.designToken;
            if (appliedToken) {
              parsed.previewDesignToken = appliedToken;
              localStorage.setItem(PENDING_KEY, JSON.stringify(parsed));
            }
          }
        } catch { }
      }
    }
  }, [themeDraft.applied, buildCurrentSnapshot]);

  // Flush snapshot on beforeunload to prevent lost state on tab close or page reload
  React.useEffect(() => {
    const handleBeforeUnload = () => {
      // Do NOT re-save if we just successfully saved and are navigating away —
      // that would put the snapshot back and cause the resume banner to reappear.
      if (savedAndNavigatingRef.current) return;
      const snapshot = buildCurrentSnapshot();
      if (snapshot) saveWizardSnapshot(snapshot);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [buildCurrentSnapshot]);

  const isResumedRef = useRef(false);
  const handleResume = () => {
    if (!resumeDraft) return;
    isResumedRef.current = true;
    // Sembunyikan banner segera supaya tidak terklik dua kali.
    setResumeDraft(null);
    chat.hydrate(resumeDraft.chat);
    // Fallback: snapshot lama / parsial (mis. resume test) mungkin tidak membawa
    // businessName; turunkan dari konten preview agar pratinjau tidak kosong.
    const resumedName = resolveBusinessName(
      resumeDraft.chat?.businessName,
      resumeDraft.preview?.content
    );
    if (resumedName && !resumeDraft.chat?.businessName) {
      chat.setBusinessName(resumedName);
      chat.businessNameRef.current = resumedName;
    }
    const restoredApplied = restoreCustomFontUrls(
      { ...(resumeDraft.theme?.applied ?? {}) },
      loadCustomFontStorage()
    );
    themeDraft.rehydrate(restoredApplied);
    if (resumeDraft.preview) {
      // Muat chunk template (fire-and-forget): mempercepat tampilan, tapi tidak memblokir
      // pemulihan preview agar useThemeDraft/__themeDraft tersedia secepat mungkin.
      void preloadTemplate(resumeDraft.preview.templateId);
      const baseToken =
        resumeDraft.preview.baseDesignToken ??
        resumeDraft.preview.designToken ??
        {};
      // Opsi "Coba rekomendasi lain" yang aktif saat snapshot disimpan (hanya TEMPLATE_DYNAMIC).
      const savedAlts = resumeDraft.preview.layoutAlternatives ?? [];
      const savedOptionIdx = resumeDraft.preview.layoutOptionIndex;
      const restoredLayoutIdx =
        resumeDraft.preview.templateId === "TEMPLATE_DYNAMIC" &&
          typeof savedOptionIdx === "number" &&
          Number.isInteger(savedOptionIdx) &&
          savedOptionIdx > 0 &&
          savedOptionIdx <= savedAlts.length
          ? savedOptionIdx
          : 0;

      let appliedToken = !isEmptyOverrides(restoredApplied)
        ? ensureReadableText(mergeThemeOverrides(baseToken, restoredApplied))
        : (resumeDraft.preview.designToken ?? baseToken);
      // baseToken = token ASLI (opsi Utama). Bila user sedang di opsi lain dan punya override tema,
      // merge di atas baseToken membuang layout opsi itu; kembalikan layout yang tersimpan.
      if (restoredLayoutIdx > 0 && resumeDraft.preview.designToken?.layout) {
        appliedToken = { ...appliedToken, layout: resumeDraft.preview.designToken.layout };
      }

      const basePreview: PreviewData = {
        content: resumeDraft.preview.content,
        design_token: baseToken,
        template_id: resumeDraft.preview.templateId,
      };
      const activePreview: PreviewData = {
        content: resumeDraft.preview.content,
        design_token: appliedToken,
        template_id: resumeDraft.preview.templateId,
      };

      preview.setPreviewData(activePreview);
      preview.setPreviewHistory([basePreview]);
      preview.setHistoryIndex(0);
      preview.setStreamedSections(resumeDraft.preview.content);
      preview.streamedSectionsRef.current = resumeDraft.preview.content;
      preview.setStreamedDesignToken(appliedToken);
      preview.streamedTokenRef.current = appliedToken;
      preview.setStreamedTemplateId(resumeDraft.preview.templateId ?? "");
      preview.setPreviewState("result");
      preview.streamDoneRef.current = true;
      preview.setStreamDone(true);
      const mood = resumeDraft.chat.mood;
      const restoredPair = sanitizeClassificationPair(
        resumeDraft.chat.businessType,
        resumeDraft.chat.businessSubType
      );
      const pool = getTemplatePool(restoredPair.businessType || restoredPair.businessSubType, mood);
      preview.setTemplatePool(pool);
      // Pool template: indeks aktif = posisi template tersimpan di pool, basis = token asli.
      // (Jangan di-reset ke 0: preview menampilkan template N tapi dropdown bilang "Utama",
      // klik "Utama" jadi no-op dan klik opsi lain menangkap token yang sudah tercemar.)
      const poolIdx = Math.max(0, pool.indexOf(resumeDraft.preview.templateId ?? ""));
      preview.restorePoolSelection(poolIdx, poolIdx > 0 ? (baseToken as Record<string, any>) : null);
      if (savedAlts.length) {
        preview.setLayoutAlternatives(
          savedAlts,
          resumeDraft.preview.layoutBase ?? (baseToken as Record<string, any>)?.layout ?? null,
          { index: restoredLayoutIdx, baseHeroImage: resumeDraft.preview.baseHeroImage ?? null }
        );
      } else {
        preview.setLayoutAlternatives([], null);
      }
      device.setMobilePreviewOpen(true);
      if (device.isMobileRef.current) {
        device.setMobileScreen("preview");
      }
    } else if (resumeDraft.chat.chatStage === "done") {
      // Generation was interrupted — restart it
      runGenerate(
        resumeDraft.chat.businessName,
        resumeDraft.chat.businessType,
        {
          businessSubType: resumeDraft.chat.businessSubType,
          mood: resumeDraft.chat.mood,
          language: resumeDraft.chat.siteLanguage ?? "id",
          logoUrl: resumeDraft.chat.brandLogoUrl || undefined,
          brandPalette: resumeDraft.chat.brandLogoPalette || undefined,
          brandLogoThemeMode: resumeDraft.chat.brandLogoThemeMode || undefined,
        }
      );
    } else {
      // Tahap pra-preview (mis. brand-logo): pulihkan palet brand ke wireframe
      if (resumeDraft.chat.brandLogoPalette) {
        preview.setStreamedDesignToken({
          palette: resumeDraft.chat.brandLogoPalette,
          theme_mode: resumeDraft.chat.brandLogoThemeMode || "light",
        });
      }
    }
    setResumeDraft(null);
  };

  const handleStartFresh = () => {
    clearWizardSnapshot();
    clearCustomFontStorage();
    setResumeDraft(null);
    setSelectedStyleInfo(null);
    initialDesignTokenRef.current = null;
    styleSourceArchetypeRef.current = null;
  };

  const [resumeSavedText, setResumeSavedText] = useState("");

  React.useEffect(() => {
    if (!resumeDraft) return;
    setResumeSavedText(formatSavedTime(resumeDraft.savedAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeDraft]);

  const formatSavedTime = (savedAt: number) => {
    const mins = Math.floor((Date.now() - savedAt) / 60000);
    if (mins < 1) return t("dashboard.wizard.timeJustNow", "baru saja");
    if (mins < 60) return t("dashboard.wizard.timeMinutesAgo", "{count} menit lalu", { count: String(mins) });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t("dashboard.wizard.timeHoursAgo", "{count} jam lalu", { count: String(hours) });
    const days = Math.floor(hours / 24);
    return t("dashboard.wizard.timeDaysAgo", "{count} hari lalu", { count: String(days) });
  };

  // One-time edu tooltips untuk action buttons + rekomendasi hint
  // — muncul sekali saat result pertama kali tampil
  React.useEffect(() => {
    if (preview.previewState !== "result") return;
    if (actionHintsShownRef.current) return;
    actionHintsShownRef.current = true;
    try {
      if (!localStorage.getItem("wiz_action_hints_seen")) {
        // Tunggu sampai success toast selesai (~6 detik) baru tampilkan hint
        setTimeout(() => {
          setShowEditPublishHint(true);
          setTimeout(() => {
            setShowEditPublishHint(false);
            try { localStorage.setItem("wiz_action_hints_seen", "1"); } catch { /* noop */ }
          }, 10000);
        }, 6500);
      }
    } catch { /* localStorage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview.previewState]);

  // Rekomendasi hint — effect terpisah supaya tidak bergantung timing templatePool.
  // Di mobile, tunggu sampai user benar-benar di layar preview (mobileScreen === "preview")
  // agar popup tidak muncul saat layar chat masih aktif.
  React.useEffect(() => {
    if (preview.previewState !== "result") return;
    if (preview.layoutOptionCount <= 1) return;
    if (device.isMobile && device.mobileScreen !== "preview") return;
    try {
      if (!localStorage.getItem("wiz_rekomendasi_hint_seen")) {
        const hintTimer = setTimeout(() => {
          setShowRekomendasiHint(true);
          setTimeout(() => {
            setShowRekomendasiHint(false);
            try { localStorage.setItem("wiz_rekomendasi_hint_seen", "1"); } catch { /* noop */ }
          }, 6000);
        }, 1200);
        return () => clearTimeout(hintTimer);
      }
    } catch { /* localStorage unavailable */ }
  }, [preview.previewState, preview.layoutOptionCount, device.isMobile, device.mobileScreen]);

  return (
    <div
      className="dark fixed inset-0 md:relative flex w-screen overflow-hidden bg-[#0d0f14] md:h-screen text-foreground"
      style={{ height: "var(--webjoz-app-height, 100dvh)", top: "var(--webjoz-app-top, 0px)" }}
    >
      {/* ══ LEFT SIDEBAR: Chat Panel ══════════════════════════════════════════ */}
      <div
        className={`absolute inset-0 z-20 flex h-full w-full shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar shadow-xl transition-transform duration-300 ease-out md:relative md:inset-auto md:z-10 md:w-[410px] lg:w-[430px] md:translate-x-0 ${device.isMobile
          ? device.mobileScreen === "chat" ? "translate-x-0" : "-translate-x-full"
          : device.mobilePreviewOpen ? "-translate-x-full" : "translate-x-0"
          }`}
      >
        {FEATURE_FLAGS.THEME_PANEL && preview.previewState === "result" ? (
          <BrandPanel
            mood={chat.moodRef.current || chat.mood || "clean-modern"}
            theme={themeDraft}
            baseToken={baseThemeToken}
            brandPalette={chat.brandLogoPalette}
            brandThemeMode={chat.brandLogoThemeMode}
            onBack={handleBack}
            onReset={handleResetChat}
            onLogoApplied={handleLogoApplied}
            onBrandColorApplied={handleBrandColorApplied}
            onSelectMood={handleThemeMoodSelect}
            recommendedMoods={recommendedMoods}
          />
        ) : (
          <>
            <div className="px-5 pt-4 pb-0 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.09)", boxShadow: "0 1px 0 rgba(255,255,255,0.025)" }}>
              <div className="flex items-center justify-between gap-3 mb-4">
                {/* Left: Back button + Avatar + Title & Subtitle */}
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label={isIndonesian ? "Kembali" : "Back"}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white transition-all hover:border-white/30 hover:bg-white/15 active:scale-95 cursor-pointer shadow-xs"
                  >
                    <ChevronLeft className="h-5 w-5 text-white" />
                  </button>

                  <div className="relative shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-xs">
                      <SparkleGenAI className="w-[22px] h-[22px]" />
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#111318]" />
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white text-sm leading-tight truncate">Joz-AI</span>
                      <Badge
                        variant="outline"
                        className="text-[9px] font-bold tracking-wider text-white/90 bg-white/10 border-white/20 px-1.5 py-0.5 rounded-md leading-none"
                      >
                        AI BUILDER
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-400 leading-tight truncate">
                      Webjoz Assistant
                    </span>
                  </div>
                </div>

                {/* Right: Mobile preview link + Help */}
                <div className="flex items-center gap-2 shrink-0">
                  {device.isMobile && preview.previewState === "result" && (
                    <button
                      type="button"
                      onClick={() => device.setMobileScreen("preview")}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-slate-200 text-[10px] font-bold transition-all active:scale-95 cursor-pointer"
                    >
                      Preview &rarr;
                    </button>
                  )}

                  {/* Help Button */}
                  <Link
                    href="/help"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white hover:text-white hover:bg-white/15 hover:border-white/30 transition-all cursor-pointer shadow-xs active:scale-95"
                    title={t("landing.navHelp", "Pusat Bantuan")}
                    aria-label={isIndonesian ? "Pusat Bantuan" : "Help Center"}
                  >
                    <HelpCircle className="h-[18px] w-[18px] text-white stroke-[2.2]" />
                  </Link>
                </div>
              </div>

              {/* Step Progress Bar — 4 Unified Logical Steps */}
              <WizardStepProgressBar chatStage={chat.chatStage} />
            </div>

            <WizardResumeBanner
              resumeDraft={resumeDraft}
              resumeSavedText={resumeSavedText}
              handleResume={handleResume}
              handleStartFresh={handleStartFresh}
              t={t}
            />

            <div className="relative flex-1 min-h-0 flex flex-col">
              <div className={`flex-1 overflow-y-auto px-4 py-5 space-y-4 ${device.isMobile ? (device.mobileScreen === "preview" ? "pb-28" : "pb-6") : "md:pb-8"}`}>
                {chat.messages.map((m) => {
                  if (m.widget === "purpose-chips") {
                    const isLocked = chat.chatStage !== "purpose" || Boolean(chat.sitePurpose);
                    return (
                      <PurposeChipsWidget
                        key={m.id}
                        isLocked={isLocked}
                        selectedPurpose={chat.sitePurpose ?? null}
                        t={t}
                        onSelect={(purpose) => !isLocked && chat.handleSelectPurpose(purpose)}
                      />
                    );
                  }

                  if (m.widget === "personal-subgoal-chips") {
                    // Tetap terbuka selama user belum mengirim/skip deskripsi.
                    const isLocked = chat.chatStage !== "personal-subgoal" && chat.chatStage !== "description";
                    return (
                      <PersonalSubgoalChipsWidget
                        key={m.id}
                        isLocked={isLocked}
                        selectedGoal={isLocked && chat.sitePurpose === "personal" ? chat.portfolioGoal : null}
                        t={t}
                        onSelect={(goal) => !isLocked && chat.handleSelectPurpose("personal", goal)}
                      />
                    );
                  }

                  if (m.widget === "business-kind-chips") {
                    // Tetap terbuka selama user belum mengirim/skip deskripsi.
                    const isLocked = chat.chatStage !== "business-kind" && chat.chatStage !== "description";
                    return (
                      <BusinessKindChipsWidget
                        key={m.id}
                        isLocked={isLocked}
                        selectedKind={chat.archetypeHint || null}
                        chips={archetypeChipsForPurpose("business")}
                        t={t}
                        onSelect={(archetypeId) => !isLocked && chat.handleSelectBusinessKind(archetypeId)}
                      />
                    );
                  }

                  if (m.widget === "name-confirm") {
                    const isLocked = !chat.awaitingNameConfirm;
                    return (
                      <div key={m.id} className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-3">
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => !isLocked && chat.handleConfirmName(true)}
                            disabled={isLocked}
                            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-900 transition-all hover:bg-slate-100 active:scale-95 disabled:opacity-40 cursor-pointer shadow-xs"
                          >
                            <span>✓ {t("dashboard.wizard.nameConfirmYes", "Ya")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => !isLocked && chat.handleConfirmName(false)}
                            disabled={isLocked}
                            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium text-slate-300 border border-white/10 transition-all hover:border-white/20 hover:text-white hover:bg-white/5 active:scale-95 disabled:opacity-40 cursor-pointer"
                            style={{ background: "rgba(255,255,255,0.05)" }}
                          >
                            <span>✎ {t("dashboard.wizard.nameConfirmChange", "Ganti")}</span>
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (m.widget === "inference-confirm-card") {
                    return (
                      <InferenceConfirmCard
                        key={m.id}
                        chat={chat}
                        taxonomyV2={taxonomyV2}
                        taxonomyV2Loading={taxonomyV2Loading}
                        wizardLang={wizardLang}
                        uiLang={uiLang}
                        skipAnimation={isResumedRef.current}
                        onConfirm={(selectedValue) => {
                          if (selectedValue.includes(".")) {
                            chat.setIndustryId(selectedValue);
                            chat.industryIdRef.current = selectedValue;
                          } else if (selectedValue) {
                            chat.setBusinessSubType(selectedValue);
                          }
                          // Clear the deferred inference callback and advance through the
                          // canonical handler so the button always works, even when the ref
                          // was reset (e.g. after changing the AI model / re-initialisation).
                          chat.inferenceAutoConfirmRef.current = null;
                          chat.continueToLanguage();
                        }}
                        onChangeCategory={() => {
                          chat.setMessages((prev) => prev.filter((msg) => msg.id !== m.id));
                          chat.showManualPicker();
                        }}
                        onOpenDataDetails={() => {
                          if (isIndividualWizard({ entity: chat.entity, archetype: chat.archetypeRef?.current, businessType: chat.businessType })) {
                            chat.setPortfolioDetailsOpen(true);
                          } else {
                            setSheetOpen(true);
                          }
                        }}
                        t={t}
                      />
                    );
                  }
                  if (m.widget === "inference-confirm") {
                    // Lock setelah user memilih bahasa
                    const isLocked = !!chat.siteLanguage;
                    const inferredType = chat.businessType;
                    const inferredSubType = chat.businessSubType;

                    // v2: when industry_id is known, build a single-chip list with the
                    // catalog label so the user sees the resolved industry name.
                    const v2IndustryId = chat.industryId;
                    let availableSubTypes = inferredType ? (dynamicSubTypes[inferredType] ?? []) : [];
                    let v2IndustryChip: { value: string; label: string; emoji?: string } | null = null;
                    if (v2IndustryId && taxonomyV2) {
                      const entry = taxonomyV2.groups
                        .flatMap((g) => g.industries)
                        .find((i) => i.id === v2IndustryId);
                      if (entry) {
                        const lbl = uiLang === "en" ? (entry.label_en || entry.label) : (entry.label_id || entry.label);
                        v2IndustryChip = { value: v2IndustryId, label: lbl, emoji: entry.emoji };
                        // Supplement with catalog industries for same archetype/group so user can switch
                        const sameGroup = taxonomyV2.groups.find((g) =>
                          g.industries.some((i) => i.id === v2IndustryId)
                        );
                        if (sameGroup) {
                          availableSubTypes = sameGroup.industries.map((i) => ({
                            value: i.id,
                            label: uiLang === "en" ? (i.label_en || i.label) : (i.label_id || i.label),
                            emoji: i.emoji ?? "🏷️",
                          }));
                        }
                      }
                    }

                    // Category label for breadcrumb
                    const inferredCategoryLabel = v2IndustryChip
                      ? (taxonomyV2?.groups.find((g) => g.industries.some((i) => i.id === v2IndustryId))?.label)
                      : dynamicBusinessTypes.find((bt) => bt.value === inferredType)?.label;

                    // Reorder: chip terpilih tampil pertama
                    const selectedChipValue = v2IndustryId || inferredSubType;
                    const orderedSubTypes = selectedChipValue
                      ? [
                        ...availableSubTypes.filter((s) => s.value === selectedChipValue),
                        ...availableSubTypes.filter((s) => s.value !== selectedChipValue),
                      ]
                      : availableSubTypes;

                    return (
                      <InferenceConfirmWidget
                        key={m.id}
                        isLocked={isLocked}
                        orderedSubTypes={orderedSubTypes}
                        selectedSubType={chat.industryId || inferredSubType}
                        categoryLabel={inferredCategoryLabel}
                        onConfirmWithSubType={(selectedValue) => {
                          // v2: if selected value looks like an industry_id (contains "."),
                          // update industryId state; otherwise treat as v1 sub_type.
                          if (selectedValue.includes(".")) {
                            chat.setIndustryId(selectedValue);
                            chat.industryIdRef.current = selectedValue;
                          } else if (selectedValue) {
                            chat.setBusinessSubType(selectedValue);
                          }
                          // Always advance via the canonical handler — the deferred ref may
                          // be null after a model change / re-initialisation.
                          chat.inferenceAutoConfirmRef.current = null;
                          chat.continueToLanguage();
                        }}
                        onUnlockChips={() => {
                          chat.inferenceAutoConfirmRef.current = null;
                        }}
                        onChangeCategory={() => handleConfirmInference(false)}
                        t={t}
                      />
                    );
                  }

                  if (m.widget === "subtype-chips") {
                    const isLocked =
                      chat.chatStage === "language" ||
                      chat.chatStage === "mood" ||
                      chat.chatStage === "brand-logo" ||
                      chat.chatStage === "done" ||
                      chat.messages.some((msg) => msg.widget === "inference-confirm-card");
                    const selectedBidang = chat.selectedBidang;
                    const setSelectedBidang = chat.setSelectedBidang;

                    // Gunakan archetypeRef (sinkron) bukan chat.archetype (async state) agar
                    // widget yang dirender di siklus yang sama dengan setArchetype tetap mendapat nilai terbaru.
                    const currentArchetype = chat.archetypeRef.current || chat.archetype;
                    const hintId = chat.industryIdRef.current || chat.industryId || chat.suggestedIndustryId;

                    // Hitung kandidat industri dari archetype (sebelum memutuskan perlu step Bidang atau tidak)
                    const archetypeIndustries = (currentArchetype && taxonomyV2)
                      ? taxonomyV2.groups.flatMap((g) => g.industries).filter((i) => industryHasArchetype(i, currentArchetype))
                      : [];
                    const v1SubTypes = chat.businessType ? (dynamicSubTypes[chat.businessType] ?? []) : [];
                    const totalCandidates = taxonomyV2
                      ? archetypeIndustries.length || v1SubTypes.length
                      : v1SubTypes.length;

                    // Threshold: ≥8 kandidat pakai step Bidang; <8 langsung tampilkan chip.
                    // Bila belum ada archetype (belum pilih kategori), selalu tampilkan step Bidang agar tidak kosong.
                    const BIDANG_THRESHOLD = 8;
                    const needsBidangStep = !!taxonomyV2 && (chat.manualPicker || !currentArchetype || totalCandidates >= BIDANG_THRESHOLD);

                    // Bila archetype diketahui dan belum ada selectedBidang, pre-select Bidang yang
                    // mengandung industri saran AI (industryId) atau grup yang punya industri archetype terbanyak.
                    // (plain function — tidak boleh pakai useMemo di dalam map/render expression)
                    const getEffectiveSelectedBidang = (): string | null => {
                      if (selectedBidang === "") return null;          // pengguna minta grid penuh
                      if (selectedBidang) return selectedBidang;
                      if (!needsBidangStep || !taxonomyV2) return null;
                      // Pre-select hanya bila ada sinyal jelas: industryId atau suggestedIndustryId dari AI
                      if (hintId) {
                        const suggestedGroup = taxonomyV2.groups.find((g) =>
                          g.industries.some((i) => i.id === hintId)
                        );
                        if (suggestedGroup) return suggestedGroup.id;
                      }
                      // Archetype diketahui (mis. dipilih lewat chip jenis usaha) dan semua industrinya ada di
                      // satu Bidang: langsung pilih Bidang itu, tanpa meminta user memilih Bidang dulu.
                      if (currentArchetype && archetypeIndustries.length > 0) {
                        const groupIds = taxonomyV2.groups
                          .filter((g) => g.industries.some((i) => industryHasArchetype(i, currentArchetype)))
                          .map((g) => g.id);
                        if (groupIds.length === 1) return groupIds[0];
                      }
                      // Tanpa sinyal cukup — tampilkan step Bidang penuh
                      return null;
                    };
                    const effectiveSelectedBidang = getEffectiveSelectedBidang();

                    const showBidangStep = needsBidangStep && !effectiveSelectedBidang && !isLocked;
                    const filteredGroups = taxonomyV2
                      ? groupsForEntity(taxonomyV2.groups, pickerEntity, groupIdOfIndustry(taxonomyV2.groups, hintId))
                      : [];

                    const bidangChips = filteredGroups.map((g) => ({
                      value: g.id,
                      label: uiLang === "en" ? (g.label_en || g.label) : (g.label_id || g.label),
                      emoji: g.emoji ?? "🏷️",
                    }));
                    // v2: susun subTypes berdasarkan selectedBidang (grup terpilih) atau archetype.
                    // Bila showBidangStep=true, tidak ada chip spesialisasi yang boleh tampil.
                    let subTypes: Array<{ value: string; label: string; emoji?: string; kind?: "v1" | "v2"; archetype?: string }> = [];
                    let isFallbackCategory = false;
                    if (!showBidangStep) {
                      if (taxonomyV2) {
                        const chipResult = buildSubTypeChips({
                          groups: taxonomyV2.groups,
                          bidangId: effectiveSelectedBidang,
                          entity: pickerEntity,
                          archetypeIndustries: !needsBidangStep && currentArchetype ? archetypeIndustries : undefined,
                          hintId,
                          lang: uiLang,
                        });
                        subTypes = chipResult.items;
                        isFallbackCategory = chipResult.fallback;
                      }
                      if (subTypes.length === 0) {
                        subTypes = chat.businessType ? (dynamicSubTypes[chat.businessType] ?? []) : [];
                      }
                      if (subTypes.length === 0 && !chat.businessType && dynamicBusinessTypes.length > 0) {
                        // Fallback ke daftar kategori v1 bila taxonomyV2 gagal dimuat sepenuhnya
                        subTypes = dynamicBusinessTypes.map((bt) => ({
                          value: bt.value,
                          label: bt.label,
                          kind: "v1" as const,
                        }));
                      }
                    }
                    return (
                      <div key={m.id} className="animate-in fade-in slide-in-from-bottom-2 duration-400">
                        {chat.typeWasInferred && (
                          <button
                            type="button"
                            onClick={() => {
                              chat.setTypeWasInferred(false);
                              chat.setBusinessType("");
                              chat.setBusinessSubType("");
                              chat.setSelectedBidang(null);
                              chat.setMessages((prev) => prev.filter((msg) => msg.id !== m.id));
                              chat.showManualPicker();
                            }}
                            className="text-[10px] text-slate-400 hover:text-slate-200 underline mb-2 inline-block transition-colors"
                          >
                            {t("dashboard.wizard.notThisType", "Bukan ini? Pilih kategori lain")}
                          </button>
                        )}

                        {showBidangStep && (
                          <>
                            <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  chat.setEntityState((prev) => toggleUserEntity(prev, "individual"));
                                  chat.setSelectedBidang(null);
                                }}
                                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${pickerEntity === "individual"
                                    ? "bg-white text-slate-950 border-white shadow-sm font-semibold"
                                    : "border-slate-600/60 bg-white/[0.06] text-slate-200 hover:border-slate-400/60 hover:text-white hover:bg-white/[0.10]"
                                  }`}
                              >
                                <User className={`w-3.5 h-3.5 shrink-0 ${pickerEntity === "individual" ? "text-slate-950" : "text-slate-400"}`} />
                                <span>{t("dashboard.wizard.entityIndividual", "Perorangan")}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  chat.setEntityState((prev) => toggleUserEntity(prev, "organization"));
                                  chat.setSelectedBidang(null);
                                }}
                                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${pickerEntity === "organization"
                                    ? "bg-white text-slate-950 border-white shadow-sm font-semibold"
                                    : "border-slate-600/60 bg-white/[0.06] text-slate-200 hover:border-slate-400/60 hover:text-white hover:bg-white/[0.10]"
                                  }`}
                              >
                                <Building2 className={`w-3.5 h-3.5 shrink-0 ${pickerEntity === "organization" ? "text-slate-950" : "text-slate-400"}`} />
                                <span>{t("dashboard.wizard.entityOrganization", "Bisnis / Organisasi")}</span>
                              </button>
                            </div>

                            <p className="text-[10px] font-semibold text-slate-400 mb-2 px-0.5">{t("dashboard.wizard.selectSector", "Pilih bidang usaha:")}</p>
                            <div className="grid grid-cols-2 gap-1.5 mb-3">
                              {bidangChips.map((bg) => {
                                const BidangIcon = BIDANG_ICONS[bg.value] ?? Tag;
                                return (
                                  <button
                                    key={bg.value}
                                    type="button"
                                    onClick={() => setSelectedBidang(bg.value)}
                                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-600/60 bg-white/[0.06] text-slate-200 hover:border-slate-400/60 hover:text-white hover:bg-white/[0.10] transition-all cursor-pointer"
                                  >
                                    <BidangIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                    <span className="text-left leading-tight">{bg.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {/* Daftar sedang dipersempit ke satu archetype (chip jenis usaha / inferensi parsial) tanpa step
      Bidang: sediakan jalan keluar ke grid penuh, supaya petunjuk yang meleset tidak menjebak user. */}
                        {!!taxonomyV2 && !isLocked && !needsBidangStep && !!currentArchetype && archetypeIndustries.length > 0 && (
                          <div className="flex items-center gap-2 mb-2 animate-in fade-in duration-200">
                            <button
                              type="button"
                              onClick={() => {
                                // manualPicker=true mempertahankan mode grid penuh sampai Bidang dipilih,
                                // sehingga daftar tidak menyempit lagi ke archetype hint.
                                chat.setManualPicker(true);
                                setSelectedBidang("");
                              }}
                              className="text-[10px] text-slate-500 hover:text-slate-300 underline"
                            >
                              {t("dashboard.wizard.allBidang", "Lihat semua bidang →")}
                            </button>
                          </div>
                        )}
                        {effectiveSelectedBidang && !isLocked && needsBidangStep && (() => {
                          const bg = bidangChips.find((b) => b.value === effectiveSelectedBidang);
                          return (
                            <div className="flex items-center gap-2 mb-2 animate-in fade-in duration-200">
                              {bg && (
                                <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                                  {(() => { const I = BIDANG_ICONS[bg.value] ?? Tag; return <I className="w-3 h-3 text-slate-400" />; })()}
                                  {bg.label}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedBidang("")}
                                className="text-[10px] text-slate-500 hover:text-slate-300 underline"
                              >
                                {t("dashboard.wizard.changeBidang", "Bidang lain →")}
                              </button>
                            </div>
                          );
                        })()}

                        <div className="flex flex-wrap gap-1.5">
                          {subTypes
                            .filter((st) => {
                              if (isLocked) return false;
                              // subTypes sudah kosong bila showBidangStep=true — filter ini hanya
                              // untuk kasus terpilih (selectedBidang) vs tampil semua (<threshold/v1)
                              return true;
                            })
                            .map((st) => {
                              const isSubSelected = chat.industryId === st.value || chat.businessSubType === st.value;
                              const SubIcon = SUB_TYPE_ICONS[st.value] ?? Tag;
                              const isV2Id = st.kind === "v2" || st.value.includes(".");
                              const labelText = st.label || (isV2Id
                                ? getIndustryLabel(st.value)
                                : t(`dashboard.wizard.subtypes.${st.value}`, st.label));
                              return (
                                <button
                                  key={st.value}
                                  type="button"
                                  title={labelText}
                                  onClick={() => {
                                    if (isLocked) return;
                                    if (isV2Id) {
                                      // v2 chip: update industryId + set archetype from taxonomy
                                      chat.setIndustryId(st.value);
                                      chat.industryIdRef.current = st.value;
                                      if (taxonomyV2) {
                                        const entry = taxonomyV2.groups.flatMap(g => g.industries).find(i => i.id === st.value);
                                        if (entry) {
                                          chat.setArchetype(entry.archetype);
                                          chat.archetypeRef.current = entry.archetype;
                                          chat.setEntityState((prev) => nextEntityFromArchetype(prev, entry.archetype));
                                        }
                                      }
                                      handleSelectSubType(labelText);
                                    } else {
                                      // v1 chip
                                      chat.setIndustryId("");
                                      chat.industryIdRef.current = "";
                                      if (!chat.businessType && dynamicBusinessTypes.some((bt) => bt.value === st.value)) {
                                        chat.handleSelectType(st.value);
                                      } else {
                                        handleSelectSubType(st.value);
                                      }
                                    }
                                  }}
                                  disabled={isLocked}
                                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer active:scale-95 max-w-full ${isSubSelected ? "text-white border-primary/60 bg-primary/20" : "text-slate-300 border-white/[0.08] bg-white/[0.04] hover:border-white/20 hover:text-white hover:bg-white/[0.08]"}`}
                                >
                                  <SubIcon className={`w-3 h-3 shrink-0 ${isSubSelected ? "text-primary" : "text-slate-400"}`} />
                                  <span className="text-left">{labelText}</span>
                                  {isSubSelected && <span className="text-primary text-[10px] shrink-0">✓</span>}
                                </button>
                              );
                            })}

                          {/* Smart Chip: Rekomendasi AI jika ada industryCustom yang belum terpilih */}
                          {!isLocked && chat.industryCustom && !customSubTypeOpen && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/40 bg-primary/10 text-white shadow-sm transition-all duration-200">
                              <SparkleGenAI className="w-3.5 h-3.5 text-primary shrink-0" />
                              <button
                                type="button"
                                onClick={() => handleSelectCustomIndustry(chat.industryCustom)}
                                className="text-left font-semibold text-white hover:text-primary transition-colors cursor-pointer"
                                title={isIndonesian ? "Gunakan rekomendasi ini" : "Use this recommendation"}
                              >
                                {chat.industryCustom}
                              </button>
                              <span className="text-[9px] font-bold uppercase tracking-wider text-primary/90 bg-primary/20 px-1.5 py-0.5 rounded ml-0.5 shrink-0">
                                {isIndonesian ? "Saran AI" : "AI Suggested"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomSubTextInput(chat.industryCustom);
                                  setCustomSubTypeOpen(true);
                                }}
                                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer ml-0.5"
                                title={isIndonesian ? "Ubah rekomendasi ini" : "Edit recommendation"}
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          )}

                          {!isLocked && (!customSubTypeOpen ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (chat.industryCustom && !customSubTextInput) {
                                  setCustomSubTextInput(chat.industryCustom);
                                }
                                setCustomSubTypeOpen(true);
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-dashed border-white/20 text-slate-400 hover:border-white/40 hover:text-white transition-all cursor-pointer"
                            >
                              <span>+ {t("dashboard.wizard.otherSubType", "Lainnya")}</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={60}
                                value={customSubTextInput}
                                onChange={(e) => setCustomSubTextInput(e.target.value)}
                                placeholder={t("dashboard.wizard.otherSubTypePlaceholder", "Tulis sub-kategori spesifik...")}
                                className="px-2.5 py-1 text-xs bg-black/40 border border-white/20 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const clean = customSubTextInput.replace(/<[^>]*>?/gm, "").trim().slice(0, 60);
                                    if (clean) {
                                      handleSelectCustomIndustry(clean);
                                      setCustomSubTypeOpen(false);
                                      setCustomSubTextInput("");
                                    }
                                  }
                                }}
                              />
                              <button
                                type="button"
                                aria-label={isIndonesian ? "Kirim" : "Submit"}
                                onClick={() => {
                                  const clean = customSubTextInput.replace(/<[^>]*>?/gm, "").trim().slice(0, 80);
                                  if (clean) {
                                    handleSelectCustomIndustry(clean);
                                    setCustomSubTypeOpen(false);
                                    setCustomSubTextInput("");
                                  }
                                }}
                                className="h-7 w-7 flex items-center justify-center bg-white text-slate-950 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer shrink-0 shadow-sm"
                              >
                                <Check className="w-4 h-4 text-slate-950 stroke-[3]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomSubTypeOpen(false);
                                  setCustomSubTextInput("");
                                }}
                                className="h-7 w-7 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
                                title={isIndonesian ? "Batal" : "Cancel"}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                        {isFallbackCategory && !isLocked && (
                          <p className="text-[11px] text-amber-400/80 italic mt-1.5 px-0.5">
                            {uiLang === "en"
                              ? "No individual options yet for this sector; showing all available options."
                              : "Belum ada versi perorangan untuk bidang ini; kami tampilkan semua pilihan."}
                          </p>
                        )}
                      </div>
                    );
                  }

                  if (m.widget === "language-chips") {
                    const isLocked = chat.chatStage !== "language";
                    const langs = [
                      { value: "id" as const, label: "Indonesia", flag: "🇮🇩" },
                      { value: "en" as const, label: "English", flag: "🇬🇧" },
                    ];
                    const visibleLangs = langs;

                    return (
                      <div key={m.id} className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-2">
                        <div className="flex gap-2">
                          {visibleLangs.map((lang) => {
                            const isSelected = chat.siteLanguage === lang.value;
                            return (
                              <button
                                key={lang.value}
                                type="button"
                                onClick={() => !isLocked && chat.handleSelectLanguage(lang.value)}
                                disabled={isLocked}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${isSelected ? "text-white border-primary/60" : isLocked ? "text-slate-600 border-border/50 cursor-not-allowed" : "text-slate-300 border-border hover:border-primary/50 hover:text-white cursor-pointer active:scale-95"}`}
                                style={{ background: isSelected ? "rgba(99,102,241,0.2)" : isLocked ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.05)" }}
                              >
                                <span className="text-base">{lang.flag}</span>
                                <span>{lang.label}</span>
                                {isSelected && <span className="text-primary text-[10px]">✓</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  if (m.widget === "mood-chips") {
                    const isLocked = chat.chatStage !== "mood";
                    const moodKeyMapChips: Record<string, string> = {
                      "clean-modern": "modernClean",
                      "warm-earthy": "warmVintage",
                      "bold-vibrant": "playfulFun",
                      "dark-premium": "elegantLuxury",
                      "bold-dark": "boldEnergetic",
                      "retro": "retro",
                      "futuristic": "futuristic",
                    };
                    return (
                      <div key={m.id} className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          {sortMoodsByRecommendation(MOOD_OPTIONS, recommendedMoods).map((mo) => {
                            const moodKey = moodKeyMapChips[mo.value];
                            const label = moodKey ? t(`dashboard.wizard.moods.${moodKey}`, mo.label) : mo.label;
                            return (
                              <MoodCard
                                key={mo.value}
                                value={mo.value}
                                label={label}
                                isSelected={chat.mood === mo.value}
                                isLocked={isLocked}
                                badge={recommendedMoods.includes(mo.value) ? t("dashboard.wizard.moodRecommended", "Disarankan") : undefined}
                                onClick={() => !isLocked && handleSelectMood(mo.value)}
                              />
                            );
                          })}
                        </div>
                        {!isLocked && (
                          <p className="text-[10px] text-slate-500 px-0.5">{t("dashboard.wizard.chooseMoodHint", "Pilih karakter visual yang cocok untuk brand Anda")}</p>
                        )}
                      </div>
                    );
                  }


                  if (m.widget === "brand-logo") {
                    const isLocked = chat.chatStage !== "brand-logo";
                    return (
                      <BrandLogoWidget
                        key={m.id}
                        isLocked={isLocked}
                        logoUrl={chat.brandLogoUrl}
                        palette={chat.brandLogoPalette as any}
                        mood={chat.moodRef.current || chat.mood}
                        onLogoSelected={(url, extracted, _fileName, themeMode) => {
                          const paletteMap: Record<string, string> = {
                            primary: extracted.primary,
                            accent: extracted.accent,
                            background: extracted.background,
                            surface: extracted.surface,
                            text: extracted.text,
                          };
                          chat.setBrandLogo(url, paletteMap, themeMode);
                          preview.setStreamedDesignToken((prev: any) => ({
                            ...(prev || {}),
                            palette: {
                              ...(prev?.palette || {}),
                              primary: extracted.primary,
                              accent: extracted.accent,
                            },
                            ...(prev?.theme_mode ? {} : { theme_mode: themeMode }),
                          }));
                        }}
                        onLogoRemoved={() => {
                          chat.clearBrandLogo();
                        }}
                        onSubmit={handleStartGeneration}
                      />
                    );
                  }

                  if (m.widget === "type-chips") {
                    const isLocked = chat.chatStage === "language" || chat.chatStage === "mood" || chat.chatStage === "done";
                    // Gunakan ref untuk nilai sinkron
                    const tcArchetype = chat.archetypeRef.current || chat.archetype;
                    const tcIndustryId = chat.industryIdRef.current || chat.industryId;
                    // Hitung kandidat untuk threshold
                    const tcArchIndustries = (tcArchetype && taxonomyV2)
                      ? taxonomyV2.groups.flatMap((g) => g.industries).filter((i) => industryHasArchetype(i, tcArchetype))
                      : [];
                    const tcV1SubTypes = chat.businessType ? (dynamicSubTypes[chat.businessType] ?? []) : [];
                    const tcTotal = taxonomyV2 ? (tcArchIndustries.length || tcV1SubTypes.length) : tcV1SubTypes.length;
                    const tcNeedsBidang = !!taxonomyV2 && tcTotal >= 8;
                    // selectedBidang dari state (diset saat user klik chip Bidang di widget ini)
                    const tcSelectedBidang = chat.selectedBidang;
                    // Pre-select Bidang dari industryId saran AI
                    const tcEffectiveBidang = (() => {
                      if (tcSelectedBidang === "") return null;
                      if (tcSelectedBidang) return tcSelectedBidang;
                      if (!tcNeedsBidang || !taxonomyV2) return null;
                      if (tcArchetype && tcIndustryId) {
                        const g = taxonomyV2.groups.find((g) => g.industries.some((i) => i.id === tcIndustryId));
                        if (g) return g.id;
                      }
                      return null;
                    })();
                    const tcShowBidang = tcNeedsBidang && !tcEffectiveBidang && !isLocked;
                    const tcFilteredGroups = taxonomyV2
                      ? groupsForEntity(taxonomyV2.groups, pickerEntity, groupIdOfIndustry(taxonomyV2.groups, tcIndustryId))
                      : [];
                    const tcBidangChips = tcFilteredGroups.map((g) => ({
                      value: g.id,
                      label: uiLang === "en" ? (g.label_en || g.label) : (g.label_id || g.label),
                      emoji: g.emoji ?? "🏷️",
                    }));
                    // Susun subTypes — kosong bila tcShowBidang
                    let subTypes: Array<{ value: string; label: string; emoji?: string; kind?: string }> | null = null;
                    if (!tcShowBidang) {
                      if (taxonomyV2) {
                        const chipRes = buildSubTypeChips({
                          groups: taxonomyV2.groups,
                          bidangId: tcEffectiveBidang,
                          entity: pickerEntity,
                          archetypeIndustries: !tcNeedsBidang && tcArchetype ? tcArchIndustries : undefined,
                          hintId: tcIndustryId,
                          lang: uiLang,
                        });
                        if (chipRes.items.length > 0) {
                          subTypes = chipRes.items;
                        }
                      }
                      if (!subTypes) {
                        subTypes = chat.businessType ? (dynamicSubTypes[chat.businessType] ?? null) : null;
                      }
                    }
                    return (
                      <div key={m.id} className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-2.5">
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {(isLocked && chat.businessType
                            ? dynamicBusinessTypes.filter((bt) => bt.value === chat.businessType)
                            : dynamicBusinessTypes
                          ).map((bt) => {
                            const isSelected = chat.businessType === bt.value;
                            const i18nKey = categoryI18nKey(bt.value);
                            const keys = i18nKey ? { label: i18nKey, desc: `${i18nKey}Desc` } : undefined;
                            const translatedLabel = keys ? t(`dashboard.wizard.categories.${keys.label}`, bt.label) : bt.label;

                            const categoryIconMap: Record<string, React.ReactNode> = {
                              "Kuliner": <UtensilsCrossed className="w-3.5 h-3.5" />,
                              "Toko": <ShoppingBag className="w-3.5 h-3.5" />,
                              "Layanan & Reservasi": <Calendar className="w-3.5 h-3.5" />,
                              "Portofolio": <Palette className="w-3.5 h-3.5" />,
                              "Kreatif & Profesional": <Palette className="w-3.5 h-3.5" />,
                              "Company Profile": <Building2 className="w-3.5 h-3.5" />,
                            };

                            return (
                              <button
                                key={bt.value}
                                type="button"
                                onClick={() => !isLocked && chat.handleSelectType(bt.value)}
                                disabled={isLocked}
                                className={`group flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${isSelected
                                    ? "border-primary bg-primary/20 text-white shadow-xs shadow-primary/20 ring-1 ring-primary/40"
                                    : isLocked
                                      ? "opacity-35 cursor-default border-white/[0.06] bg-white/[0.02] text-slate-400"
                                      : "border-white/[0.08] bg-[#16191E]/90 text-slate-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                                  }`}
                              >
                                <span className={`transition-colors shrink-0 ${isSelected ? "text-primary" : "text-slate-400 group-hover:text-white"}`}>
                                  {categoryIconMap[normalizeLegacyType(bt.value)] || <SparkleIcon className="w-3.5 h-3.5" />}
                                </span>
                                <span>{translatedLabel}</span>
                                {isSelected && (
                                  <span className="text-primary text-xs font-bold shrink-0">✓</span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {(subTypes || tcShowBidang) && !isLocked && (
                          <div ref={chat.subTypeRef} className="animate-in fade-in slide-in-from-bottom-1 duration-300">

                            {tcShowBidang && (
                              <>
                                <p className="text-[10px] font-semibold text-slate-400 mb-2 px-0.5">{t("dashboard.wizard.selectSector", "Pilih bidang usaha:")}</p>
                                <div className="grid grid-cols-2 gap-1.5 mb-3">
                                  {tcBidangChips.map((bg) => {
                                    const BidangIcon = BIDANG_ICONS[bg.value] ?? Tag;
                                    return (
                                      <button
                                        key={bg.value}
                                        type="button"
                                        onClick={() => chat.setSelectedBidang(bg.value)}
                                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-600/60 bg-white/[0.06] text-slate-200 hover:border-slate-400/60 hover:text-white hover:bg-white/[0.10] transition-all cursor-pointer"
                                      >
                                        <BidangIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                        <span className="text-left leading-tight">{bg.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                            {tcEffectiveBidang && tcNeedsBidang && (() => {
                              const bg = tcBidangChips.find((b) => b.value === tcEffectiveBidang);
                              return (
                                <div className="flex items-center gap-2 mb-2 animate-in fade-in duration-200">
                                  {bg && <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">{(() => { const I = BIDANG_ICONS[bg.value] ?? Tag; return <I className="w-3 h-3 text-slate-400" />; })()}{bg.label}</span>}
                                  <button
                                    type="button"
                                    onClick={() => chat.setSelectedBidang("")}
                                    className="text-[10px] text-slate-500 hover:text-slate-300 underline"
                                  >
                                    {t("dashboard.wizard.changeBidang", "Bidang lain →")}
                                  </button>
                                </div>
                              );
                            })()}
                            <div className="flex flex-wrap gap-1.5">
                              {(subTypes ?? []).map((st) => {
                                const isSubSelected = chat.industryId === st.value || chat.businessSubType === st.value;
                                const isV2Id = st.kind === "v2" || st.value.includes(".");
                                const SubIcon = SUB_TYPE_ICONS[st.value] ?? Tag;
                                const labelText = st.label || (isV2Id
                                  ? getIndustryLabel(st.value)
                                  : t(`dashboard.wizard.subtypes.${st.value}`, st.label));
                                return (
                                  <button
                                    key={st.value}
                                    type="button"
                                    title={labelText}
                                    onClick={() => {
                                      if (isLocked) return;
                                      if (isV2Id) {
                                        chat.setIndustryId(st.value);
                                        chat.industryIdRef.current = st.value;
                                        if (taxonomyV2) {
                                          const entry = taxonomyV2.groups.flatMap(g => g.industries).find(i => i.id === st.value);
                                          if (entry) {
                                            chat.setArchetype(entry.archetype);
                                            chat.archetypeRef.current = entry.archetype;
                                            chat.setEntityState((prev) => nextEntityFromArchetype(prev, entry.archetype));
                                          }
                                        }
                                        handleSelectSubType(labelText);
                                      } else {
                                        chat.setIndustryId("");
                                        chat.industryIdRef.current = "";
                                        handleSelectSubType(st.value);
                                      }
                                    }}
                                    disabled={isLocked}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer active:scale-95 max-w-full ${isSubSelected ? "text-white border-primary/60 bg-primary/20" : "text-slate-300 border-white/[0.08] bg-white/[0.04] hover:border-white/20 hover:text-white hover:bg-white/[0.08]"}`}
                                  >
                                    <SubIcon className={`w-3 h-3 shrink-0 ${isSubSelected ? "text-primary" : "text-slate-400"}`} />
                                    <span className="text-left">{labelText}</span>
                                    {isSubSelected && <span className="text-primary text-[10px] shrink-0">✓</span>}
                                  </button>
                                );
                              })}

                              {!isLocked && (!customSubTypeOpen ? (
                                <button
                                  type="button"
                                  onClick={() => setCustomSubTypeOpen(true)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-dashed border-white/20 text-slate-400 hover:border-white/40 hover:text-white transition-all cursor-pointer"
                                >
                                  <span>+ {t("dashboard.wizard.otherSubType", "Lainnya")}</span>
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={customSubTextInput}
                                    onChange={(e) => setCustomSubTextInput(e.target.value)}
                                    placeholder={t("dashboard.wizard.otherSubTypePlaceholder", "Tulis sub-kategori spesifik...")}
                                    className="px-2.5 py-1 text-xs bg-black/40 border border-white/20 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        const clean = customSubTextInput.replace(/<[^>]*>?/gm, "").trim().slice(0, 60);
                                        if (clean) {
                                          handleSelectCustomIndustry(clean);
                                          setCustomSubTypeOpen(false);
                                          setCustomSubTextInput("");
                                        }
                                      }
                                    }}
                                  />
                                  <button
                                    type="button"
                                    aria-label={isIndonesian ? "Kirim" : "Submit"}
                                    onClick={() => {
                                      const clean = customSubTextInput.replace(/<[^>]*>?/gm, "").trim().slice(0, 60);
                                      if (clean) {
                                        handleSelectCustomIndustry(clean);
                                        setCustomSubTypeOpen(false);
                                        setCustomSubTextInput("");
                                      }
                                    }}
                                    className="h-7 w-7 flex items-center justify-center bg-white text-slate-950 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer shrink-0 shadow-sm"
                                  >
                                    <Check className="w-4 h-4 text-slate-950 stroke-[3]" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            {chat.businessSubType && (
                              <button
                                type="button"
                                onClick={() => handleSelectSubType(chat.businessSubType)}
                                className="mt-2.5 flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white border transition-all hover:bg-white/5 active:scale-95"
                                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)" }}
                              >
                                {t("dashboard.wizard.btnContinueType", "Lanjut dengan jenis ini →")}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }

                  const rawMessageText =
                    m.id === "init" && chat.chatStage === "name" && chat.isInitialTyping
                      ? chat.initialWordCount > 0
                        ? chat.initialMessageWords.slice(0, chat.initialWordCount).join(" ")
                        : ""
                      : m.text;
                  const hasSkip = m.sender !== "user" && rawMessageText.includes("\n[SKIP]");
                  const hasHint = m.sender !== "user" && rawMessageText.includes("\n[HINT]");
                  const messageText = hasSkip
                    ? rawMessageText.replace(/\n\[SKIP\]/g, "").replace(/\n\[HINT\]/g, "")
                    : rawMessageText.replace(/\n\[HINT\]/g, "");

                  // Mood bubble icon — pakai SVG thumbnail dari public/mood/
                  const moodCfgMsg = m.moodValue || null;

                  const isUser = m.sender === "user";
                  const hasInferenceConfirmCard = chat.messages.some((msg) => msg.widget === "inference-confirm-card");
                  // HANYA pesan refine deskripsi yang bisa diedit (bukan nama, bahasa, mood, dsb.), dan tidak lagi bisa diedit setelah card konfirmasi keluar
                  const isEditableDesc =
                    !hasInferenceConfirmCard &&
                    ((isUser && (m.isRefined || m.id === chat.descriptionMessageId || m.id.startsWith("user-desc-"))) ||
                      (!isUser && (m.isRefined || m.isAiResponse)));
                  const isEditing = editingMessageId === m.id && isEditableDesc;

                  if (isEditing) {
                    return (
                      <div key={m.id} className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"} w-full animate-in fade-in duration-200`}>
                        {!isUser && (
                          <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 mt-1 text-slate-900 shadow-xs">
                            <SparkleGenAI className="w-[21px] h-[21px]" />
                          </div>
                        )}
                        <div className="w-full max-w-[92%] sm:max-w-[80%] space-y-2">
                          <div className="rounded-2xl p-3 bg-[#16191E] border border-primary/50 shadow-xl space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium px-0.5">
                              <span className="flex items-center gap-1.5 text-primary font-semibold">
                                <Pencil className="w-3 h-3" />
                                {t("dashboard.wizard.editMessage", "Edit pesan")}
                              </span>
                              <span className="hidden sm:inline text-[10px] text-slate-500">
                                {t("dashboard.wizard.editShortcutHint", "Enter untuk simpan, Esc untuk batal")}
                              </span>
                            </div>
                            <textarea
                              ref={editTextareaRef}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSaveEdit(m.id);
                                } else if (e.key === "Escape") {
                                  handleCancelEdit();
                                }
                              }}
                              rows={Math.min(6, Math.max(2, editingText.split("\n").length))}
                              className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/40 leading-relaxed resize-none font-sans"
                              placeholder={t("dashboard.wizard.editPlaceholder", "Ketik perubahan pesan...")}
                            />
                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-all cursor-pointer flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>{t("dashboard.wizard.btnCancel", "Batal")}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(m.id)}
                                disabled={!editingText.trim()}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 active:scale-95 disabled:opacity-40 transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{t("dashboard.wizard.btnSave", "Simpan")}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={m.id} className={`group flex gap-2 items-center ${isUser ? "justify-end" : "justify-start"}`}>
                      {!isUser && (
                        <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5 text-slate-900 self-start shadow-xs">
                          <SparkleGenAI className="w-[21px] h-[21px]" />
                        </div>
                      )}

                      {/* Tombol Edit untuk user message: HANYA untuk refine desc */}
                      {isUser && isEditableDesc && !chat.isInitialTyping && (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(m.id, messageText)}
                          title={t("dashboard.wizard.editMessage", "Edit pesan")}
                          className="opacity-70 sm:opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-150 cursor-pointer shrink-0"
                          aria-label={t("dashboard.wizard.editMessage", "Edit pesan")}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}


                      <div
                        className={`max-w-[78%] rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${moodCfgMsg
                            ? "overflow-hidden"
                            : isUser
                              ? "px-3.5 py-2.5 bg-white text-slate-900 font-medium rounded-tr-sm shadow-xs"
                              : "px-3.5 py-2.5 rounded-tl-sm text-slate-200"
                          }`}
                        style={!isUser && !moodCfgMsg ? { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)" } : {}}
                      >
                        {moodCfgMsg ? (
                          (() => {
                            const moodItem = MOOD_OPTIONS.find((mo) => mo.value === moodCfgMsg);
                            const moodKeyMapBubble: Record<string, string> = {
                              "clean-modern": "modernClean",
                              "warm-earthy": "warmVintage",
                              "bold-vibrant": "playfulFun",
                              "dark-premium": "elegantLuxury",
                              "bold-dark": "boldEnergetic",
                              "retro": "retro",
                              "futuristic": "futuristic",
                            };
                            const moodKey = moodKeyMapBubble[moodCfgMsg];
                            const moodLabel = moodKey
                              ? t(`dashboard.wizard.moods.${moodKey}`, moodItem?.label ?? moodCfgMsg)
                              : (moodItem?.label ?? moodCfgMsg);
                            return (
                              <MoodCard
                                value={moodCfgMsg}
                                label={moodLabel}
                                isSelected={false}
                                isLocked={false}
                                onClick={() => { }}
                                readOnly
                              />
                            );
                          })()
                        ) : m.id === "init" ? (
                          (() => {
                            const match = messageText.match(/[.!?]/);
                            let beforePart = messageText;
                            let afterPart = "";
                            if (match && typeof match.index === "number") {
                              const endIdx = match.index + match[0].length;
                              beforePart = messageText.slice(0, endIdx);
                              afterPart = messageText.slice(endIdx).trimStart();
                            }
                            const chipsCount = !chat.isInitialTyping || afterPart.length > 0 ? 3 : (chat.initialChipsCount ?? 0);
                            return (
                              <>
                                {formatText(beforePart, isUser)}
                                {chat.isInitialTyping && !afterPart && chipsCount === 0 && (
                                  <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse rounded-full bg-slate-300" />
                                )}
                                {chipsCount > 0 && (
                                  <span className="flex flex-nowrap items-center gap-1.5 my-2 overflow-x-auto no-scrollbar">
                                    {chipsCount >= 1 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
                                      >
                                        <AnimatedCheck animate={chat.isInitialTyping} />
                                        {t("dashboard.wizard.greetingChipFree", isIndonesian ? "Gratis" : "Free")}
                                      </Badge>
                                    )}
                                    {chipsCount >= 2 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
                                      >
                                        <AnimatedCheck animate={chat.isInitialTyping} />
                                        {t("dashboard.wizard.greetingChipFast", isIndonesian ? "Cepat" : "Fast")}
                                      </Badge>
                                    )}
                                    {chipsCount >= 3 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
                                      >
                                        <AnimatedCheck animate={chat.isInitialTyping} />
                                        {t("dashboard.wizard.greetingChipEasy", isIndonesian ? "Mudah" : "Easy")}
                                      </Badge>
                                    )}
                                  </span>
                                )}
                                {afterPart ? (
                                  <>
                                    {formatText(afterPart, isUser)}
                                    {chat.isInitialTyping && (
                                      <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse rounded-full bg-slate-300" />
                                    )}
                                  </>
                                ) : null}
                              </>
                            );
                          })()
                        ) : (
                          <>
                            {m.purposeIcon && PURPOSE_ICON_MAP[m.purposeIcon] ? (
                              <span className="inline-flex items-center gap-2">
                                {React.createElement(PURPOSE_ICON_MAP[m.purposeIcon]!, { className: "h-3.5 w-3.5 shrink-0 text-slate-900" })}
                                {formatText(messageText, isUser)}
                              </span>
                            ) : m.isPreparing && preview.previewState === "loading" ? (
                              <>
                                {formatText(messageText.replace(/\.+$/, ""), isUser)}
                                <AnimatedEllipsis />
                              </>
                            ) : formatText(messageText, isUser)}
                            {m.id === "init" && chat.isInitialTyping && (
                              <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse rounded-full bg-slate-300" />
                            )}
                          </>
                        )}
                        {m.isEdited && (
                          <span className={`text-[10px] ml-1.5 italic font-normal ${isUser ? "text-slate-500" : "text-slate-400"}`}>
                            {t("dashboard.wizard.editedBadge", "(diedit)")}
                          </span>
                        )}
                        {m.isPreparing && device.mobileScreen === "chat" && (
                          <PreparingWebsiteLoader t={t} />
                        )}
                        {hasHint && !chat.isInitialTyping && (
                          <p className="text-[11px] text-slate-400 mt-1.5">
                            {t("dashboard.wizard.descriptionHint", "Tak perlu lengkap — nanti AI bantu rapikan.")}
                          </p>
                        )}
                        {hasSkip && chat.chatStage === "description" && !chat.isInitialTyping && (
                          <div className="flex items-center justify-end gap-2 mt-2.5">
                            <span className="text-[11px] text-slate-400">
                              {t("dashboard.wizard.descriptionSkipHintPersonal", "Belum ada ide? Lewati saja dulu.")}
                            </span>
                            <button
                              type="button"
                              onClick={() => chat.handleSkipDescription()}
                              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium text-slate-300 border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] hover:text-white transition-all duration-150 cursor-pointer"
                              aria-label={t("dashboard.wizard.skipMessage", "Lewati deskripsi")}
                            >
                              {t("dashboard.wizard.descriptionSkipChip", "Lewati")}
                            </button>
                          </div>
                        )}
                      </div>

                      {!isUser && isEditableDesc && !chat.isInitialTyping && m.id !== "typing" && !m.isPreparing && (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(m.id, messageText)}
                          title={t("dashboard.wizard.editMessage", "Edit respon")}
                          className="opacity-70 sm:opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-150 cursor-pointer shrink-0"
                          aria-label={t("dashboard.wizard.editMessage", "Edit respon")}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {chat.isAnalyzingDescription && (
                  <div className="flex gap-2.5 justify-start animate-in fade-in duration-200">
                    <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5 text-slate-900 shadow-xs">
                      <SparkleGenAI className="w-[21px] h-[21px]" />
                    </div>
                    <div
                      className="rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5"
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)" }}
                    >
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                    </div>
                  </div>
                )}

                {chat.isProcessingAudio && (
                  <AudioProcessingCard businessName={chat.businessName} />
                )}

                <div ref={chat.chatEndRef} />
              </div>

              {/* Floating Example Thumbnail Popup — hovers above chat input */}
              {mode === "public" &&
                preview.previewState === "wireframe" &&
                chat.chatStage === "name" &&
                chat.messages.length <= 1 &&
                !chat.isInitialTyping &&
                !dismissedExamplePopup && (
                  <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 animate-in fade-in slide-in-from-bottom-3 duration-500">
                    <div className="pointer-events-auto">
                      <ExampleThumbnailCard
                        onSeeAll={() => {
                          setExamplesModalInitialTab(undefined);
                          setShowExamplesModal(true);
                        }}
                        onSelectTab={(groupKey) => {
                          setExamplesModalInitialTab(groupKey);
                          setShowExamplesModal(true);
                        }}
                        onDismiss={() => setDismissedExamplePopup(true)}
                      />
                    </div>
                  </div>
                )}
            </div>

            {/* Active selected style pill (from Website Inspiration modal) */}
            {selectedStyleInfo && preview.previewState === "wireframe" && (
              <div className="px-4 pb-1 flex items-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-slate-200">
                  {selectedStyleInfo.primaryColor && (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                      style={{ background: selectedStyleInfo.primaryColor }}
                    />
                  )}
                  <span className="truncate max-w-[200px]">
                    {isIndonesian ? "Gaya:" : "Style:"} <strong className="text-white">{selectedStyleInfo.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStyleInfo(null);
                      initialDesignTokenRef.current = null;
                      styleSourceArchetypeRef.current = null;
                      preview.setStreamedDesignToken(null);
                      preview.streamedTokenRef.current = null;
                    }}
                    aria-label={isIndonesian ? "Hapus gaya pilihan" : "Clear selected style"}
                    className="ml-0.5 text-slate-400 hover:text-white leading-none cursor-pointer"
                  >
                    &times;
                  </button>
                </div>
              </div>
            )}

            {/* Chat Input */}
            <WizardChatInput
              chat={chat}
              isKeyboardOpen={device.isKeyboardOpen}
              transcriptScrollRef={transcriptScrollRef}
              handleSendText={handleSendText}
              locale={locale}
              t={t}
            />

            {/* Chat Footer */}
            <WizardChatFooter
              previewState={preview.previewState}
              chatStage={chat.chatStage}
              isAnalyzingDescription={chat.isAnalyzingDescription}
              isAiTyping={chat.isAiTyping}
              messagesCount={chat.messages.length}
              inputValue={chat.inputValue}
              clock={clock}
              handleResetChat={handleResetChat}
              locale={locale}
              t={t}
            />
          </>
        )}
      </div>

      {/* ══ RIGHT: Browser Preview ════════════════════════════════════════════ */}
      <div
        className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background transition-all duration-300 ease-out ${fullPagePreviewOpen
            ? "fixed inset-0 z-50 translate-x-0 md:fixed md:inset-0 md:z-50 md:translate-x-0"
            : `absolute inset-0 z-30 md:relative md:inset-auto md:z-0 md:translate-x-0 ${device.isMobile
              ? device.mobileScreen === "preview" || device.mobileScreen === "loading"
                ? "translate-x-0"
                : "translate-x-full"
              : device.mobilePreviewOpen
                ? "translate-x-0"
                : "translate-x-full"
            }`
          }`}
      >
        <div className="h-12 flex items-center px-4 gap-3 shrink-0" style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.06] p-0.5">
            <button
              type="button"
              onClick={() => device.setPreviewDevice("desktop")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "desktop" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau desktop" : "Desktop preview"}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => device.setPreviewDevice("tablet")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "tablet" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau tablet" : "Tablet preview"}
            >
              <Tablet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => device.setPreviewDevice("mobile")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "mobile" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau mobile" : "Mobile preview"}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Preview Dark / Light Mode Toggle */}
          {preview.previewState === "result" && (() => {
            const activeToken =
              themeDraft.previewToken ??
              preview.previewData?.design_token ??
              preview.streamedDesignToken;
            const previewIsDark = resolveSiteTheme(activeToken as any) === "dark";
            const toggleLabel = previewIsDark
              ? (isIndonesian ? "Mode Terang" : "Light Mode")
              : (isIndonesian ? "Mode Gelap" : "Dark Mode");
            return (
              <button
                type="button"
                onClick={() => {
                  const nextThemeMode = previewIsDark ? "light" : "dark";
                  themeDraft.applyNow({ theme_mode: nextThemeMode });
                }}
                title={toggleLabel}
                aria-label={toggleLabel}
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
              >
                {previewIsDark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
                <span className="hidden sm:inline">{previewIsDark ? (isIndonesian ? "Terang" : "Light") : (isIndonesian ? "Gelap" : "Dark")}</span>
              </button>
            );
          })()}

          {preview.layoutOptionCount > 1 && preview.previewState === "result" && (
            <RecommendationDropdown
              options={preview.layoutOptions}
              activeIndex={preview.layoutOptionIndex}
              designToken={preview.previewData?.design_token}
              heroImageUrl={
                preview.previewData?.content?.hero?.image_url ||
                preview.previewData?.content?.hero?.images?.[0]?.url ||
                (preview.streamedSections?.hero as Record<string, any> | undefined)?.image_url
              }
              siteName={chat.businessName || preview.previewData?.content?.hero?.title}
              onSelect={(idx) => {
                setShowRekomendasiHint(false);
                preview.selectLayoutOption(idx);
              }}
              onOpenChange={(open) => {
                if (open) setShowRekomendasiHint(false);
              }}
            />
          )}

          <div className="flex-1 min-w-0">
            {preview.previewState === "loading" && (
              <span className="ml-auto text-[10px] font-semibold text-slate-300 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full w-fit block">Draft Preview</span>
            )}
            {preview.previewState === "result" && (
              <span className="hidden sm:block ml-auto text-[10px] font-semibold text-slate-200 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full w-fit">Live Preview</span>
            )}
          </div>

          {/* Single AI regenerate action (replaces the per-text refresh icon) */}
          {preview.previewState === "result" && (
            <button
              type="button"
              onClick={() => setRegenModalOpen(true)}
              title={t("dashboard.wizard.btnRegenAi", "Regenerate dengan AI")}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
            >
              <SparkleGenAI className="h-3 w-3" />
              <span className="hidden sm:inline">{t("dashboard.wizard.btnRegenAi", "Regenerate dengan AI")}</span>
            </button>
          )}

          {/* Full Page Preview Button */}
          {preview.previewState === "result" && (
            <button
              type="button"
              onClick={() => setFullPagePreviewOpen((prev) => !prev)}
              title={fullPagePreviewOpen ? t("dashboard.wizard.btnExitFullPagePreview", "Tutup Preview Penuh") : t("dashboard.wizard.btnFullPagePreview", "Preview Penuh")}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
            >
              {fullPagePreviewOpen ? (
                <>
                  <Minimize2 size={11} />
                  <span className="hidden sm:inline">{t("dashboard.wizard.btnExitFullPagePreview", "Tutup Preview Penuh")}</span>
                </>
              ) : (
                <>
                  <Maximize2 size={11} />
                  <span className="hidden sm:inline">{t("dashboard.wizard.btnFullPagePreview", "Preview Penuh")}</span>
                </>
              )}
            </button>
          )}
        </div>

        <div
          className="flex-1 overflow-hidden relative bg-background"
          ref={previewContainerRef}
          style={{ paddingBottom: device.isMobile && themeSheetOpen ? "45dvh" : undefined }}
        >
          <PreviewCanvas
            chat={chat}
            preview={preview}
            device={device}
            themeDraft={themeDraft}
            fullPage={fullPagePreviewOpen}
            onGoToEditor={handleGoToEditor}
            onRegenRequest={() => setRegenModalOpen(true)}
            onEditingStateChange={setIsInlineEditing}
          />

          {/* Mobile-only floating close button for full page preview */}
          {fullPagePreviewOpen && device.isMobile && (
            <button
              type="button"
              onClick={() => setFullPagePreviewOpen(false)}
              className="md:hidden absolute top-3 right-3 z-50 flex items-center justify-center w-10 h-10 rounded-full bg-black/60 text-white backdrop-blur-sm border border-white/20 shadow-lg active:scale-95 transition-all cursor-pointer"
              aria-label={t("dashboard.wizard.btnExitFullPagePreview", "Tutup Preview Penuh")}
            >
              <Minimize2 size={16} />
            </button>
          )}

          {preview.previewState === "loading" && !device.isMobile && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/10">
              <LoadingModal loadingStep={preview.loadingStep} progressPercent={preview.smoothProgress} businessType={chat.businessType} businessName={chat.businessName} charCount={writtenCharCount} sectionSnippet={sectionSnippet} stepElapsed={preview.stepElapsed} streamDone={preview.streamDone} steps={loadingPlan.steps} />
            </div>
          )}

          {preview.previewState === "loading" && device.isMobile && (
            <div className="absolute inset-0 z-40 bg-black/10">
              <LoadingModal loadingStep={preview.loadingStep} progressPercent={preview.smoothProgress} businessType={chat.businessType} businessName={chat.businessName} center stepElapsed={preview.stepElapsed} streamDone={preview.streamDone} steps={loadingPlan.steps} />
            </div>
          )}

          {preview.previewState === "result" && (
            <div className="hidden md:flex absolute bottom-6 right-6 z-40 gap-2 items-end">


              {/* Edit & Publikasikan */}
              <div className="relative">
                {showEditPublishHint && (
                  <div className="absolute bottom-full right-0 mb-3 z-50 pointer-events-auto animate-in fade-in slide-in-from-bottom-2 duration-300 w-[240px]">
                    <div className="relative bg-[#1a1d24] border border-white/10 text-slate-200 rounded-2xl p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.6)] backdrop-blur-md">
                      <button
                        type="button"
                        onClick={() => setShowEditPublishHint(false)}
                        className="absolute top-2.5 right-2.5 text-slate-500 hover:text-white transition-colors p-0.5 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                          <Pencil className="w-3.5 h-3.5 text-slate-200" />
                        </div>
                        <div className="space-y-1 pr-3">
                          <p className="text-xs font-bold text-slate-100 leading-tight">
                            {t("dashboard.wizard.editPublishHintTitle", "Bebas atur & sesuaikan!")}
                          </p>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {t("dashboard.wizard.editPublishHintDesc", "Bisa full edit, ubah tampilan, atau hapus section di Editor.")}
                          </p>
                        </div>
                      </div>
                      <div className="absolute -bottom-1.5 right-[28px] w-3 h-3 bg-[#1a1d24] border-r border-b border-white/10 transform rotate-45" />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => { setShowEditPublishHint(false); handleGoToEditor(); }}
                  className="btn-primary flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold shadow-[0_14px_35px_rgba(0,0,0,0.25)] transition-all hover:scale-105 active:scale-95"
                >
                  <Pencil className="h-4 w-4" />
                  {t("dashboard.wizard.btnEditPublish", "Edit & Publikasikan")}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

            </div>
          )}

          <WizardSuccessToast
            open={successModalOpen}
            onDismiss={() => setSuccessModalOpen(false)}
            onGoToEditor={() => { setSuccessModalOpen(false); handleGoToEditor(); }}
            containerRef={previewContainerRef}
            // MobileActionBar is ~88px tall on mobile; on desktop the bar is absent
            bottomOffset={device.isMobile ? 88 : 0}
          />
        </div>
      </div>

      <WizardErrorModal
        open={generate.tooManyRequests}
        title={t("dashboard.wizard.tooFastTitle", "Terlalu cepat!")}
        message={t("dashboard.wizard.tooFastMessage", "Kamu sudah generate beberapa kali dalam waktu singkat. Tunggu 30 detik, lalu coba lagi ya.")}
        variant="warning"
        onCancel={handleCancelGenerationError}
        onRetry={handleRetryGeneration}
      />

      <WizardErrorModal
        open={!!generate.generationError}
        title={t("dashboard.wizard.generationFailed", "Generate belum berhasil")}
        message={generate.generationError || t("dashboard.wizard.generationErrorMessage", "Terjadi kesalahan saat membuat preview.")}
        onCancel={handleCancelGenerationError}
        onRetry={handleRetryGeneration}
      />

      {!themeSheetOpen && !fullPagePreviewOpen && (
        <MobileActionBar
          preview={preview}
          device={device}
          onGoToEditor={() => { setShowEditPublishHint(false); handleGoToEditor(); }}
          onOpenTheme={FEATURE_FLAGS.THEME_PANEL ? () => setThemeSheetOpen(true) : undefined}
          showEditPublishHint={showEditPublishHint}
          isInlineEditing={isInlineEditing}
        />
      )}

      {FEATURE_FLAGS.THEME_PANEL && (
        <BrandSheet
          open={themeSheetOpen}
          mood={chat.moodRef.current || chat.mood || "clean-modern"}
          theme={themeDraft}
          baseToken={baseThemeToken}
          brandPalette={chat.brandLogoPalette}
          brandThemeMode={chat.brandLogoThemeMode}
          businessSubType={chat.inferenceResult?.industryLabel || chat.businessSubType || undefined}
          onClose={() => setThemeSheetOpen(false)}
          onLogoApplied={handleLogoApplied}
          onBrandColorApplied={handleBrandColorApplied}
          onSelectMood={handleThemeMoodSelect}
          recommendedMoods={recommendedMoods}
        />
      )}

      {/* Business details dialog — ditampilkan di semua ukuran layar via Dialog */}
      <BusinessDetailsSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        chat={chat}
        onSave={handleDetailsSheetSave}
      />

      {chat.portfolioDetailsOpen && (
        <PortfolioDetailsSheet
          isOpen
          initialDetails={chat.portfolioDetails}
          initialWhatsapp={chat.whatsapp}
          initialEmail={chat.email}
          goal={chat.portfolioGoal}
          roleHint={chat.inferenceResult?.industryLabel || chat.inferenceResult?.subType || chat.industryCustom || ""}
          onSave={chat.handleSavePortfolioDetails}
          onSkip={chat.handleSkipPortfolioDetails}
          onDismiss={() => chat.setPortfolioDetailsOpen(false)}
        />
      )}

      <WizardUpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        businessName={chat.businessName}
        onUpgradeSuccess={handleGoToEditor}
      />

      {showExamplesModal && (
        <ExampleShowcaseModal
          open={showExamplesModal}
          onClose={() => setShowExamplesModal(false)}
          initialGroupKey={examplesModalInitialTab}
          onUseStyle={(styleToken, sourceName, sourceArchetype) => {
            initialDesignTokenRef.current = styleToken;
            styleSourceArchetypeRef.current = sourceArchetype || null;
            setDismissedExamplePopup(true);
            setSelectedStyleInfo({
              name: sourceName || (isIndonesian ? "Gaya Pilihan" : "Selected Style"),
              primaryColor: styleToken.palette?.primary,
            });
            if (styleToken.mood) {
              chat.setMood(styleToken.mood);
              chat.moodRef.current = styleToken.mood;
            }
            if (preview.previewState === "result") {
              themeDraft.hardReset();
              const currentUserArch = chat.archetypeRef.current || null;
              const compatVariants = pickCompatibleVariants(
                styleToken.layout?.section_variants,
                sourceArchetype,
                currentUserArch,
              );
              preview.setPreviewData((prev) => {
                if (!prev) return prev;
                const merged = {
                  ...(prev.design_token || {}),
                  palette: styleToken.palette ?? prev.design_token?.palette,
                  typography: styleToken.typography ?? prev.design_token?.typography,
                  mood: styleToken.mood ?? prev.design_token?.mood,
                  theme_mode: styleToken.theme_mode ?? prev.design_token?.theme_mode,
                  layout: {
                    ...(prev.design_token?.layout || {}),
                    ...(styleToken.layout?.corner_radius ? { corner_radius: styleToken.layout.corner_radius } : {}),
                    ...(styleToken.layout?.hero_style ? { hero_style: styleToken.layout.hero_style } : {}),
                    ...(compatVariants
                      ? {
                        section_variants: {
                          ...(prev.design_token?.layout?.section_variants || {}),
                          ...compatVariants,
                        },
                      }
                      : {}),
                  },
                };
                preview.setStreamedDesignToken(merged);
                preview.streamedTokenRef.current = merged;
                const nextHeroStyle = merged.layout?.section_variants?.hero || merged.layout?.hero_style;
                const shouldResetStockHero =
                  nextHeroStyle === "profile-cutout" && Boolean(prev.content?.hero?.image_credit?.name);
                const nextContent = shouldResetStockHero
                  ? {
                    ...prev.content,
                    hero: {
                      ...prev.content.hero,
                      image_url: "",
                      image_credit: null,
                    },
                  }
                  : prev.content;
                return { ...prev, design_token: merged, content: nextContent };
              });
              preview.setHasUnsavedEdits(true);
            } else {
              preview.setStreamedDesignToken(styleToken);
              preview.streamedTokenRef.current = styleToken;
            }
            pushToast(
              isIndonesian
                ? `Gaya "${sourceName || "pilihan"}" diterapkan`
                : `Style "${sourceName || "selected"}" applied`,
              "success"
            );
            if (device.isMobile) device.setMobileScreen("chat");
            chat.inputRef.current?.focus();
          }}
          onStartCustom={() => {
            initialDesignTokenRef.current = null;
            styleSourceArchetypeRef.current = null;
            setSelectedStyleInfo(null);
            preview.setStreamedDesignToken(null);
            preview.streamedTokenRef.current = null;
            chat.setMood("");
            chat.moodRef.current = "";
            if (device.isMobile) device.setMobileScreen("chat");
            chat.inputRef.current?.focus();
          }}
          initialBusinessType={chat.businessSubType || chat.businessType || initialBusinessSubType || initialBusinessType}
        />
      )}

      {/* AI Regen Modal — Standard webjoz-ui Dialog with medium size & bottom-right position */}
      <Dialog
        open={regenModalOpen}
        onOpenChange={setRegenModalOpen}
        position="bottom-right"
        size="medium"
        backdrop="subtle"
        className={device.isMobile ? "bottom-[96px] right-4" : undefined}
        title={
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground border border-border/60">
              <SparkleGenAI className="h-4.5 w-4.5" />
            </div>
            <span className="font-bold text-base text-foreground">
              {t("dashboard.wizard.regenModalTitle", "Regenerate dengan AI")}
            </span>
          </div>
        }
        footer={
          <div className="grid grid-cols-2 gap-2.5 w-full">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRegenModalOpen(false)}
              className="w-full h-10 px-4 rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/10 text-slate-200 text-xs font-semibold transition-all active:scale-95"
            >
              {t("dashboard.wizard.regenModalCancel", "Nanti Saja")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setRegenModalOpen(false);
                handleGoToEditor();
              }}
              className="w-full h-10 px-4 rounded-xl text-xs font-bold transition-all active:scale-95"
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5 shrink-0" />
              {t("dashboard.wizard.btnEditPublish", "Edit & Publikasikan")}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 py-1 text-sm text-muted-foreground leading-relaxed">
          <p>
            {t(
              "dashboard.wizard.regenModalDesc",
              "Fitur tulis ulang teks dan regenerasi konten dengan AI tersedia di halaman Editor."
            )}
          </p>
          <p className="text-xs text-muted-foreground/80">
            {t(
              "dashboard.wizard.regenModalSubtext",
              "Buka Editor untuk menyesuaikan teks, foto, dan bagian website Anda secara leluasa."
            )}
          </p>
        </div>
      </Dialog>

      <Dialog
        open={discardEditsOpen}
        onOpenChange={(open) => {
          setDiscardEditsOpen(open);
          if (!open) pendingGenerateRef.current = null;
        }}
        position="center"
        size="sm"
        backdrop="subtle"
        title={t("dashboard.wizard.confirmDiscardEditsTitle", "Buat ulang website?")}
        footer={
          <div className="grid grid-cols-2 gap-2.5 w-full">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setDiscardEditsOpen(false);
                pendingGenerateRef.current = null;
              }}
              className="w-full h-10 px-4 rounded-xl text-xs font-semibold"
            >
              {t("dashboard.wizard.confirmDiscardEditsCancel", "Batal")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                const run = pendingGenerateRef.current;
                pendingGenerateRef.current = null;
                setDiscardEditsOpen(false);
                run?.();
              }}
              className="w-full h-10 px-4 rounded-xl text-xs font-bold"
            >
              {t("dashboard.wizard.confirmDiscardEditsConfirm", "Ya, buat ulang")}
            </Button>
          </div>
        }
      >
        <p className="py-1 text-sm text-muted-foreground leading-relaxed">
          {t(
            "dashboard.wizard.confirmDiscardEdits",
            "Perubahan teks/gambar yang sudah kamu edit akan hilang saat dibuat ulang. Lanjutkan?"
          )}
        </p>
      </Dialog>
    </div>
  );
}

const INITIAL_MESSAGE_WORDS = INITIAL_MESSAGE.split(" ");