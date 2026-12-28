"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "webjoz-ui";
import { parsePortfolioCv } from "@/lib/api/ai";
import { cvCandidates, cvUpdates, type CvCandidate, type CvGroup, type CvUpdate } from "@/lib/cv-import";
import { resolveCv } from "@/lib/portfolio-cv";
import { useI18n } from "@/lib/i18n/context";

const GROUPS: Record<CvGroup, [string, string]> = {
  experiences: ["Pengalaman", "Experience"],
  education: ["Pendidikan", "Education"],
  certifications: ["Sertifikasi", "Certifications"],
  projects: ["Proyek", "Projects"],
  skills: ["Keahlian", "Skills"],
};

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export function ImportFromCv({ content, onApply }: { content: any; onApply: (updates: CvUpdate[]) => void }) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const tr = (idText: string, enText: string) => (isEN ? enText : idText);
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState<CvCandidate[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const uploaded = resolveCv(content).url;
  const uploadedIsPdf = /\.pdf($|\?)/i.test(uploaded);

  const read = async (source: { file?: File; url?: string }) => {
    setMessage("");
    setCandidates(null);
    const { file, url } = source;
    if (file && (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024)) {
      setMessage(tr("Pilih file PDF maksimal 10 MB.", "Choose a PDF file up to 10 MB."));
      return;
    }
    setBusy(true);
    try {
      const parsed = await parsePortfolioCv({
        fileBase64: file ? await readAsDataUrl(file) : undefined,
        cvUrl: url,
        language: locale,
        detail: true,
      });
      const found = cvCandidates(content, parsed);
      setCandidates(found);
      setSelected(new Set(found.map((c) => c.id)));
      if (!found.length) setMessage(tr("Tidak ada data baru di CV ini.", "No new information found in this CV."));
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : tr("Gagal membaca CV.", "Could not read the CV."));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const apply = () => {
    // Dihitung dari konten terbaru, bukan konten saat CV dibaca.
    onApply(cvUpdates(content, (candidates ?? []).filter((c) => selected.has(c.id)), isEN ? "en" : "id"));
    setCandidates(null);
    setMessage(tr("Sudah ditambahkan. Periksa hasilnya di tiap tab.", "Added. Check the result in each tab."));
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sidebar-muted-foreground">
        {tr("Isi dari CV", "Fill from CV")}
      </p>
      <p className="text-[11px] text-sidebar-muted-foreground">
        {tr(
          "AI membaca CV PDF Anda. Pilih dulu yang mau ditambahkan; isian yang sudah ada tidak ditimpa.",
          "AI reads your PDF CV. Choose what to add; existing entries are not overwritten.",
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary/15 px-3 py-1.5 text-[12px] font-semibold text-primary">
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          {busy ? tr("Membaca CV…", "Reading CV…") : tr("Pilih PDF", "Choose PDF")}
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void read({ file });
            }}
          />
        </label>
        {uploadedIsPdf && (
          <button type="button" disabled={busy} onClick={() => void read({ url: uploaded })} className="cursor-pointer text-[12px] font-semibold text-primary underline disabled:opacity-50">
            {tr("Pakai CV yang sudah diupload", "Use the uploaded CV")}
          </button>
        )}
      </div>
      {message && <p role="status" className="text-[11px] text-sidebar-muted-foreground">{message}</p>}

      {candidates && candidates.length > 0 && (
        <div className="space-y-3">
          {(Object.keys(GROUPS) as CvGroup[]).map((group) => {
            const items = candidates.filter((c) => c.group === group);
            if (!items.length) return null;
            return (
              <fieldset key={group} className="space-y-1">
                <legend className="text-[11px] font-semibold">{tr(...GROUPS[group])}</legend>
                {items.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 text-[12px]">
                    <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} className="mt-0.5 accent-primary" />
                    <span>{item.label}</span>
                  </label>
                ))}
              </fieldset>
            );
          })}
          <Button size="sm" onClick={apply} disabled={!selected.size}>
            {tr("Tambahkan yang dipilih", "Add selected")} ({selected.size})
          </Button>
        </div>
      )}
    </div>
  );
}
