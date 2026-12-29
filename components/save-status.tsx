"use client";

import { Check, Loader2, Save } from "lucide-react";
import { Button } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import type { SaveStatus } from "@/lib/content-save-queue";

/** `subtle`: tombol Simpan bergaya sekunder (ikon saja di HP), untuk bar yang punya aksi utama lain. */
export function SaveStatusControls({ status, onSave, onReload, subtle }: { status: SaveStatus; onSave: () => void; onReload: () => void; subtle?: boolean }) {
  const { locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  if (status === "conflict") {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-red-500">
        {tr("Konten diubah di sesi lain.", "Content was changed in another session.")}
        <button type="button" onClick={onReload} className="rounded-lg border border-red-500/40 px-3 py-1.5 cursor-pointer">
          {tr("Muat ulang (buang perubahan saya)", "Reload (discard my changes)")}
        </button>
      </div>
    );
  }

  const label = {
    idle: "",
    pending: tr("Belum tersimpan", "Unsaved"),
    saving: tr("Menyimpan...", "Saving..."),
    saved: tr("Tersimpan", "Saved"),
    error: tr("Gagal menyimpan", "Save failed"),
  }[status];

  const saveLabel = status === "error" ? tr("Coba lagi", "Retry") : tr("Simpan", "Save");

  return (
    <div className="flex items-center gap-2">
      {label && (
        <span role="status" className={`${subtle && status !== "error" ? "hidden sm:flex" : "flex"} items-center gap-1.5 text-xs font-semibold ${status === "error" ? "text-red-500" : status === "saved" ? "text-emerald-500" : "text-amber-500"}`}>
          {status === "saving" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {status === "saved" && <Check className="w-3.5 h-3.5" />}
          {label}
        </span>
      )}
      {subtle ? (
        <Button type="button" variant="outline" onClick={onSave} disabled={status === "saving"} aria-label={saveLabel} className="gap-2">
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">{saveLabel}</span>
        </Button>
      ) : (
        <button
          type="button"
          onClick={onSave}
          disabled={status === "saving"}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" /> {saveLabel}
        </button>
      )}
    </div>
  );
}

export function ContentLoadError({ onRetry }: { onRetry: () => void }) {
  const { locale } = useI18n();
  return (
    <div role="alert" className="min-h-[300px] flex flex-col items-center justify-center gap-3 text-center">
      <p className="text-sm font-semibold">{locale === "en" ? "Could not load the content." : "Konten gagal dimuat."}</p>
      <button type="button" onClick={onRetry} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
        {locale === "en" ? "Try again" : "Coba lagi"}
      </button>
    </div>
  );
}
