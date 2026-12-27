"use client";
/* eslint-disable react-hooks/refs */

import { hideEmptySections } from "@/lib/section-status";
import { WIZARD_PRESETS } from "./presets";
import React, { useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Badge, Dialog, Button, MoonIcon, SunIcon } from 'webjoz-ui';
import { resolveSiteTheme } from "@/components/templates/helpers";
import { useRouter } from "next/navigation";
import { request } from "@/lib/api/client";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  HelpCircle,
  Monitor,
  Palette,
  Pencil,
  ShoppingBag,
  Smartphone,
  Tablet,
  Tag,
  User,
  UtensilsCrossed,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { SparkleIcon, SparkleGenAI } from "@/components/sparkle-icon";

import { AudioProcessingCard } from "./audio-processing-card";
import { useToast } from "@/components/toast-provider";
import { buildFullContent } from "@/lib/build-full-content";
import { trackAdEvent } from "@/lib/ad-tracking";
import { SiteWizardProps, PreviewData } from "./types";
import { PENDING_KEY, MOOD_OPTIONS, INITIAL_MESSAGE } from './constants';
import { applyBrandPalette } from "@/lib/apply-brand-palette";
import {
  clearCustomFontStorage,
  loadCustomFontStorage,
  syncCustomFontStorage,
  restoreCustomFontUrls,
  dataUrlToBlob,
} from "@/lib/wizard-font-storage";
import { FEATURE_FLAGS } from "@/lib/feature-flags";
import { BrandPanel, BrandSheet } from "./brand-panel";
import { getRecommendedMoods, sortMoodsByRecommendation } from "./mood-recommendations";
import { getPresets } from "@/lib/theme-presets";
import {
  groupIdOfIndustry,
  groupsForEntity,
  industryHasArchetype,
  buildSubTypeChips,
  toggleUserEntity,
  nextEntityFromArchetype,
} from './entity';
import { fallbackArchetypeForEntity, fallbackTypeForEntity } from "./archetype-meta";
import { useTaxonomy, useTaxonomyV2 } from "@/hooks/use-taxonomy";
import { selectTemplate, formatText, generateSubdomain, generateSlug, getTemplatePool, generateDescriptionFromBusinessName, preloadTemplate, resolveBusinessName } from './helpers';
import { AnimatedCheck, AnimatedEllipsis, PURPOSE_ICON_MAP } from "./wizard-ui";
import { MAX_QUALITY_RETRIES, QUALITY_GATE_THRESHOLD, persistCustomFonts, pickCompatibleVariants } from "./wizard-theme-utils";
import { sanitizeClassificationPair, categoryI18nKey, normalizeLegacyType } from "./taxonomy";
import { enrichGeneratePayloadV2 } from "./taxonomy-v2";
import {
  loadWizardSnapshot,
  saveWizardSnapshot,
  clearWizardSnapshot,
  snapshotHasProgress,
  savePendingUpgradeDraft,
} from "./wizard-persistence";
import type { WizardResumeSnapshot } from "./wizard-persistence";
import { WizardUpgradeModal } from "./wizard-upgrade-modal";
import { useWizardChat } from "./use-wizard-chat";
import { useWizardPreview } from "./use-wizard-preview";
import { useWizardDevice } from "./use-wizard-device";
import { useWizardGenerate } from "./use-wizard-generate";
import { useWizardSession } from "./use-wizard-session";
import { useWizardActions } from "./use-wizard-actions";
import { useThemeDraft } from "./use-theme-draft";
import {
  isEmptyOverrides,
  mergeThemeOverrides,
  ensureReadableText,
} from "@/lib/theme-overrides";
import { PreviewCanvas } from "./preview-canvas";
import { MobileActionBar } from "./mobile-action-bar";
import { BusinessDetailsSheet } from "./business-details-sheet";
import { LoadingModal } from "./loading-modal";
import { buildLoadingChecklist } from "./constants";
import { buildWizardSnapshot } from "./wizard-snapshot";
import { goToEditorOrSave } from "./wizard-save";
import { WizardErrorModal } from "./error-modal";
import { RecommendationDropdown } from "./recommendation-dropdown";
import { WizardSuccessToast } from "./success-toast";
import { useI18n } from "@/lib/i18n/context";
import { MoodCard, preloadMoodSvgs } from './mood-card';

