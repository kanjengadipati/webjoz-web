"use client";

import { useEffect, useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { VariantEligibilityProvider, type VariantEligibilityContextValue } from "@/hooks/use-variant-eligibility";
import { useI18n } from "@/lib/i18n/context";
import { getEnabledVariants } from "@/lib/design-assets-config";
import { SectionVariantBridge } from "../components/SectionVariantBridge";
import { LayoutPreview } from "./LayoutPreview";

/** Pilihan tampilan katalog/menu untuk seller, tanpa perlu membuka Editor. */
export function LayoutVariantCard({
  siteId,
  sectionKey,
  data,
  designToken,
  onChange,
  saving,
  disabled,
}: {
  siteId: number;
  sectionKey: "catalog" | "menu";
  data: any;
  designToken: Record<string, any> | null;
  onChange: (variant: string) => void;
  saving: boolean;
  disabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const isMenu = sectionKey === "menu";
  const locked = saving || disabled;
  // Tanpa pilihan tersimpan, situs menampilkan "grid".
  const shownToken: any = {
    ...designToken,
    layout: {
      ...designToken?.layout,
      section_variants: { [sectionKey]: "grid", ...designToken?.layout?.section_variants },
    },
  };

  // Jenis bisnis situs menentukan rekomendasi, sama seperti di Editor.
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const [business, setBusiness] = useState<VariantEligibilityContextValue | null>(null);
  useEffect(() => {
    if (!token || !activeTenantId || !siteId) return;
    let active = true;
    request<{ business_archetype?: string; business_industry_id?: string }>(
      `/sites/${siteId}`,
      { headers: { "X-Tenant-ID": String(activeTenantId) } },
      token,
    )
      .then((res) => {
        if (active) {
          setBusiness({ archetype: res.data?.business_archetype, industryId: res.data?.business_industry_id });
        }
      })
      // Tanpa data bisnis, pilihan tetap tampil tanpa badge.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, activeTenantId, siteId]);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            {isMenu ? tr("Tampilan menu", "Menu layout") : tr("Tampilan katalog", "Catalog layout")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {saving
              ? tr("Menyimpan tampilan...", "Saving layout...")
              : tr(
                  "Atur cara pembeli melihat daftar produk Anda. Cek hasilnya lewat Preview.",
                  "Choose how buyers see your product list. Check the result with Preview.",
                )}
          </p>
        </div>
        <LayoutPreview sectionKey={sectionKey} data={data} designToken={shownToken} />
      </div>
      <div
        className={`w-full sm:w-72 shrink-0 [&>div]:mb-0 ${locked ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={saving}
      >
        <VariantEligibilityProvider value={business}>
          <SectionVariantBridge
            sectionKey={sectionKey}
            designToken={shownToken}
            updateSectionVariant={(_section, value) => {
              if (!locked) onChange(value);
            }}
            getEnabledVariants={getEnabledVariants}
            t={t}
            hintText={tr("Pilihan disimpan sebagai draf.", "Your choice is saved as a draft.")}
          />
        </VariantEligibilityProvider>
      </div>
    </div>
  );
}
