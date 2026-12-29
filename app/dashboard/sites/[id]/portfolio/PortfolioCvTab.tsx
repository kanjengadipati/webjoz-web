"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * CV tab — layout dua kolom (di HP hanya form, agar upload langsung terlihat):
 *   kiri  : ilustrasi + tagline
 *   kanan : form (CV / Resume header, Enable Fill from CV, drag-drop upload, button text)
 */

import { useRef, useState } from "react";
import { Check, CloudUpload, Loader2, User } from "lucide-react";
import { Button } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { resolveCv } from "@/lib/portfolio-cv";
import { CV_UPLOAD_EXTS, isCvDeliveryBlocked, uploadCvFile } from "@/components/file-upload";
import { parsePortfolioCv } from "@/lib/api/ai";
import { cvCandidates, cvUpdates, type CvCandidate, type CvDetail, type CvGroup, type CvUpdate } from "@/lib/cv-import";
import { safeHref } from "@/lib/safe-url";
import { SIDEBAR_FIELD_CLASS } from "../forms/shared";
import type { BaseSectionFormProps } from "../forms/types";

/* ── CV illustration (SVG inline, no external asset needed) ───────────────── */
function CvIllustration() {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-36 h-36 mx-auto opacity-80"
      aria-hidden="true"
    >
      {/* paper */}
      <rect x="30" y="20" width="88" height="110" rx="8" fill="currentColor" className="text-muted/60" />
      <rect x="30" y="20" width="88" height="110" rx="8" stroke="currentColor" className="text-border" strokeWidth="2" />
      {/* lines */}
      <rect x="44" y="44" width="40" height="6" rx="3" fill="currentColor" className="text-muted-foreground/40" />
      <rect x="44" y="56" width="60" height="4" rx="2" fill="currentColor" className="text-muted-foreground/25" />
      <rect x="44" y="64" width="52" height="4" rx="2" fill="currentColor" className="text-muted-foreground/25" />
      <rect x="44" y="78" width="60" height="3" rx="1.5" fill="currentColor" className="text-muted-foreground/20" />
      <rect x="44" y="85" width="48" height="3" rx="1.5" fill="currentColor" className="text-muted-foreground/20" />
      <rect x="44" y="92" width="55" height="3" rx="1.5" fill="currentColor" className="text-muted-foreground/20" />
      {/* avatar circle */}
      <circle cx="98" cy="40" r="14" fill="currentColor" className="text-muted/80" />
      <circle cx="98" cy="40" r="14" stroke="currentColor" className="text-border" strokeWidth="2" />
      <circle cx="98" cy="37" r="5" fill="currentColor" className="text-muted-foreground/40" />
      <path d="M87 52c2-5 6-8 11-8s9 3 11 8" stroke="currentColor" className="text-muted-foreground/40" strokeWidth="2" strokeLinecap="round" />
      {/* upload badge */}
      <circle cx="118" cy="118" r="20" fill="currentColor" className="text-foreground/80" />
      <path d="M118 126v-14M113 116l5-6 5 6" stroke="currentColor" className="text-background" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* sparkle lines */}
      <path d="M24 36l-6-6M18 42h-6M24 48l-6 6" stroke="currentColor" className="text-muted-foreground/30" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ── Groups for CV import ─────────────────────────────────────────────────── */
const GROUPS: Record<CvGroup, [string, string]> = {
  experiences:    ["Pengalaman",  "Experience"],
  education:      ["Pendidikan",  "Education"],
  certifications: ["Sertifikasi", "Certifications"],
  projects:       ["Proyek",      "Projects"],
  skills:         ["Keahlian",    "Skills"],
};