export { type SiteWizardProps };
import { SUB_TYPE_ICONS, BIDANG_ICONS } from "./icons-map";
import { InferenceConfirmWidget, InferenceConfirmCard } from "./inference-confirm-widgets";
import { PreparingWebsiteLoader } from "./preparing-loader";
import { WizardStepProgressBar } from "./chat/wizard-step-progress";
import { WizardMessageList } from "./chat/wizard-message-list";
import { WizardModals } from "./wizard-modals";
import { WizardPreviewPane } from "./wizard-preview-pane";
import { WizardResumeBanner } from "./chat/wizard-resume-banner";
import { WizardChatFooter } from "./chat/wizard-chat-footer";
import { WizardChatInput } from "./chat/wizard-chat-input";
import { BrandLogoWidget } from "./chat/brand-logo-widget";
import { PurposeChipsWidget, PersonalSubgoalChipsWidget, BusinessKindChipsWidget } from "./chat/purpose-chips-widget";
import { archetypeChipsForPurpose } from "./archetype-meta";
import { PortfolioDetailsSheet } from "./portfolio-details-sheet";
import { isIndividualWizard, portfolioPayload } from './portfolio-goal';

const ExampleShowcaseModal = dynamic(
  () => import("./chat/example-showcase-modal").then((m) => m.ExampleShowcaseModal),
  { ssr: false }
);
const ExampleThumbnailCard = dynamic(
  () => import("./chat/example-thumbnail-card").then((m) => m.ExampleThumbnailCard),
  { ssr: false }
);

