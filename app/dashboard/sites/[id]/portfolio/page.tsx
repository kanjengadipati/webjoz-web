"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Button, Card, CardContent } from "webjoz-ui";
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
import { PortfolioCvCard } from "../forms/PortfolioCvCard";
import { CredentialList } from "./CredentialList";
import { ImportFromCv } from "./ImportFromCv";
import { SIDEBAR_FIELD_CLASS } from "../forms/shared";

const TABS = [
  { key: "cv", id: "CV", en: "CV" },
  { key: "works", id: "Proyek", en: "Projects" },
  { key: "experience", id: "Pengalaman", en: "Experience" },
  { key: "skills", id: "Keahlian", en: "Skills" },
  { key: "education", id: "Pendidikan", en: "Education" },
] as const;

type Tab = (typeof TABS)[number]["key"];
type SaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";

export default function PortfolioPage() {
  const { id } = useParams();
  const siteId = decodeSiteId(id as string);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();
  const { locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  const [tab, setTab] = useState<Tab>("cv");
  const [content, setContent] = useState<any>(null);
  const [designToken, setDesignToken] = useState<any>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const contentRef = useRef<any>(null);
  const versionRef = useRef<number | undefined>(undefined);
  const dirtyRef = useRef(false);
  const conflictRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chainRef = useRef<Promise<void>>(Promise.resolve());

  const load = useCallback(async () => {
    if (!token || !activeTenantId || !siteId) return;
    try {
      setLoadFailed(false);
      const res = await request<any>(`/sites/${siteId}/content`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token);
      const next = stripRegeneratedMarkers(res.data?.content || {});
      contentRef.current = next;
      versionRef.current = typeof res.data?.content_version === "number" ? res.data.content_version : undefined;
      dirtyRef.current = false;
      conflictRef.current = false;
      setContent(next);
      setDesignToken(res.data?.design_token ?? null);
      setSaveState("idle");
    } catch {
      setLoadFailed(true);
    }
  }, [token, activeTenantId, siteId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  /** Simpan berurutan; base_version mencegah menimpa perubahan dari Editor. */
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

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  // Simpan sisa perubahan saat pindah halaman; peringatkan saat tab ditutup.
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

  const updateField = useCallback((section: string, key: string, val: any) => {
    const prev = contentRef.current;
    const before = prev?.[section] ?? {};
    const segs = key.split(".");
    const changed = segs.length > 1 ? previewSetByPath(before, segs, val) : { ...before, [key]: val };
    const next = { ...prev, [section]: carryAutoSample(section, before, changed) };
    contentRef.current = next;
    dirtyRef.current = true;
    setContent(next);
    if (conflictRef.current) return;
    setSaveState("dirty");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => saveRef.current(), 2000);
  }, []);

  if (loadFailed) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        <SiteSubNav siteId={siteId} />
        <Card className="border-border/40 shadow-sm">
          <CardContent className="p-6 space-y-3">
            <p className="text-sm text-muted-foreground">{tr("Gagal memuat data.", "Failed to load.")}</p>
            <Button size="sm" onClick={() => void load()}>{tr("Coba lagi", "Try again")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        <SiteSubNav siteId={siteId} />
        <div className="flex h-80 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  const milestones: any[] = content.about?.milestones || [];
  const setMilestone = (idx: number, patch: Record<string, string | undefined>) =>
    updateField("about", "milestones", milestones.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  const moveMilestone = (idx: number, dir: -1 | 1) => {
    const next = [...milestones];
    [next[idx], next[idx + dir]] = [next[idx + dir], next[idx]];
    updateField("about", "milestones", next);
  };

  const sectionKey = tab === "experience" || tab === "education" ? "about" : tab === "cv" ? null : tab;
  const status = sectionKey ? getSectionStatus(sectionKey, designToken, content) : "visible";
  const aboutVariant = designToken?.layout?.section_variants?.about;
  const formProps = {
    content,
    updateField,
    needsAttention: () => false,
    fieldClass: (_key: string, base: string) => base,
    designToken,
  };
  const saveLabel: Record<SaveState, string> = {
    idle: "",
    dirty: tr("Belum tersimpan", "Unsaved changes"),
    saving: tr("Menyimpan…", "Saving…"),
    saved: tr("Tersimpan", "Saved"),
    error: tr("Gagal menyimpan", "Save failed"),
    conflict: tr("Konflik", "Conflict"),
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <SiteSubNav siteId={siteId} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl border border-border/80 bg-card shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <Link
            href={getSiteDashboardUrl(siteId, "")}
            className="flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
            title={tr("Kembali ke Website", "Back to Website")}
          >
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-foreground leading-tight truncate">{tr("Portofolio", "Portfolio")}</h2>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5 truncate">
              {tr("Kelola CV, proyek, pengalaman, dan keahlian Anda", "Manage your CV, projects, experience, and skills")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className={`text-xs font-medium px-2 py-1 rounded-md ${saveState === "dirty" || saveState === "error" || saveState === "conflict" ? "text-amber-600 bg-amber-50 dark:bg-amber-500/10" : saveState === "saving" ? "text-blue-600 bg-blue-50 dark:bg-blue-500/10" : saveState === "saved" ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10" : "text-muted-foreground"}`} role="status">
            {saveLabel[saveState] || tr("Semua tersimpan", "All saved")}
          </span>
          <Button size="sm" onClick={save} disabled={saveState !== "dirty" && saveState !== "error"} className="gap-1.5 h-9 shadow-sm">
            {saveState === "saving" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            {tr("Simpan", "Save")}
          </Button>
        </div>
      </div>

      {saveState === "conflict" && (
        <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <p>
            {tr(
              "Situs ini sudah diubah dari tempat lain, jadi perubahan di halaman ini belum disimpan. Salin dulu teks yang perlu, lalu muat versi terbaru.",
              "This site was changed elsewhere, so your changes here were not saved. Copy any text you need, then load the latest version.",
            )}
          </p>
          <Button size="sm" onClick={() => void load()}>{tr("Muat versi terbaru", "Load latest version")}</Button>
        </div>
      )}

      <Card>
        <CardContent className="py-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist">
            {TABS.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.key)}
                  className={`flex items-center gap-1.5 whitespace-nowrap cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                >
                  {tr(item.id, item.en)}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {(status === "hidden-user" || status === "not-in-plan") && (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          {tr("Section ini belum tampil di situs. Aktifkan di ", "This section is not shown on your site. Turn it on in the ")}
          <Link href={getSiteDashboardUrl(siteId, "")} className="font-semibold text-primary underline">Editor</Link>.
        </p>
      )}
      {status === "hidden-empty" && (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          {tr("Section ini disembunyikan karena tadinya kosong. Setelah diisi, tampilkan lagi di ", "This section was hidden because it was empty. After adding items, show it again in the ")}
          <Link href={getSiteDashboardUrl(siteId, "")} className="font-semibold text-primary underline">Editor</Link>.
        </p>
      )}
      {tab === "experience" && aboutVariant !== "timeline" && aboutVariant !== "milestone-showcase" && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          {tr(
            "Gaya section About yang dipakai sekarang tidak menampilkan pengalaman. Pilih gaya Timeline atau Milestone di Editor.",
            "Your current About style does not show experience. Pick the Timeline or Milestone style in the Editor.",
          )}
        </p>
      )}

      <Card className="border-border/40 shadow-sm">
        <CardContent className="p-5 sm:p-6">
        {tab === "works" && <WorksSectionForm {...formProps} />}
        {tab === "skills" && <SkillsSectionForm {...formProps} />}
        {tab === "cv" && (
          <div className="space-y-4">
            <PortfolioCvCard {...formProps} />
            <ImportFromCv
              content={content}
              onApply={(updates) => updates.forEach((u) => updateField(u.section, u.key, u.value))}
            />
          </div>
        )}
        {tab === "education" && (
          <div className="space-y-6">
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
                ["name", tr("Nama sertifikat", "Certificate name")],
                ["issuer", tr("Penerbit", "Issuer")],
                ["year", tr("Tahun", "Year")],
                ["url", tr("Link verifikasi (opsional)", "Verification link (optional)")],
              ]}
              onChange={(items) => updateField("about", "certifications", items)}
            />
          </div>
        )}
        {tab === "experience" && (
          <div className="space-y-3">
            {milestones.map((m, idx) => (
              <div key={idx} className="space-y-2 rounded-lg border border-border/50 bg-muted/30 p-3">
                <input aria-label={tr("Periode", "Period")} value={m.year || ""} onChange={(e) => setMilestone(idx, { year: e.target.value })} placeholder={tr("Periode, cth. 2021 – sekarang", "Period, e.g. 2021 – present")} className={SIDEBAR_FIELD_CLASS} />
                <input aria-label={tr("Jabatan", "Role")} value={m.title || ""} onChange={(e) => setMilestone(idx, { title: e.target.value })} placeholder={tr("Jabatan", "Role")} className={SIDEBAR_FIELD_CLASS} />
                <input aria-label={tr("Perusahaan", "Company")} value={m.company || ""} onChange={(e) => setMilestone(idx, { company: e.target.value, _sample: undefined })} placeholder={tr("Perusahaan", "Company")} className={SIDEBAR_FIELD_CLASS} />
                <textarea aria-label={tr("Deskripsi", "Description")} rows={3} value={m.description || ""} onChange={(e) => setMilestone(idx, { description: e.target.value })} placeholder={tr("Apa yang Anda kerjakan", "What you did")} className={`${SIDEBAR_FIELD_CLASS} resize-none`} />
                <div className="flex justify-end gap-3 text-[11px] font-semibold">
                  <button type="button" disabled={idx === 0} onClick={() => moveMilestone(idx, -1)} className="cursor-pointer disabled:opacity-30">{tr("Naikkan", "Move up")}</button>
                  <button type="button" disabled={idx === milestones.length - 1} onClick={() => moveMilestone(idx, 1)} className="cursor-pointer disabled:opacity-30">{tr("Turunkan", "Move down")}</button>
                  <button type="button" onClick={() => updateField("about", "milestones", milestones.filter((_, i) => i !== idx))} className="cursor-pointer text-red-500">{tr("Hapus", "Delete")}</button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateField("about", "milestones", [
                  ...milestones,
                  stampSample("about.milestones", { year: String(new Date().getFullYear()), title: tr("Jabatan", "Role"), description: "" }),
                ])
              }
              className="w-full cursor-pointer rounded-lg border border-dashed border-border py-2 text-[12px]"
            >
              {tr("+ Tambah pengalaman", "+ Add experience")}
            </button>
          </div>
        )}
        </CardContent>
      </Card>
    </div>
  );
}
