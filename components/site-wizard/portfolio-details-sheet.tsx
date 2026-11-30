"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import type { PortfolioOwnerDetails } from "./types";
import { WizardSheet } from "./wizard-sheet";

interface PortfolioDetailsSheetProps {
  isOpen: boolean;
  initialDetails: PortfolioOwnerDetails;
  onSave: (details: PortfolioOwnerDetails) => void;
  onSkip: () => void;
}

/**
 * Detail profil opsional untuk portofolio perorangan. Semua nilai adalah input
 * eksplisit user — AI tidak boleh mengarang perusahaan, pencapaian, atau angka.
 */
export function PortfolioDetailsSheet({
  isOpen,
  initialDetails,
  onSave,
  onSkip,
}: PortfolioDetailsSheetProps) {
  const { t } = useI18n();
  // Sheet only mounts while open (see index.tsx), so props are a fresh snapshot.
  const [draft, setDraft] = React.useState<PortfolioOwnerDetails>(() => ({
    ...initialDetails,
    ownerSkills: [...initialDetails.ownerSkills] as [string, string, string],
  }));

  if (!isOpen) return null;

  const setField = (key: keyof Omit<PortfolioOwnerDetails, "ownerSkills">, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const setSkill = (index: number, value: string) =>
    setDraft((prev) => {
      const ownerSkills = [...prev.ownerSkills] as [string, string, string];
      ownerSkills[index] = value;
      return { ...prev, ownerSkills };
    });

  const inputClass =
    "w-full bg-sidebar-input border border-border rounded-xl px-3 py-2.5 text-base md:text-xs text-sidebar-foreground placeholder:text-sidebar-muted-foreground outline-none focus:border-primary/50 transition-colors";

  const field = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    placeholder: string,
    hint?: string
  ) => (
    <div>
      <label className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-subtle-foreground mb-1 block">
        {label}
      </label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
      {hint && <p className="text-[10px] text-sidebar-muted-foreground mt-1">{hint}</p>}
    </div>
  );

  return (
    <WizardSheet
      open={isOpen}
      title={t("dashboard.wizard.portfolioDetailsTitle", "Detail profil (opsional)")}
      onClose={onSkip}
      maxHeight="85dvh"
    >
      <div className="flex-1 overflow-y-auto px-4 pb-2">
        <p className="text-xs text-sidebar-muted-foreground mb-4 leading-relaxed">
          {t(
            "dashboard.wizard.portfolioDetailsHint",
            "Isi hanya yang ingin Anda tampilkan. AI tidak akan mengarang perusahaan, pencapaian, atau angka."
          )}
        </p>
        <div className="space-y-3 mb-4">
          {field(
            t("dashboard.wizard.portfolioDetailsRole", "Peran singkat"),
            draft.ownerRole,
            (v) => setField("ownerRole", v),
            "Frontend Developer"
          )}
          {field(
            t("dashboard.wizard.portfolioDetailsExperience", "Lama pengalaman"),
            draft.ownerExperience,
            (v) => setField("ownerExperience", v),
            "5 tahun"
          )}
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-subtle-foreground mb-1 block">
              {t("dashboard.wizard.portfolioDetailsSkills", "3 keahlian utama")}
            </label>
            <div className="grid grid-cols-1 gap-2">
              {[0, 1, 2].map((index) =>
                field(
                  t(`dashboard.wizard.portfolioDetailsSkill${index + 1}`, `Keahlian ${index + 1}`),
                  draft.ownerSkills[index],
                  (v) => setSkill(index, v),
                  index === 0 ? "React" : index === 1 ? "TypeScript" : "UI Design"
                )
              )}
            </div>
          </div>
          {field(
            t("dashboard.wizard.portfolioDetailsCvUrl", "Link CV / resume"),
            draft.cvUrl,
            (v) => setField("cvUrl", v),
            "https://.../cv.pdf"
          )}
          {field(
            t("dashboard.wizard.portfolioDetailsCvLabel", "Teks tombol CV"),
            draft.cvLabel,
            (v) => setField("cvLabel", v),
            t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV")
          )}
          {field(
            t("dashboard.wizard.portfolioDetailsGithub", "GitHub"),
            draft.ownerGithub,
            (v) => setField("ownerGithub", v),
            "https://github.com/username"
          )}
          {field(
            t("dashboard.wizard.portfolioDetailsLinkedIn", "LinkedIn"),
            draft.ownerLinkedIn,
            (v) => setField("ownerLinkedIn", v),
            "https://linkedin.com/in/username"
          )}
        </div>
        <div className="flex gap-2 pb-2">
          <button
            type="button"
            onClick={onSkip}
            className="h-10 px-5 rounded-xl bg-sidebar-muted text-xs font-semibold text-sidebar-foreground transition-all hover:bg-sidebar-muted/70 cursor-pointer"
          >
            {t("dashboard.wizard.portfolioDetailsSkip", "Lewati saja")}
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="flex-1 h-10 rounded-xl flex items-center justify-center text-xs font-bold bg-primary text-primary-foreground transition-all hover:brightness-110 cursor-pointer"
          >
            {t("dashboard.wizard.portfolioDetailsSave", "Simpan detail")}
          </button>
        </div>
      </div>
    </WizardSheet>
  );
}
