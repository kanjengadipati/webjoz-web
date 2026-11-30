"use client";

import React from "react";
import { Dialog, Input, Button } from "webjoz-ui";
import {
  UserCheck,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  HardDrive,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useAuthToken } from "@/lib/auth-store";
import { uploadCvFile } from "@/components/file-upload";
import { parsePortfolioCv, type ParseCvResult } from "@/lib/api/ai";
import {
  clearPendingCvFromLocalStorage,
  getPendingCvFilename,
  isPendingCvUrl,
  materializePendingCvIfNeeded,
  readFileAsDataUrl,
  savePendingCvToLocalStorage,
  validatePdfFile,
} from "@/lib/pending-cv-store";
import type { PortfolioOwnerDetails } from "./types";

interface PortfolioDetailsSheetProps {
  isOpen: boolean;
  initialDetails: PortfolioOwnerDetails;
  onSave: (details: PortfolioOwnerDetails) => void;
  onSkip: () => void;
}

type CvActionState = "idle" | "uploading" | "parsing" | "success" | "error";

/**
 * Detail profil opsional untuk portofolio perorangan. Semua nilai adalah input
 * eksplisit user atau hasil ekstraksi langsung dari CV PDF — AI tidak boleh
 * mengarang perusahaan, pencapaian, atau angka.
 */
