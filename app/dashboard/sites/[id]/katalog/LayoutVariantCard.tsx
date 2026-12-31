"use client";

import { useI18n } from "@/lib/i18n/context";
import { getEnabledVariants } from "@/lib/design-assets-config";
import { SectionVariantBridge } from "../components/SectionVariantBridge";

/** Pilihan tampilan katalog/menu untuk seller, tanpa perlu membuka Editor. */
export function LayoutVariantCard({
  sectionKey,
  designToken,
  onChange,
  saving,
  disabled,
}: {
  sectionKey: "catalog" | "menu";
  designToken: Record<string, any> | null;
  onChange: (variant: string) => void;
  saving: boolean;
  disabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const isMenu = sectionKey === "menu";
  const locked = saving || disabled;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
      <div
        className={`w-full sm:w-72 shrink-0 [&>div]:mb-0 ${locked ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={saving}
      >
        <SectionVariantBridge
          sectionKey={sectionKey}
          // Tanpa pilihan tersimpan, situs menampilkan "grid".
          designToken={{
            ...designToken,
            layout: {
              ...designToken?.layout,
              section_variants: { [sectionKey]: "grid", ...designToken?.layout?.section_variants },
            },
          }}
          updateSectionVariant={(_section, value) => {
            if (!locked) onChange(value);
          }}
          getEnabledVariants={getEnabledVariants}
          t={t}
          hintText={tr("Pilihan disimpan sebagai draf.", "Your choice is saved as a draft.")}
        />
      </div>
    </div>
  );
}
