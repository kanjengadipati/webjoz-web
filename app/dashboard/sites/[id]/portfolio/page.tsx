"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Eye,
  FolderOpen,
  GraduationCap,
  Loader2,
  Plus,
  Save,
  Trash2,
  User,
  Wrench,
  Zap,
} from "lucide-react";
import { Button } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId, getSiteDashboardUrl } from "@/lib/sqids";
import { SiteSubNav } from "@/components/site-sub-nav";
import { useToast } from "@/components/toast-provider";
import { previewSetByPath } from "@/lib/preview-set-by-path";
import { carryAutoSample, stampSample } from "@/lib/sample-content";
import { getSectionStatus } from "@/lib/section-status";
import { stripRegeneratedMarkers } from "../editor-utils";
import { WorksSectionForm } from "../forms/WorksSectionForm";
import { SkillsSectionForm } from "../forms/SkillsSectionForm";
import { CredentialList } from "./CredentialList";
import { PortfolioCvTab } from "./PortfolioCvTab";
import { PortfolioPublishButton } from "./PortfolioPublishButton";
import { SIDEBAR_FIELD_CLASS } from "../forms/shared";

/* ── Tab definitions ────────────────────────────────────────────────────── */
const TABS = [
  { key: "cv",         id: "CV",         en: "CV",         Icon: User },
  { key: "works",      id: "Proyek",     en: "Projects",   Icon: FolderOpen },
  { key: "experience", id: "Pengalaman", en: "Experience", Icon: Bookmark },
  { key: "skills",     id: "Keahlian",   en: "Skills",     Icon: Wrench },
  { key: "education",  id: "Pendidikan", en: "Education",  Icon: GraduationCap },
] as const;

type Tab       = (typeof TABS)[number]["key"];
type SaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";

