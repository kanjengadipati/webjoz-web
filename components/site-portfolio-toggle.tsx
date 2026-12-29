"use client";

import { useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { refreshSiteCommerce } from "@/lib/use-site-commerce";



/** Menampilkan menu Portofolio; data tidak dihapus. */
export function SitePortfolioToggle({ siteId, initial }: { siteId: number; initial: boolean }) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const { pushToast } = useToast();
  const en = locale === "en";
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);

  const change = async (next: boolean) => {
    const previous = value;
    setValue(next);
    setSaving(true);
    try {
      await request(
        `/sites/${siteId}/portfolio`,
        { method: "PATCH", headers: { "X-Tenant-ID": String(activeTenantId) }, body: JSON.stringify({ enabled: next }) },
        token,
      );
      refreshSiteCommerce();
    } catch {
      setValue(previous);
      pushToast(en ? "Failed to save." : "Gagal menyimpan.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <label className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
      <input type="checkbox" checked={value} disabled={saving} onChange={(e) => void change(e.target.checked)} />
      {en ? "Portfolio" : "Portofolio"}
    </label>
  );
}
