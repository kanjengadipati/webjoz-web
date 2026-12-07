"use client";

import React from "react";
import { Info } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { listSamples, SAMPLE_LABEL_KEYS } from "@/lib/sample-content";
import { filterEmptySections } from "@/components/templates/helpers";

/**
 * Satu penanda ringkas di toolbar preview wizard: ada konten contoh (karangan
 * AI) yang tampil di preview dan tidak ikut terbit sampai pemilik mengubahnya.
 * Hanya menghitung section yang benar-benar tampil di kanvas wizard
 * (filterEmptySections dengan chrome=false, sama seperti dynamic.tsx).
 * Hapus/konfirmasi tetap di dashboard (SamplePanel).
 */
export function WizardSampleChip({ content }: { content: Record<string, any> | null | undefined }) {
  const { t } = useI18n();

  const labels = React.useMemo(() => {
    if (!content) return [] as string[];
    const visible = new Set(filterEmptySections(Object.keys(content), content, false));
    const seen = new Set<string>();
    for (const e of listSamples(content)) {
      if (e.section === "payments") continue; // bukan bagian kanvas
      if (!visible.has(e.section)) continue;
      if (content[e.section]?._is_example === true) continue; // skills, works, dan sejenisnya
      seen.add(e.key);
    }
    return [...seen].map((k) => (SAMPLE_LABEL_KEYS[k] ? t(SAMPLE_LABEL_KEYS[k]) : k));
  }, [content, t]);

  if (labels.length === 0) return null;

  const title = `${t("dashboard.wizard.sampleChipHint", "Contoh dari AI, tidak ikut terbit sampai kamu ubah")}: ${labels.join(", ")}`;

  return (
    <span
      title={title}
      className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-amber-200 border border-amber-300/20 bg-amber-300/10"
    >
      <Info size={11} />
      <span className="hidden sm:inline">
        {t("dashboard.wizard.sampleChip", "{count} bagian berisi contoh", { count: String(labels.length) })}
      </span>
    </span>
  );
}
