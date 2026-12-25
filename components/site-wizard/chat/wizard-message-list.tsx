"use client";
/* eslint-disable react-hooks/refs */

import React from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  HelpCircle,
  Monitor,
  Palette,
  Pencil,
  ShoppingBag,
  Tag,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Badge, Dialog, Input } from "webjoz-ui";
import { SparkleIcon, SparkleGenAI } from "@/components/sparkle-icon";
import { AudioProcessingCard } from "../audio-processing-card";
import { MOOD_OPTIONS } from "../constants";
import { getRecommendedMoods, sortMoodsByRecommendation } from "../mood-recommendations";
import {
  groupIdOfIndustry,
  groupsForEntity,
  groupsForArchetype,
  industrySelection,
  isEntityLocked,
  industryHasArchetype,
  buildSubTypeChips,
  toggleUserEntity,
  nextEntityFromArchetype,
} from "../entity";
import { archetypeToLegacyType, fallbackArchetypeForEntity, fallbackTypeForEntity } from "../archetype-meta";
import { categoryI18nKey, normalizeLegacyType } from "../taxonomy";
import { formatText, prefersReducedMotion } from "../helpers";
import { TypingText } from "./typing-text";
import { isIndividualWizard } from "../portfolio-goal";
import { AnimatedCheck, AnimatedEllipsis, PURPOSE_ICON_MAP } from "../wizard-ui";
import { MoodCard } from "../mood-card";
import { SUB_TYPE_ICONS, BIDANG_ICONS } from "../icons-map";
import { InferenceConfirmWidget, InferenceConfirmCard } from "../inference-confirm-widgets";
import { PreparingWebsiteLoader } from "../preparing-loader";
import { BrandLogoWidget } from "./brand-logo-widget";
import { PurposeChipsWidget, PersonalSubgoalChipsWidget, BusinessKindChipsWidget } from "./purpose-chips-widget";
import { archetypeChipsForPurpose } from "../archetype-meta";
import type { useWizardChat } from "../use-wizard-chat";
import type { useWizardDevice } from "../use-wizard-device";
import type { useWizardPreview } from "../use-wizard-preview";
import type { useTaxonomyV2 } from "@/hooks/use-taxonomy";

