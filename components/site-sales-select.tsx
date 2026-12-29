"use client";

import { useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { refreshSiteCommerce } from "@/lib/use-site-commerce";

const OPTIONS = [
  { value: "store", id: "Terima pesanan", en: "Accept orders" },
  { value: "listing", id: "Hanya tampilkan daftar", en: "Show list only" },
  { value: "none", id: "Tidak berjualan", en: "Not selling" },
];

/** Hanya "store" yang menerima pesanan. */
export function SiteSalesSelect({ siteId, initial }: { siteId: number; initial: string }) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const { pushToast } = useToast();
  const en = locale === "en";
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);

  const change = async (next: string) => {
    const previous = value;
    setValue(next);
    setSaving(true);
    try {
      await request(
        `/sites/${siteId}/sales-mode`,
        { method: "PATCH", headers: { "X-Tenant-ID": String(activeTenantId) }, body: JSON.stringify({ sales_mode: next }) },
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
    <label className="mt-2 block text-[11px] text-muted-foreground">
      {en ? "Online orders" : "Pesanan online"}
      <select
        value={value}
        disabled={saving}
        onChange={(e) => void change(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
      >
        {!value && <option value="">{en ? "Not set" : "Belum dipilih"}</option>}
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {en ? o.en : o.id}
          </option>
        ))}
      </select>
    </label>
  );
}
