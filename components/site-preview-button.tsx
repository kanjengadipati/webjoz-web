"use client";

import { Eye } from "lucide-react";
import { Button } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";

/** Simpan draf lalu buka preview-nya di tab baru. */
export function SitePreviewButton({
  siteId,
  saveNow,
  disabled,
}: {
  siteId: number;
  saveNow: () => Promise<number | null>;
  disabled?: boolean;
}) {
  const { locale } = useI18n();
  const tr = (id: string, en: string) => (locale === "en" ? en : id);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();

  const open = async () => {
    if (!token || !activeTenantId) return;
    // Tab dibuka dulu (masih dalam klik) agar tidak diblokir popup, baru diisi.
    const win = window.open("", "_blank");
    if (win) win.opener = null;
    try {
      if ((await saveNow()) === null) throw new Error(tr("Gagal menyimpan", "Save failed"));
      // Token preview hanya berlaku 10 menit, jadi diambil setiap kali.
      const res = await request<{ token: string }>(
        `/sites/${siteId}/preview-token`,
        { headers: { "X-Tenant-ID": String(activeTenantId) } },
        token,
      );
      const url = `/preview/${siteId}?preview_token=${encodeURIComponent(res.data?.token ?? "")}`;
      if (win) win.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      win?.close();
      pushToast((err instanceof Error && err.message) || tr("Preview tidak bisa dibuka.", "Could not open the preview."), "error");
    }
  };

  return (
    <Button type="button" variant="outline" onClick={() => void open()} disabled={disabled} className="gap-2">
      <Eye className="h-4 w-4" />
      Preview
    </Button>
  );
}
