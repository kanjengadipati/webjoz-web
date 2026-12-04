"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Tag,
  ChevronDown,
  Check,
  Store,
  User,
  Shirt,
  Briefcase,
  Star,
  MapPin,
  Pencil,
  ArrowRight,
  FileText,
  Phone,
  CloudUpload,
} from "lucide-react";
import { CustomSelect, SparkleGenAI, Button } from "webjoz-ui";
import { SUB_TYPE_ICONS } from "./icons-map";
import { generateDescriptionFromBusinessName } from "./helpers";
import { isIndividualWizard } from "./portfolio-goal";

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
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 active:scale-95 cursor-pointer max-w-full ${
          isSelected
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
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-400 space-y-2">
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
          className={`mt-2 w-full py-2 h-auto rounded-xl text-xs font-bold transition-all ${
            isLocked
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
  const [draftBidang, setDraftBidang] = useState<string>("");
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

  const effectiveBidangId =
    draftBidang ||
    (taxonomyV2
      ? taxonomyV2.groups.find((g: any) => g.industries.some((i: any) => i.id === chat.industryId))?.id ?? ""
      : "");
  const bidangLabel = (() => {
    if (taxonomyV2 && effectiveBidangId) {
      const g = taxonomyV2.groups.find((gr: any) => gr.id === effectiveBidangId);
      if (g) return isEN ? g.label_en || g.label : g.label_id || g.label;
    }
    if (taxonomyV2 && chat.archetype) {
      const g = taxonomyV2.groups.find((gr: any) => gr.industries.some((i: any) => i.id === chat.industryId));
      if (g) return isEN ? g.label_en || g.label : g.label_id || g.label;
    }
    return chat.businessType || "-";
  })();

  const specLabel = (() => {
    if (taxonomyV2 && chat.industryId) {
      const ind = taxonomyV2.groups.flatMap((g: any) => g.industries).find((i: any) => i.id === chat.industryId);
      if (ind) return isEN ? ind.label_en || ind.label : ind.label_id || ind.label;
    }
    return chat.businessSubType || "-";
  })();

  const FieldIcon =
    effectiveBidangId === "fashion" ||
    specLabel.toLowerCase().includes("fashion") ||
    specLabel.toLowerCase().includes("baju") ||
    specLabel.toLowerCase().includes("pakaian")
      ? Shirt
      : Briefcase;

  const handleContinue = useCallback(() => {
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
    const oldDesc = chat.descriptionRef?.current || chat.description || "";
    const newDesc = draftDesc.trim();
    if (newDesc && newDesc !== oldDesc) {
      chat.setDescription(newDesc);
      if (chat.descriptionRef) chat.descriptionRef.current = newDesc;
      if (chat.setDescriptionSource) chat.setDescriptionSource("user");
    }
    if (draftIndustry === "__other__") {
      chat.setIndustryId("");
      chat.industryIdRef.current = "";
    } else if (draftIndustry && draftIndustry !== chat.industryId) {
      if (draftIndustry.includes(".")) {
        chat.setIndustryId(draftIndustry);
        chat.industryIdRef.current = draftIndustry;
        if (taxonomyV2) {
          const ind = taxonomyV2.groups.flatMap((g: any) => g.industries).find((i: any) => i.id === draftIndustry);
          if (ind) {
            chat.setArchetype(ind.archetype);
            chat.archetypeRef.current = ind.archetype;
            const newLabel = wizardLang === "en" ? ind.label_en || ind.label : ind.label_id || ind.label;
            if (chat.descriptionSource !== "user" && !newDesc) {
              const refreshed = generateDescriptionFromBusinessName(
                chat.businessName || "",
                { subType: newLabel },
                wizardLang === "en" ? "en" : "id"
              );
              if (refreshed) {
                chat.descriptionRef.current = refreshed;
                chat.setDescription(refreshed);
              }
            }
          }
        }
      } else {
        chat.setBusinessSubType(draftIndustry);
        if (chat.descriptionSource !== "user" && !newDesc) {
          const refreshed = generateDescriptionFromBusinessName(
            chat.businessName || "",
            { subType: draftIndustry },
            wizardLang === "en" ? "en" : "id"
          );
          if (refreshed) {
            chat.descriptionRef.current = refreshed;
            chat.setDescription(refreshed);
          }
        }
      }
    }
    const selectedValue = draftIndustry && draftIndustry !== "__other__" ? draftIndustry : "";
    onConfirm(selectedValue);
  }, [chat, draftName, draftArea, draftDesc, draftIndustry, draftBidang, taxonomyV2, wizardLang, onConfirm]);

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
  const purpose = chat.sitePurposeRef?.current ?? chat.sitePurpose;
  const goal = chat.portfolioGoalRef?.current ?? chat.portfolioGoal;

  const cardTitle = (() => {
    if (purpose === "personal") {
      if (goal === "both") {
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

  if (!isLocked && !isCategoryResolved) return null;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-400 w-full max-w-lg mx-auto">
      <div className="rounded-3xl border border-white/[0.08] bg-[#121316] p-5 sm:p-6 shadow-2xl relative overflow-hidden">
        {/* Subtle ambient corner highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-white/[0.025] blur-2xl"
        />

        {/* Header: large circle icon + title inline */}
        <div className="relative flex items-center gap-3.5 pb-4 mb-2 border-b border-white/[0.08]">
          <div className="shrink-0 w-12 h-12 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center">
            <Check className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-white leading-snug tracking-tight">
              {cardTitle}
            </h3>
            <p className="text-[13px] text-zinc-400 leading-snug mt-0.5">
              {t("dashboard.wizard.capturedInfo")}
            </p>
          </div>
        </div>

        {/* Captured Items List */}
        <div className="relative space-y-0.5">
          {/* 1. Business / Portfolio Name */}
          <div className="flex items-center justify-between gap-3 py-2.5 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <NameIcon className="w-[18px] h-[18px] text-zinc-300 shrink-0" />
              <span className="text-sm text-zinc-400">
                {cardNameLabel}
              </span>
            </div>
            {!isEditingAll && (
              <button
                type="button"
                onClick={() => !isLocked && setEditing(editing === "name" ? null : "name")}
                disabled={isLocked}
                className={`text-sm text-right font-semibold truncate max-w-[55%] transition-colors ${
                  isLocked ? "text-zinc-300 cursor-default" : "text-white hover:text-primary cursor-pointer"
                }`}
                title={editing === "name" ? (isEN ? "Close" : "Tutup") : (isEN ? "Click to edit" : "Klik untuk ubah")}
              >
                {draftName || chat.businessName || "—"}
              </button>
            )}
          </div>
          {(editing === "name" || isEditingAll) && (
            <div className="pb-2 px-1 pl-8">
              <input
                autoFocus={editing === "name"}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => {
                  if (draftName.trim()) chat.setBusinessName(draftName.trim());
                  if (editing === "name") setEditing(null);
                }}
                placeholder={t(isPortfolioContext ? "dashboard.wizard.portfolioNamePlaceholder" : "dashboard.wizard.namePlaceholder")}
                className="w-full px-3 py-1.5 rounded-xl text-xs bg-white/[0.06] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
              />
            </div>
          )}

          {/* 2. Field (Bidang) */}
          <div className="flex items-center justify-between gap-3 py-2.5 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <FieldIcon className="w-[18px] h-[18px] text-zinc-300 shrink-0" />
              <span className="text-sm text-zinc-400">
                {t("dashboard.wizard.cardBidang")}
              </span>
            </div>
            {!isEditingAll && (
              <button
                type="button"
                onClick={() => !isLocked && setEditing(editing === "bidang" ? null : "bidang")}
                disabled={isLocked}
                className={`text-sm text-right font-semibold truncate max-w-[55%] transition-colors ${
                  isLocked ? "text-zinc-300 cursor-default" : "text-white hover:text-primary cursor-pointer"
                }`}
                title={editing === "bidang" ? (isEN ? "Close" : "Tutup") : (isEN ? "Click to edit" : "Klik untuk ubah")}
              >
                {bidangLabel || "—"}
              </button>
            )}
          </div>
          {(editing === "bidang" || isEditingAll) && taxonomyV2 && (
            <div className="pb-2 px-1 pl-8">
              <CustomSelect
                value={
                  draftBidang ||
                  (taxonomyV2.groups.find((g: any) => g.industries.some((i: any) => i.id === chat.industryId))?.id ?? "")
                }
                onChange={(val) => {
                  setDraftBidang(val);
                  const group = taxonomyV2?.groups.find((g: any) => g.id === val);
                  const first = group?.industries?.[0]?.id;
                  setDraftIndustry(first || "");
                  if (editing === "bidang") setEditing(null);
                }}
                options={taxonomyV2.groups.map((g: any) => ({
                  value: g.id,
                  label: isEN ? g.label_en || g.label : g.label_id || g.label,
                }))}
                size="sm"
                triggerClassName="border-white/10 bg-white/[0.06] text-white rounded-xl"
                menuClassName="dark border-white/10 bg-[#16191E]/98 text-slate-200"
              />
            </div>
          )}

          {/* 3. Specialty (Spesialisasi) */}
          <div className="flex items-center justify-between gap-3 py-2.5 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <Star className="w-[18px] h-[18px] text-zinc-300 shrink-0" />
              <span className="text-sm text-zinc-400">
                {t("dashboard.wizard.cardSpec")}
              </span>
            </div>
            {!isEditingAll && (
              <button
                type="button"
                onClick={() => !isLocked && setEditing(editing === "spec" ? null : "spec")}
                disabled={isLocked}
                className={`text-sm text-right font-semibold truncate max-w-[55%] transition-colors ${
                  isLocked ? "text-zinc-300 cursor-default" : "text-white hover:text-primary cursor-pointer"
                }`}
                title={editing === "spec" ? (isEN ? "Close" : "Tutup") : (isEN ? "Click to edit" : "Klik untuk ubah")}
              >
                {specLabel || "—"}
              </button>
            )}
          </div>
          {(editing === "spec" || isEditingAll) && taxonomyV2 && (
            <div className="pb-2 px-1 pl-8 space-y-1.5">
              <CustomSelect
                value={draftIndustry || "__other__"}
                onChange={(val) => {
                  setDraftIndustry(val);
                  if (editing === "spec") setEditing(null);
                }}
                options={[
                  ...taxonomyV2.groups
                    .filter((g: any) => !draftBidang || g.id === draftBidang)
                    .flatMap((g: any) => g.industries)
                    .filter((i: any) => (!draftBidang && chat.archetype ? i.archetype === chat.archetype : true))
                    .map((i: any) => ({
                      value: i.id,
                      label: isEN ? i.label_en || i.label : i.label_id || i.label,
                    })),
                  {
                    value: "__other__",
                    label: chat.industryCustom
                      ? `${chat.industryCustom} (${isEN ? "AI Suggestion" : "Saran AI"})`
                      : t("dashboard.wizard.otherIndustry", "Lainnya (ketik spesialisasi)..."),
                  },
                ]}
                size="sm"
                triggerClassName="border-white/10 bg-white/[0.06] text-white rounded-xl"
                menuClassName="dark border-white/10 bg-[#16191E]/98 text-slate-200"
              />
              {draftIndustry === "__other__" && (
                <div className="relative flex items-center">
                  <input
                    autoFocus={editing === "spec"}
                    value={chat.industryCustom || ""}
                    onChange={(e) => chat.setIndustryCustom(e.target.value)}
                    placeholder={t("dashboard.wizard.otherIndustry", "Ketik spesialisasi...")}
                    className="w-full px-3 py-1.5 pr-8 rounded-xl text-xs bg-white/[0.06] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
                  />
                  {chat.industryCustom && (
                    <SparkleGenAI className="w-3.5 h-3.5 text-primary absolute right-2.5 pointer-events-none" />
                  )}
                </div>
              )}
            </div>
          )}

          {/* 4. Location / Domicile */}
          <div className="flex items-center justify-between gap-3 py-2.5 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <MapPin className="w-[18px] h-[18px] text-zinc-300 shrink-0" />
              <span className="text-sm text-zinc-400">
                {t(isPortfolioContext ? "dashboard.wizard.cardPortfolioLocation" : "dashboard.wizard.cardLocation")}
              </span>
            </div>
            {!isEditingAll && (
              <button
                type="button"
                onClick={() => !isLocked && setEditing(editing === "area" ? null : "area")}
                disabled={isLocked}
                className={`text-sm text-right font-semibold truncate max-w-[55%] transition-colors ${
                  isLocked ? "text-zinc-300 cursor-default" : "text-white hover:text-primary cursor-pointer"
                }`}
                title={editing === "area" ? (isEN ? "Close" : "Tutup") : (isEN ? "Click to edit" : "Klik untuk ubah")}
              >
                {draftArea || chat.serviceArea || "—"}
              </button>
            )}
          </div>
          {(editing === "area" || isEditingAll) && (
            <div className="pb-2 px-1 pl-8">
              <input
                autoFocus={editing === "area"}
                value={draftArea}
                onChange={(e) => setDraftArea(e.target.value)}
                onBlur={() => {
                  if (draftArea.trim()) chat.setServiceArea(draftArea.trim());
                  if (editing === "area") setEditing(null);
                }}
                placeholder={t(isPortfolioContext ? "dashboard.wizard.portfolioLocationPlaceholder" : "dashboard.wizard.locationPlaceholder")}
                className="w-full px-3 py-1.5 rounded-xl text-xs bg-white/[0.06] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors"
              />
            </div>
          )}

          {/* 5. Description — AI Highlight Box */}
          {(hasDescription || isEditingAll || editing === "desc") && (
            <div className="!mt-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-start gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center">
                  <SparkleGenAI className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white leading-snug">
                      {t("dashboard.wizard.cardDesc")}
                    </span>
                    {!isLocked && !isEditingAll && (
                      <button
                        type="button"
                        onClick={() => setEditing(editing === "desc" ? null : "desc")}
                        aria-label={editing === "desc" ? t("dashboard.wizard.btnDone") : t("dashboard.wizard.btnEdit")}
                        title={editing === "desc" ? t("dashboard.wizard.btnDone") : t("dashboard.wizard.btnEdit")}
                        className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 p-1 -m-1 rounded-md"
                      >
                        {editing === "desc" ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t("dashboard.wizard.btnDone")}</span>
                          </>
                        ) : (
                          <Pencil className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                  {editing === "desc" || isEditingAll ? (
                    <textarea
                      autoFocus={editing === "desc"}
                      rows={3}
                      value={draftDesc}
                      onChange={(e) => setDraftDesc(e.target.value)}
                      placeholder={
                        isEN
                          ? t("dashboard.wizard.descPlaceholder", "Brief description of your business...")
                          : t("dashboard.wizard.descPlaceholder", "Deskripsi singkat tentang bisnismu...")
                      }
                      className="mt-2 w-full px-3 py-2 rounded-xl text-xs bg-white/[0.06] text-white border border-white/10 focus:border-white/30 focus:outline-none transition-colors resize-none leading-relaxed"
                    />
                  ) : (
                    <p className="mt-1.5 text-[13px] text-zinc-300 leading-relaxed break-words">
                      {draftDesc || chat.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Lengkapi Data — entry point (opsional, direkomendasikan) ── */}
        {!isLocked && (() => {
          const isPortfolio = isIndividualWizard({
            entity: chat.entity,
            archetype: chat.archetype,
            businessType: chat.businessType,
          });
          // Hanya dihitung "lengkap" bila user sendiri yang menyimpan dialog; isian prefill AI tidak.
          const hasPortfolioData = Boolean(
            chat.portfolioDetailsConfirmed && (
            chat.whatsapp ||
            chat.email ||
            chat.portfolioDetails?.cvUrl ||
            chat.portfolioDetails?.ownerRole ||
            chat.portfolioDetails?.ownerExperience ||
            chat.portfolioDetails?.ownerSkills?.some(Boolean) ||
            chat.portfolioDetails?.ownerGithub ||
            chat.portfolioDetails?.ownerLinkedIn
            )
          );
          const hasBusinessData = Boolean(chat.whatsapp && chat.serviceArea && chat.sellingPoints?.some(Boolean));
          const hasData = isPortfolio ? hasPortfolioData : hasBusinessData;
          const hintText = isPortfolio
            ? (isEN
                ? "Complete your profile & upload CV so AI builds your sections using real data."
                : "Lengkapi profil & upload CV agar AI menyusun section karya, keahlian, dan tombol kontak sesuai data asli Anda.")
            : (isEN
                ? "Add your WhatsApp, strengths & proof so AI builds more accurate copy & sections."
                : "Tambahkan nomor WA, keunggulan, & bukti kepercayaan agar AI menyusun konten dan section yang tepat sasaran.");
          const DataIcon = isPortfolio ? FileText : Phone;
          return (
            <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] border border-white/[0.08]">
                  <DataIcon className="h-4 w-4 text-zinc-200" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white leading-snug">
                      {isPortfolio
                        ? t("dashboard.wizard.fillDataPortfolioTitle", "Lengkapi Profil & CV")
                        : t("dashboard.wizard.fillDataBizTitle", "Lengkapi Data Bisnis")}
                    </span>
                    {hasData ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/20">
                        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {t("dashboard.wizard.fillDataDone", "Sudah dilengkapi")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/[0.08] px-2.5 py-0.5 text-[11px] font-medium leading-tight text-zinc-300">
                        {t("dashboard.wizard.fillDataBadge", "Disarankan")}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13px] text-zinc-400 leading-relaxed">{hintText}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenDataDetails?.()}
                className="w-full rounded-full border border-white/[0.12] bg-white/[0.04] py-2.5 px-4 text-[13px] font-semibold text-white hover:bg-white/[0.09] hover:border-white/25 transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2"
              >
                {hasData ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <CloudUpload className="w-4 h-4 text-zinc-200 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {hasData
                    ? t("dashboard.wizard.fillDataBtnUpdate", "Perbarui Data")
                    : t("dashboard.wizard.fillDataBtnOpen", "Lengkapi Sekarang")}
                </span>
              </button>
            </div>
          );
        })()}

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-4 mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditing(editing ? null : "all")}
            disabled={isLocked}
            className={`min-w-[116px] sm:min-w-[132px] px-5 py-3 h-auto rounded-full text-sm font-semibold border transition-all flex items-center justify-center gap-2 ${
              isLocked
                ? "border-white/10 text-zinc-500 cursor-not-allowed opacity-50"
                : isEditingAll
                ? "border-white/30 bg-white/10 text-white hover:bg-white/15 cursor-pointer"
                : "border-white/15 bg-white/[0.02] text-white hover:border-white/35 hover:bg-white/[0.07] active:scale-95 cursor-pointer"
            }`}
          >
            {isEditingAll ? <Check className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
            <span>
              {isEditingAll
                ? t("dashboard.wizard.btnDone")
                : t("dashboard.wizard.btnEdit")}
            </span>
          </Button>
          <Button
            type="button"
            onClick={handleContinue}
            disabled={isLocked}
            className={`flex-1 py-3 px-6 h-auto rounded-full text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
              isLocked
                ? "bg-white/10 text-zinc-500 cursor-not-allowed shadow-none"
                : "bg-white text-zinc-950 hover:bg-zinc-100 active:scale-95 cursor-pointer"
            }`}
          >
            <span>{t("dashboard.wizard.btnContinue")}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </Button>
        </div>
      </div>
    </div>
  );
}
