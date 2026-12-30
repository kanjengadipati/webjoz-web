"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { History, Loader2 } from "lucide-react";
import { Button, Dialog } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";

interface Version {
  id: number;
  published_at: string;
  is_current: boolean;
}

/** Daftar versi yang pernah terbit; versi lama bisa dipulihkan ke draf. */
export function PublishHistory({
  siteId,
  saveDraft,
  onRestored,
  compact,
  iconOnlyOnMobile,
  disabled,
}: {
  siteId: number | string;
  /** Simpan draf sekarang; versinya, atau null bila belum tersimpan. */
  saveDraft: () => Promise<number | null>;
  /** Draf di server sudah diganti: muat ulang. */
  onRestored: () => Promise<void> | void;
  /** Tombol ikon saja. */
  compact?: boolean;
  iconOnlyOnMobile?: boolean;
  disabled?: boolean;
}) {
  const { locale } = useI18n();
  const tr = (id: string, en: string) => (locale === "en" ? en : id);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();

  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(false);

  const headers = { "X-Tenant-ID": String(activeTenantId) };
  const title = tr("Riwayat publish", "Publish history");

  const show = async () => {
    if (!token || !activeTenantId) return;
    setOpen(true);
    setVersions(null);
    setFailed(false);
    setSelected(null);
    try {
      const res = await request<Version[]>(`/sites/${siteId}/publish-history`, { headers }, token);
      setVersions(res.data ?? []);
    } catch {
      setFailed(true);
    }
  };

  const restore = async (versionId: number) => {
    if (!token || !activeTenantId) return;
    setRestoring(true);
    try {
      // Simpan dulu, agar autosave yang masih menunggu tidak menimpa hasil pulihan.
      const baseVersion = await saveDraft();
      if (baseVersion === null) throw new Error(tr("Draf belum bisa disimpan.", "Could not save the draft."));
      await request(
        `/sites/${siteId}/publish-history/${versionId}/restore`,
        { method: "POST", headers, body: JSON.stringify({ base_version: baseVersion }) },
        token,
      );
    } catch (err) {
      const e = err as { code?: string; message?: string };
      pushToast(
        e.code === "ERR_CONTENT_CONFLICT"
          ? tr("Draf berubah di tempat lain. Muat ulang halaman, lalu coba lagi.", "The draft changed elsewhere. Reload the page and try again.")
          : e.message || tr("Gagal memulihkan versi.", "Could not restore the version."),
        "error",
      );
      setRestoring(false);
      return;
    }
    try {
      await onRestored();
      pushToast(tr("Versi dipulihkan ke draf. Cek, lalu Publish.", "Restored to the draft. Review it, then publish."), "success");
    } catch {
      pushToast(tr("Versi sudah dipulihkan. Muat ulang halaman untuk melihatnya.", "Restored. Reload the page to see it."), "error");
    }
    setRestoring(false);
    setOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => void show()}
        disabled={disabled}
        aria-label={title}
        title={title}
        className={compact ? "!h-7 !w-7 !p-0" : "gap-2"}
      >
        <History className="h-4 w-4" />
        {!compact && <span className={iconOnlyOnMobile ? "hidden sm:inline" : undefined}>{tr("Riwayat", "History")}</span>}
      </Button>

      {/* Portal: tombol ini bisa berada di dalam bar sticky, yang akan mengurung dialog. */}
      {open && createPortal(
        <Dialog open onOpenChange={(next) => !next && !restoring && setOpen(false)} title={title}>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {tr(
                "Memulihkan versi mengganti seluruh draf situs. Yang dilihat pengunjung tidak berubah sampai Anda Publish.",
                "Restoring replaces the whole site draft. Visitors see no change until you publish.",
              )}
            </p>
            {failed && <p className="text-sm text-red-600">{tr("Riwayat tidak bisa dimuat.", "Could not load the history.")}</p>}
            {!failed && versions === null && <Loader2 className="mx-auto h-5 w-5 animate-spin" />}
            {versions?.length === 0 && (
              <p className="text-sm">{tr("Belum ada riwayat. Versi dicatat setiap kali Publish.", "No history yet. A version is saved each time you publish.")}</p>
            )}
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {versions?.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="text-sm">
                    {new Date(v.published_at).toLocaleString(locale === "en" ? "en-US" : "id-ID", { dateStyle: "medium", timeStyle: "short" })}
                    {v.is_current && (
                      <span className="ml-2 text-xs font-semibold text-emerald-600">{tr("Versi terbit", "Published version")}</span>
                    )}
                  </span>
                  {selected === v.id ? (
                    <span className="flex gap-2">
                      <Button type="button" variant="outline" disabled={restoring} onClick={() => setSelected(null)}>
                        {tr("Batal", "Cancel")}
                      </Button>
                      <Button type="button" disabled={restoring} onClick={() => void restore(v.id)} className="gap-2">
                        {restoring && <Loader2 className="h-4 w-4 animate-spin" />}
                        {tr("Ya, ganti draf", "Yes, replace draft")}
                      </Button>
                    </span>
                  ) : (
                    <Button type="button" variant="outline" disabled={restoring} onClick={() => setSelected(v.id)}>
                      {tr("Pulihkan", "Restore")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </Dialog>,
        document.body,
      )}
    </>
  );
}
