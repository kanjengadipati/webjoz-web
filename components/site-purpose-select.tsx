"use client";

import { useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { refreshSiteCommerce } from "@/lib/use-site-commerce";

const OPTIONS = [
  { value: "business", id: "Usaha", en: "Business" },
  { value: "company_profile", id: "Profil perusahaan", en: "Company profile" },
  { value: "institution", id: "Instansi", en: "Institution" },
  { value: "personal", id: "Pribadi (kelola CV & proyek)", en: "Personal (manage CV & projects)" },
  { value: "other", id: "Lainnya", en: "Other" },
];

/** Jenis website hanya mengatur menu dashboard; konten dan desain tidak berubah. */
export function SitePurposeSelect({ siteId, initial }: { siteId: number; initial: string }) {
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
        `/sites/${siteId}/purpose`,
        { method: "PATCH", headers: { "X-Tenant-ID": String(activeTenantId) }, body: JSON.stringify({ purpose: next }) },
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
      {en ? "Website type" : "Jenis website"}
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
