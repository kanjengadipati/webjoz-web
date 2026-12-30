"use client";

import { useState } from "react";
import { Switch } from "webjoz-ui";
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
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium text-muted-foreground">
        {en ? "Portfolio" : "Portofolio"}
      </span>
      <Switch
        checked={value}
        disabled={saving}
        onCheckedChange={(checked) => void change(checked)}
        aria-label={en ? "Portfolio" : "Portofolio"}
      />
    </div>
  );
}