/* ── Save status indicator ───────────────────────────────────────────────── */
function SaveStatus({ state, label }: { state: SaveState; label: string }) {
  if (state === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-4 w-4 animate-spin" />
        {label}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm ${
        state === "error" || state === "conflict"
          ? "text-red-500"
          : state === "dirty"
            ? "text-amber-500"
            : "text-muted-foreground"
      }`}
      role="status"
    >
      <CheckCircle2 className={`h-4 w-4 ${state === "dirty" || state === "error" || state === "conflict" ? "opacity-0" : "text-muted-foreground"}`} />
      {label}
    </span>
  );
}

/* ── Experience card ─────────────────────────────────────────────────────── */
function ExperienceCard({
  m, idx, total, tr,
  onChange, onMove, onDelete,
}: {
  m: any; idx: number; total: number; tr: (a: string, b: string) => string;
  onChange: (patch: Record<string, string | undefined>) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border/50 bg-muted/30 p-3">
      <input
        aria-label={tr("Periode", "Period")}
        value={m.year || ""}
        onChange={(e) => onChange({ year: e.target.value })}
        placeholder={tr("Periode, cth. 2021 – sekarang", "Period, e.g. 2021 – present")}
        className={SIDEBAR_FIELD_CLASS}
      />
      <input
        aria-label={tr("Jabatan", "Role")}
        value={m.title || ""}
        onChange={(e) => onChange({ title: e.target.value })}
        placeholder={tr("Jabatan", "Role")}
        className={SIDEBAR_FIELD_CLASS}
      />
      <input
        aria-label={tr("Perusahaan", "Company")}
        value={m.company || ""}
        onChange={(e) => onChange({ company: e.target.value, _sample: undefined })}
        placeholder={tr("Perusahaan", "Company")}
        className={SIDEBAR_FIELD_CLASS}
      />
      <textarea
        aria-label={tr("Deskripsi", "Description")}
        rows={3}
        value={m.description || ""}
        onChange={(e) => onChange({ description: e.target.value })}
        placeholder={tr("Apa yang Anda kerjakan", "What you did")}
        className={`${SIDEBAR_FIELD_CLASS} resize-none`}
      />
      <div className="flex justify-end gap-3 text-[11px] font-semibold">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => onMove(-1)}
          className="cursor-pointer disabled:opacity-30"
        >
          {tr("Naikkan", "Move up")}
        </button>
        <button
          type="button"
          disabled={idx === total - 1}
          onClick={() => onMove(1)}
          className="cursor-pointer disabled:opacity-30"
        >
          {tr("Turunkan", "Move down")}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex cursor-pointer items-center gap-1 text-red-500"
        >
          <Trash2 className="h-3 w-3" />
          {tr("Hapus", "Delete")}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
════════════════════════════════════════════════════════════════════════════ */
export default function PortfolioPage() {
  const { id }  = useParams();
  const siteId  = decodeSiteId(id as string);
  const token   = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast }      = useToast();
  const { locale }         = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  const [tab,         setTab]         = useState<Tab>("cv");
  const [content,     setContent]     = useState<any>(null);
  const [designToken, setDesignToken] = useState<any>(null);
  const [loadFailed,  setLoadFailed]  = useState(false);
  const [saveState,   setSaveState]   = useState<SaveState>("idle");

  const contentRef  = useRef<any>(null);
  const versionRef  = useRef<number | undefined>(undefined);
  const dirtyRef    = useRef(false);
  const conflictRef = useRef(false);
  const timerRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chainRef    = useRef<Promise<void>>(Promise.resolve());

  /* load ------------------------------------------------------------------ */
  const load = useCallback(async () => {
    if (!token || !activeTenantId || !siteId) return;
    try {
      setLoadFailed(false);
      const res = await request<any>(
        `/sites/${siteId}/content`,
        { headers: { "X-Tenant-ID": String(activeTenantId) } },
        token,
      );
      const next = stripRegeneratedMarkers(res.data?.content || {});
      contentRef.current = next;
      versionRef.current = typeof res.data?.content_version === "number" ? res.data.content_version : undefined;
      dirtyRef.current   = false;
      conflictRef.current = false;
      setContent(next);
      setDesignToken(res.data?.design_token ?? null);
      setSaveState("idle");
    } catch {
      setLoadFailed(true);
    }
  }, [token, activeTenantId, siteId]);

  // Muat sekali per situs. Token yang diperbarui otomatis tidak boleh memuat
  // ulang dan menimpa isian yang belum tersimpan.
  const loadedKeyRef = useRef("");
  useEffect(() => {
    if (!token || !activeTenantId || !siteId) return;
    const key = `${activeTenantId}:${siteId}`;
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    void load();
  }, [load, token, activeTenantId, siteId]);

  /* save ------------------------------------------------------------------ */
  const save = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    chainRef.current = chainRef.current.then(async () => {
      if (!dirtyRef.current || conflictRef.current || !token || !activeTenantId) return;
      dirtyRef.current = false;
      setSaveState("saving");
      try {
        const res = await request<any>(
          `/sites/${siteId}/content`,
          {
            method: "PUT",
            headers: { "X-Tenant-ID": String(activeTenantId) },
            body: JSON.stringify({ content: contentRef.current, base_version: versionRef.current }),
          },
          token,
        );
        if (typeof res.data?.content_version === "number") versionRef.current = res.data.content_version;
        setSaveState(dirtyRef.current ? "dirty" : "saved");
      } catch (err: any) {
        dirtyRef.current = true;
        if (err?.code === "ERR_CONTENT_CONFLICT") {
          conflictRef.current = true;
          setSaveState("conflict");
        } else {
          setSaveState("error");
          pushToast(err?.message || (locale === "en" ? "Failed to save." : "Gagal menyimpan."), "error");
        }
      }
    });
  }, [token, activeTenantId, siteId, pushToast, locale]);

  const saveNow = useCallback(async () => {
    save();
    await chainRef.current;
    return !dirtyRef.current && !conflictRef.current;
  }, [save]);

  // Tab dibuka dulu (masih dalam klik) agar tidak diblokir popup, baru diisi.
  const openPreview = async () => {
    if (!token || !activeTenantId) return;
    const win = window.open("", "_blank");
    if (win) win.opener = null;
    try {
      if (!(await saveNow())) throw new Error(tr("Gagal menyimpan", "Save failed"));
      // Token preview hanya berlaku 10 menit, jadi diambil setiap kali.
      const res = await request<{ token: string }>(
        `/sites/${siteId}/preview-token`,
        { headers: { "X-Tenant-ID": String(activeTenantId) } },
        token,
      );
      const url = `/preview/${siteId}?preview_token=${encodeURIComponent(res.data?.token ?? "")}`;
      if (win) win.location.replace(url);
      else window.location.assign(url);
    } catch (err: any) {
      win?.close();
      pushToast(err?.message || tr("Preview tidak bisa dibuka.", "Could not open the preview."), "error");
    }
  };

  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; }, [save]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      saveRef.current();
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      saveRef.current();
    };
  }, []);

  /* updateField ----------------------------------------------------------- */
  const updateField = useCallback((section: string, key: string, val: any) => {
    const prev    = contentRef.current;
    const before  = prev?.[section] ?? {};
    const segs    = key.split(".");
    const changed = segs.length > 1 ? previewSetByPath(before, segs, val) : { ...before, [key]: val };
    const next    = { ...prev, [section]: carryAutoSample(section, before, changed) };
    contentRef.current = next;
    dirtyRef.current   = true;
    setContent(next);
    if (conflictRef.current) return;
    setSaveState("dirty");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => saveRef.current(), 2000);
  }, []);

  /* ── Loading / error ─────────────────────────────────────────────────── */
  if (loadFailed) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <SiteSubNav siteId={siteId} />
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/60 bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">{tr("Gagal memuat data.", "Failed to load.")}</p>
          <Button size="sm" onClick={() => void load()}>{tr("Coba lagi", "Try again")}</Button>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <SiteSubNav siteId={siteId} />
        <div className="flex h-80 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  /* ── Derived state ───────────────────────────────────────────────────── */
  const milestones: any[] = content.about?.milestones || [];
  const setMilestone = (idx: number, patch: Record<string, string | undefined>) =>
    updateField("about", "milestones", milestones.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  const moveMilestone = (idx: number, dir: -1 | 1) => {
    const next = [...milestones];
    [next[idx], next[idx + dir]] = [next[idx + dir], next[idx]];
    updateField("about", "milestones", next);
  };

  const sectionKey  = tab === "experience" || tab === "education" ? "about" : tab === "cv" ? null : tab;
  const status      = sectionKey ? getSectionStatus(sectionKey, designToken, content) : "visible";
  const aboutVariant = designToken?.layout?.section_variants?.about;

  const formProps = {
    content,
    updateField,
    needsAttention: () => false,
    fieldClass: (_key: string, base: string) => base,
    designToken,
  };

  const saveLabel: Record<SaveState, string> = {
    idle:     tr("Semua tersimpan", "All changes saved"),
    dirty:    tr("Belum tersimpan", "Unsaved changes"),
    saving:   tr("Menyimpan…",      "Saving…"),
    saved:    tr("Tersimpan",       "All changes saved"),
    error:    tr("Gagal menyimpan", "Save failed"),
    conflict: tr("Konflik versi",   "Version conflict"),
  };

  /* ── Render ──────────────────────────────────────────────────────────── */
  return (
    <div className="mx-auto max-w-4xl pb-16">
      <SiteSubNav siteId={siteId} />

      {/* ══ Page header ══════════════════════════════════════════════════ */}
      <div className="mb-6 mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* icon + title */}
        <div className="flex items-center gap-4">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl border border-border bg-foreground/90 shadow-sm">
            <User className="h-7 w-7 text-background" />
          </div>
          <div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground">
              {tr("Portofolio", "Portfolio")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {tr(
                "Kelola CV, proyek, pengalaman, dan keahlian Anda",
                "Manage your CV, projects, experience, and skills",
              )}
            </p>
          </div>
        </div>

        {/* save status + button */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SaveStatus state={saveState} label={saveLabel[saveState]} />
          <Button
            size="default"
            onClick={save}
            disabled={saveState !== "dirty" && saveState !== "error"}
            className="gap-2 shadow-sm"
          >
            {saveState === "saving"
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Save className="h-4 w-4" />}
            {tr("Simpan", "Save")}
          </Button>
          <Button variant="outline" onClick={() => void openPreview()} disabled={saveState === "conflict"} className="gap-2">
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <PortfolioPublishButton
            siteId={siteId ?? 0}
            content={content}
            saveNow={saveNow}
            disabled={saveState === "conflict"}
          />
        </div>
      </div>

      <p className="mb-5 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        {tr(
          "Perubahan tersimpan sebagai draf. Tekan Publish atau Terapkan agar tampil di situs.",
          "Changes are saved as a draft. Publish or apply them to show on your site.",
        )}
      </p>

      {/* ══ Conflict banner ══════════════════════════════════════════════ */}
      {saveState === "conflict" && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div className="space-y-2">
            <p className="text-amber-700 dark:text-amber-400">
              {tr(
                "Situs ini sudah diubah dari tempat lain. Perubahan di halaman ini belum disimpan.",
                "This site was changed elsewhere, so your changes here were not saved.",
              )}
            </p>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              {tr("Muat versi terbaru", "Load latest version")}
            </Button>
          </div>
        </div>
      )}

      {/* ══ Tab nav — underline style, full-width separator ══════════════ */}
      <div className="mb-6 border-b border-border/60">
        <div className="flex overflow-x-auto no-scrollbar" role="tablist">
          {TABS.map(({ key, id: idLabel, en: enLabel, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={`relative flex cursor-pointer items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tr(idLabel, enLabel)}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t-full bg-foreground" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ══ Section notices ══════════════════════════════════════════════ */}
      {(status === "hidden-user" || status === "not-in-plan") && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            {tr(
              "Section ini belum tampil di situs. Aktifkan di ",
              "This section is not shown on your site. Turn it on in the ",
            )}
            <Link href={getSiteDashboardUrl(siteId ?? 0, "")} className="font-semibold text-primary underline">
              Editor
            </Link>.
          </span>
        </div>
      )}
      {status === "hidden-empty" && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            {tr(
              "Section ini disembunyikan karena tadinya kosong. Setelah diisi, tampilkan lagi di ",
              "This section was hidden because it was empty. After adding items, show it again in the ",
            )}
            <Link href={getSiteDashboardUrl(siteId ?? 0, "")} className="font-semibold text-primary underline">
              Editor
            </Link>.
          </span>
        </div>
      )}
      {tab === "experience" && aboutVariant !== "timeline" && aboutVariant !== "milestone-showcase" && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
          <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          {tr(
            "Gaya section About saat ini tidak menampilkan pengalaman. Pilih gaya Timeline atau Milestone di Editor.",
            "Your current About style does not show experience. Pick the Timeline or Milestone style in the Editor.",
          )}
        </div>
      )}

      {/* ══ Tab content ══════════════════════════════════════════════════ */}

      {/* CV */}
      {/* Tetap terpasang agar hasil baca CV tidak hilang saat pindah tab. */}
      <div hidden={tab !== "cv"}>
        <PortfolioCvTab
          content={content}
          updateField={updateField}
          designToken={designToken}
          onApplyCv={(updates) => updates.forEach((u) => updateField(u.section, u.key, u.value))}
        />
      </div>

      {/* Projects */}
      {tab === "works" && (
        <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2 pb-4 border-b border-border/40">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">{tr("Proyek", "Projects")}</h2>
              <p className="text-xs text-muted-foreground">
                {tr("Portfolio proyek dan karya terbaik Anda.", "Your best projects and work samples.")}
              </p>
            </div>
          </div>
          <WorksSectionForm {...formProps} />
        </div>
      )}

      {/* Experience */}
      {tab === "experience" && (
        <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2 pb-4 border-b border-border/40">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-muted-foreground" />
              <div>
                <h2 className="text-sm font-semibold">{tr("Pengalaman Kerja", "Work Experience")}</h2>
                <p className="text-xs text-muted-foreground">
                  {milestones.length === 0
                    ? tr("Belum ada entri.", "No entries yet.")
                    : tr(`${milestones.length} entri`, `${milestones.length} ${milestones.length === 1 ? "entry" : "entries"}`)}
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {milestones.length === 0 && (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 bg-muted/20 py-10 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <Briefcase className="h-5 w-5 text-muted-foreground" />
                </span>
                <p className="text-sm text-muted-foreground">{tr("Belum ada pengalaman kerja.", "No work experience yet.")}</p>
              </div>
            )}
            {milestones.map((m, idx) => (
              <ExperienceCard
                key={idx}
                m={m}
                idx={idx}
                total={milestones.length}
                tr={tr}
                onChange={(patch) => setMilestone(idx, patch)}
                onMove={(dir) => moveMilestone(idx, dir)}
                onDelete={() => updateField("about", "milestones", milestones.filter((_, i) => i !== idx))}
              />
            ))}
            <button
              type="button"
              onClick={() =>
                updateField("about", "milestones", [
                  ...milestones,
                  stampSample("about.milestones", {
                    year:        String(new Date().getFullYear()),
                    title:       tr("Jabatan", "Role"),
                    description: "",
                  }),
                ])
              }
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr("+ Tambah pengalaman", "+ Add experience")}
            </button>
          </div>
        </div>
      )}

      {/* Skills */}
      {tab === "skills" && (
        <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2 pb-4 border-b border-border/40">
            <Wrench className="h-4 w-4 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">{tr("Keahlian", "Skills")}</h2>
              <p className="text-xs text-muted-foreground">
                {tr("Skill teknis dan non-teknis Anda.", "Your technical and non-technical skills.")}
              </p>
            </div>
          </div>
          <SkillsSectionForm {...formProps} />
        </div>
      )}

      {/* Education */}
      {tab === "education" && (
        <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-border/40">
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">{tr("Pendidikan & Sertifikasi", "Education & Certifications")}</h2>
              <p className="text-xs text-muted-foreground">
                {tr("Riwayat pendidikan formal dan sertifikat profesional.", "Formal education and professional certificates.")}
              </p>
            </div>
          </div>
          <CredentialList
            title={tr("Pendidikan", "Education")}
            addLabel={tr("+ Tambah pendidikan", "+ Add education")}
            deleteLabel={tr("Hapus", "Delete")}
            items={content.about?.education || []}
            fields={[
              ["school", tr("Sekolah / kampus", "School")],
              ["degree", tr("Jurusan / gelar", "Degree / major")],
              ["period", tr("Periode", "Period")],
            ]}
            onChange={(items) => updateField("about", "education", items)}
          />
          <CredentialList
            title={tr("Sertifikasi", "Certifications")}
            addLabel={tr("+ Tambah sertifikat", "+ Add certificate")}
            deleteLabel={tr("Hapus", "Delete")}
            items={content.about?.certifications || []}
            fields={[
              ["name",   tr("Nama sertifikat",              "Certificate name")],
              ["issuer", tr("Penerbit",                     "Issuer")],
              ["year",   tr("Tahun",                        "Year")],
              ["url",    tr("Link verifikasi (opsional)",   "Verification link (optional)")],
            ]}
            onChange={(items) => updateField("about", "certifications", items)}
          />
        </div>
      )}
    </div>
  );
}