export function PortfolioDetailsSheet({
  isOpen,
  initialDetails,
  onSave,
  onSkip,
}: PortfolioDetailsSheetProps) {
  const { t, locale } = useI18n();
  const token = useAuthToken();
  const isLoggedIn = Boolean(token);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Sheet only mounts while open (see index.tsx), so props are a fresh snapshot.
  const [draft, setDraft] = React.useState<PortfolioOwnerDetails>(() => ({
    ...initialDetails,
    ownerSkills: [...initialDetails.ownerSkills] as [string, string, string],
  }));

  const [cvState, setCvState] = React.useState<CvActionState>("idle");
  const [cvMessage, setCvMessage] = React.useState<string | null>(null);

  // Jika user baru saja login dan masih ada CV tertunda di localStorage,
  // upload otomatis ke Cloudinary agar URL-nya siap dipakai.
  React.useEffect(() => {
    if (!isOpen || !isLoggedIn || !isPendingCvUrl(draft.cvUrl)) return;
    let cancelled = false;
    setCvState("uploading");
    setCvMessage(t("dashboard.wizard.portfolioDetailsCvSyncing", "Menyimpan CV ke akun..."));
    materializePendingCvIfNeeded(draft.cvUrl)
      .then((secureUrl) => {
        if (cancelled || !secureUrl) return;
        setDraft((prev) => ({ ...prev, cvUrl: secureUrl }));
        setCvState("success");
        setCvMessage(t("dashboard.wizard.portfolioDetailsCvSynced", "CV berhasil disimpan ke akun."));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setCvState("error");
        setCvMessage(err instanceof Error ? err.message : "Gagal menyimpan CV ke akun.");
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isLoggedIn, draft.cvUrl, t]);

  if (!isOpen) return null;

  const setField = (key: keyof Omit<PortfolioOwnerDetails, "ownerSkills">, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const setSkill = (index: number, value: string) =>
    setDraft((prev) => {
      const ownerSkills = [...prev.ownerSkills] as [string, string, string];
      ownerSkills[index] = value;
      return { ...prev, ownerSkills };
    });

  const applyParsedCv = (parsed: ParseCvResult) => {
    setDraft((prev) => {
      const nextSkills = [...prev.ownerSkills] as [string, string, string];
      (parsed.owner_skills || []).slice(0, 3).forEach((sk, idx) => {
        if (sk?.trim()) nextSkills[idx] = sk.trim();
      });
      return {
        ...prev,
        ownerRole: parsed.owner_role?.trim() || prev.ownerRole,
        ownerExperience: parsed.owner_experience?.trim() || prev.ownerExperience,
        ownerSkills: nextSkills,
        ownerGithub: parsed.owner_github?.trim() || prev.ownerGithub,
        ownerLinkedIn: parsed.owner_linkedin?.trim() || prev.ownerLinkedIn,
        cvLabel: prev.cvLabel || t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV"),
      };
    });
  };

  const handleCvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCvMessage(null);
    try {
      validatePdfFile(file);
    } catch (err: unknown) {
      setCvState("error");
      setCvMessage(err instanceof Error ? err.message : "Format file harus PDF.");
      return;
    }

    try {
      let dataUrl: string;
      if (isLoggedIn) {
        setCvState("uploading");
        setCvMessage(t("dashboard.wizard.portfolioDetailsCvUploading", "Mengupload CV..."));
        const [uploadedUrl, fileDataUrl] = await Promise.all([
          uploadCvFile(file),
          readFileAsDataUrl(file),
        ]);
        clearPendingCvFromLocalStorage();
        dataUrl = fileDataUrl;
        setDraft((prev) => ({
          ...prev,
          cvUrl: uploadedUrl,
          cvLabel: prev.cvLabel || t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV"),
        }));
      } else {
        setCvState("uploading");
        const saved = await savePendingCvToLocalStorage(file);
        dataUrl = saved.dataUrl;
        setDraft((prev) => ({
          ...prev,
          cvUrl: saved.markerUrl,
          cvLabel: prev.cvLabel || t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV"),
        }));
      }

      setCvState("parsing");
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvParsing", "Mengekstrak data dari CV PDF..."));
      const parsed = await parsePortfolioCv({ fileBase64: dataUrl, language: locale });
      applyParsedCv(parsed);
      setCvState("success");
      setCvMessage(
        isLoggedIn
          ? t("dashboard.wizard.portfolioDetailsCvParsed", "CV berhasil diupload & data diisi otomatis!")
          : t("dashboard.wizard.portfolioDetailsCvParsedLocal", "Data CV berhasil diisi! File disimpan sementara sampai Anda login.")
      );
    } catch (err: unknown) {
      setCvState("error");
      setCvMessage(err instanceof Error ? err.message : "Gagal memproses CV PDF.");
    }
  };

  const handleParseFromUrl = async () => {
    const url = draft.cvUrl.trim();
    if (!/^https?:\/\//i.test(url)) return;

    setCvState("parsing");
    setCvMessage(t("dashboard.wizard.portfolioDetailsCvParsing", "Mengekstrak data dari CV PDF..."));
    try {
      const parsed = await parsePortfolioCv({ cvUrl: url, language: locale });
      applyParsedCv(parsed);
      setCvState("success");
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvUrlParsed", "Data berhasil diekstrak dari URL CV!"));
    } catch (err: unknown) {
      setCvState("error");
      setCvMessage(err instanceof Error ? err.message : "Gagal membaca CV dari URL.");
    }
  };

  const handleSaveClick = async () => {
    // Jika user sudah login dan masih punya penanda lokal, materialisasi dulu sebelum simpan.
    if (isLoggedIn && isPendingCvUrl(draft.cvUrl)) {
      setCvState("uploading");
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvSyncing", "Menyimpan CV ke akun..."));
      try {
        const secureUrl = await materializePendingCvIfNeeded(draft.cvUrl);
        onSave({ ...draft, cvUrl: secureUrl });
        return;
      } catch (err: unknown) {
        setCvState("error");
        setCvMessage(err instanceof Error ? err.message : "Gagal mengupload CV.");
        return;
      }
    }
    onSave(draft);
  };

  const canParseUrl = /^https?:\/\//i.test(draft.cvUrl.trim());
  const isBusy = cvState === "uploading" || cvState === "parsing";
  const pendingFilename = getPendingCvFilename(draft.cvUrl);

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
          <Button type="button" variant="outline" onClick={onSkip} disabled={isBusy}>
            {t("dashboard.wizard.portfolioDetailsSkip", "Lewati saja")}
          </Button>
          <Button type="button" onClick={handleSaveClick} disabled={isBusy}>
            {t("dashboard.wizard.portfolioDetailsSave", "Simpan detail")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t(
            "dashboard.wizard.portfolioDetailsHint",
            "Isi hanya yang ingin Anda tampilkan, atau upload CV PDF untuk mengisi otomatis. AI tidak akan mengarang perusahaan, pencapaian, atau angka."
          )}
        </p>

        {/* ── CV/Resume (Upload PDF / Parse URL) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t("dashboard.wizard.portfolioDetailsCvUrl", "CV PDF / Link resume")}
            </label>
            <div className="flex gap-1.5">
              <Input
                value={draft.cvUrl}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!isPendingCvUrl(next)) clearPendingCvFromLocalStorage();
                  setField("cvUrl", next);
                }}
                placeholder="https://.../cv.pdf"
                className="flex-1 min-w-0"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={handleCvFileChange}
              />
              {canParseUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  disabled={isBusy}
                  onClick={handleParseFromUrl}
                  title={t("dashboard.wizard.portfolioDetailsCvParseUrl", "Ekstrak data dari URL PDF")}
                >
                  {cvState === "parsing" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-primary" />
                  )}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                title={t("dashboard.wizard.portfolioDetailsCvUpload", "Upload CV PDF (otomatis ekstrak data)")}
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : cvState === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
              </Button>
            </div>
            {pendingFilename && cvState !== "error" && (
              <p className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                <HardDrive className="h-3 w-3 shrink-0" />
                <span>
                  {t(
                    "dashboard.wizard.portfolioDetailsCvLocalNotice",
                    `Tersimpan lokal (${pendingFilename}) — akan diupload setelah login.`
                  )}
                </span>
              </p>
            )}
            {cvState === "error" && cvMessage && (
              <p className="flex items-center gap-1 text-[11px] text-destructive">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{cvMessage}</span>
              </p>
            )}
            {cvState === "success" && cvMessage && (
              <p className="flex items-center gap-1 text-[11px] text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span>{cvMessage}</span>
              </p>
            )}
            {isBusy && cvMessage && (
              <p className="text-[11px] text-muted-foreground">{cvMessage}</p>
            )}
          </div>

          {renderField(
            t("dashboard.wizard.portfolioDetailsCvLabel", "Teks tombol CV"),
            draft.cvLabel,
            (v) => setField("cvLabel", v),
            t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV")
          )}
        </div>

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
