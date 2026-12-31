"use client";

import { VariantWireframe } from "./SectionVariantWireframe";
import { eligibilityBadges, type EligibilityView } from "@/lib/variant-eligibility";
import type { Locale } from "@/lib/i18n/translations";

/** Gambar kartu varian beserta badge rekomendasinya (Cocok / Kurang cocok / butuh foto). */
export function VariantOptionPreview({
  section,
  variant,
  view,
  locale,
}: {
  section: string;
  variant: string;
  view: EligibilityView;
  locale?: Locale;
}) {
  const badges = eligibilityBadges(view, locale);
  if (badges.length === 0) return <VariantWireframe section={section} variant={variant} />;
  return (
    <div className="relative">
      <VariantWireframe section={section} variant={variant} />
      <div className="absolute top-1 left-1 flex flex-col items-start gap-0.5">
        {badges.map((b, i) => (
          <span
            key={b}
            className={`rounded-full bg-slate-950/85 border border-white/15 px-1.5 py-px text-[8px] font-semibold leading-tight ${view.status === "fit" && i === 0 ? "text-emerald-300" : "text-amber-300"}`}
          >
            {b}
          </span>
        ))}
      </div>
    </div>
  );
}
