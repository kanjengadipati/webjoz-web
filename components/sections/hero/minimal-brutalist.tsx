"use client";

import React from "react";
import { motion } from "motion/react";
import type { HeroVariantProps } from "./types";
import { InlineText, HeroAccessory } from "../../templates/shared";
import { HeroCta, HeroImage, HERO_HEADING_SIZE } from "./primitives";
import { DEFAULT_PROFILE_CUTOUT_IMAGE } from "./profile-cutout";
import { heroStrings } from "./hero-strings";

/**
 * Minimal Brutalist — Personal & Creative Hero.
 * - Left: Eyebrow + horizontal divider + bold headline + bio + primary CTA.
 * - Right: Framed monochrome-friendly portrait with sharp border, hard offset shadow, diagonal hatch accent, and editorial index (01 / 06).
 */
export default function HeroMinimalBrutalist({
  hero: h,
  language = "id",
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: HeroVariantProps) {
  const s = heroStrings(language);
  const portraitSrc = h.image_url?.trim() ? h.image_url : DEFAULT_PROFILE_CUTOUT_IMAGE;

  return (
    <section
      id="hero"
      className="relative overflow-hidden py-14 sm:py-18 lg:py-20"
      style={{
        background: h.background_color || "var(--dt-bg)",
        color: "var(--dt-text)",
      }}
    >
      <div className="wj-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Eyebrow + Rule + Headline + Bio + CTA */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-6 flex flex-col justify-center"
        >
          {(h.eyebrow || isEditorMode) && (
            <div className="mb-4 flex items-center gap-3">
              <span
                className="h-0.5 w-6 shrink-0"
                style={{ background: "var(--dt-text)" }}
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
                style={{ color: "var(--dt-text)" }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
              <span
                className="h-px flex-1 max-w-[140px]"
                style={{ background: "color-mix(in srgb, var(--dt-text) 25%, transparent)" }}
                aria-hidden="true"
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
              className="leading-[1.06] tracking-tight"
              style={{
                fontFamily: "var(--dt-heading-font)",
                fontWeight: "var(--dt-heading-weight, 800)" as any,
                fontSize: HERO_HEADING_SIZE.lg,
                color: "var(--dt-text)",
                display: "block",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>

          {(h.subheadline || isEditorMode) && (
            <div className="mt-4 w-full max-w-lg">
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

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {Boolean(h.cta_text?.trim() || isEditorMode) && (
              <HeroCta
                href={h.cta_url}
                label={h.cta_text}
                fieldKey="cta_text"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold transition-transform active:translate-y-0.5"
                style={{
                  background: "var(--dt-text)",
                  color: "var(--dt-bg)",
                  borderRadius: "var(--dt-radius, 0.5rem)",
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

        {/* Right: Framed Portrait + Diagonal Hatch + Index */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="lg:col-span-6 flex items-start justify-center lg:justify-end gap-4"
        >
          <div
            className="relative w-full max-w-[360px] aspect-[3/4] overflow-hidden border-2"
            style={{
              borderColor: "var(--dt-text)",
              background: "var(--dt-surface)",
              boxShadow: "-8px 8px 0 0 var(--dt-text)",
            }}
          >
            <HeroImage
              section="hero"
              fieldKey="image_url"
              src={portraitSrc}
              alt={h.headline || s.profilePortraitAlt}
              credit={h.image_url?.trim() ? h.image_credit : null}
              language={language}
              creditPosition={{ position: "absolute", bottom: 8, right: 8, zIndex: 20 }}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              className="w-full h-full object-cover grayscale contrast-110"
              style={{ objectPosition: (h as any).image_position || "center 20%" }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            />
          </div>

          {/* Side editorial index + diagonal hatch accent */}
          <div className="hidden sm:flex flex-col justify-between self-stretch py-1 shrink-0 select-none">
            <div
              className="flex flex-col items-end leading-none"
              style={{ fontFamily: "var(--dt-heading-font)", color: "var(--dt-text)" }}
            >
              <span className="text-xl font-black tracking-tight">01</span>
              <span className="text-[11px] font-semibold opacity-50 mt-0.5">/ 06</span>
            </div>
            <div
              aria-hidden="true"
              className="w-7 h-20"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(-45deg, var(--dt-text) 0 2px, transparent 2px 7px)",
                opacity: 0.75,
              }}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