export interface WizardMessageListProps {
  chat: ReturnType<typeof useWizardChat>;
  device: ReturnType<typeof useWizardDevice>;
  preview: ReturnType<typeof useWizardPreview>;
  locale: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, fallback?: any) => any;
  taxonomyV2: ReturnType<typeof useTaxonomyV2>["data"];
  taxonomyV2Loading: boolean;
  getIndustryLabel: ReturnType<typeof useTaxonomyV2>["getIndustryLabel"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dynamicSubTypes: Record<string, any[]>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dynamicBusinessTypes: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pickerEntity: any;
  wizardLang: string;
  uiLang: "id" | "en";
  isIndonesian: boolean;
  recommendedMoods: string[];
  isResumedRef: React.RefObject<boolean>;
  setSheetOpen: (open: boolean) => void;
  editingMessageId: string | null;
  editingText: string;
  setEditingText: (val: string) => void;
  editTextareaRef: React.RefObject<HTMLTextAreaElement | null>;
  handleStartEdit: (id: string, currentText: string) => void;
  handleCancelEdit: () => void;
  handleSaveEdit: (id: string) => void;
  handleConfirmInference: (confirmed: boolean) => void;
  handleSelectSubType: (subType: string) => void;
  handleSelectCustomIndustry: (text: string) => void;
  handleSelectMood: (mood: string) => void;
  handleStartGeneration: () => void;
  handleLogoApplied: (url: string, paletteMap: Record<string, string>, themeMode: "light" | "dark") => void;
  handleBrandColorApplied: (paletteMap: Record<string, string>, themeMode: "light" | "dark") => void;
  customSubTypeOpen: boolean;
  setCustomSubTypeOpen: (open: boolean) => void;
  customSubTextInput: string;
  setCustomSubTextInput: (val: string) => void;
  setShowPortfolioDetailsSheet: (open: boolean) => void;
  onRetryAudio?: () => void;
  onRetryDescription?: () => void;
  pushToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function WizardMessageList({
  chat,
  device,
  preview,
  locale,
  t,
  taxonomyV2,
  taxonomyV2Loading,
  getIndustryLabel,
  dynamicSubTypes,
  dynamicBusinessTypes,
  pickerEntity,
  wizardLang,
  uiLang,
  isIndonesian,
  recommendedMoods,
  isResumedRef,
  setSheetOpen,
  editingMessageId,
  editingText,
  setEditingText,
  editTextareaRef,
  handleStartEdit,
  handleCancelEdit,
  handleSaveEdit,
  handleConfirmInference,
  handleSelectSubType,
  handleSelectCustomIndustry,
  handleSelectMood,
  handleStartGeneration,
  handleLogoApplied,
  handleBrandColorApplied,
  customSubTypeOpen,
  setCustomSubTypeOpen,
  customSubTextInput,
  setCustomSubTextInput,
  setShowPortfolioDetailsSheet,
  pushToast,
}: WizardMessageListProps) {
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [categoryQuery, setCategoryQuery] = React.useState("");
  // Satu pintu untuk semua chip industri: id, archetype, dan jenis usaha selalu berubah bersama.
  const selectIndustry = (id: string) => {
    const owner = isEntityLocked(chat.entitySource) ? chat.entity : null;
    const picked = industrySelection(taxonomyV2?.groups, id, owner, uiLang);
    if (!picked) return;
    chat.setIndustryId(picked.id);
    chat.industryIdRef.current = picked.id;
    chat.setArchetype(picked.archetype);
    chat.archetypeRef.current = picked.archetype;
    chat.setEntityState((prev) => nextEntityFromArchetype(prev, picked.archetype));
    const legacyType = archetypeToLegacyType(picked.archetype);
    if (legacyType) {
      chat.setBusinessType(legacyType);
      chat.businessTypeRef.current = legacyType;
    }
    handleSelectSubType(picked.label);
  };

  // ── Auto-scroll ────────────────────────────────────────────────────────────
  // Satu rAF per perubahan, tanpa smooth saat mengetik (smooth yang direstart tiap
  // karakter membuat layar tertinggal). Hanya mengikuti bila user memang di dekat
  // dasar chat, jadi membaca ke atas tidak "ditarik" turun.
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const stickRef = React.useRef(true);
  const rafRef = React.useRef<number | null>(null);
  const prevCountRef = React.useRef(chat.messages.length);

  const scrollToBottom = React.useCallback((smooth: boolean) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = scrollRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    });
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    };
    const follow = () => {
      if (stickRef.current) scrollToBottom(false);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    // Keyboard mobile / input yang membesar mengubah tinggi area chat.
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(follow) : null;
    ro?.observe(el);
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    vv?.addEventListener("resize", follow);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      vv?.removeEventListener("resize", follow);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [scrollToBottom]);

  React.useEffect(() => {
    const msgs = chat.messages;
    const last = msgs[msgs.length - 1];
    const countChanged = msgs.length !== prevCountRef.current;
    prevCountRef.current = msgs.length;
    if (countChanged && last?.sender === "user") stickRef.current = true;
    if (!stickRef.current) return;
    scrollToBottom(countChanged && !last?.isTyping);
  }, [chat.messages, chat.chatStage, chat.isAnalyzingDescription, scrollToBottom]);

  // Dipanggil <TypingText> tiap teks bertambah (messages tidak lagi berubah per tick).
  const followTyping = React.useCallback(() => {
    if (stickRef.current) scrollToBottom(false);
  }, [scrollToBottom]);

  // Deskripsi sudah dikirim / di-skip → chip tujuan & jenis usaha tidak boleh lagi diubah.
  const descSubmitted =
    chat.isAnalyzingDescription || chat.messages.some((msg) => msg.id.startsWith("user-desc-"));

  return (
              <div ref={scrollRef} className={`flex-1 overflow-y-auto px-4 py-5 space-y-4 ${device.isMobile ? (device.mobileScreen === "preview" ? "pb-28" : "pb-6") : "md:pb-8"}`}>
                {chat.messages.map((m) => {
                  if (m.widget === "purpose-chips") {
                    const isLocked =
                      (chat.chatStage !== "purpose" &&
                      chat.chatStage !== "business-kind" &&
                      chat.chatStage !== "personal-subgoal" &&
                      chat.chatStage !== "description") ||
                      descSubmitted;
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
                    const isLocked = (chat.chatStage !== "personal-subgoal" && chat.chatStage !== "description") || descSubmitted;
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
                    const isLocked = (chat.chatStage !== "business-kind" && chat.chatStage !== "description") || descSubmitted;
                    return (
                      <BusinessKindChipsWidget
                        key={m.id}
                        isLocked={isLocked}
                        selectedKind={
                          chat.archetypeHint === "retail_catalog"
                            // Draf lama tanpa pilihan online/retail: jangan tampil seolah "Toko Online" dipilih.
                            ? chat.onlineOnly === false ? "retail_catalog_physical" : chat.onlineOnly === true ? "retail_catalog" : null
                            : chat.archetypeHint || null
                        }
                        chips={archetypeChipsForPurpose("business")}
                        t={t}
                        onSelect={(archetypeId) => !isLocked && chat.handleSelectBusinessKind(archetypeId)}
                      />
                    );
                  }

                  if (m.widget === "name-confirm") {
                    const isLocked = !chat.awaitingNameConfirm;
                    return (
                      <div key={m.id} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400 space-y-3">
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
                    // Lock begitu wizard maju ke langkah berikutnya (jangan pakai siteLanguage: sudah punya default)
                    const isLocked =
                      chat.chatStage === "language" ||
                      chat.chatStage === "mood" ||
                      chat.chatStage === "brand-logo" ||
                      chat.chatStage === "done";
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

                    // Jika AI memberikan saran alternatif (konflik/ragu) dan user belum minta pilih manual,
                    // tampilkan 2–4 chip rekomendasi AI saja + tombol "Pilih kategori lain" untuk fallback.
                    const rawAlts = chat.inferenceResult?.alternatives ?? [];
                    if (taxonomyV2 && rawAlts.length > 0 && !chat.manualPicker) {
                      const candidateIds = Array.from(new Set([...(hintId ? [hintId] : []), ...rawAlts])).slice(0, 4);
                      const allIndustries = taxonomyV2.groups.flatMap((g) => g.industries);
                      const altIndustries = candidateIds
                        .map((id) => allIndustries.find((ind) => ind.id === id))
                        .filter((ind): ind is NonNullable<typeof ind> => Boolean(ind));
                      if (altIndustries.length > 0) {
                        return (
                          <div key={m.id} className="space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="flex flex-wrap gap-2">
                              {altIndustries.map((ind) => {
                                const label = uiLang === "en" ? (ind.label_en || ind.label_id) : (ind.label_id || ind.label_en);
                                const isChosen = chat.industryId === ind.id;
                                return (
                                  <button
                                    key={ind.id}
                                    type="button"
                                    disabled={isLocked}
                                    onClick={() => !isLocked && selectIndustry(ind.id)}
                                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                                      isChosen
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "bg-white/[0.08] text-slate-200 hover:bg-white/[0.15] border border-white/10"
                                    } disabled:opacity-40`}
                                  >
                                    {ind.emoji && <span>{ind.emoji}</span>}
                                    <span>{label}</span>
                                  </button>
                                );
                              })}
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => chat.setManualPicker(true)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-slate-400 hover:text-slate-200 bg-transparent hover:bg-white/[0.06] border border-dashed border-white/15 transition-all cursor-pointer"
                                >
                                  <span>{uiLang === "en" ? "Other categories" : "Pilih kategori lain"}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      }
                    }

                    // Hitung kandidat industri dari archetype (sebelum memutuskan perlu step Bidang atau tidak)
                    const archetypeIndustries = (currentArchetype && taxonomyV2)
                      ? taxonomyV2.groups.flatMap((g) => g.industries).filter((i) => industryHasArchetype(i, currentArchetype))
                      : [];
                    const v1SubTypes = chat.businessType ? (dynamicSubTypes[chat.businessType] ?? []) : [];
                    const totalCandidates = taxonomyV2
                      ? archetypeIndustries.length || v1SubTypes.length
                      : v1SubTypes.length;

                    // Ketika archetype sudah diketahui (mis. Toko Online, Kuliner, Jasa) dan user tidak
                    // membuka picker manual, langsung tampilkan 10 sub-kategori terpopuler tanpa step Bidang.
                    const showTopSubtypesDirect = Boolean(taxonomyV2 && currentArchetype && !chat.manualPicker && !selectedBidang);
                    const needsBidangStep = !!taxonomyV2 && !showTopSubtypesDirect && (chat.manualPicker || !currentArchetype);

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

                    // Archetype sudah diketahui: tampilkan bidang yang relevan dulu, kecuali user minta semua.
                    const bidangSplit = !chat.manualPicker && currentArchetype
                      ? groupsForArchetype(filteredGroups, currentArchetype, groupIdOfIndustry(filteredGroups, hintId))
                      : { primary: filteredGroups, rest: [] };

                    const bidangChips = bidangSplit.primary.map((g) => ({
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
                        subTypes = showTopSubtypesDirect ? chipResult.items.slice(0, 10) : chipResult.items;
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
                      <div key={m.id} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400">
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
                            {bidangSplit.rest.length > 0 && (
                              <button
                                type="button"
                                onClick={() => chat.setManualPicker(true)}
                                className="text-[10px] text-slate-500 hover:text-slate-300 underline mb-2"
                              >
                                {t("dashboard.wizard.allBidang", "Lihat semua bidang →")}
                              </button>
                            )}
                          </>
                        )}

                        {/* Daftar sedang dipersempit ke satu archetype (chip jenis usaha / inferensi parsial) tanpa step
      Bidang: sediakan jalan keluar ke grid penuh, supaya petunjuk yang meleset tidak menjebak user. */}
                        {!!taxonomyV2 && !isLocked && !needsBidangStep && !!currentArchetype && archetypeIndustries.length > 0 && (
                          <div className="flex items-center gap-2 mb-2 animate-in motion-reduce:animate-none fade-in duration-200">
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
                            <div className="flex items-center gap-2 mb-2 animate-in motion-reduce:animate-none fade-in duration-200">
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
                                      selectIndustry(st.value);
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

                          {!isLocked && showTopSubtypesDirect && (
                            <button
                              type="button"
                              onClick={() => {
                                setCategoryQuery("");
                                setCategoryModalOpen(true);
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-dashed border-white/20 bg-white/[0.03] text-slate-300 hover:border-white/40 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
                            >
                              <span>{isIndonesian ? "Kategori lainnya..." : "Other categories..."}</span>
                            </button>
                          )}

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
                      <div key={m.id} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400 space-y-2">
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
                      <div key={m.id} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400 space-y-2">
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
                    const tcBidangSplit = !chat.manualPicker && tcArchetype
                      ? groupsForArchetype(tcFilteredGroups, tcArchetype, groupIdOfIndustry(tcFilteredGroups, tcIndustryId))
                      : { primary: tcFilteredGroups, rest: [] };
                    const tcBidangChips = tcBidangSplit.primary.map((g) => ({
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
                      <div key={m.id} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400 space-y-2.5">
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
                          <div ref={chat.subTypeRef} className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-1 duration-300">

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
                                {tcBidangSplit.rest.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => chat.setManualPicker(true)}
                                    className="text-[10px] text-slate-500 hover:text-slate-300 underline mb-2"
                                  >
                                    {t("dashboard.wizard.allBidang", "Lihat semua bidang →")}
                                  </button>
                                )}
                              </>
                            )}
                            {tcEffectiveBidang && tcNeedsBidang && (() => {
                              const bg = tcBidangChips.find((b) => b.value === tcEffectiveBidang);
                              return (
                                <div className="flex items-center gap-2 mb-2 animate-in motion-reduce:animate-none fade-in duration-200">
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
                                        selectIndustry(st.value);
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
                      <div key={m.id} className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"} w-full animate-in motion-reduce:animate-none fade-in duration-200`}>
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
                        onClick={m.isTyping ? chat.skipTyping : undefined}
                        title={m.isTyping ? "Klik untuk menampilkan teks lengkap" : undefined}
                        className={`${m.isTyping ? "cursor-pointer " : ""}max-w-[78%] rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${moodCfgMsg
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
                                  <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate-300" />
                                )}
                                {chipsCount > 0 && (
                                  <span className="flex flex-nowrap items-center gap-1.5 my-2 overflow-x-auto no-scrollbar">
                                    {chipsCount >= 1 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in motion-reduce:animate-none fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
                                      >
                                        <AnimatedCheck animate={chat.isInitialTyping} />
                                        {t("dashboard.wizard.greetingChipFree", isIndonesian ? "Gratis" : "Free")}
                                      </Badge>
                                    )}
                                    {chipsCount >= 2 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in motion-reduce:animate-none fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
                                      >
                                        <AnimatedCheck animate={chat.isInitialTyping} />
                                        {t("dashboard.wizard.greetingChipFast", isIndonesian ? "Cepat" : "Fast")}
                                      </Badge>
                                    )}
                                    {chipsCount >= 3 && (
                                      <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 rounded-full border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold normal-case tracking-normal text-slate-200 whitespace-nowrap animate-in motion-reduce:animate-none fade-in zoom-in-95 slide-in-from-bottom-1 duration-300"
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
                                      <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate-300" />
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
                            ) : m.isTyping ? (
                              <TypingText id={m.id} isUser={isUser} onGrow={followTyping} />
                            ) : (
                              formatText(messageText, isUser)
                            )}
                            {m.id === "init" && chat.isInitialTyping && (
                              <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate-300" />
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
                        {hasSkip && chat.chatStage === "description" && !chat.isInitialTyping && !descSubmitted && (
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

                      {!isUser && isEditableDesc && !chat.isInitialTyping && !m.isTyping && !m.isPreparing && (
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
                  <div className="flex gap-2.5 justify-start animate-in motion-reduce:animate-none fade-in duration-200">
                    <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5 text-slate-900 shadow-xs">
                      <SparkleGenAI className="w-[21px] h-[21px]" />
                    </div>
                    <div
                      className="rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5"
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)" }}
                    >
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none" />
                    </div>
                  </div>
                )}

                {chat.isProcessingAudio && (
                  <AudioProcessingCard businessName={chat.businessName} />
                )}

                <div ref={chat.chatEndRef} />

                <Dialog
                  open={categoryModalOpen}
                  onOpenChange={setCategoryModalOpen}
                  title={isIndonesian ? "Cari Kategori Usaha" : "Search Business Category"}
                  className="bg-slate-950 border-white/10 text-white max-w-md"
                >
                    <div className="space-y-3 pt-1">
                      <Input
                        autoFocus
                        value={categoryQuery}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCategoryQuery(e.target.value)}
                        placeholder={isIndonesian ? "Ketik usaha Anda, mis. buku, skincare, kopi..." : "Type your business, e.g. books, skincare, coffee..."}
                        className="bg-white/[0.06] border-white/15 text-white placeholder:text-slate-400"
                      />
                      <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                        {(() => {
                          const q = categoryQuery.trim().toLowerCase();
                          const currentArch = chat.archetypeRef?.current || chat.archetype;
                          const all = taxonomyV2 ? taxonomyV2.groups.flatMap((g) => g.industries) : [];
                          const matched = all
                            .filter((ind) => {
                              if (!q) return !currentArch || industryHasArchetype(ind, currentArch);
                              const hay = [
                                ind.label_id,
                                ind.label_en,
                                ...(ind.aliases_id || []),
                                ...(ind.aliases_en || []),
                              ]
                                .filter(Boolean)
                                .join(" ")
                                .toLowerCase();
                              return hay.includes(q);
                            })
                            .sort((a, b) => {
                              const aMatch = currentArch && industryHasArchetype(a, currentArch) ? 0 : 1;
                              const bMatch = currentArch && industryHasArchetype(b, currentArch) ? 0 : 1;
                              if (aMatch !== bMatch) return aMatch - bMatch;
                              return (a.rank ?? 999) - (b.rank ?? 999);
                            })
                            .slice(0, 30);

                          if (matched.length === 0 && q) {
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setCategoryModalOpen(false);
                                  handleSelectCustomIndustry(categoryQuery.trim());
                                }}
                                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium bg-primary/15 border border-primary/40 text-white hover:bg-primary/25 transition-colors cursor-pointer"
                              >
                                {isIndonesian ? `Gunakan "${categoryQuery.trim()}"` : `Use "${categoryQuery.trim()}"`}
                              </button>
                            );
                          }

                          return matched.map((ind) => {
                            const label = uiLang === "en" ? (ind.label_en || ind.label_id) : (ind.label_id || ind.label_en);
                            return (
                              <button
                                key={ind.id}
                                type="button"
                                onClick={() => {
                                  setCategoryModalOpen(false);
                                  selectIndustry(ind.id);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer text-left"
                              >
                                {ind.emoji && <span className="shrink-0">{ind.emoji}</span>}
                                <span>{label}</span>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                </Dialog>
              </div>
  );
}
