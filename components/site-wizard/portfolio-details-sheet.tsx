"use client";

import React from "react";
import { Dialog, Input, Button, SparkleGenAI } from "webjoz-ui";
import {
  UserCheck,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  FileText,
  Plus,
  X,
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
import { parseEmail, parseWhatsapp } from "./helpers";
import type { PortfolioGoal, PortfolioOwnerDetails } from "./types";

interface PortfolioDetailsSheetProps {
  isOpen: boolean;
  initialDetails: PortfolioOwnerDetails;
  goal?: PortfolioGoal;
  roleHint?: string;
  /** Nomor WhatsApp yang sudah tersimpan di wizard (dipakai untuk tombol kontak situs). */
  initialWhatsapp?: string;
  /** Email yang sudah tersimpan di wizard (tampil di bagian kontak situs). */
  initialEmail?: string;
  onSave: (details: PortfolioOwnerDetails, extra?: { whatsapp?: string; email?: string }) => void;
  onSkip: () => void;
  onDismiss: () => void;
}

const MAX_SKILLS = 8;

type CvActionState = "idle" | "uploading" | "parsing" | "success" | "error";

/**
 * Detail profil opsional untuk portofolio perorangan. Semua nilai adalah input
 * eksplisit user atau hasil ekstraksi langsung dari CV PDF.
 */
export function PortfolioDetailsSheet({
  isOpen,
  initialDetails,
  goal = "hire",
  roleHint,
  initialWhatsapp = "",
  initialEmail = "",
  onSave,
  onSkip,
  onDismiss,
}: PortfolioDetailsSheetProps) {
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const token = useAuthToken();
  const isLoggedIn = Boolean(token);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Sheet only mounts while open (see index.tsx), so props are a fresh snapshot.
  const [draft, setDraft] = React.useState<PortfolioOwnerDetails>(() => ({
    ...initialDetails,
    ownerRole: initialDetails.ownerRole?.trim() ? initialDetails.ownerRole : (roleHint?.trim() || ""),
    ownerSkills: initialDetails.ownerSkills.length > 0 ? [...initialDetails.ownerSkills] : [""],
  }));

  const [waDraft, setWaDraft] = React.useState(initialWhatsapp);
  const [waTouched, setWaTouched] = React.useState(false);
  const waParsed = parseWhatsapp(waDraft);
  const waInvalid = waParsed === null;
  const showWaError = waInvalid && waTouched;
  const [emailDraft, setEmailDraft] = React.useState(initialEmail);
  const [emailTouched, setEmailTouched] = React.useState(false);
  const emailParsed = parseEmail(emailDraft);
  const emailInvalid = emailParsed === null;
  const showEmailError = emailInvalid && emailTouched;

  const [cvState, setCvState] = React.useState<CvActionState>("idle");
  const [cvMessage, setCvMessage] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);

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
      const ownerSkills = [...prev.ownerSkills];
      ownerSkills[index] = value;
      return { ...prev, ownerSkills };
    });

  const addSkill = () =>
    setDraft((prev) =>
      prev.ownerSkills.length >= MAX_SKILLS
        ? prev
        : { ...prev, ownerSkills: [...prev.ownerSkills, ""] }
    );

  const removeSkill = (index: number) =>
    setDraft((prev) => ({
      ...prev,
      ownerSkills: prev.ownerSkills.filter((_, i) => i !== index),
    }));

  const applyParsedCv = (parsed: ParseCvResult) => {
    setDraft((prev) => {
      const nextSkills = [...prev.ownerSkills];
      (parsed.owner_skills || []).slice(0, MAX_SKILLS).forEach((sk, idx) => {
        if (sk?.trim()) nextSkills[idx] = sk.trim();
      });
      return {
        ...prev,
        ownerRole: parsed.owner_role?.trim() || prev.ownerRole,
        ownerExperience: parsed.owner_experience?.trim() || prev.ownerExperience,
        ownerSkills: nextSkills.map((s) => s ?? ""),
        ownerGithub: parsed.owner_github?.trim() || prev.ownerGithub,
        ownerLinkedIn: parsed.owner_linkedin?.trim() || prev.ownerLinkedIn,
        ownerInstagram: parsed.owner_instagram?.trim() || prev.ownerInstagram,
        ownerPortfolioUrl: parsed.owner_portfolio_url?.trim() || prev.ownerPortfolioUrl,
        cvLabel: prev.cvLabel || t("dashboard.wizard.portfolioDetailsCvLabelDefault", "Unduh CV"),
      };
    });
  };

  const processPdfFile = async (file: File) => {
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
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvParsing", "Membaca data dari CV PDF..."));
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

  const handleCvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processPdfFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isBusy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) await processPdfFile(file);
  };

  const handleParseFromUrl = async () => {
    const url = draft.cvUrl.trim();
    if (!/^https?:\/\//i.test(url)) return;

    setCvState("parsing");
    setCvMessage(t("dashboard.wizard.portfolioDetailsCvParsing", "Membaca data dari CV PDF..."));
    try {
      const parsed = await parsePortfolioCv({ cvUrl: url, language: locale });
      applyParsedCv(parsed);
      setCvState("success");
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvUrlParsed", "Data berhasil diambil dari URL CV!"));
    } catch (err: unknown) {
      setCvState("error");
      setCvMessage(err instanceof Error ? err.message : "Gagal membaca CV dari URL.");
    }
  };

  const setProject = (index: number, key: "title" | "description", value: string) =>
    setDraft((prev) => {
      const next = [...(prev.ownerProjects ?? [])];
      while (next.length <= index) next.push({ title: "", description: "" });
      next[index] = { ...next[index], [key]: value };
      return { ...prev, ownerProjects: next };
    });

  const handleSaveClick = async () => {
    if (waInvalid || emailInvalid) {
      setWaTouched(true);
      setEmailTouched(true);
      return;
    }
    const extra = { whatsapp: waParsed ?? "", email: emailParsed ?? "" };
    if (isLoggedIn && isPendingCvUrl(draft.cvUrl)) {
      setCvState("uploading");
      setCvMessage(t("dashboard.wizard.portfolioDetailsCvSyncing", "Menyimpan CV ke akun..."));
      try {
        const secureUrl = await materializePendingCvIfNeeded(draft.cvUrl);
        onSave({ ...draft, cvUrl: secureUrl }, extra);
        return;
      } catch (err: unknown) {
        setCvState("error");
        setCvMessage(err instanceof Error ? err.message : "Gagal mengupload CV.");
        return;
      }
    }
    onSave(draft, extra);
  };

  const canParseUrl = /^https?:\/\//i.test(draft.cvUrl.trim());
  const isBusy = cvState === "uploading" || cvState === "parsing";
  const pendingFilename = getPendingCvFilename(draft.cvUrl);
  const isClientGoal = goal === "clients";
  const isBothGoal = goal === "both";
  const isBrandGoal = goal === "brand";
  const showCvUrlField = !isClientGoal && !isBrandGoal;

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
        className="placeholder:text-muted-foreground/45"
      />
    </div>
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
      className="sm:max-w-xl max-h-[90dvh] overflow-hidden flex flex-col"
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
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
      <div className="space-y-4 max-h-[calc(90dvh-170px)] overflow-y-auto -mx-1.5 px-1.5 py-1">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {goal === "brand"
            ? (isEN ? "Only add what you want shown on your profile." : "Isi hanya yang ingin Anda tampilkan di profil.")
            : t(
                "dashboard.wizard.portfolioDetailsHint",
                "Isi hanya yang ingin Anda tampilkan. Anda dapat mengunggah CV PDF atau mengisi manual."
              )}
        </p>

        {/* ── Compact Horizontal CV Dropzone (hidden for personal brand goal) ── */}
        {goal !== "brand" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isBusy) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border border-dashed px-3.5 py-3 transition-colors ${
            isDragging
              ? "border-foreground bg-muted/70"
              : "border-border/80 bg-muted/25 hover:bg-muted/40"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={handleCvFileChange}
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/70">
                <FileText className="h-4 w-4 text-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground leading-snug">
                  {t("dashboard.wizard.portfolioDetailsCvBannerTitle", "Isi otomatis dari CV Anda")}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  {isLoggedIn
                    ? t("dashboard.wizard.portfolioDetailsCvLimitAuth", "PDF • Maks. 10 MB")
                    : t("dashboard.wizard.portfolioDetailsCvLimitGuest", "PDF • Maks. 3.5 MB")}{" "}
                  • Drag &amp; drop
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 gap-1.5 rounded-full self-start sm:self-center"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>
                {isBusy
                  ? cvState === "parsing"
                    ? t("dashboard.wizard.portfolioDetailsCvParsingBtn", "Membaca CV...")
                    : t("dashboard.wizard.portfolioDetailsCvUploadingBtn", "Mengupload...")
                  : t("dashboard.wizard.portfolioDetailsCvChooseBtn", "Pilih File CV")}
              </span>
            </Button>
          </div>
        </div>
        )}

        {/* ── Status upload CV — tampil untuk SEMUA goal (termasuk clients, yang menyembunyikan field URL) ── */}
        <div className="space-y-1.5 empty:hidden">
        {pendingFilename && cvState !== "error" && (
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <HardDrive className="h-3 w-3 shrink-0" />
            <span>
              {t(
                "dashboard.wizard.portfolioDetailsCvLocalNotice",
                "Tersimpan lokal ({file}) — akan diupload setelah login."
              ).replace("{file}", pendingFilename)}
            </span>
          </p>
        )}
        {cvState === "error" && cvMessage && (
          <p className="flex items-center gap-1 text-[11px] text-destructive">
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{cvMessage}</span>
          </p>
        )}
        {cvState === "success" && (
          <>
            {cvMessage && (
              <p className="flex items-center gap-1 text-[11px] text-foreground/80">
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span>{cvMessage}</span>
              </p>
            )}
            <p className="flex items-start gap-1 text-[11px] text-muted-foreground leading-snug">
              <SparkleGenAI className="mt-px h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {t(
                  "dashboard.wizard.portfolioDetailsCvAiNotice",
                  "CV dibaca oleh AI, bukan parser manual. Hasil bisa kurang tepat, jadi periksa kembali isiannya sebelum disimpan."
                )}
              </span>
            </p>
          </>
        )}
        </div>

        {/* ── CV URL (shown only when goal is hire or both; hidden for clients) ── */}
        {showCvUrlField && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t("dashboard.wizard.portfolioDetailsCvUrl", "Link CV / resume")}
            </label>
            <div className="flex gap-2">
              <Input
                value={draft.cvUrl}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!isPendingCvUrl(next)) clearPendingCvFromLocalStorage();
                  setField("cvUrl", next);
                }}
                placeholder="https://.../cv.pdf"
                className="flex-1 min-w-0 placeholder:text-muted-foreground/45"
              />
              <Button
                type="button"
                variant="outline"
                disabled={!canParseUrl || isBusy}
                onClick={handleParseFromUrl}
                title={t("dashboard.wizard.portfolioDetailsCvParseUrl", "Ambil data dari URL PDF")}
                className="shrink-0 gap-1.5"
              >
                {cvState === "parsing" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SparkleGenAI className="h-3.5 w-3.5" />
                )}
                <span>
                  {cvState === "parsing"
                    ? t("dashboard.wizard.portfolioDetailsCvParsingBtn", "Membaca CV...")
                    : t("dashboard.wizard.portfolioDetailsCvParseUrlBtn", isEN ? "Auto-fill" : "Ambil Data")}
                </span>
              </Button>
              {cvState === "success" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">
              {t(
                "dashboard.wizard.portfolioDetailsCvUrlHint",
                isEN
                  ? "Paste a public PDF link, then click Auto-fill to populate fields"
                  : "Tempel link PDF publik, lalu klik Ambil Data untuk isi otomatis"
              )}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {renderField(
            t("dashboard.wizard.portfolioDetailsRole", "Peran singkat"),
            draft.ownerRole,
            (v) => setField("ownerRole", v),
            isEN ? `e.g. ${roleHint?.trim() || "Graphic Designer"}` : `Contoh: ${roleHint?.trim() || "Desainer Grafis"}`
          )}
          {renderField(
            t("dashboard.wizard.portfolioDetailsExperience", "Lama pengalaman"),
            draft.ownerExperience,
            (v) => setField("ownerExperience", v),
            isEN ? "e.g. 5 years" : "Contoh: 5 tahun"
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {isBrandGoal
                ? t("dashboard.wizard.portfolioDetailsSkillsBrand", isEN ? "Topics you focus on" : "Topik yang Anda tekuni")
                : isClientGoal
                ? t("dashboard.wizard.portfolioDetailsSkillsClient", "Spesialisasi utama")
                : t("dashboard.wizard.portfolioDetailsSkillsMain", isEN ? "Main skills" : "Keahlian utama")}
            </label>
            {draft.ownerSkills.length < MAX_SKILLS && (
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>{isEN ? "Add" : "Tambah"}</span>
              </button>
            )}
          </div>
          {draft.ownerSkills.length === 0 ? (
            <button
              type="button"
              onClick={addSkill}
              className="w-full rounded-xl border border-dashed border-border/80 py-2 text-xs text-muted-foreground hover:text-foreground hover:border-border transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isEN ? "Add skill" : "Tambah keahlian"}</span>
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {draft.ownerSkills.map((skill, index) => (
                <div key={index} className="relative flex items-center">
                  <Input
                    value={skill}
                    onChange={(e) => setSkill(index, e.target.value)}
                    className="pr-8 placeholder:text-muted-foreground/45"
                    placeholder={
                      isEN
                        ? `e.g. Skill ${index + 1}`
                        : `Contoh: Keahlian ${index + 1}`
                    }
                    aria-label={
                      isClientGoal
                        ? `Spesialisasi ${index + 1}`
                        : t(`dashboard.wizard.portfolioDetailsSkill${index + 1}`, `Keahlian ${index + 1}`)
                    }
                  />
                  <button
                    type="button"
                    onClick={() => removeSkill(index)}
                    aria-label={isEN ? `Remove skill ${index + 1}` : `Hapus keahlian ${index + 1}`}
                    className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            {isEN ? "Projects (up to 3)" : "Proyek (maks. 3)"}
          </span>
          {[0, 1, 2].slice(0, Math.min(3, (draft.ownerProjects ?? []).filter((p) => p.title.trim()).length + 1)).map((index) => (
            <div key={index} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                value={draft.ownerProjects?.[index]?.title ?? ""}
                onChange={(e) => setProject(index, "title", e.target.value)}
                maxLength={80}
                placeholder={isEN ? "Project name" : "Nama proyek"}
                aria-label={isEN ? `Project ${index + 1} name` : `Nama proyek ${index + 1}`}
              />
              <Input
                value={draft.ownerProjects?.[index]?.description ?? ""}
                onChange={(e) => setProject(index, "description", e.target.value)}
                maxLength={240}
                placeholder={isEN ? "What you did, in one sentence" : "Apa yang Anda kerjakan, satu kalimat"}
                aria-label={isEN ? `Project ${index + 1} description` : `Deskripsi proyek ${index + 1}`}
              />
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">
            {isEN
              ? "Left empty, projects and skills appear as samples in the preview and are not published."
              : "Jika kosong, proyek dan keahlian tampil sebagai contoh di pratinjau dan tidak ikut terbit."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t("dashboard.wizard.portfolioDetailsWhatsapp", "WhatsApp (opsional)")}
            </label>
            <Input
              type="tel"
              value={waDraft}
              onChange={(e) => setWaDraft(e.target.value)}
              onBlur={() => setWaTouched(true)}
              aria-invalid={showWaError}
              placeholder={t("dashboard.wizard.placeholderPhone", "cth. +6281234567890 atau 081234567890")}
              className="placeholder:text-muted-foreground/45"
            />
            {showWaError ? (
              <p className="text-[10px] text-destructive">
                {t("dashboard.wizard.waInvalid", "Nomor WhatsApp tidak valid. Contoh: 081234567890 atau +6281234567890")}
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground">
                {t("dashboard.wizard.waHint", "Langsung jadi tombol chat di hero & footer")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t("dashboard.wizard.labelEmail", "Email (opsional)")}
            </label>
            <Input
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              onBlur={() => setEmailTouched(true)}
              aria-invalid={showEmailError}
              placeholder={t("dashboard.wizard.placeholderEmail", "cth. nama@domain.com")}
              className="placeholder:text-muted-foreground/45"
            />
            {showEmailError ? (
              <p className="text-[10px] text-destructive">
                {t("dashboard.wizard.emailInvalid", "Email tidak valid. Contoh: nama@domain.com")}
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground">
                {t("dashboard.wizard.emailHint", "Tampil di bagian kontak website")}
              </p>
            )}
          </div>
        </div>

        {/* ── Social / Portfolio Links conditional per goal ── */}
        {isClientGoal || isBrandGoal ? (
          <div className="space-y-3">
            {renderField(
              t("dashboard.wizard.portfolioDetailsPortfolioUrl", "Portofolio / Tautan Karya"),
              draft.ownerPortfolioUrl,
              (v) => setField("ownerPortfolioUrl", v),
              goal === "brand" ? "https://example.com" : "https://behance.net/username"
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField(
                t("dashboard.wizard.portfolioDetailsInstagram", "Instagram"),
                draft.ownerInstagram,
                (v) => setField("ownerInstagram", v),
                "https://instagram.com/username"
              )}
              {renderField(
                t("dashboard.wizard.portfolioDetailsLinkedIn", "LinkedIn"),
                draft.ownerLinkedIn,
                (v) => setField("ownerLinkedIn", v),
                "https://linkedin.com/in/username"
              )}
            </div>
          </div>
        ) : isBothGoal ? (
          <div className="space-y-3">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField(
                t("dashboard.wizard.portfolioDetailsInstagram", "Instagram"),
                draft.ownerInstagram,
                (v) => setField("ownerInstagram", v),
                "https://instagram.com/username"
              )}
              {renderField(
                t("dashboard.wizard.portfolioDetailsPortfolioUrl", "Portofolio / Tautan Karya"),
                draft.ownerPortfolioUrl,
                (v) => setField("ownerPortfolioUrl", v),
                "https://behance.net/username"
              )}
            </div>
          </div>
        ) : (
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
        )}
      </div>
    </Dialog>
  );
}
