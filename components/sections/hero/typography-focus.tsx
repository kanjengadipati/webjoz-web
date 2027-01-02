"use client";

import React from "react";
import { motion } from "motion/react";
import type { HeroVariantProps } from "./types";
import { InlineText, HeroAccessory } from "../../templates/shared";
import { HeroCta, HeroImage } from "./primitives";
import { DEFAULT_PROFILE_CUTOUT_IMAGE } from "./profile-cutout";
import { heroStrings } from "./hero-strings";

/**
 * Typography Focus — Personal & Public Figure Hero.
 * - Left: Eyebrow + large display headline dominating the viewport.
 * - Right: Clean portrait card + short bio/subheadline + primary/secondary CTA.
 */
export default function HeroTypographyFocus({
  hero: h,
  language = "id",
  design_token,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: HeroVariantProps) {
  const s = heroStrings(language);
  const hasSecondary = Boolean(h.cta_secondary_text?.trim() && h.cta_secondary_url?.trim());
  const portraitSrc = h.image_url?.trim() ? h.image_url : DEFAULT_PROFILE_CUTOUT_IMAGE;

  return (
    <section
      id="hero"
      className="relative overflow-hidden py-16 sm:py-20 lg:py-24"
      style={{
        background: h.background_color || "var(--dt-bg)",
        color: "var(--dt-text)",
      }}
    >
      <div className="wj-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
        {/* Left: Eyebrow + Dominant Display Headline */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7 flex flex-col justify-center"
        >
          {(h.eyebrow || isEditorMode) && (
            <div className="mb-4 flex items-center gap-2.5">
              <span
                className="h-px w-6 shrink-0"
                style={{ background: "var(--dt-primary)" }}
                aria-hidden="true"
              />
              <InlineText
                section="hero"
                fieldKey="eyebrow"
                value={h.eyebrow ?? ""}
                placeholder={s.personalBrandEyebrow}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                className="text-[11px] font-bold uppercase tracking-[0.18em]"
                style={{ color: "var(--dt-primary)" }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </div>
          )}

          <div className="w-full">
            <InlineText
              section="hero"
              fieldKey="headline"
              value={h.headline}
              placeholder={s.boldStatementPlaceholder}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="h1"
              multiline
              className="leading-[1.03] tracking-tight"
              style={{
                fontFamily: "var(--dt-heading-font)",
                fontWeight: "var(--dt-heading-weight, 800)" as any,
                fontSize: "clamp(2.25rem, 5.2vw, 4.5rem)",
                color: "var(--dt-text)",
                display: "block",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>
        </motion.div>

        {/* Right: Portrait + Short Bio + CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:col-span-5 flex flex-col gap-5"
        >
          {(h.image_url || isEditorMode) && (
            <div
              className="relative aspect-[4/3] w-full overflow-hidden border"
              style={{
                borderRadius: "var(--dt-radius-lg, 1.25rem)",
                borderColor: "color-mix(in srgb, var(--dt-primary) 16%, transparent)",
                background: "var(--dt-surface)",
              }}
            >
              <HeroImage
                section="hero"
                fieldKey="image_url"
                src={portraitSrc}
                alt={h.headline || s.profilePortraitAlt}
                credit={h.image_url?.trim() ? h.image_credit : null}
                language={language}
                creditPosition={{ position: "absolute", bottom: 8, right: 12, zIndex: 20 }}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                className="w-full h-full object-cover"
                style={{ objectPosition: (h as any).image_position || "center 20%" }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              />
            </div>
          )}

          {(h.subheadline || isEditorMode) && (
            <div className="w-full">
              <InlineText
                section="hero"
                fieldKey="subheadline"
                value={h.subheadline}
                placeholder={s.profileIntroPlaceholder}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="p"
                multiline
                className="text-sm sm:text-base leading-relaxed"
                style={{ color: "var(--dt-text-muted)", display: "block" }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {Boolean(h.cta_text?.trim() || isEditorMode) && (
              <HeroCta
                href={h.cta_url}
                label={h.cta_text}
                fieldKey="cta_text"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all"
                style={{
                  background: "var(--dt-primary)",
                  color: "var(--dt-primary-foreground, #fff)",
                  borderRadius: "var(--dt-radius, 0.75rem)",
                }}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            )}
            {hasSecondary && (
              <HeroCta
                href={h.cta_secondary_url}
                label={h.cta_secondary_text}
                fieldKey="cta_secondary_text"
                icon={null}
                className="inline-flex items-center gap-1.5 rounded-[var(--dt-radius)] border px-4 py-2.5 text-sm font-semibold transition-colors hover:opacity-80"
                style={{
                  borderColor: "color-mix(in srgb, var(--dt-text) 20%, transparent)",
                  color: "var(--dt-text)",
                }}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            )}
          </div>

          <HeroAccessory accessory={h.accessory} />
        </motion.div>
      </div>
    </section>
  );
}
