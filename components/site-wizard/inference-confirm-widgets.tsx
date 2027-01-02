"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Tag,
  ChevronDown,
  Check,
  Store,
  User,
  Star,
  MapPin,
  Pencil,
  ArrowRight,
  FileText,
  Phone,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { CustomSelect, SparkleGenAI, Button } from "webjoz-ui";
import { SUB_TYPE_ICONS, BIDANG_ICONS } from "./icons-map";
import { prefersReducedMotion, sanitizeWizardText } from "./helpers";
import { isIndividualWizard } from "./portfolio-goal";
import { WIZARD_MAX_DESCRIPTION, WIZARD_MAX_NAME, WIZARD_MAX_SHORT_TEXT } from "./types";
import { industrySelection, isEntityLocked, nextEntityFromArchetype } from "./entity";
import { archetypeToLegacyType } from "./archetype-meta";

const INFERENCE_CHIP_LIMIT = 5;

interface InferenceConfirmWidgetProps {
  isLocked: boolean;
  orderedSubTypes: { value: string; label: string; emoji: string }[];
  selectedSubType: string;
  categoryLabel?: string;
  onConfirmWithSubType: (subType: string) => void;
  onUnlockChips?: () => void;
  onChangeCategory: () => void;
  t: (key: string, fallback?: string) => string;
}