export function SiteWizard({
  mode,
  token,
  activeTenantId,
  createTenant,
  resolveBusinessTenant,
  onNeedAuth,
  initialBusinessType,
  initialBusinessSubType,
  initialPreset,
  initialDesignToken,
}: SiteWizardProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { t, locale, isIndonesian } = useI18n();

  const chat = useWizardChat({ businessType: initialBusinessType, businessSubType: initialBusinessSubType, preset: initialPreset });
  // Entry-point landing (?for=...): show that kind of example first in the inspiration panel.
  const focusGroup: string | undefined = initialPreset ? WIZARD_PRESETS[initialPreset].showcaseGroup : undefined;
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
  const [desktopBrandPanelOpen, setDesktopBrandPanelOpen] = useState(false);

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
  // Resume draft state is managed by useWizardSession below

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

      // Section opsional yang tetap kosong disembunyikan, bukan tampil sebagai blok kosong.
      const mergedPreview: PreviewData = {
        content: enrichedContent,
        design_token: hideEmptySections(finalToken, enrichedContent),
        template_id: templateId,
      };

      // Riwayat menyimpan versi MENTAH supaya Reset dan resume punya dasar yang bersih.
      const historyEntry: PreviewData = { ...mergedPreview, design_token: hideEmptySections(rawToken, enrichedContent) };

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
  const resumeSnapshotProgress =
    chat.messages.length > 1 ||
    Boolean(chat.businessName) ||
    Boolean(preview.previewData);

  const buildCurrentSnapshot = React.useCallback(
    () =>
      buildWizardSnapshot({
        resumeSnapshotProgress,
        chat,
        preview,
        baseThemeToken,
        themeApplied: themeDraft.applied,
      }),
    [
      resumeSnapshotProgress,
      chat,
      preview,
      baseThemeToken,
      themeDraft.applied,
    ],
  );

  // Debounced autosave — setiap kali ada progress baru di chat
  React.useEffect(() => {
    if (!resumeSnapshotProgress) return;
    const timeoutId = setTimeout(() => {
      const snapshot = buildCurrentSnapshot();
      if (snapshot) saveWizardSnapshot(snapshot);
    }, 600);
    return () => clearTimeout(timeoutId);
  }, [resumeSnapshotProgress, buildCurrentSnapshot]);

  // Immediate save saat tema berubah supaya palette/font tidak hilang kalau user refresh
  const prevAppliedRef = React.useRef(themeDraft.applied);
  React.useEffect(() => {
    if (prevAppliedRef.current !== themeDraft.applied) {
      prevAppliedRef.current = themeDraft.applied;
      syncCustomFontStorage(themeDraft.applied.typography);
      const snapshot = buildCurrentSnapshot();
      if (snapshot) {
        saveWizardSnapshot(snapshot);
        try {
          const raw = localStorage.getItem(PENDING_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            parsed.previewDesignToken = snapshot.preview?.designToken ?? parsed.previewDesignToken;
            localStorage.setItem(PENDING_KEY, JSON.stringify(parsed));
          }
        } catch { /* noop */ }
      }
    }
  }, [themeDraft.applied, buildCurrentSnapshot]);

  // Flush snapshot on beforeunload — jangan simpan ulang kalau sedang navigasi setelah save
  React.useEffect(() => {
    const handleBeforeUnload = () => {
      if (savedAndNavigatingRef.current) return;
      const snapshot = buildCurrentSnapshot();
      if (snapshot) saveWizardSnapshot(snapshot);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [buildCurrentSnapshot]);

  const {
    handleBack,
    handleLogoApplied,
    handleBrandColorApplied,
    handleCancelGenerationError,
    handleRetryGeneration,
    runGenerate,
    handleGenerate,
    handleSendText,
    handleSelectSubType,
    handleSelectCustomIndustry,
    handleSelectMood,
    handleStartGeneration,
    handleConfirmInference,
    handleGoToEditor,
    handleDetailsSheetSave,
  } = useWizardActions({
    mode,
    router,
    chat,
    preview,
    device,
    generate,
    themeDraft,
    taxonomyV2,
    wizardLang,
    isIndonesian,
    token,
    activeTenantId,
    createTenant,
    resolveBusinessTenant,
    onNeedAuth,
    isSavingRef,
    savedAndNavigatingRef,
    mobileTransitionTimerRef,
    pendingMobileScreenRef,
    pendingGenerateRef,
    qualityRetryCountRef,
    t,
    pushToast,
    initialDesignTokenRef,
    styleSourceArchetypeRef,
    buildCurrentSnapshot,
    setSheetOpen,
    setShowUpgradeModal,
    setSuccessModalOpen,
    setDiscardEditsOpen,
    setSelectedStyleInfo,
  });

  // ── Resume/state persistence ─────────────────────────────────────────────
  const {
    resumeDraft,
    setResumeDraft,
    resumeSavedText,
    isResumedRef,
    handleResume,
    handleStartFresh,
  } = useWizardSession({
    chat,
    preview,
    device,
    themeDraft,
    runGenerate,
    setSelectedStyleInfo,
    initialDesignTokenRef,
    styleSourceArchetypeRef,
    t,
  });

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
        className={`absolute inset-0 z-20 flex h-full w-full shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar shadow-xl transition-transform duration-300 ease-out md:relative md:inset-auto md:z-10 md:w-[410px] lg:w-[430px] md:translate-x-0 ${
          FEATURE_FLAGS.THEME_PANEL && preview.previewState === "result" && !desktopBrandPanelOpen ? "md:hidden" : ""
        } ${device.isMobile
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
            <WizardMessageList
              chat={chat}
              device={device}
              preview={preview}
              locale={locale}
              t={t}
              taxonomyV2={taxonomyV2}
              taxonomyV2Loading={taxonomyV2Loading}
              getIndustryLabel={getIndustryLabel}
              dynamicSubTypes={dynamicSubTypes}
              dynamicBusinessTypes={dynamicBusinessTypes}
              pickerEntity={pickerEntity}
              wizardLang={wizardLang}
              uiLang={uiLang}
              isIndonesian={isIndonesian}
              recommendedMoods={recommendedMoods}
              isResumedRef={isResumedRef}
              setSheetOpen={setSheetOpen}
              editingMessageId={editingMessageId}
              editingText={editingText}
              setEditingText={setEditingText}
              editTextareaRef={editTextareaRef}
              handleStartEdit={handleStartEdit}
              handleCancelEdit={handleCancelEdit}
              handleSaveEdit={handleSaveEdit}
              handleConfirmInference={handleConfirmInference}
              handleSelectSubType={handleSelectSubType}
              handleSelectCustomIndustry={handleSelectCustomIndustry}
              handleSelectMood={handleSelectMood}
              handleStartGeneration={handleStartGeneration}
              handleLogoApplied={handleLogoApplied}
              handleBrandColorApplied={handleBrandColorApplied}
              customSubTypeOpen={customSubTypeOpen}
              setCustomSubTypeOpen={setCustomSubTypeOpen}
              customSubTextInput={customSubTextInput}
              setCustomSubTextInput={setCustomSubTextInput}
              setShowPortfolioDetailsSheet={setSheetOpen}
              pushToast={pushToast}
            />

              {/* Floating Example Thumbnail Popup — hovers above chat input */}
              {mode === "public" &&
                preview.previewState === "wireframe" &&
                chat.chatStage === "name" &&
                chat.messages.length <= 1 &&
                !chat.isInitialTyping &&
                !dismissedExamplePopup && (
                  <div className="pointer-events-none absolute inset-x-3 bottom-1 z-30 animate-in fade-in slide-in-from-bottom-3 duration-500">
                    <div className="pointer-events-auto">
                      <ExampleThumbnailCard
                        focusGroup={focusGroup}
                        onSeeAll={() => {
                          setExamplesModalInitialTab(focusGroup);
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
      <WizardPreviewPane
        chat={chat}
        preview={preview}
        device={device}
        themeDraft={themeDraft}
        fullPagePreviewOpen={fullPagePreviewOpen}
        setFullPagePreviewOpen={setFullPagePreviewOpen}
        themeSheetOpen={themeSheetOpen}
        setThemeSheetOpen={setThemeSheetOpen}
        desktopBrandPanelOpen={desktopBrandPanelOpen}
        setDesktopBrandPanelOpen={setDesktopBrandPanelOpen}
        showEditPublishHint={showEditPublishHint}
        setShowEditPublishHint={setShowEditPublishHint}
        isIndonesian={isIndonesian}
        setShowRekomendasiHint={setShowRekomendasiHint}
        setRegenModalOpen={setRegenModalOpen}
        isInlineEditing={isInlineEditing}
        setIsInlineEditing={setIsInlineEditing}
        previewContainerRef={previewContainerRef}
        writtenCharCount={writtenCharCount}
        sectionSnippet={sectionSnippet}
        loadingPlan={loadingPlan}
        successModalOpen={successModalOpen}
        setSuccessModalOpen={setSuccessModalOpen}
        handleGoToEditor={handleGoToEditor}
        onBack={handleBack}
        t={t}
      />

      <WizardModals
        chat={chat}
        preview={preview}
        device={device}
        generate={generate}
        themeDraft={themeDraft}
        baseThemeToken={baseThemeToken}
        recommendedMoods={recommendedMoods}
        themeSheetOpen={themeSheetOpen}
        setThemeSheetOpen={setThemeSheetOpen}
        fullPagePreviewOpen={fullPagePreviewOpen}
        showEditPublishHint={showEditPublishHint}
        setShowEditPublishHint={setShowEditPublishHint}
        isInlineEditing={isInlineEditing}
        sheetOpen={sheetOpen}
        setSheetOpen={setSheetOpen}
        showUpgradeModal={showUpgradeModal}
        setShowUpgradeModal={setShowUpgradeModal}
        showExamplesModal={showExamplesModal}
        setShowExamplesModal={setShowExamplesModal}
        examplesModalInitialTab={examplesModalInitialTab}
        setDismissedExamplePopup={setDismissedExamplePopup}
        setSelectedStyleInfo={setSelectedStyleInfo}
        initialDesignTokenRef={initialDesignTokenRef}
        styleSourceArchetypeRef={styleSourceArchetypeRef}
        initialBusinessSubType={initialBusinessSubType}
        initialBusinessType={initialBusinessType}
        isIndonesian={isIndonesian}
        t={t}
        pushToast={pushToast}
        handleCancelGenerationError={handleCancelGenerationError}
        handleRetryGeneration={handleRetryGeneration}
        handleGoToEditor={handleGoToEditor}
        handleLogoApplied={handleLogoApplied}
        handleBrandColorApplied={handleBrandColorApplied}
        handleThemeMoodSelect={handleThemeMoodSelect}
        handleDetailsSheetSave={handleDetailsSheetSave}
      />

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