/* ══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════════════════ */
export function PortfolioCvTab({
  content,
  updateField,
  designToken,
  onApplyCv,
}: Pick<BaseSectionFormProps, "content" | "updateField" | "designToken"> & {
  onApplyCv: (updates: CvUpdate[]) => void;
}) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const tr = (id: string, en: string) => (isEN ? en : id);

  const cv     = resolveCv(content);
  const header = content.header as Record<string, any> | undefined;

  /* ── CV URL / label helpers ─────────────────────────────────────────── */
  const setUrl = (url: string) => {
    if (cv.label && !header?.cv_label) updateField("header", "cv_label", cv.label);
    updateField("header", "cv_url", url);
    if ((content.about as any)?.cv_url)    updateField("about",   "cv_url", "");
    if ((content.contact as any)?.cv_url)  updateField("contact", "cv_url", "");
  };
  const setLabel = (label: string) => {
    if (cv.url && !header?.cv_url) setUrl(cv.url);
    updateField("header", "cv_label", label);
  };

  /* ── Upload state ───────────────────────────────────────────────────── */
  const fileRef        = useRef<HTMLInputElement>(null);
  const [uploading,    setUploading]    = useState(false);
  const [uploadedOk,   setUploadedOk]   = useState(false);
  const [uploadError,  setUploadError]  = useState("");
  const [dragOver,     setDragOver]     = useState(false);

  const doUpload = async (file: File): Promise<boolean> => {
    if (!CV_UPLOAD_EXTS.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      setUploadError(tr("Pilih file PDF, DOC, atau DOCX.", "Choose a PDF, DOC, or DOCX file."));
      return false;
    }
    setUploadError("");
    setUploadedOk(false);
    setUploading(true);
    try {
      const url = await uploadCvFile(file);
      setUrl(url);
      if (await isCvDeliveryBlocked(url)) {
        setUploadError(
          tr(
            "File terupload, tapi belum bisa diunduh pengunjung. Hubungi dukungan Webjoz.",
            "File uploaded, but visitors can't download it yet. Please contact Webjoz support.",
          ),
        );
        return true;
      }
      setUploadedOk(true);
      setTimeout(() => setUploadedOk(false), 3000);
      return true;
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : tr("Gagal mengupload CV.", "Failed to upload CV."));
      return false;
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  /* ── Fill-from-CV state ─────────────────────────────────────────────── */
  const [fillEnabled,   setFillEnabled]  = useState(true);
  const [parsing,       setParsing]      = useState(false);
  const [candidates,    setCandidates]   = useState<CvCandidate[] | null>(null);
  const [selected,      setSelected]     = useState<Set<string>>(new Set());
  const [parseMessage,  setParseMessage] = useState("");
  const parsedRef = useRef<CvDetail | null>(null);

  const runParse = async (source: { file?: File; url?: string }) => {
    setParseMessage("");
    setCandidates(null);
    const { file, url } = source;
    if (file && (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024)) {
      setParseMessage(tr("Pilih file PDF maksimal 10 MB.", "Choose a PDF file up to 10 MB."));
      return;
    }
    setParsing(true);
    try {
      const readAsDataUrl = (f: File) =>
        new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload  = () => res(String(r.result));
          r.onerror = () => rej(r.error);
          r.readAsDataURL(f);
        });
      const parsed = await parsePortfolioCv({
        fileBase64: file ? await readAsDataUrl(file) : undefined,
        cvUrl:      url,
        language:   locale,
        detail:     true,
      });
      parsedRef.current = parsed;
      const found = cvCandidates(content, parsed);
      setCandidates(found);
      setSelected(new Set(found.map((c) => c.id)));
      if (!found.length) setParseMessage(tr("Tidak ada data baru di CV ini.", "No new information found in this CV."));
    } catch (err: unknown) {
      setParseMessage(err instanceof Error ? err.message : tr("Gagal membaca CV.", "Could not read the CV."));
    } finally {
      setParsing(false);
    }
  };

  // CV selalu diupload dulu; pembacaan AI hanya tambahan setelahnya.
  const handleFile = async (file: File) => {
    setCandidates(null);
    setParseMessage("");
    if (!(await doUpload(file)) || !fillEnabled) return;
    if (!/\.pdf$/i.test(file.name)) {
      setParseMessage(tr("CV tersimpan. Isi otomatis hanya bisa membaca PDF.", "CV saved. Auto-fill can only read PDF files."));
      return;
    }
    await runParse({ file });
  };

  const toggleCandidate = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const applySelected = () => {
    // Dicocokkan ulang dengan konten terbaru agar isian yang ditambah manual tidak ganda.
    if (!parsedRef.current) return;
    const chosen = cvCandidates(content, parsedRef.current).filter((c) => selected.has(c.id));
    onApplyCv(cvUpdates(content, chosen, isEN ? "en" : "id"));
    setCandidates(null);
    setParseMessage(tr("Sudah ditambahkan. Periksa hasilnya di tiap tab.", "Added. Check the result in each tab."));
  };

  const labelValue    = header?.cv_label ?? cv.label ?? "";
  const labelMaxLen   = 30;
  const uploadedIsPdf = /\.pdf($|\?)/i.test(cv.url);

  return (
    <div className="flex flex-col gap-0 overflow-hidden rounded-xl border border-border/60 bg-card md:flex-row">

      {/* ── Left column: illustration ───────────────────────────────────── */}
      <div className="hidden flex-col items-center justify-center gap-3 border-r border-border/40 bg-muted/20 px-8 py-10 text-center md:flex md:w-56 md:shrink-0">
        <CvIllustration />
        <p className="text-sm font-semibold text-foreground">
          {tr("CV Anda, mudah", "Your CV, made easy")}
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {tr(
            "Upload CV Anda dan biarkan AI mengisi detail portofolio secara otomatis.",
            "Upload your CV and optionally let AI fill your portfolio details.",
          )}
        </p>
      </div>

      {/* ── Right column: form ──────────────────────────────────────────── */}
      <div className="flex-1 space-y-4 p-4 sm:space-y-5 sm:p-6">

        {/* Section header */}
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
            <User className="h-4 w-4 text-foreground" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">CV / Resume</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {tr("Sediakan CV Anda untuk ditampilkan di website.", "Provide your CV to display on your website.")}
            </p>
          </div>
        </div>

        {/* Enable Fill from CV toggle */}
        <label className="flex cursor-pointer items-start gap-3">
          <span className="mt-0.5 relative flex h-4 w-4 shrink-0">
            <input
              type="checkbox"
              checked={fillEnabled}
              onChange={(e) => {
                setFillEnabled(e.target.checked);
                if (!e.target.checked) { setCandidates(null); setParseMessage(""); }
              }}
              className="peer sr-only"
            />
            {/* custom checkbox */}
            <span className="flex h-4 w-4 items-center justify-center rounded border border-border bg-background transition-colors peer-checked:border-primary peer-checked:bg-primary">
              {fillEnabled && <Check className="h-2.5 w-2.5 text-primary-foreground" strokeWidth={3} />}
            </span>
          </span>
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            {tr("Aktifkan Isi dari CV", "Enable Fill from CV")}
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Beta
            </span>
          </span>
          <span className="ml-auto text-[11px] text-muted-foreground hidden sm:block">
            {tr("AI membaca PDF dan mengisi detail portofolio.", "AI will read your PDF and fill the portfolio details for you.")}
          </span>
        </label>

        {/* Drag & drop upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file && !uploading && !parsing) void handleFile(file);
          }}
          className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-5 text-center sm:px-6 sm:py-7 transition-colors ${
            dragOver
              ? "border-primary/60 bg-primary/5"
              : uploadedOk
                ? "border-emerald-500/50 bg-emerald-500/5"
                : "border-border/60 bg-muted/20 hover:border-border"
          }`}
        >
          {uploading || parsing ? (
            <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
          ) : uploadedOk ? (
            <Check className="h-7 w-7 text-emerald-500" />
          ) : (
            <CloudUpload className="h-7 w-7 text-muted-foreground" />
          )}

          <div>
            <p className="text-sm font-semibold text-foreground">
              {uploading
                ? tr("Mengupload…", "Uploading…")
                : parsing
                  ? tr("Membaca CV…", "Reading CV…")
                  : uploadedOk
                    ? tr("CV berhasil diupload!", "CV uploaded successfully!")
                    : tr("Upload File CV", "Upload CV File")}
            </p>
            {!uploading && !parsing && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tr(
                  "Drag & drop file PDF atau DOC, atau klik untuk memilih",
                  "Drag & drop your PDF or DOC file, or click to browse",
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept={CV_UPLOAD_EXTS.join(",")}
              className="hidden"
              disabled={uploading || parsing}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void handleFile(file);
              }}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              disabled={uploading || parsing}
              className="text-xs"
            >
              {tr("Pilih File", "Choose File")}
            </Button>

            {uploadedIsPdf && fillEnabled && (
              <button
                type="button"
                disabled={parsing}
                onClick={() => void runParse({ url: cv.url })}
                className="cursor-pointer text-xs font-medium text-primary underline disabled:opacity-50"
              >
                {tr("Pakai CV yang sudah diupload", "Use uploaded CV")}
              </button>
            )}
          </div>

          {(uploadError || parseMessage) && (
            <p role="status" className={`text-[11px] ${uploadError ? "text-red-500" : "text-muted-foreground"}`}>
              {uploadError || parseMessage}
            </p>
          )}
        </div>

        {/* CV yang dipakai situs */}
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="portfolio-cv-url" className="block text-xs font-medium text-foreground">
              {tr("Tautan CV (dari upload, atau tempel tautan sendiri)", "CV link (from upload, or paste your own)")}
            </label>
            <input
              id="portfolio-cv-url"
              type="url"
              value={header?.cv_url || cv.url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className={SIDEBAR_FIELD_CLASS}
            />
            {cv.url && (
              <div className="flex gap-3 text-[11px] font-semibold">
                <a href={safeHref(cv.url, "#")} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  {tr("Lihat CV", "View CV")}
                </a>
                <button type="button" onClick={() => setUrl("")} className="cursor-pointer text-red-500">
                  {tr("Hapus CV", "Remove CV")}
                </button>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor="portfolio-cv-label" className="block text-xs font-medium text-foreground">
              {tr("Teks tombol", "Button text")}
            </label>
            <input
              id="portfolio-cv-label"
              type="text"
              maxLength={labelMaxLen}
              value={labelValue}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={tr("Unduh CV", "Download CV")}
              className={SIDEBAR_FIELD_CLASS}
            />
          </div>
        </div>

        {/* Fill from CV candidates */}
        {fillEnabled && candidates && candidates.length > 0 && (
          <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
            <p className="text-xs font-semibold text-foreground">
              {tr("Pilih yang ingin ditambahkan", "Select items to add")}
            </p>
            {(Object.keys(GROUPS) as CvGroup[]).map((group) => {
              const items = candidates.filter((c) => c.group === group);
              if (!items.length) return null;
              return (
                <fieldset key={group} className="space-y-1.5">
                  <legend className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                    {tr(...GROUPS[group])}
                  </legend>
                  {items.map((item) => (
                    <label key={item.id} className="flex cursor-pointer items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => toggleCandidate(item.id)}
                        className="mt-0.5 accent-primary"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </fieldset>
              );
            })}
            <Button size="sm" onClick={applySelected} disabled={!selected.size}>
              {tr("Tambahkan yang dipilih", "Add selected")} ({selected.size})
            </Button>
          </div>
        )}

        {/* clients goal note */}
        {(designToken as any)?.layout?.portfolio_goal === "clients" && (
          <p className="text-[11px] text-muted-foreground leading-snug">
            {tr(
              "Tujuan situs ini mencari klien, jadi tombol di header tetap tombol kontak. CV tetap tampil di section yang mendukungnya.",
              "Your goal is finding clients, so the header keeps the contact button. The CV still appears in sections that support it.",
            )}
          </p>
        )}
      </div>
    </div>
  );
}