export function InferenceConfirmWidget({
  isLocked,
  orderedSubTypes,
  selectedSubType,
  categoryLabel,
  onConfirmWithSubType,
  onUnlockChips,
  onChangeCategory,
  t,
}: InferenceConfirmWidgetProps) {
  // Chips start collapsed — only selected chip shown until user taps "Pilih jenis lain"
  const [showOthers, setShowOthers] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [pending, setPending] = useState(selectedSubType);

  const selectedChip = orderedSubTypes.find((s) => s.value === selectedSubType);
  const otherChips = orderedSubTypes.filter((s) => s.value !== selectedSubType);

  const visibleOtherChips = showAll
    ? otherChips
    : otherChips.slice(0, INFERENCE_CHIP_LIMIT - 1);
  const hiddenCount = otherChips.length - (INFERENCE_CHIP_LIMIT - 1);

  const handleShowOthers = () => {
    setShowOthers(true);
    onUnlockChips?.();
  };

  const renderChip = (st: { value: string; label: string; emoji: string }, locked: boolean) => {
    const isSelected = pending === st.value;
    const SubIcon = SUB_TYPE_ICONS[st.value] ?? Tag;
    const labelText = t(`dashboard.wizard.subtypes.${st.value}`, st.label);
    return (
      <button
        key={st.value}
        type="button"
        title={labelText}
        onClick={() => {
          if (!locked) setPending(st.value);
        }}
        disabled={locked}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 active:scale-95 cursor-pointer max-w-full ${isSelected
          ? `border-primary/60 bg-primary/20 text-white ring-1 ring-primary/30 ${locked ? "opacity-80" : ""}`
          : `text-slate-300 border-white/[0.08] bg-white/[0.04] ${locked ? "opacity-35 cursor-default" : "hover:border-white/20 hover:text-white hover:bg-white/[0.08]"}`
          }`}
      >
        <SubIcon className={`w-3 h-3 shrink-0 ${isSelected ? "text-primary" : "text-slate-400"}`} />
        <span className="text-left">{labelText}</span>
        {isSelected && <span className="text-primary text-[10px] shrink-0">✓</span>}
      </button>
    );
  };

  return (
    <div className="animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-400 space-y-2">
      {/* Category breadcrumb */}
      {categoryLabel && selectedChip && (
        <div className="flex items-center gap-1 text-[10px] text-slate-500 mb-1">
          <span>{categoryLabel}</span>
          <span className="text-slate-600">→</span>
          <span className="text-slate-400">
            {t(`dashboard.wizard.subtypes.${selectedChip.value}`, selectedChip.label)}
          </span>
        </div>
      )}

      {/* Chips */}
      <div className="flex flex-wrap gap-1.5">
        {/* Always show selected chip */}
        {selectedChip && renderChip(selectedChip, isLocked)}

        {/* Other chips — only visible after user taps "Pilih jenis lain" and not locked */}
        {showOthers && !isLocked && visibleOtherChips.map((st) => renderChip(st, isLocked))}

        {showOthers && !isLocked && !showAll && hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium border border-white/[0.08] bg-white/[0.04] text-slate-400 hover:text-white hover:border-white/20 transition-all cursor-pointer"
          >
            <ChevronDown className="w-3 h-3" />
            +{hiddenCount} lainnya
          </button>
        )}
      </div>

      {/* Action links */}
      {!isLocked && (
        <div className="flex items-center gap-3">
          {/* Change sub-type within same category */}
          {!showOthers && (
            <button
              type="button"
              onClick={handleShowOthers}
              className="text-[10px] text-slate-500 hover:text-slate-300 underline underline-offset-2 transition-colors px-0.5"
            >
              {t("dashboard.wizard.changeSubType", "Pilih jenis lain")}
            </button>
          )}
          {/* Change category entirely — always visible when not locked */}
          <button
            type="button"
            onClick={onChangeCategory}
            className="text-[10px] text-slate-500 hover:text-slate-300 underline underline-offset-2 transition-colors px-0.5"
          >
            {t("dashboard.wizard.btnChangeCategory", "Ganti kategori")}
          </button>
        </div>
      )}
      {pending && (
        <Button
          type="button"
          onClick={() => onConfirmWithSubType(pending)}
          disabled={isLocked}
          className={`mt-2 w-full py-2 h-auto rounded-xl text-xs font-bold transition-all ${isLocked
            ? "bg-white/10 text-slate-500 cursor-not-allowed"
            : "bg-white text-slate-900 hover:bg-slate-100 cursor-pointer shadow-md"
            }`}
        >
          {t("dashboard.wizard.btnContinue", "Ya, lanjut")}
        </Button>
      )}
    </div>
  );
}

interface InferenceConfirmCardProps {
  chat: any;
  taxonomyV2: any;
  taxonomyV2Loading?: boolean;
  wizardLang: string;
  uiLang: string;
  skipAnimation?: boolean;
  onConfirm: (subType: string) => void;
  onChangeCategory: () => void;
  onOpenDataDetails?: () => void;
  t: (key: string, fallback?: string) => string;
}

export function InferenceConfirmCard({
  chat,
  taxonomyV2,
  taxonomyV2Loading = false,
  wizardLang,
  uiLang,
  skipAnimation = false,
  onConfirm,
  onChangeCategory,
  onOpenDataDetails,
  t,
}: InferenceConfirmCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState(chat.businessName || "");
  const [draftArea, setDraftArea] = useState(chat.serviceArea || "");
  const [draftIndustry, setDraftIndustry] = useState(chat.industryId || chat.businessSubType || "");
  const [draftDesc, setDraftDesc] = useState(chat.descriptionRef?.current || chat.description || "");
  const isLocked =
    chat.chatStage === "language" ||
    chat.chatStage === "mood" ||
    chat.chatStage === "brand-logo" ||
    chat.chatStage === "done";
  const fallbackTriggeredRef = useRef(false);

  const isV2Resolved = Boolean(
    taxonomyV2 &&
    chat.industryId &&
    taxonomyV2.groups?.some((g: any) => g.industries?.some((i: any) => i.id === chat.industryId)),
  );
  const isV1Resolved = Boolean(chat.businessType?.trim() && chat.businessSubType?.trim());
  const isCategoryResolved = isV2Resolved || isV1Resolved;

  // Jangan tampilkan card bila kategori gagal terselesaikan (mis. industryId kosong/tidak valid
  // atau taxonomyV2 gagal dimuat) — alihkan langsung ke pilihan chip kategori terbuka.
  useEffect(() => {
    if (isLocked || taxonomyV2Loading || isCategoryResolved || fallbackTriggeredRef.current) return;
    fallbackTriggeredRef.current = true;
    onChangeCategory();
  }, [isLocked, taxonomyV2Loading, isCategoryResolved, onChangeCategory]);

  const isEN = uiLang === "en";

  // Once the wizard moves past the confirmation card, close any open editor.
  useEffect(() => {
    if (isLocked) setEditing(null);
  }, [isLocked]);

  // Sinkronkan draftArea bila lokasi diubah dari luar kartu (mis. dialog "Lengkapi Data"),
  // supaya handleContinue tidak menimpa nilai baru dengan draft lama.
  useEffect(() => {
    setDraftArea(chat.serviceArea || "");
  }, [chat.serviceArea]);

  // Sinkronkan draftDesc setiap deskripsi berubah dari luar kartu (hasil AI, edit bubble chat).
  // Tanpa ini handleContinue menganggap draft lama sebagai edit user dan menimpa teks terbaru.
  useEffect(() => {
    const cur = chat.descriptionRef?.current || chat.description || "";
    if (cur) setDraftDesc(cur);
  }, [chat.description]);

  const effectiveBidangId = taxonomyV2
    ? taxonomyV2.groups.find((g: any) => g.industries.some((i: any) => i.id === chat.industryId))?.id ?? ""
    : "";
  const specLabel = (() => {
    if (taxonomyV2 && chat.industryId) {
      const ind = taxonomyV2.groups.flatMap((g: any) => g.industries).find((i: any) => i.id === chat.industryId);
      if (ind) return isEN ? ind.label_en || ind.label : ind.label_id || ind.label;
    }
    return chat.businessSubType || "-";
  })();

  const commitDrafts = useCallback(() => {
    // Baca deskripsi sebelum substitusi nama/area: kalau dibaca sesudahnya,
    // draftDesc yang masih berisi nama lama akan salah terdeteksi sebagai edit user.
    const oldDesc = chat.descriptionRef?.current || chat.description || "";
    const oldName = chat.businessName || "";
    const newName = draftName.trim();
    if (newName && newName !== oldName) {
      chat.setBusinessName(newName);
      const cur = chat.descriptionRef?.current || chat.description || "";
      if (cur && oldName) {
        const updated = cur.split(oldName).join(newName);
        chat.descriptionRef.current = updated;
        chat.setDescription(updated);
      }
    }
    const oldArea = chat.serviceArea || "";
    const newArea = draftArea.trim();
    if (newArea && newArea !== oldArea) {
      chat.setServiceArea(newArea);
      const cur = chat.descriptionRef?.current || chat.description || "";
      if (cur && oldArea) {
        const updated = cur.split(oldArea).join(newArea);
        chat.descriptionRef.current = updated;
        chat.setDescription(updated);
      }
    }
    const newDesc = draftDesc.trim();
    const descEditedByUser = Boolean(newDesc && newDesc !== oldDesc);
    if (descEditedByUser) {
      chat.setDescription(newDesc);
      if (chat.descriptionRef) chat.descriptionRef.current = newDesc;
      if (chat.setDescriptionSource) chat.setDescriptionSource("user");
    }

    // Perbarui deskripsi untuk kategori baru (termasuk cadangan template,
    // pencegah balasan basi, dan cek reset chat). Edit user di commit ini diutamakan,
    // tetapi deskripsi hasil poles AI sebelumnya (descriptionSource="user") boleh di-refresh.
    let refresh: Promise<boolean> = Promise.resolve(true);
    const refreshDescription = (label: string, type?: string) => {
      if (descEditedByUser || !label) return;
      refresh = chat.describeFromCategory(label, {
        type,
        archetypeHint: chat.archetypeRef?.current || undefined,
        lang: wizardLang === "en" ? "en" : "id",
        force: true,
      });
    };

    const allIndustries = taxonomyV2 ? taxonomyV2.groups.flatMap((g: any) => g.industries) : [];
    const matchedCatalogInd = draftIndustry && draftIndustry !== "__other__"
      ? allIndustries.find((i: any) => i.id === draftIndustry)
      : undefined;

    if (draftIndustry === "__other__" || (draftIndustry && !matchedCatalogInd)) {
      const customVal = sanitizeWizardText(
        draftIndustry === "__other__" ? (chat.industryCustom || "") : draftIndustry
      ).trim().slice(0, 80);
      const prevSub = chat.businessSubTypeRef?.current || chat.businessSubType || "";
      chat.setIndustryId("");
      chat.industryIdRef.current = "";
      if (customVal) {
        chat.setIndustryCustom(customVal);
        chat.setBusinessSubType(customVal);
        if (chat.businessSubTypeRef) chat.businessSubTypeRef.current = customVal;
        if (customVal !== prevSub) {
          refreshDescription(customVal, chat.businessTypeRef?.current || chat.businessType);
        }
      }
    } else if (matchedCatalogInd && matchedCatalogInd.id !== chat.industryId) {
      chat.setIndustryCustom("");
      chat.setIndustryId(matchedCatalogInd.id);
      chat.industryIdRef.current = matchedCatalogInd.id;
      const owner = isEntityLocked(chat.entitySource) ? chat.entity : null;
      const archetype = industrySelection(taxonomyV2.groups, matchedCatalogInd.id, owner, wizardLang === "en" ? "en" : "id")?.archetype ?? matchedCatalogInd.archetype;
      chat.setArchetype(archetype);
      chat.archetypeRef.current = archetype;
      chat.setEntityState((prev: any) => nextEntityFromArchetype(prev, archetype));
      const legacyType = archetypeToLegacyType(archetype);
      if (legacyType) {
        chat.setBusinessType(legacyType);
        chat.businessTypeRef.current = legacyType;
      }
      const newLabel = wizardLang === "en" ? matchedCatalogInd.label_en || matchedCatalogInd.label : matchedCatalogInd.label_id || matchedCatalogInd.label;
      chat.setBusinessSubType(newLabel);
      if (chat.businessSubTypeRef) chat.businessSubTypeRef.current = newLabel;
      refreshDescription(newLabel, legacyType || chat.businessTypeRef?.current);
    }
    return refresh;
  }, [chat, draftName, draftArea, draftDesc, draftIndustry, taxonomyV2, wizardLang]);

  const handleSaveEdits = useCallback(() => {
    commitDrafts();
    setEditing(null);
  }, [commitDrafts]);

  const handleContinue = useCallback(async () => {
    if (chat.isAnalyzingDescription) return;
    // Tunggu deskripsi selesai; batal bila chat di-reset.
    if (!(await commitDrafts())) return;
    // Hanya ID katalog yang diteruskan; teks custom (boleh mengandung titik) sudah disimpan commitDrafts.
    const isCatalogId = Boolean(
      taxonomyV2?.groups.some((g: any) => g.industries.some((i: any) => i.id === draftIndustry))
    );
    onConfirm(isCatalogId ? draftIndustry : "");
  }, [chat, commitDrafts, draftIndustry, taxonomyV2, onConfirm]);

  // Press Enter (when not editing a field) to confirm
  useEffect(() => {
    if (isLocked) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || editing !== null) return;
      // Jangan bajak Enter dari dialog (Lengkapi Data), field input, atau tombol yang sedang fokus.
      const el = e.target as HTMLElement | null;
      if (
        el?.closest?.(
          'input, textarea, select, button, a, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [role="listbox"], [role="menu"]'
        )
      ) {
        return;
      }
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isLocked, editing, handleContinue]);

  const hasDescription = Boolean(draftDesc || chat.description);
  const isEditingAll = editing === "all";
  const selectedInd = taxonomyV2 && draftIndustry && draftIndustry !== "__other__"
    ? taxonomyV2.groups?.flatMap((g: any) => g.industries ?? []).find((i: any) => i.id === draftIndustry)
    : null;
  const isPortfolioContext = isIndividualWizard({
    entity: chat.entity,
    archetype: selectedInd?.archetype ?? chat.archetype,
    businessType: chat.businessType,
  });
  const NameIcon = isPortfolioContext ? User : Store;
  const toOption = (g: any) => (i: any) => ({
    value: i.id as string,
    label: (isEN ? i.label_en || i.label : i.label_id || i.label) as string,
    sublabel: (isEN ? g.label_en || g.label : g.label_id || g.label) as string,
  });
  const allGroups: any[] = taxonomyV2?.groups ?? [];
  const isKnownDraftIndustry = Boolean(
    draftIndustry &&
    draftIndustry !== "__other__" &&
    allGroups.some((g) => g.industries?.some((i: any) => i.id === draftIndustry))
  );
  const customIndustryLabel =
    chat.industryCustom ||
    (draftIndustry && draftIndustry !== "__other__" && !isKnownDraftIndustry ? draftIndustry : "") ||
    (!chat.industryId ? chat.businessSubType || "" : "");
  const specOptions = [
    ...allGroups.filter((g) => g.id === effectiveBidangId).flatMap((g) => g.industries.map(toOption(g))),
    {
      value: "__other__",
      label: t("dashboard.wizard.otherIndustry", "Lainnya"),
    },
    ...allGroups.filter((g) => g.id !== effectiveBidangId).flatMap((g) => g.industries.map(toOption(g))),
  ];
  const activeIndustryKey = draftIndustry && draftIndustry !== "__other__" ? draftIndustry : (chat.industryId || chat.businessSubType || "");
  const SpecIcon = SUB_TYPE_ICONS[activeIndustryKey] ?? Star;
  const ProfileBoxIcon = SUB_TYPE_ICONS[activeIndustryKey] ?? BIDANG_ICONS[effectiveBidangId] ?? NameIcon;

  const handleResetEdits = () => {
    setDraftName(chat.businessName || "");
    setDraftArea(chat.serviceArea || "");
    setDraftIndustry(chat.industryId || chat.businessSubType || "");
    setDraftDesc(chat.descriptionRef?.current || chat.description || "");
    setEditing(null);
  };
  const purpose = chat.sitePurposeRef?.current ?? chat.sitePurpose;
  const goal = chat.portfolioGoalRef?.current ?? chat.portfolioGoal;

  const cardTitle = (() => {
    if (purpose === "personal") {
      if (goal === "both" || goal === "brand") {
        return t("dashboard.wizard.personalProfileReady", "Profil pribadi sudah siap!");
      }
      return t("dashboard.wizard.portfolioLooksGreat", "Profil portofolio sudah siap!");
    }
    if (purpose === "company_profile") {
      return t("dashboard.wizard.companyProfileReady", "Profil perusahaan sudah siap!");
    }
    if (purpose === "institution") {
      return t("dashboard.wizard.institutionProfileReady", "Profil instansi sudah siap!");
    }
    if (purpose === "business") {
      return t("dashboard.wizard.profileLooksGreat", "Profil bisnis sudah siap!");
    }
    return t(isPortfolioContext ? "dashboard.wizard.portfolioLooksGreat" : "dashboard.wizard.profileLooksGreat");
  })();

  const cardNameLabel = (() => {
    if (purpose === "company_profile") {
      return t("dashboard.wizard.cardCompanyName", "Nama Perusahaan");
    }
    if (purpose === "institution") {
      return t("dashboard.wizard.cardInstitutionName", "Nama Instansi");
    }
    return t(isPortfolioContext ? "dashboard.wizard.cardPortfolioName" : "dashboard.wizard.cardName");
  })();

  // Jangan `return null` di sini: hook di bawah harus selalu terpanggil dengan urutan yang sama.
  const isHidden = !isLocked && !isCategoryResolved;

  const activeLang: "id" | "en" =
    (chat.siteLanguageRef?.current ?? chat.siteLanguage) === "en"
      ? "en"
      : (chat.siteLanguageRef?.current ?? chat.siteLanguage) === "id"
        ? "id"
        : uiLang === "en"
          ? "en"
          : "id";

  const subText = isEditingAll
    ? (isEN ? "You can review and edit the details below." : "Anda dapat meninjau dan mengubah detail di bawah.")
    : t("dashboard.wizard.capturedInfo");
  const fullHeaderText = `${cardTitle}\n${subText}`;
  const noAnim = skipAnimation || isLocked || isEditingAll || prefersReducedMotion();
  const [typedCount, setTypedCount] = useState(() => (noAnim ? fullHeaderText.length : 0));

  useEffect(() => {
    if (isHidden) {
      setTypedCount(0);
      return;
    }
    if (noAnim) {
      setTypedCount(fullHeaderText.length);
      return;
    }
    setTypedCount(0);
    let intervalId: number | undefined;
    const delayId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setTypedCount((prev) => {
          if (prev >= fullHeaderText.length) {
            if (intervalId !== undefined) window.clearInterval(intervalId);
            return prev;
          }
          return Math.min(fullHeaderText.length, prev + 2);
        });
      }, 16);
    }, 280);
    return () => {
      window.clearTimeout(delayId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [fullHeaderText, noAnim, isHidden]);

  const typingDone = typedCount >= fullHeaderText.length;
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!typingDone || noAnim || isHidden) return;
    const raf = window.requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [typingDone, noAnim, isHidden]);
  const typedTitle = cardTitle.slice(0, Math.min(typedCount, cardTitle.length));
  const typedSub =
    typedCount > cardTitle.length + 1
      ? subText.slice(0, typedCount - (cardTitle.length + 1))
      : "";

  if (isHidden) return null;

  return (
    <div className={`${noAnim ? "" : "animate-in motion-reduce:animate-none fade-in zoom-in-[0.98] slide-in-from-bottom-3 duration-400 ease-out "}w-full max-w-lg mx-auto space-y-3`}>
      {/* AI Chat Bubble: Title + Captured Info (2 lines, typewriter) */}
      <div className="flex gap-2.5 justify-start">
        <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5 text-slate-900 shadow-xs">
          <SparkleGenAI className="w-[21px] h-[21px]" />
        </div>
        <div
          className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm text-slate-200 leading-relaxed flex items-center gap-2.5"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          <span className={`relative w-8 h-8 rounded-full bg-white/[0.14] border border-white/25 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(255,255,255,0.16)] ${noAnim ? "" : "animate-in motion-reduce:animate-none zoom-in-50 fade-in duration-300 ease-out"}`}>
            {!noAnim && (
              <span className="absolute inset-0 rounded-full border border-white/30 animate-ping [animation-iteration-count:1] [animation-duration:700ms]" />
            )}
            <Check className={`w-5 h-5 text-white stroke-[3] ${noAnim ? "" : "animate-in motion-reduce:animate-none zoom-in-75 fade-in duration-300 delay-75"}`} />
          </span>
          <div className="min-w-0">
            <div className="text-slate-100">{typedTitle}</div>
            {typedSub && <div className="text-slate-200 mt-0.5">{typedSub}</div>}
          </div>
        </div>
      </div>

      {/* Main Summary / Edit Container */}
      {typingDone && (
        <div
          ref={cardRef}
          className={`${noAnim ? "" : "animate-in motion-reduce:animate-none fade-in slide-in-from-bottom-2 duration-300 "}rounded-2xl border border-white/[0.08] bg-[#121316] p-4 sm:p-5 shadow-2xl relative overflow-hidden space-y-3.5`}
        >
          {isEditingAll ? (
            <div className="space-y-3">
              {/* Business / Portfolio Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400 block">
                  {cardNameLabel}
                </label>
                <div className="relative flex items-center">
                  <input
                    value={draftName}
                    maxLength={WIZARD_MAX_NAME}
                    onChange={(e) => setDraftName(sanitizeWizardText(e.target.value, "name"))}
                    onBlur={() => {
                      if (draftName.trim()) chat.setBusinessName(draftName.trim());
                    }}
                    placeholder={t(isPortfolioContext ? "dashboard.wizard.portfolioNamePlaceholder" : "dashboard.wizard.namePlaceholder")}
                    className="w-full px-3 py-2 pr-8 rounded-xl text-xs bg-white/[0.05] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
                  />
                  <Pencil className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 pointer-events-none" />
                </div>
              </div>

                {/* Satu pilihan yang bisa dicari; bidang hanya jadi keterangan tiap opsi */}
                {taxonomyV2 && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400 block">
                      {t("dashboard.wizard.cardSpec")}
                    </label>
                    <CustomSelect
                      value={isKnownDraftIndustry ? draftIndustry : "__other__"}
                      onChange={(val) => {
                        setDraftIndustry(val);
                        if (val === "__other__" && !chat.industryCustom && customIndustryLabel) {
                          chat.setIndustryCustom(customIndustryLabel);
                        }
                      }}
                      options={specOptions}
                      size="sm"
                      searchable
                      searchPlaceholder={isEN ? "Search business type..." : "Cari jenis usaha..."}
                      onCreateOption={(q) => {
                        const clean = sanitizeWizardText(q).trim().slice(0, 80);
                        if (!clean) return;
                        chat.setIndustryCustom(clean);
                        setDraftIndustry("__other__");
                      }}
                      createOptionLabel={(q) => (isEN ? `+ Use "${q}"` : `+ Gunakan "${q}"`)}
                      triggerClassName="border-white/10 bg-white/[0.05] text-white rounded-xl"
                      menuClassName="dark border-white/10 bg-[#16191E]/98 text-slate-200"
                    />
                  </div>
                )}

                {!isKnownDraftIndustry && (
                  <div className="relative flex items-center">
                    <input
                      value={chat.industryCustom || ""}
                      onChange={(e) => {
                        chat.setIndustryCustom(e.target.value);
                        setDraftIndustry("__other__");
                      }}
                      placeholder={isEN ? "Type category..." : "Ketik jenis usaha..."}
                      className="w-full px-3 py-1.5 rounded-xl text-xs bg-white/[0.05] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
                    />
                  </div>
                )}

                {/* Location */}
                <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400 block">
                  {t(isPortfolioContext ? "dashboard.wizard.cardPortfolioLocation" : "dashboard.wizard.cardLocation")}
                </label>
                <div className="relative flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
                  <input
                    value={draftArea}
                    maxLength={WIZARD_MAX_SHORT_TEXT}
                    onChange={(e) => setDraftArea(sanitizeWizardText(e.target.value, "area"))}
                    onBlur={() => {
                      if (draftArea.trim()) chat.setServiceArea(draftArea.trim());
                    }}
                    placeholder={t(isPortfolioContext ? "dashboard.wizard.portfolioLocationPlaceholder" : "dashboard.wizard.locationPlaceholder")}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-white/[0.05] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* AI Summary */}
              <div className="pt-3 border-t border-white/[0.08] space-y-1.5">
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                  <span className="text-xs font-semibold text-white">
                    {(chat.descriptionSource === "ai" || Boolean(chat.refinedText && chat.refinedText.trim()))
                      ? t("dashboard.wizard.cardDesc")
                      : (isEN ? "Your Description" : "Deskripsi Anda")}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={draftDesc}
                  disabled={chat.isAnalyzingDescription}
                  maxLength={WIZARD_MAX_DESCRIPTION}
                  onChange={(e) => setDraftDesc(sanitizeWizardText(e.target.value, "desc"))}
                  placeholder={
                    isEN
                      ? t("dashboard.wizard.descPlaceholder", "Brief description of your business...")
                      : t("dashboard.wizard.descPlaceholder", "Deskripsi singkat tentang bisnismu...")
                  }
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white/[0.05] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors resize-none leading-relaxed"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Top: Category Icon + Name + 3 Pills */}
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 w-16 h-16 rounded-2xl border border-white/10 bg-white/[0.04] flex items-center justify-center">
                  <ProfileBoxIcon className="w-7 h-7 text-zinc-200 stroke-[1.75]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="text-base font-bold text-white leading-snug truncate">
                      {draftName || chat.businessName || "—"}
                    </div>
                    {!isLocked && (
                      <div
                        role="group"
                        aria-label={isEN ? "Website language" : "Bahasa website"}
                        className="shrink-0 inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5"
                      >
                        {(["id", "en"] as const).map((lang) => {
                          const selected = activeLang === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => chat.handleSelectSiteLanguageInline?.(lang)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase transition-colors cursor-pointer ${selected
                                ? "bg-white text-zinc-950"
                                : "text-zinc-400 hover:text-white"
                                }`}
                            >
                              {lang}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-zinc-200">
                      <SpecIcon className="w-2.5 h-2.5 text-zinc-300 shrink-0" />
                      <span className="truncate max-w-[135px]">{specLabel || "—"}</span>
                    </span>
                    {(draftArea || chat.serviceArea) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-zinc-200">
                        <MapPin className="w-2.5 h-2.5 text-zinc-300 shrink-0" />
                        <span className="truncate max-w-[100px]">{draftArea || chat.serviceArea}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* AI Summary Row */}
              {(hasDescription || editing === "desc") && (
                <div className="pt-3.5 border-t border-white/[0.08] flex items-start gap-3">
                  <FileText className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        {(chat.descriptionSource === "ai" || Boolean(chat.refinedText && chat.refinedText.trim()))
                          ? t("dashboard.wizard.cardDesc")
                          : (isEN ? "Your Description" : "Deskripsi Anda")}
                      </span>
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => setEditing(editing === "desc" ? null : "desc")}
                          aria-label={editing === "desc" ? t("dashboard.wizard.btnDone") : t("dashboard.wizard.btnEdit")}
                          title={editing === "desc" ? t("dashboard.wizard.btnDone") : t("dashboard.wizard.btnEdit")}
                          className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 p-1 -m-1 rounded-md"
                        >
                          {editing === "desc" ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                    {editing === "desc" ? (
                      <textarea
                        autoFocus
                        rows={2}
                        value={draftDesc}
                        disabled={chat.isAnalyzingDescription}
                        maxLength={WIZARD_MAX_DESCRIPTION}
                        onChange={(e) => setDraftDesc(sanitizeWizardText(e.target.value, "desc"))}
                        placeholder={
                          isEN
                            ? t("dashboard.wizard.descPlaceholder", "Brief description of your business...")
                            : t("dashboard.wizard.descPlaceholder", "Deskripsi singkat tentang bisnismu...")
                        }
                        className="mt-1.5 w-full px-3 py-2 rounded-xl text-xs bg-white/[0.05] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors resize-none leading-relaxed"
                      />
                    ) : (
                      <p className="mt-1 text-xs text-zinc-400 leading-relaxed break-words">
                        {draftDesc || chat.description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Add more business/profile details Row */}
              {!isLocked && (() => {
                const isPortfolio = isIndividualWizard({
                  entity: chat.entity,
                  archetype: chat.archetype,
                  businessType: chat.businessType,
                });
                const hasPortfolioData = Boolean(
                  chat.portfolioDetailsConfirmed && (
                    chat.whatsapp ||
                    chat.email ||
                    chat.portfolioDetails?.cvUrl ||
                    chat.portfolioDetails?.ownerRole ||
                    chat.portfolioDetails?.ownerExperience ||
                    chat.portfolioDetails?.ownerSkills?.some(Boolean) ||
                    chat.portfolioDetails?.ownerProjects?.some((p: { title: string }) => p.title) ||
                    chat.portfolioDetails?.ownerGithub ||
                    chat.portfolioDetails?.ownerLinkedIn
                  )
                );
                const hasBusinessData = Boolean(chat.whatsapp && chat.serviceArea && chat.sellingPoints?.some(Boolean));
                const hasData = isPortfolio ? hasPortfolioData : hasBusinessData;
                const DataIcon = isPortfolio ? FileText : Phone;
                const shortSub = isPortfolio
                  ? (isEN ? "CV, role, skills, WhatsApp and more" : "CV, peran, keahlian, WhatsApp & lainnya")
                  : (isEN ? "WhatsApp, products, strengths and more" : "WhatsApp, produk, keunggulan & lainnya");
                return (
                  <button
                    type="button"
                    onClick={() => onOpenDataDetails?.()}
                    className="w-full pt-3.5 border-t border-white/[0.08] flex items-center gap-3 text-left group cursor-pointer"
                  >
                    <DataIcon className="w-4 h-4 text-zinc-300 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white group-hover:text-zinc-200 transition-colors">
                          {isPortfolio
                            ? t("dashboard.wizard.fillDataPortfolioTitle", "Lengkapi Profil & CV")
                            : t("dashboard.wizard.fillDataBizTitle", "Lengkapi Data Bisnis")}
                        </span>
                        {hasData && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-zinc-200">
                            <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            {t("dashboard.wizard.fillDataDone", "Sudah dilengkapi")}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400 truncate">{shortSub}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-zinc-200 transition-colors shrink-0" />
                  </button>
                );
              })()}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3.5 border-t border-white/[0.08]">
            {isEditingAll ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetEdits}
                disabled={isLocked}
                className="flex-1 py-2.5 px-5 h-auto rounded-xl text-xs font-semibold border border-white/15 bg-white/[0.02] text-white hover:border-white/35 hover:bg-white/[0.07] active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t("dashboard.wizard.btnReset", isEN ? "Reset" : "Reset")}</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing("all")}
                disabled={isLocked}
                className={`flex-1 py-2.5 px-5 h-auto rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 ${isLocked
                  ? "border-white/10 text-zinc-500 cursor-not-allowed opacity-50"
                  : "border-white/15 bg-white/[0.02] text-white hover:border-white/35 hover:bg-white/[0.07] active:scale-95 cursor-pointer"
                  }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{t("dashboard.wizard.btnEditProfile", isEN ? "Edit profile" : "Ubah profil")}</span>
              </Button>
            )}
            <Button
              type="button"
              onClick={isEditingAll ? handleSaveEdits : handleContinue}
              disabled={isLocked || chat.isAnalyzingDescription}
              className={`flex-1 py-2.5 px-5 h-auto rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${isLocked
                ? "bg-white/10 text-zinc-500 cursor-not-allowed shadow-none"
                : "bg-white text-zinc-950 hover:bg-zinc-100 active:scale-95 cursor-pointer"
                }`}
            >
              {isEditingAll ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{t("dashboard.wizard.btnSave", isEN ? "Save" : "Simpan")}</span>
                </>
              ) : (
                <>
                  <span>{t("dashboard.wizard.btnContinue")}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
