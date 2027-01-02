"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Pause, Play } from "lucide-react";
import { InlineAddTile } from "../inline-add";
import { useToast } from "@/components/toast-provider";
import { SparkleIcon } from "@/components/sparkle-icon";
import { ItemToolbar } from "../item-toolbar";
import { heroSlideActions } from "./slide-actions";
import type { HeroVariantProps } from "./types";
import { InlineText, InlineImage, HeroAccessory } from "../../templates/shared";
import { HERO_HEADING_SIZE, HeroCta } from "./primitives";
import PhotoCredit from "../PhotoCredit";
import { getHeroSlides, commitHeroSlide, addHeroSlide, removeHeroSlide, writeHeroPatch } from "./images";
import { heroStrings } from "./hero-strings";

/**
 * HeroImageCarousel — Cinematic hero section with multi-image slideshow.
 * Features:
 * - Smooth crossfade transitions with auto-play & pause on hover.
 * - Glassmorphic navigation arrows & clickable slide indicator pills.
 * - Full inline-editing for copy and slide images, with add/remove slide controls in editor mode.
 * - Respects design tokens for fonts, colors, and border radius.
 */
export default function HeroImageCarousel({
  hero: h,
  language,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: HeroVariantProps) {
  // Resolve slides array: prioritize hero.images, then fallback to hero.image_url.
  // In editor mode show hidden slides (dimmed) so they can be edited/restored.
  const slideList = getHeroSlides(h, { includeHidden: Boolean(isEditorMode) });
  const slides: string[] = slideList.map((s) => s.src);

  const slideCount = slides.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check prefers-reduced-motion (WCAG 2.2.2)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  const safeIndex = slideCount > 0 ? Math.min(currentIndex, slideCount - 1) : 0;

  // Auto-play interval (disabled in editor mode, when user pauses, or when prefers-reduced-motion is active)
  useEffect(() => {
    if (isEditorMode || isPaused || prefersReducedMotion || slideCount <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slideCount);
    }, 5500);
    return () => clearInterval(interval);
  }, [isEditorMode, isPaused, prefersReducedMotion, slideCount]);

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % slideCount);
  };

  const handleSelectSlide = (idx: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex(idx);
  };

  const handleUpdateCurrentSlideImage = (newUrl: string) => {
    const slide = slideList[safeIndex];
    if (!slide) return;
    commitHeroSlide(onUpdateField, h, slide.index, newUrl);
  };

  const handleAddSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (slides.length >= 8) return;
    const fallbackImage = slides[0] ?? "";
    const fallbackCredit = slideList[0]?.credit ?? null;
    if (!onUpdateField) return;
    writeHeroPatch(onUpdateField, addHeroSlide(h, fallbackImage, fallbackCredit));
    setCurrentIndex(slides.length);
  };

  const { pushToast } = useToast();
  const handleDeleteCurrentSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (slides.length <= 1) return;
    const slide = slideList[safeIndex];
    if (!slide) return;
    if (!onUpdateField) return;
    const prevSlides = h.images ? [...h.images] : [];
    const prevCredits = h.image_credits ? [...h.image_credits] : [];
    const prevCaptions = h.image_captions ? [...h.image_captions] : [];
    const prevHidden = h.image_hidden ? [...h.image_hidden] : [];
    const prevImageUrl = h.image_url ?? "";
    const prevCredit = h.image_credit ?? null;
    const prevIdx = safeIndex;
    writeHeroPatch(onUpdateField, removeHeroSlide(h, slide.index));
    setCurrentIndex((prev) => (prev >= slides.length - 1 ? slides.length - 2 : prev));
    pushToast(s.slideDeleted, "info", {
      actionLabel: isEN ? "Undo" : "Urungkan",
      durationMs: 5000,
      onAction: () => {
        writeHeroPatch(onUpdateField, {
          images: prevSlides,
          image_credits: prevCredits,
          image_captions: prevCaptions,
          image_hidden: prevHidden,
          image_url: prevImageUrl,
          image_credit: prevCredit,
        });
        setCurrentIndex(prevIdx);
      },
    });
  };

  const isEN = language === "en";
  const s = heroStrings(language);
  const hasSecondary = Boolean(h.cta_secondary_text?.trim() && h.cta_secondary_url?.trim());
  const defaultCta = isEN ? "Get Started" : "Mulai Sekarang";
  const activeImage = slides[safeIndex] || h.image_url || "";

  return (
    <section
      id="hero"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      style={{
        position: "relative",
        // Editor: tombol foto (z-100) tetap di bawah header sticky saat digulir.
        isolation: isEditorMode ? "isolate" : undefined,
        // Sisakan ruang untuk header agar kontrol slide tetap terlihat di layar pertama.
        minHeight: "min(92vh, calc(100svh - 6.5rem))",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        background: "var(--dt-bg, #0B0E17)",
      }}
      className="group/hero py-24 md:py-32"
    >
      {/* ── 1. Slideshow Background Images ─────────────────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          // Editor: tanpa z-index agar tombol foto tidak terkurung di bawah gradasi.
          zIndex: isEditorMode ? undefined : 0,
          overflow: "hidden",
        }}
      >
        <AnimatePresence initial={false} mode="wait">
          {activeImage || isEditorMode ? (
            <motion.div
              key={safeIndex}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="absolute inset-0 w-full h-full"
            >
              <InlineImage
                section="hero"
                fieldKey={`images.${slideList[safeIndex]?.index ?? 0}`}
                src={activeImage}
                alt={`${h.headline || "Hero image"} (Slide ${safeIndex + 1})`}
                onUpdateField={(_, __, val) => handleUpdateCurrentSlideImage(val)}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                isBackground={true}
                className="w-full h-full"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: (h as any).image_position || "center 20%",
                  display: "block",
                  opacity: slideList[safeIndex]?.hidden ? 0.45 : undefined,
                }}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              />
            </motion.div>
          ) : (
            <div
              key="fallback-bg"
              style={{
                width: "100%",
                height: "100%",
                background: `radial-gradient(ellipse at 80% 40%, color-mix(in srgb, var(--dt-primary, #6366f1) 25%, #0B0E17), #0B0E17 80%)`,
              }}
            />
          )}
        </AnimatePresence>
      </div>

      {/* ── 2. Cinematic directional dark gradient overlays ────────────── */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background: `linear-gradient(90deg, rgba(8, 10, 15, 0.94) 0%, rgba(8, 10, 15, 0.82) 42%, rgba(8, 10, 15, 0.45) 75%, rgba(8, 10, 15, 0.2) 100%)`,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background: `linear-gradient(to bottom, rgba(8, 10, 15, 0.6) 0%, transparent 25%, transparent 75%, rgba(8, 10, 15, 0.92) 100%)`,
          pointerEvents: "none",
        }}
      />

      {/* ── 3. Content container (left-aligned) ────────────────────────── */}
      <div className="wj-container" style={{ position: "relative", zIndex: 10 }}>
        <div
          style={{
            position: "relative",
            zIndex: 10,
            maxWidth: "700px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "1.5rem",
            textAlign: "left",
          }}
        >
          {/* Eyebrow / Badge */}
          {(h.eyebrow || h.badge_text || isEditorMode) && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase backdrop-blur-md shadow-lg"
              style={{
                background: "rgba(10, 14, 23, 0.65)",
                color: "color-mix(in srgb, var(--dt-primary, #34D399) 55%, #FFFFFF)",
                border: "1px solid color-mix(in srgb, var(--dt-primary, #34D399) 35%, rgba(255, 255, 255, 0.25))",
                boxShadow: "0 4px 16px rgba(0,0,0,0.35)",
              }}
            >
              <SparkleIcon
                className="size-3.5 shrink-0"
                style={{
                  color: "color-mix(in srgb, var(--dt-primary, #34D399) 75%, #FFFFFF)",
                  filter: "drop-shadow(0 0 4px color-mix(in srgb, var(--dt-primary, #34D399) 60%, transparent))",
                }}
              />
              <InlineText
                section="hero"
                fieldKey={h.eyebrow ? "eyebrow" : "badge_text"}
                value={h.eyebrow || h.badge_text}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </motion.div>
          )}

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            style={{ width: "100%" }}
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
                fontWeight: "var(--dt-heading-weight, 700)" as React.CSSProperties["fontWeight"],
                fontStyle: "var(--dt-heading-style, normal)" as React.CSSProperties["fontStyle"],
                fontSize: HERO_HEADING_SIZE.lg,
                lineHeight: 1.15,
                letterSpacing: "-0.025em",
                color: "#FFFFFF",
                margin: 0,
                textShadow: "0 2px 24px rgba(0, 0, 0, 0.5)",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </motion.div>

          {/* Subheadline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            style={{ width: "100%" }}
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
                fontSize: "clamp(1rem, 1.8vw, 1.25rem)",
                color: "rgba(241, 245, 249, 0.88)",
                lineHeight: 1.7,
                maxWidth: "38rem",
                margin: 0,
                textShadow: "0 1px 12px rgba(0, 0, 0, 0.4)",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </motion.div>

          {/* Opening Hours Badge (optional) */}
          {Boolean(h.opening_hours?.trim()) && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium backdrop-blur-md"
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                color: "#FFFFFF",
                border: "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <Clock className="size-3.5 text-white/70" />
              <InlineText
                section="hero"
                fieldKey="opening_hours"
                value={h.opening_hours}
                placeholder="Atur jam operasional..."
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </motion.div>
          )}

          {/* Action Buttons Row */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <HeroCta
              href={h.cta_url}
              label={h.cta_text || defaultCta}
              fieldKey="cta_text"
              icon={<ArrowRight className="size-4 md:size-5 transition-transform duration-200 group-hover:translate-x-1" />}
              className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm md:text-base font-bold rounded-xl transition-all duration-300 shadow-2xl hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: "#FFFFFF",
                color: "#0F172A",
                borderRadius: "var(--dt-radius, 12px)",
                boxShadow: "0 12px 30px -4px rgba(0, 0, 0, 0.4), 0 4px 8px -2px rgba(0, 0, 0, 0.2)",
                textDecoration: "none",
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
                label={h.cta_secondary_text}
                fieldKey="cta_secondary_text"
                icon={null}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm md:text-base font-medium rounded-xl transition-all duration-300 backdrop-blur-md hover:bg-white/15 active:scale-[0.98]"
                style={{
                  color: "#FFFFFF",
                  border: "1px solid rgba(255, 255, 255, 0.25)",
                  background: "rgba(255, 255, 255, 0.08)",
                  borderRadius: "var(--dt-radius, 12px)",
                  textDecoration: "none",
                }}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            )}
          </motion.div>

          {/* Hero Accessory / Pill strip */}
          <HeroAccessory
            accessory={h.accessory}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
        </div>
      </div>

      {/* ── 4. Carousel Navigation Controls & Indicators ────────────── */}
      <div className="absolute z-20 bottom-8 sm:bottom-12 right-6 sm:right-12 flex flex-col sm:flex-row items-end sm:items-center gap-4">
        {/* Editor controls: Add Slide & Delete Slide */}
        {isEditorMode && (
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-2 py-1.5 rounded-full border border-white/20 text-xs text-white opacity-0 pointer-events-none group-hover/hero:opacity-100 group-hover/hero:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto transition-all">
            <span className="px-1">{s.slideCounter(safeIndex + 1, slideCount)}</span>
            {slideCount < 8 && (
              <InlineAddTile variant="pill" label={s.addSlide} onClick={handleAddSlide} className="!px-2.5 !py-1 !text-[11px] !border-0 !bg-transparent !shadow-none hover:!bg-white/20" />
            )}
            {/* Pembungkus: toolbar mengukur induknya untuk menentukan arah panah. */}
              <span className="inline-flex">
                <ItemToolbar
                  className="!opacity-100 !pointer-events-auto !border-0 !bg-transparent !shadow-none"
                  deleteTitle={s.deleteSlide}
                  actions={heroSlideActions(h, slideList, safeIndex, onUpdateField, setCurrentIndex)}
                  onDelete={slideCount > 1 ? () => handleDeleteCurrentSlide() : undefined}
                />
              </span>
          </div>
        )}

        {/* Slide pagination dots / pills + pause button */}
        {slideCount > 1 && (
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-2 rounded-full border border-white/10 shadow-lg">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? s.resumeAutoplay : s.pauseAutoplay}
              title={isPaused ? s.resumeAutoplay : s.pauseAutoplay}
              className="flex size-6 items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              {isPaused ? <Play className="size-3" /> : <Pause className="size-3" />}
            </button>
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => handleSelectSlide(idx, e)}
                aria-label={s.goToSlide(idx + 1)}
                className="group/dot flex h-6 min-w-6 items-center justify-center cursor-pointer"
              >
                <span
                  className={`block transition-all duration-300 rounded-full ${
                    idx === safeIndex
                      ? "w-7 h-2 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                      : "w-2 h-2 bg-white/40 group-hover/dot:bg-white/70"
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {/* Navigation arrows (prev/next) */}
        {slideCount > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={s.prevSlide}
              title={s.prevSlide}
              className="p-2.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md border border-white/15 transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={s.nextSlide}
              title={s.nextSlide}
              className="p-2.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md border border-white/15 transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </div>

      {/* Photo credit for active image */}
      {slideList[safeIndex]?.caption ? (
        <p className="absolute bottom-12 left-4 z-20 max-w-[60%] text-sm font-medium text-white drop-shadow">
          {slideList[safeIndex].caption}
        </p>
      ) : null}
      {/* Latar hero selalu gelap, jadi warna teks kredit dipaksa putih. */}
      <div className="absolute bottom-3 left-4 z-20" style={{ "--dt-text": "#FFFFFF" } as React.CSSProperties}>
        <PhotoCredit credit={slideList[safeIndex]?.credit} src={slideList[safeIndex]?.src} />
      </div>

    </section>
  );
}
