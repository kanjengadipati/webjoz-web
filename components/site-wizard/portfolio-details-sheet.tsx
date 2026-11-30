"use client";

import React from "react";
import { Dialog, Input, Button } from "webjoz-ui";
import { UserCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import type { PortfolioOwnerDetails } from "./types";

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

  const renderField = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    placeholder: string
  ) => (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
        {label}
      </label>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onSkip();
      }}
      className="sm:max-w-xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserCheck className="h-4 w-4" />
          </div>
          <span>
            {t("dashboard.wizard.portfolioDetailsTitle", "Detail profil (opsional)")}
          </span>
        </div>
      }
      footer={
        <div className="flex w-full flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSkip}>
            {t("dashboard.wizard.portfolioDetailsSkip", "Lewati saja")}
          </Button>
          <Button type="button" onClick={() => onSave(draft)}>
            {t("dashboard.wizard.portfolioDetailsSave", "Simpan detail")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t(
            "dashboard.wizard.portfolioDetailsHint",
            "Isi hanya yang ingin Anda tampilkan. AI tidak akan mengarang perusahaan, pencapaian, atau angka."
          )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {renderField(
            t("dashboard.wizard.portfolioDetailsRole", "Peran singkat"),
            draft.ownerRole,
            (v) => setField("ownerRole", v),
            "Frontend Developer"
          )}
          {renderField(
            t("dashboard.wizard.portfolioDetailsExperience", "Lama pengalaman"),
            draft.ownerExperience,
            (v) => setField("ownerExperience", v),
            "5 tahun"
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            {t("dashboard.wizard.portfolioDetailsSkills", "3 keahlian utama")}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[0, 1, 2].map((index) => (
              <Input
                key={index}
                value={draft.ownerSkills[index]}
                onChange={(e) => setSkill(index, e.target.value)}
                placeholder={index === 0 ? "React" : index === 1 ? "TypeScript" : "UI Design"}
                aria-label={t(`dashboard.wizard.portfolioDetailsSkill${index + 1}`, `Keahlian ${index + 1}`)}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {renderField(
            t("dashboard.wizard.portfolioDetailsCvUrl", "Link CV / resume"),
            draft.cvUrl,
            (v) => setField("cvUrl", v),
            "https://.../cv.pdf"
          )}
          {renderField(
            t("dashboard.wizard.portfolioDetailsCvLabel", "Teks tombol CV"),
            draft.cvLabel,
            (v) => setField("cvLabel", v),
            t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV")
          )}
          {renderField(
            t("dashboard.wizard.portfolioDetailsGithub", "GitHub"),
            draft.ownerGithub,
            (v) => setField("ownerGithub", v),
            "https://github.com/username"
          )}
          {renderField(
            t("dashboard.wizard.portfolioDetailsLinkedIn", "LinkedIn"),
            draft.ownerLinkedIn,
            (v) => setField("ownerLinkedIn", v),
            "https://linkedin.com/in/username"
          )}
        </div>
      </div>
    </Dialog>
  );
}
