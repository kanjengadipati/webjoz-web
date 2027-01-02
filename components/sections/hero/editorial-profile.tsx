"use client";

import React from "react";
import { motion } from "motion/react";
import type { HeroVariantProps } from "./types";
import { InlineText, HeroAccessory } from "../../templates/shared";
import { HeroCta, HeroImage, HERO_HEADING_SIZE } from "./primitives";
import { DEFAULT_PROFILE_CUTOUT_IMAGE } from "./profile-cutout";
import { heroStrings } from "./hero-strings";

/**
 * Editorial Profile — Personal & Public Figure Hero.
 * - Left: Eyebrow with accent rule + headline + bio + primary CTA + badge pill.
 * - Right: Portrait cutout/photo over a soft organic backdrop shape with editorial index (01 / 06).
 */
export default function HeroEditorialProfile({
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
      <div className="wj-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Eyebrow + Headline + Bio + CTA + Badge */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 flex flex-col justify-center"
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
              className="leading-[1.08] tracking-tight"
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

            {(h.badge_text || isEditorMode) && (
              <span
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border"
                style={{
                  background: "color-mix(in srgb, var(--dt-primary) 10%, transparent)",
                  color: "var(--dt-primary)",
                  borderColor: "color-mix(in srgb, var(--dt-primary) 22%, transparent)",
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                <InlineText
                  section="hero"
                  fieldKey="badge_text"
                  value={h.badge_text ?? ""}
                  placeholder={s.shortLabel}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={isSelected}
                  as="span"
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              </span>
            )}
          </div>

          <HeroAccessory accessory={h.accessory} />
        </motion.div>

        {/* Right: Portrait over soft editorial backdrop + index */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:col-span-6 relative flex items-end justify-center min-h-[340px] sm:min-h-[420px]"
        >
          {/* Soft organic backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-x-6 bottom-0 top-6 rounded-[3rem] -z-0"
            style={{
              background: "color-mix(in srgb, var(--dt-primary) 8%, var(--dt-surface))",
            }}
          />

          {/* Editorial index */}
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col items-end absolute top-4 right-4 z-10 select-none leading-none"
            style={{ fontFamily: "var(--dt-heading-font)", color: "var(--dt-text)" }}
          >
            <span className="text-2xl font-black tracking-tight">01</span>
            <span className="text-[11px] font-semibold opacity-50 mt-0.5">/ 06</span>
          </div>

          <div
            className="relative z-10 w-full max-w-[440px] flex items-end justify-center"
            style={{
              maskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
            }}
          >
            <HeroImage
              section="hero"
              fieldKey="image_url"
              src={portraitSrc}
              alt={h.headline || s.profilePortraitAlt}
              credit={h.image_url?.trim() ? h.image_credit : null}
              language={language}
              creditPosition={{ position: "absolute", bottom: 12, right: 12, zIndex: 20 }}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              className="w-auto max-w-full max-h-[58vh] object-contain object-bottom drop-shadow-xl"
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
