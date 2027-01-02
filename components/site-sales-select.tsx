"use client";

import { useState } from "react";
import { CustomSelect } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { refreshSiteCommerce } from "@/lib/use-site-commerce";

const OPTIONS = [
  { value: "listing", id: "Hanya tampilkan daftar", en: "Show list only" },
  { value: "chat", id: "Chat WhatsApp", en: "WhatsApp chat" },
  { value: "lead", id: "Formulir (masuk Leads)", en: "Form (goes to Leads)" },
  { value: "store", id: "Keranjang", en: "Cart" },
];

/** Cara pembeli memesan. Hanya "store" yang memakai keranjang. */
export function SiteSalesSelect({ siteId, initial }: { siteId: number; initial: string }) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const { pushToast } = useToast();
  const en = locale === "en";
  const [value, setValue] = useState(initial === "none" ? "listing" : initial);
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
    <div className="space-y-1">
      <span className="block text-[11px] font-medium text-muted-foreground">
        {en ? "How buyers order" : "Cara pesan"}
      </span>
      <CustomSelect
        value={value}
        disabled={saving}
        onChange={(next) => void change(next)}
        placeholder={en ? "Not set" : "Belum dipilih"}
        options={OPTIONS.map((o) => ({
          value: o.value,
          label: en ? o.en : o.id,
        }))}
        className="w-full"
      />
    </div>
  );
}
