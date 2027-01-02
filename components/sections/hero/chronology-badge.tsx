"use client";
import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { HeroVariantProps } from "./types";
import PhotoCredit from "../PhotoCredit";
import { InlineText, InlineImage, HeroAccessory } from "../../templates/shared";
import { HeroCta } from "./primitives";
import { heroStrings } from "./hero-strings";

/**
 * Chronology Badge — personal-brand businesses with track record (coach,
 * mentor, consultant, author, expert). Giant years-of-experience numeral on
 * the left, role/headline/CTA on the right, remaining stats as milestone rows.
 * Uses badge_text "value|label" stats; the first stat becomes the big number.
 * Business filter: personal/consultant/creator businesses.
 */
export default function HeroChronologyBadge({
  hero: h,
  design_token,
  language,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: HeroVariantProps) {
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const s = heroStrings(language);
  // Pil status hanya tampil bila konten memberinya teks. Dulu teksnya string tetap
  // ("Penerimaan Mahasiswa Baru") sehingga tayang di semua situs; badge_text berisi
  // "angka|label" adalah statistik, bukan pil.
  const pillText = h.badge_text?.trim() && !h.badge_text.includes("|") ? h.badge_text.trim() : "";
  const hasSecondary = Boolean(h.cta_secondary_text?.trim() && h.cta_secondary_url?.trim());
  const isEN = language === "en";
  const yearsFallback = isEN ? "Years" : "Tahun";

  const rawStats = h.badge_text?.includes("|")
    ? h.badge_text.split(",").map((s) => {
        const [val, label] = s.split("|");
        return { value: val?.trim() ?? "", label: label?.trim() ?? "" };
      })
    : null;

  const statSource = h.stats && h.stats.length > 0 ? h.stats : rawStats;
  const stats = statSource
    ? statSource.map((s, i) => ({
        value: s?.value?.trim() && s.value !== "—" ? s.value : rawStats?.[i]?.value ?? "—",
        label: s?.label?.trim() ? s.label : rawStats?.[i]?.label ?? "",
      }))
    : [];

  const showStats = rawStats !== null || (Array.isArray(h.stats) && h.stats.length > 0);
  const bigYear = stats[0];
  const milestones = stats.slice(1);
  const hasChronologyCol = showStats || isEditorMode;

  return (
    <section
      id="hero"
      style={{
        position: "relative",
        minHeight: "100vh",
        background: h.background_color || "var(--dt-bg)",
        overflow: "hidden",
      }}
      className={`flex flex-col ${hasChronologyCol ? "lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]" : ""}`}
    >
      {/* Left: giant chronology badge */}
      {hasChronologyCol && (
      <motion.div
        className="wj-edge-start order-2 lg:order-none"
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7 }}
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "clamp(3rem, 6vw, 5.5rem) clamp(1.5rem, 4.5vw, 4rem)",
          minHeight: "55vh",
        }}
      >
        {/* Portrait vignette */}
        {(h.image_url || isEditorMode) && (
          <>
          <div
            style={{
              position: "absolute",
              top: "2rem",
              right: "2rem",
              width: "clamp(4rem, 8vw, 6.5rem)",
              height: "clamp(4rem, 8vw, 6.5rem)",
              borderRadius: "50%",
              overflow: "hidden",
              border: "3px solid var(--dt-primary)",
              zIndex: 2,
            }}
          >
            <InlineImage
              section="hero"
              fieldKey="image_url"
              src={h.image_url}
              alt={h.headline}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              className="w-full h-full"
              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: (h as any).image_position || "center 20%", display: "block" }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            />
          </div>
          <div
            style={{
              position: "absolute",
              top: "calc(2rem + clamp(4rem, 8vw, 6.5rem) + 0.35rem)",
              right: "2rem",
              zIndex: 2,
              width: "clamp(4rem, 8vw, 6.5rem)",
            }}
          >
            <PhotoCredit
              credit={h.image_credit}
              src={h.image_url}
              language={language}
              section="hero"
              fieldKey="image_credit.name"
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            />
          </div>
          </>
        )}
        {showStats && bigYear ? (
          <div style={{ position: "relative", zIndex: 1 }}>
            <p
              style={{
                margin: 0,
                fontSize: "clamp(6rem, 14vw, 11rem)",
                lineHeight: 0.9,
                fontWeight: 900,
                fontFamily: "var(--dt-heading-font)",
                color: "var(--dt-primary)",
                letterSpacing: "-0.03em",
              }}
            >
              <InlineText
                section="hero"
                fieldKey="stats.0.value"
                value={bigYear.value}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </p>
            <p
              style={{
                margin: 0,
                marginTop: "0.75rem",
                fontSize: "0.65rem",
                fontWeight: 700,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "var(--dt-text-muted)",
              }}
            >
              <InlineText
                section="hero"
                fieldKey="stats.0.label"
                value={bigYear.label || yearsFallback}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </p>
          </div>
        ) : (
          isEditorMode ? (
            <div
              style={{
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: "0.5rem",
                padding: "1rem 1.5rem",
                borderRadius: "0.75rem",
                border: `1.5px dashed color-mix(in srgb, var(--dt-primary) 35%, transparent)`,
                background: `color-mix(in srgb, var(--dt-primary) 5%, var(--dt-bg))`,
              }}
            >
              {/* Skeleton big number */}
              <div style={{ width: "5rem", height: "3.5rem", borderRadius: "0.4rem", background: `color-mix(in srgb, var(--dt-primary) 18%, transparent)` }} />
              {/* Skeleton rows */}
              {[60, 48, 54].map((w, i) => (
                <div key={i} style={{ width: `${w * 0.8}px`, height: "0.5rem", borderRadius: "0.25rem", background: `color-mix(in srgb, var(--dt-primary) 12%, transparent)` }} />
              ))}
              <p style={{ fontSize: "0.6rem", color: "var(--dt-text-muted)", marginTop: "0.25rem", lineHeight: 1.4 }}>
                {language === "en" ? "Click Regen to fill stats" : "Klik Regen untuk isi stats"}
              </p>
            </div>
          ) : null
        )}
        {/* Milestone rows (remaining stats) */}
        {milestones.length > 0 && (
          <div style={{ position: "relative", zIndex: 1, marginTop: "2rem", maxWidth: "22rem", width: "100%" }}>
            <p
              style={{
                margin: 0,
                marginBottom: "0.5rem",
                fontSize: "0.55rem",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "var(--dt-text-muted)",
              }}
            >
              {s.trackRecord}
            </p>
            {milestones.map((s, i) => (
              <div
                key={i}
                onMouseEnter={() => setActiveRow(i)}
                onMouseLeave={() => setActiveRow(null)}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "1rem",
                  padding: "0.6rem 0",
                  borderBottom: "1px solid color-mix(in srgb, var(--dt-text) 12%, transparent)",
                  cursor: "default",
                }}
              >
                <span
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 800,
                    color: activeRow === i ? "var(--dt-primary)" : "var(--dt-text)",
                    transition: "color 0.2s",
                    fontFamily: "var(--dt-heading-font)",
                    minWidth: "3.5rem",
                  }}
                >
                  <InlineText
                    section="hero"
                    fieldKey={`stats.${i + 1}.value`}
                    value={s.value}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    as="span"
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                  />
                </span>
                <span
                  style={{
                    fontSize: "0.7rem",
                    color: "var(--dt-text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    fontWeight: 600,
                  }}
                >
                  <InlineText
                    section="hero"
                    fieldKey={`stats.${i + 1}.label`}
                    value={s.label}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    as="span"
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                  />
                </span>
              </div>
            ))}
          </div>
        )}
        <div
          style={{
            position: "absolute",
            bottom: "1.5rem",
            right: "1.5rem",
            fontSize: "0.6rem",
            fontWeight: 700,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "var(--dt-primary-foreground)",
            background: "var(--dt-primary)",
            padding: "0.25rem 0.6rem",
          }}
        >
          {new Date().getFullYear()}
        </div>
      </motion.div>
      )}

      {/* Right: text content */}
      <div className={`wj-hero-pad wj-edge-end ${hasChronologyCol ? "" : "wj-edge-start"}`}
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "clamp(3rem, 6vw, 5.5rem) clamp(1.5rem, 4.5vw, 4rem)",
          gap: "1.75rem",
        }}
      >
        {(h.eyebrow || isEditorMode) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
          >
            <span style={{ display: "block", width: "2rem", height: "1px", background: "var(--dt-primary)" }} />
            <span
              style={{
                fontSize: "0.6rem",
                fontWeight: 700,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--dt-primary)",
              }}
            >
              <InlineText
                section="hero"
                fieldKey="eyebrow"
                value={h.eyebrow ?? ""}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </span>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <InlineText
            section="hero"
            fieldKey="headline"
            value={h.headline}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="h1"
            style={{
              fontFamily: "var(--dt-heading-font)",
              fontWeight: "var(--dt-heading-weight)" as any,
              fontStyle: "var(--dt-heading-style)" as any,
              fontSize: "clamp(2.25rem, 5vw, 4.25rem)",
              lineHeight: 1.08,
              color: "var(--dt-text)",
              margin: 0,
            }}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          style={{ display: "flex", flexDirection: "column", gap: "1.25rem", alignItems: "flex-start" }}
        >
          <InlineText
            section="hero"
            fieldKey="subheadline"
            value={h.subheadline}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="p"
            style={{
              fontSize: "1rem",
              color: "var(--dt-text-muted)",
              lineHeight: 1.7,
              maxWidth: "28rem",
              margin: 0,
            }}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
          <HeroAccessory
            accessory={h.accessory}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              width: "fit-content",
              background: "color-mix(in srgb, var(--dt-primary) 12%, var(--dt-bg))",
              border: "1px solid color-mix(in srgb, var(--dt-primary) 35%, transparent)",
              color: "var(--dt-text)",
              padding: "0.4rem 0.9rem",
              borderRadius: "9999px",
              fontSize: "0.7rem",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            <motion.span
              animate={reduce ? undefined : { opacity: [1, 0.35, 1] }}
              transition={{ duration: 2.4, repeat: reduce ? 0 : Infinity }}
              style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--dt-primary)", display: "inline-block", flexShrink: 0 }}
            />
            {pillText}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}
        >
          <HeroCta
            href={h.cta_url}
            label={h.cta_text}
            fieldKey="cta_text"
            iconSize={15}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.875rem 2rem",
              background: "var(--dt-primary)",
              color: "var(--dt-primary-foreground)",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "0.85rem",
              letterSpacing: "0.05em",
              borderRadius: "var(--dt-radius)",
            }}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
          {hasSecondary && (
            <HeroCta
              href={h.cta_secondary_url}
              label={h.cta_secondary_text ?? ""}
              fieldKey="cta_secondary_text"
              icon={<ArrowUpRight style={{ width: 14, height: 14 }} />}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                color: "var(--dt-text)",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          )}
        </motion.div>
      </div>
    </section>
  );
}
