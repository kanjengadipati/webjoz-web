"use client";

/**
 * SectionVariantBridge
 *
 * Adapter yang menghubungkan data section variant dari SECTION_VARIANT_OPTIONS
 * ke komponen VariantPicker dari webjoz-ui.
 *
 * Komponen ini menggantikan SectionVariantVisualPicker.
 */

import React, { useMemo } from "react";
import { CustomSelect, type CustomSelectOption } from "webjoz-ui";
import { SECTION_VARIANT_OPTIONS, getVariantGroupLabel, getVariantLabel } from "@/components/sections/variant-registry";
import { getHeroStyle } from "@/components/sections/hero/meta";
import { VariantOptionPreview } from "./VariantOptionPreview";
import { useVariantEligibility } from "@/hooks/use-variant-eligibility";
import { orderByEligibility, viewFor } from "@/lib/variant-eligibility";
import { useI18n } from "@/lib/i18n/context";

interface SectionVariantBridgeProps {
  sectionKey: string;
  designToken: any;
  updateSectionVariant: (section: string, value: string) => void;
  getEnabledVariants: (section: string, variants: string[]) => string[];
  t: (key: string, fallback?: string) => string;
  /** Di luar Editor tidak ada kanvas, jadi petunjuk bawaannya perlu diganti. */
  hintText?: string;
}

export function SectionVariantBridge({
  sectionKey,
  designToken,
  updateSectionVariant,
  getEnabledVariants,
  t,
  hintText,
}: SectionVariantBridgeProps) {
  const { locale } = useI18n();

  const allVars = SECTION_VARIANT_OPTIONS[sectionKey] || [];

  const enabledOpts = useMemo(() => {
    if (!SECTION_VARIANT_OPTIONS[sectionKey]) return [];
    const enabledValues = getEnabledVariants(sectionKey, allVars.map((o) => o.value));
    return allVars.filter((opt) => enabledValues.includes(opt.value));
  }, [allVars, getEnabledVariants, sectionKey]);

  // Derive current variant value
  const currentVal =
    (sectionKey === "hero"
      ? (getHeroStyle(designToken) || enabledOpts[0]?.value)
      : designToken?.layout?.section_variants?.[sectionKey]) || enabledOpts[0]?.value;

  // Rekomendasi per bisnis; tanpa VariantEligibilityProvider daftarnya apa adanya.
  const { rows, heroImageCount } = useVariantEligibility(sectionKey);
  const imageCount = sectionKey === "hero" ? heroImageCount : undefined;

  // Hide if no variants or only one option
  if (!SECTION_VARIANT_OPTIONS[sectionKey] || enabledOpts.length <= 1) {
    return null;
  }

  // Map to VariantOption[] for VariantPicker
  const options: CustomSelectOption[] = orderByEligibility(enabledOpts, rows, imageCount, currentVal).map((opt) => {
    const groupLabel = opt.group ? getVariantGroupLabel(opt.group, locale) : undefined;
    // Same label rules as the old picker (strips the "Hero:" prefix, falls back to opt.label).
    const label = getVariantLabel(sectionKey, opt.value, t);
    const description = opt.descriptionKey
      ? t(`dashboard.sitesEditor.${opt.descriptionKey}`, opt.description)
      : opt.description;

    return {
      value: opt.value,
      label,
      group: groupLabel,
      description,
      preview: (
        <VariantOptionPreview
          section={sectionKey}
          variant={opt.value}
          view={viewFor(rows, opt.value, imageCount, currentVal)}
          locale={locale}
        />
      ),
    };
  });

  return (
    // data-edu: target of the editor onboarding tour (editor-onboarding-modal.tsx).
    <div data-edu="variant-picker" className="mb-2.5">
      <CustomSelect
        variant="visual"
        value={currentVal}
        onChange={(val) => updateSectionVariant(sectionKey, val)}
        options={options}
        allLabel={t("dashboard.sitesEditor.allVariants", "Semua")}
        hintText={hintText ?? t("dashboard.sitesEditor.variantPickerHint", "Klik varian untuk pratinjau langsung di kanvas.")}
        doneLabel={t("dashboard.sitesEditor.variantPickerDone", "Selesai")}
      />
    </div>
  );
}

export default SectionVariantBridge;
