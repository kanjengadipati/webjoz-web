"use client";
/* eslint-disable react-hooks/refs */

import React from "react";
import { useRouter } from "next/navigation";
import { buildFullContent } from "@/lib/build-full-content";
import { trackAdEvent } from "@/lib/ad-tracking";
import { applyBrandPalette } from "@/lib/apply-brand-palette";
import { loadCustomFontStorage, syncCustomFontStorage } from "@/lib/wizard-font-storage";
import { getPresets } from "@/lib/theme-presets";
import { sanitizeClassificationPair } from "./taxonomy";
import { enrichGeneratePayloadV2 } from "./taxonomy-v2";
import { isIndividualWizard, portfolioPayload } from "./portfolio-goal";
import { goToEditorOrSave } from "./wizard-save";
import { MAX_QUALITY_RETRIES, QUALITY_GATE_THRESHOLD, persistCustomFonts, pickCompatibleVariants } from "./wizard-theme-utils";
import { fallbackArchetypeForEntity, fallbackTypeForEntity } from "./archetype-meta";
import { archetypeForEntity, nextEntityFromArchetype } from "./entity";
import { saveWizardSnapshot } from "./wizard-persistence";
import { MOOD_OPTIONS, PENDING_KEY } from "./constants";
import type { PreviewData } from "./types";
import type { useWizardChat } from "./use-wizard-chat";
import type { useWizardPreview } from "./use-wizard-preview";
import type { useWizardDevice } from "./use-wizard-device";
import type { useWizardGenerate } from "./use-wizard-generate";
import type { useThemeDraft } from "./use-theme-draft";

export interface UseWizardActionsOptions {
  mode: "public" | "dashboard";
  router: ReturnType<typeof useRouter>;
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  generate: ReturnType<typeof useWizardGenerate>;
  themeDraft: ReturnType<typeof useThemeDraft>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  taxonomyV2: any;
  wizardLang: "id" | "en";
  isIndonesian: boolean;
  token: string | null;
  activeTenantId: string | number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createTenant?: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resolveBusinessTenant?: (...args: any[]) => any;
  onNeedAuth?: () => void;
  isSavingRef: React.MutableRefObject<boolean>;
  savedAndNavigatingRef: React.MutableRefObject<boolean>;
  mobileTransitionTimerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  pendingMobileScreenRef: React.MutableRefObject<"chat" | "loading" | "preview" | null>;
  pendingGenerateRef: React.MutableRefObject<(() => void) | null>;
  qualityRetryCountRef: React.MutableRefObject<number>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, fallback?: any, vars?: Record<string, string>) => any;
  pushToast: (msg: string, type?: "success" | "error" | "info") => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialDesignTokenRef: React.MutableRefObject<any>;
  styleSourceArchetypeRef: React.MutableRefObject<string | null>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  buildCurrentSnapshot: () => any;
  setSheetOpen: (open: boolean) => void;
  setShowUpgradeModal: (open: boolean) => void;
  setSuccessModalOpen: (open: boolean) => void;
  setDiscardEditsOpen: (open: boolean) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedStyleInfo: (info: any) => void;
}

export function useWizardActions({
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
}: UseWizardActionsOptions) {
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
        purpose: chat.sitePurposeRef.current || undefined,
        businessArchetype: chat.archetypeRef.current || undefined,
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
        const iid = chat.industryIdRef.current;
        // Arketipe diturunkan ulang dari (industri, pemilik) tepat saat dikirim,
        // supaya ganti industri/pemilik tidak meninggalkan arketipe lama.
        const industry = iid
          ? taxonomyV2?.groups?.flatMap((g: any) => g.industries).find((i: any) => i.id === iid)
          : undefined;
        const arch = (industry && archetypeForEntity(industry, ent)) ||
          chat.archetypeRef.current ||
          (!safePair.businessType ? fallbackArchetypeForEntity(ent) : undefined);
        const custom = chat.industryCustom || (!iid && safeBusinessSubType ? safeBusinessSubType : undefined);
        const base = (arch || iid)
          ? {
            archetype: arch || undefined,
            industry_id: iid || undefined,
            industry_custom: custom,
            industry_custom_ai: !iid && custom ? chat.aiIndustryCustom || undefined : undefined,
          }
          : enrichGeneratePayloadV2({ business_type: safeBusinessType, business_sub_type: safeBusinessSubType });
        return {
          ...base,
          entity: ent || undefined,
          purpose: chat.sitePurposeRef.current || undefined,
          online_only: chat.onlineOnlyRef.current ?? undefined,
        };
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
          // Personal brand berlaku juga untuk perorangan dengan usaha jasa/toko (mis. MUA).
          ...(chat.sitePurposeRef.current === "personal" && chat.portfolioGoalRef.current === "brand" && ent !== "organization"
            ? portfolioPayload(chat.portfolioDetails, "brand")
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
    if (!clean || chat.selectionLockRef.current) return;
    const chosenArch = chat.archetypeRef.current; // sebelum diisi cadangan, agar petunjuk AI tidak bias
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
    void chat.confirmCategory(clean, clean, {
      type: chat.businessType || fallbackType,
      archetypeHint: chosenArch,
      lang: wizardLang,
    });
  };

  const handleSelectMood = (mood: string) => {
    if (initialDesignTokenRef.current?.mood && initialDesignTokenRef.current.mood !== mood) {
      const prevLayout = initialDesignTokenRef.current.layout;
      if (prevLayout) {
        // Pertahankan pola layout (hero & varian section), tapi lepas palette/typography/theme_mode
        // agar mood baru yang menentukan estetika visual.
        initialDesignTokenRef.current = { layout: prevLayout, mood };
      } else {
        initialDesignTokenRef.current = null;
        styleSourceArchetypeRef.current = null;
        setSelectedStyleInfo(null);
      }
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
    const renderedToken: Record<string, any> | null | undefined =
      (preview.previewState === "result" ? themeDraft.previewToken : null) ??
      preview.previewData?.design_token;
    await goToEditorOrSave({
      token,
      mode,
      activeTenantId,
      createTenant,
      resolveBusinessTenant,
      onNeedAuth,
      router,
      t,
      pushToast,
      chat,
      preview,
      themeDraft,
      renderedToken,
      isSavingRef,
      savedAndNavigatingRef,
      setShowUpgradeModal,
    });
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
        if (serviceArea) nextContact.service_area = serviceArea;
        nextContent.contact = nextContact;
        return { ...prev, content: nextContent };
      });
      preview.setHasUnsavedEdits(true);
    }
  };

  return {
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
  };
}
