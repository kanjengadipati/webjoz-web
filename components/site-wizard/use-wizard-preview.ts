"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { previewSetByPath } from "@/lib/preview-set-by-path";
import { carryAutoSample, itemizeExampleWorks } from "@/lib/sample-content";
import { emptyEditHistory, pushEdit, popEdit, type EditHistory } from "@/lib/edit-history";
import { DEFAULT_LOADING_PLAN, type LoadingChecklistPlan, TEMPLATE_NAMES } from "./constants";
import { getTemplatePool } from "./helpers";
import type { PreviewData, PreviewState } from "./types";
import type { StreamSection, LayoutAlternative } from "@/hooks/use-generate-stream";
import { TEMPLATE_DEFAULT_DESIGN_TOKENS } from "@/lib/template-defaults";

export interface LayoutOptionItem {
  index: number;
  heroStyle: string;
  templateId: string;
  isBase: boolean;
  changedSectionsCount: number;
  paletteOverride?: {
    primary?: string;
    accent?: string;
    background?: string;
    surface?: string;
    text?: string;
  };
  themeModeOverride?: string;
}

export function useWizardPreview() {
  const [previewState, setPreviewState] = useState<PreviewState>("wireframe");
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [streamedSections, setStreamedSections] = useState<Record<string, any>>({});
  const [sectionSources, setSectionSources] = useState<Record<string, string>>({});
  const [streamedDesignToken, setStreamedDesignToken] = useState<Record<string, any> | null>(null);
  const [streamedTemplateId, setStreamedTemplateId] = useState<string>("");
  const [arrivedSections, setArrivedSections] = useState<StreamSection[]>([]);
  const [templatePool, setTemplatePool] = useState<string[]>([]);
  const [templatePoolIndex, setTemplatePoolIndex] = useState(0);
  // Alternatif layout dari server (opsi 2..N, TEMPLATE_DYNAMIC, konten dipakai ulang).
  // Opsi 1 (indeks 0) adalah layout hasil generate, disimpan di layoutBaseRef.
  const [layoutAlternatives, setLayoutAlternativesState] = useState<LayoutAlternative[]>([]);
  const [layoutIndex, setLayoutIndex] = useState(0);
  // Snapshot token asli (palet/mode/hero) sebelum alur pool template menimpanya dengan default template.
  const poolBaseRef = useRef<{ palette?: any; theme_mode?: any; hero_style?: any; hero?: any } | null>(null);
  const layoutBaseRef = useRef<{ hero_style?: string; section_variants: Record<string, any> } | null>(null);
  // Snapshot foto hero awal (image_url + image_credit) agar saat berpindah ke profile-cutout
  // lalu kembali ke varian lain, foto stok awal tetap dapat dipulihkan.
  const baseHeroImageRef = useRef<{ image_url?: string; image_credit?: any } | null>(null);
  const [regenCount, setRegenCount] = useState(0);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [previewHistory, setPreviewHistory] = useState<PreviewData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  // Riwayat undo khusus edit inline (di luar riwayat generate).
  const editHistoryRef = useRef<EditHistory<PreviewData>>(emptyEditHistory());
  const [canUndoEdit, setCanUndoEdit] = useState(false);
  // Snapshot data terakhir untuk mencatat "sebelum diedit" tanpa mengotori updater.
  const previewDataRef = useRef<PreviewData | null>(null);
  useEffect(() => {
    previewDataRef.current = previewData;
  }, [previewData]);
  const [loadingStep, setLoadingStep] = useState(0);
  const [isSwitchingTemplate, setIsSwitchingTemplate] = useState(false);
  const [resultClear, setResultClear] = useState(false);
  const [stepElapsed, setStepElapsed] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [smoothProgress, setSmoothProgress] = useState(0);

  const streamedSectionsRef = useRef<Record<string, any>>({});
  const streamedTokenRef = useRef<Record<string, any> | null>(null);
  const historyIndexRef = useRef(historyIndex);
  const loadingStepRef = useRef(0);
  const streamDoneRef = useRef(false);
  const [streamDone, setStreamDone] = useState(false);
  const desiredStepRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const prevStepRef = useRef(0);
  const pendingResultRef = useRef(false);
  const stepStartTimesRef = useRef<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const loadingPlanRef = useRef<LoadingChecklistPlan>(DEFAULT_LOADING_PLAN);
  const setLoadingPlan = useCallback((plan: LoadingChecklistPlan) => {
    loadingPlanRef.current = plan;
  }, []);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);

  // Matikan indikator "sedang ganti layout" setelah transisi; klik beruntun me-reset timer
  // sehingga indikator tidak padam lebih awal.
  const finishSwitchSoon = useCallback(() => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    switchTimerRef.current = setTimeout(() => {
      switchTimerRef.current = null;
      setIsSwitchingTemplate(false);
    }, 450);
  }, [setIsSwitchingTemplate]);
  useEffect(() => () => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
  }, []);

  useEffect(() => { historyIndexRef.current = historyIndex; }, [historyIndex]);
  useEffect(() => { loadingStepRef.current = loadingStep; }, [loadingStep]);

  const currentName = TEMPLATE_NAMES[previewData?.template_id ?? ""] || "Desain ini";

  // Scroll helpers
  const scrollPreviewPct = useCallback((pct: number) => {
    const iframe = previewIframeRef.current;
    if (iframe) {
      const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
      if (doc?.body) {
        const sh = Math.max(doc.documentElement?.scrollHeight ?? 0, doc.body.scrollHeight ?? 0);
        const ch = doc.documentElement?.clientHeight ?? doc.body.clientHeight ?? 0;
        if (sh > ch) {
          const target = Math.max(0, (sh - ch) * Math.min(pct / 100, 1));
          doc.documentElement?.scrollTo({ top: target, left: 0, behavior: "smooth" });
          doc.body?.scrollTo({ top: target, left: 0, behavior: "smooth" });
        }
      }
    }
    const el = previewScrollRef.current;
    if (el && el.scrollHeight > el.clientHeight) {
      const target = Math.max(0, (el.scrollHeight - el.clientHeight) * Math.min(pct / 100, 1));
      el.scrollTo({ top: target, left: 0, behavior: "smooth" });
    }
  }, []);

  const scrollPreviewToTop = useCallback(() => {
    requestAnimationFrame(() => {
      const iframe = previewIframeRef.current;
      if (iframe) {
        const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
        if (doc?.body) {
          doc.documentElement?.scrollTo({ top: 0, left: 0, behavior: "smooth" });
          doc.body?.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        }
      }
      const el = previewScrollRef.current;
      if (el) el.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    });
  }, []);

  // Auto-scroll preview in sync with loading step
  useEffect(() => {
    if (previewState === "loading" && loadingStep > prevStepRef.current) {
      prevStepRef.current = loadingStep;
      const percents = loadingPlanRef.current.stepPercents;
      const pct = loadingStep === 4 ? 95 : (percents[loadingStep] ?? 15);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollPreviewPct(pct);
        });
      });
    }
  }, [loadingStep, previewState, scrollPreviewPct]);

  // Scroll to top on device/template change
  useEffect(() => {
    scrollPreviewToTop();
  }, [previewData?.template_id, streamedTemplateId, regenCount, historyIndex, scrollPreviewToTop]);

  // Transition to result when streamDone is true.
  // When AI finishes in single-mode, smoothly push to 100% and transition directly to result.
  useEffect(() => {
    if (previewState !== "loading") return;

    if (streamDone && !pendingResultRef.current) {
      pendingResultRef.current = true;
      setSmoothProgress(100);
      setLoadingStep(Math.max(0, loadingPlanRef.current.steps.length - 1));
      const timer = setTimeout(() => {
        setPreviewState("result");
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [previewState, streamDone]);

  // Fallback safety watchdog: jika konten preview sudah tersedia dan loading sudah berjalan > 35 detik
  useEffect(() => {
    if (previewState !== "loading") return;

    const hasContent = Object.keys(streamedSections).length > 0 || (previewData && Object.keys(previewData.content || {}).length > 0);
    if (!hasContent) return;

    const safetyTimer = setTimeout(() => {
      if (!pendingResultRef.current) {
        console.warn("[wizard] preview stuck watchdog triggered — auto-advancing to result");
        pendingResultRef.current = true;
        streamDoneRef.current = true;
        setStreamDone(true);
        setSmoothProgress(100);
        setLoadingStep(Math.max(0, loadingPlanRef.current.steps.length - 1));
        setTimeout(() => setPreviewState("result"), 300);
      }
    }, 25000);

    return () => clearTimeout(safetyTimer);
  }, [previewState, streamedSections, previewData]);

  // Smoothly interpolate progress bar and percentage value
  // In single-mode, while AI is running, progress naturally advances up to 92% based on elapsed time.
  useEffect(() => {
    if (previewState !== "loading") {
      setSmoothProgress(0);
      return;
    }

    const interval = setInterval(() => {
      setSmoothProgress((prev) => {
        const isDone = streamDoneRef.current;
        if (isDone) return 100;

        const target = loadingPlanRef.current.stepPercents[loadingStepRef.current] ?? 15;
        if (prev >= target) {
          if (prev < 94) {
            // Pelan-pelan merayap naik saat menunggu AI menyelesaikan copywriting
            return Math.min(94, prev + 0.08);
          }
          return prev;
        }
        const diff = target - prev;
        const step = Math.min(1.2, Math.max(0.2, diff * 0.08));
        const next = prev + step;
        return next >= target ? target : next;
      });
    }, 40);

    return () => clearInterval(interval);
  }, [previewState]);

  // Handle loading steps, time pacing for single-mode and grouped-mode
  useEffect(() => {
    if (previewState !== "loading") return;

    const totalSteps = Math.max(2, loadingPlanRef.current.steps.length);
    const maxStep = totalSteps - 1;
    setLoadingStep(0);
    setStepElapsed(Array(totalSteps).fill(0));
    streamDoneRef.current = false;
    setStreamDone(false);
    desiredStepRef.current = 0;
    lastStepTimeRef.current = Date.now();
    pendingResultRef.current = false;
    stepStartTimesRef.current = [Date.now(), ...Array(totalSteps - 1).fill(0)];
    const startTime = Date.now();

    // Di mode single, langkah checklist otomatis maju tiap ~3 detik agar UX hidup
    const interval = setInterval(() => {
      if (pendingResultRef.current) return;

      const now = Date.now();
      const currentStep = loadingStepRef.current;

      // Update ticking timer for the active step
      const activeStart = stepStartTimesRef.current[currentStep];
      if (activeStart > 0) {
        const elapsed = Math.round((now - activeStart) / 1000);
        setStepElapsed((prev) => {
          if (prev[currentStep] === elapsed) return prev;
          const next = [...prev];
          next[currentStep] = elapsed;
          return next;
        });
      }

      if (currentStep >= maxStep) return;

      // Target step: jika stream sudah done -> lompat ke maxStep.
      // Jika di mode single (tidak ada section bertahap), pacing waktu ~3.2s per step hingga maxStep - 1 (max sebelum done).
      const elapsedSinceStart = now - startTime;
      const simulatedStep = Math.min(maxStep - 1, Math.floor(elapsedSinceStart / 3200));
      const targetStep = streamDoneRef.current
        ? maxStep
        : Math.max(desiredStepRef.current, simulatedStep);

      if (currentStep >= targetStep) return;

      // Pacing antar step minimal 1.2 detik
      if (!streamDoneRef.current && now - lastStepTimeRef.current < 1200) return;

      const frozenElapsed = Math.round((now - stepStartTimesRef.current[currentStep]) / 1000);
      stepStartTimesRef.current[currentStep + 1] = now;
      lastStepTimeRef.current = now;

      setStepElapsed((prev) => {
        const next = [...prev];
        next[currentStep] = frozenElapsed;
        return next;
      });

      const nextStep = currentStep + 1;
      loadingStepRef.current = nextStep;
      setLoadingStep(nextStep);
    }, 250);

    return () => clearInterval(interval);
  }, [previewState]);

  // Result blur
  useEffect(() => {
    if (previewState === "result") {
      setResultClear(false);
      scrollPreviewToTop();
      const t = setTimeout(() => setResultClear(true), 600);
      return () => clearTimeout(t);
    } else {
      setResultClear(true);
    }
  }, [previewState, scrollPreviewToTop]);

  const previewBlurPx = useMemo(() => {
    if (previewState === "result" && resultClear) return 0;
    if (previewState === "result") return 2;
    const pct = smoothProgress;
    const blur = Math.round(8 * (1 - pct / 100) * 10) / 10;
    return Math.max(blur, 1.5);
  }, [previewState, smoothProgress, resultClear]);

  /**
   * `restore` hanya dipakai saat resume dari snapshot: pulihkan opsi yang sedang aktif
   * (bukan selalu "Utama") dan foto hero asli sebelum varian profile-cutout mengosongkannya.
   */
  const setLayoutAlternatives = useCallback((
    alts: LayoutAlternative[],
    baseLayout?: Record<string, any> | null,
    restore?: { index?: number; baseHeroImage?: { image_url?: string; image_credit?: any } | null },
  ) => {
    baseHeroImageRef.current = restore?.baseHeroImage ?? null;
    const sv = baseLayout?.section_variants;
    if (!alts.length || !sv || typeof sv !== "object") {
      setLayoutAlternativesState([]);
      layoutBaseRef.current = null;
      baseHeroImageRef.current = null;
      setLayoutIndex(0);
      return;
    }
    layoutBaseRef.current = { hero_style: baseLayout?.hero_style, section_variants: { ...sv } };
    setLayoutAlternativesState(alts);
    const idx = restore?.index;
    setLayoutIndex(typeof idx === "number" && Number.isInteger(idx) && idx > 0 && idx <= alts.length ? idx : 0);
  }, []);

  /**
   * Resume mode pool template: sinkronkan indeks aktif dan basis token ASLI (indeks 0).
   * Tanpa ini poolBaseRef kosong, lalu terisi token yang sudah ditimpa palet/hero template
   * aktif saat user klik opsi lain, sehingga "Utama" tidak bisa kembali ke aslinya.
   */
  const restorePoolSelection = useCallback((index: number, baseToken?: Record<string, any> | null) => {
    poolBaseRef.current = baseToken
      ? {
          palette: baseToken.palette,
          theme_mode: baseToken.theme_mode,
          hero_style: baseToken.layout?.hero_style,
          hero: baseToken.layout?.section_variants?.hero,
        }
      : null;
    setTemplatePoolIndex(index);
  }, []);

  // Alternatif layout hanya berlaku di TEMPLATE_DYNAMIC; selain itu tombol memakai pool template lama.
  const usingLayoutAlternatives =
    layoutAlternatives.length > 0 && layoutBaseRef.current !== null && previewData?.template_id === "TEMPLATE_DYNAMIC";
  const layoutOptionCount = usingLayoutAlternatives ? layoutAlternatives.length + 1 : templatePool.length;
  const layoutOptionIndex = usingLayoutAlternatives ? layoutIndex : templatePoolIndex;

  const layoutOptions: LayoutOptionItem[] = useMemo(() => {
    if (usingLayoutAlternatives && layoutBaseRef.current) {
      const baseHero = layoutBaseRef.current.hero_style || (layoutBaseRef.current.section_variants?.hero as string) || "split";
      const baseSv = layoutBaseRef.current.section_variants || {};
      const opts: LayoutOptionItem[] = [
        {
          index: 0,
          heroStyle: baseHero,
          templateId: "TEMPLATE_DYNAMIC",
          isBase: true,
          changedSectionsCount: 0,
        },
      ];
      layoutAlternatives.forEach((alt, i) => {
        const hero = alt.hero_style || alt.section_variants?.hero || baseHero;
        let changed = 0;
        for (const [k, v] of Object.entries(alt.section_variants || {})) {
          if (k !== "hero" && baseSv[k] !== v) changed++;
        }
        opts.push({
          index: i + 1,
          heroStyle: hero,
          templateId: "TEMPLATE_DYNAMIC",
          isBase: false,
          changedSectionsCount: changed,
        });
      });
      return opts;
    }
    return templatePool.map((tplId, idx) => {
      const tplDefault = TEMPLATE_DEFAULT_DESIGN_TOKENS[tplId];
      const baseTok = poolBaseRef.current;
      const layoutTok = previewData?.design_token?.layout as Record<string, any> | undefined;
      const liveHero = layoutTok?.section_variants?.hero || layoutTok?.hero_style;
      const baseHero = baseTok?.hero || (baseTok as Record<string, any> | null)?.section_variants?.hero || baseTok?.hero_style;
      const heroStyle = idx === 0
        ? (templatePoolIndex === 0 ? (liveHero || baseHero || "split") : (baseHero || liveHero || "split"))
        : (tplDefault?.layout?.hero_style || "split");
      // Samakan dengan yang dirender preview (selectLayoutOption): palet template ditimpa di atas
      // palet asli, bukan menggantikannya. Tanpa merge, thumbnail bisa beda warna dari hasil klik.
      const basePalette = baseTok?.palette ?? previewData?.design_token?.palette;
      const baseThemeMode = baseTok?.theme_mode ?? previewData?.design_token?.theme_mode;
      return {
        index: idx,
        heroStyle,
        templateId: tplId,
        isBase: idx === 0,
        changedSectionsCount: 0,
        paletteOverride: idx === 0
          ? basePalette
          : tplDefault?.palette
            ? { ...basePalette, ...tplDefault.palette }
            : basePalette,
        themeModeOverride: idx === 0 ? baseThemeMode : tplDefault?.theme_mode ?? baseThemeMode,
      };
    });
  }, [
    usingLayoutAlternatives,
    layoutAlternatives,
    templatePool,
    templatePoolIndex,
    previewData?.design_token?.layout?.hero_style,
    (previewData?.design_token?.layout as Record<string, any> | undefined)?.section_variants?.hero,
    previewData?.design_token?.palette,
    previewData?.design_token?.theme_mode,
  ]);

  // Diagnostik (hanya dev): opsi Utama harus sama dengan hero yang dirender di indeks 0.
  // Bila tidak, log ini menunjukkan sumber selisihnya (token server vs token tampil).
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (!usingLayoutAlternatives || layoutIndex !== 0) return;
    const layout = previewData?.design_token?.layout as Record<string, any> | undefined;
    const rendered = layout?.hero_style;
    const utama = layoutOptions[0]?.heroStyle;
    if (rendered && utama && rendered !== utama) {
      console.warn("[layout-reco] Utama tidak sama dengan hero yang dirender", {
        utama,
        rendered,
        serverHero: layoutBaseRef.current?.hero_style,
        sectionVariantsHero: layout?.section_variants?.hero,
      });
    }
  }, [usingLayoutAlternatives, layoutIndex, layoutOptions, previewData?.design_token?.layout]);

  const selectLayoutOption = useCallback((targetIndex: number) => {
    const base = layoutBaseRef.current;
    if (layoutAlternatives.length > 0 && base && previewData?.template_id === "TEMPLATE_DYNAMIC") {
      const total = layoutAlternatives.length + 1;
      const nextIndex = ((targetIndex % total) + total) % total;
      if (nextIndex === layoutIndex) return;
      setIsSwitchingTemplate(true);
      const alt = nextIndex === 0 ? null : layoutAlternatives[nextIndex - 1];
      setLayoutIndex(nextIndex);
      setPreviewData(prev => {
        const layout = prev?.design_token?.layout;
        if (!prev || !layout) return prev;
        const manual: Record<string, boolean> = (layout as any).section_variants_manual ?? {};
        const nextSv: Record<string, any> = { ...(layout.section_variants as any) };
        // Kembali ke layout asli lalu timpa dengan opsi terpilih; pilihan manual user tidak disentuh.
        for (const [k, v] of Object.entries(base.section_variants)) {
          if (!manual[k]) nextSv[k] = v;
        }
        if (alt) {
          for (const [k, v] of Object.entries(alt.section_variants)) {
            if (!manual[k]) nextSv[k] = v;
          }
        }
        const hero = alt?.hero_style ?? base.hero_style ?? (layout as any).hero_style;
        if (hero) nextSv.hero = hero;

        // Kelola foto stok hero saat masuk/keluar profile-cutout agar tidak menempel foto landscape stok.
        if (!baseHeroImageRef.current && prev.content?.hero) {
          baseHeroImageRef.current = {
            image_url: prev.content.hero.image_url,
            image_credit: prev.content.hero.image_credit ?? null,
          };
        }
        let nextContent = prev.content;
        if (hero === "profile-cutout" && prev.content?.hero?.image_credit?.name) {
          nextContent = {
            ...prev.content,
            hero: { ...prev.content.hero, image_url: "", image_credit: null },
          };
        } else if (hero !== "profile-cutout" && !prev.content?.hero?.image_url && baseHeroImageRef.current?.image_url) {
          nextContent = {
            ...prev.content,
            hero: {
              ...prev.content.hero,
              image_url: baseHeroImageRef.current.image_url,
              image_credit: baseHeroImageRef.current.image_credit ?? null,
            },
          };
        }

        return {
          ...prev,
          content: nextContent,
          design_token: {
            ...prev.design_token,
            layout: { ...layout, ...(hero ? { hero_style: hero } : {}), section_variants: nextSv },
          },
        };
      });
      finishSwitchSoon();
      return;
    }
    if (templatePool.length <= 1) return;
    const total = templatePool.length;
    const nextIndex = ((targetIndex % total) + total) % total;
    if (nextIndex === templatePoolIndex) return;
    setIsSwitchingTemplate(true);
    const nextTemplateId = templatePool[nextIndex];
    const wasIndex = templatePoolIndex;
    setTemplatePoolIndex(nextIndex);
    setPreviewData(prev => {
      if (!prev) return prev;
      const tok = prev.design_token;
      // Di indeks 0 token masih asli hasil AI: simpan sebagai basis.
      if (wasIndex === 0 || !poolBaseRef.current) {
        poolBaseRef.current = {
          palette: tok?.palette,
          theme_mode: tok?.theme_mode,
          hero_style: tok?.layout?.hero_style,
          hero: (tok?.layout?.section_variants as any)?.hero,
        };
      }
      const poolBase = poolBaseRef.current;
      const targetDefault = nextIndex === 0 ? undefined : TEMPLATE_DEFAULT_DESIGN_TOKENS[nextTemplateId];
      const nextHeroStyle = nextIndex === 0 ? poolBase.hero_style : targetDefault?.layout?.hero_style;
      const nextHeroVariant = nextIndex === 0 ? poolBase.hero : targetDefault?.layout?.hero_style;
      const nextLayout = tok?.layout ? {
        ...tok.layout,
        ...(nextHeroStyle ? { hero_style: nextHeroStyle } : {}),
        ...(nextHeroVariant ? {
          section_variants: { ...(tok.layout.section_variants as any), hero: nextHeroVariant },
        } : {}),
      } : tok?.layout;
      // Indeks 0 = kembali persis ke token asli; selain itu default template di atas token asli.
      const palette = nextIndex === 0 ? poolBase.palette : targetDefault?.palette ? { ...poolBase.palette, ...targetDefault.palette } : tok?.palette;
      const themeMode = nextIndex === 0 ? poolBase.theme_mode : targetDefault?.theme_mode ?? tok?.theme_mode;

      return {
        ...prev,
        template_id: nextTemplateId,
        design_token: tok ? {
          ...tok,
          ...(palette ? { palette } : {}),
          ...(themeMode ? { theme_mode: themeMode } : {}),
          ...(nextLayout ? { layout: nextLayout } : {}),
        } : tok,
      };
    });
    finishSwitchSoon();
  }, [templatePool, templatePoolIndex, layoutAlternatives, layoutIndex, previewData?.template_id, finishSwitchSoon]);

  const handleSwitchTemplate = useCallback(() => {
    if (layoutOptionCount <= 1) return;
    selectLayoutOption((layoutOptionIndex + 1) % layoutOptionCount);
  }, [layoutOptionCount, layoutOptionIndex, selectLayoutOption]);

  // Inline edit write path: tulis nilai ke previewData.content[section].
  // Mendukung dotted path + index array (mis. "items.0.quote") dan replace
  // array utuh (dipakai hapus item). Hanya aktif saat previewData ada.
  const clearEditHistory = useCallback(() => {
    editHistoryRef.current = emptyEditHistory();
    setCanUndoEdit(false);
  }, [setCanUndoEdit]);

  const updateField = useCallback((section: string, key: string, val: any) => {
    // Catat snapshot SEBELUM edit. Beberapa updateField dalam satu aksi
    // (foto + kredit + posisi) memakai snapshot yang sama → satu langkah undo.
    const snapshot = previewDataRef.current;
    if (snapshot) {
      const fieldPath = `${section}.${key}`;
      const structural =
        typeof val !== "string" || /(^|_)(image|photo|logo|avatar|video|icon)(_|$)/i.test(key);
      editHistoryRef.current = pushEdit(editHistoryRef.current, snapshot, fieldPath, Date.now(), {
        structural,
      });
      setCanUndoEdit(editHistoryRef.current.past.length > 0);
    }
    // Foto hero yang diubah manual menjadi basis baru: jangan dipulihkan ke foto
    // stok lama saat berpindah varian hero (profile-cutout ↔ lainnya).
    if (section === "hero" && key.split(".")[0] === "image_url") {
      baseHeroImageRef.current = null;
    }
    setPreviewData((prev) => {
      if (!prev) return prev;
      const segs = key.includes(".") ? key.split(".") : [key];
      const stored = (prev.content?.[section] ?? {}) as Record<string, unknown>;
      // Edit pertama pada karya contoh: pindahkan ke tanda per item dulu.
      const before = section === "works" ? itemizeExampleWorks(stored) : stored;
      const root = previewSetByPath(before, segs, val);
      // Jaga label "sampel" tetap menempel saat nilai buatan sistem diedit sebagian.
      const carried = carryAutoSample(section, before, root as Record<string, unknown>);
      return { ...prev, content: { ...(prev.content ?? {}), [section]: carried } };
    });
    // Di luar updater: updater harus murni (StrictMode memanggilnya dua kali).
    setHasUnsavedEdits(true);
  }, [setCanUndoEdit, setHasUnsavedEdits]);

  /** Kembalikan ke snapshot sebelum edit inline terakhir. true bila berhasil. */
  const undoEdit = useCallback((): boolean => {
    const { history, snapshot } = popEdit(editHistoryRef.current);
    if (!snapshot) return false;
    editHistoryRef.current = history;
    setPreviewData(snapshot);
    setHasUnsavedEdits(true);
    setCanUndoEdit(history.past.length > 0);
    return true;
  }, [setCanUndoEdit, setHasUnsavedEdits, setPreviewData]);

  const advanceLoadingStepFromSection = (section: string) => {
    const mappedStep = loadingPlanRef.current.sectionStepMap[section];
    if (mappedStep !== undefined) {
      desiredStepRef.current = Math.max(desiredStepRef.current, mappedStep);
    }
  };

  const resetPreview = useCallback(() => {
    setPreviewState("wireframe");
    setPreviewData(null);
    setStreamedSections({});
    setSectionSources({});
    setStreamedDesignToken(null);
    setStreamedTemplateId("");
    setArrivedSections([]);
    setTemplatePool([]);
    setTemplatePoolIndex(0);
    poolBaseRef.current = null;
    setLayoutAlternativesState([]);
    setLayoutIndex(0);
    layoutBaseRef.current = null;
    baseHeroImageRef.current = null;
    setRegenCount(0);
    setHasUnsavedEdits(false);
    setPreviewHistory([]);
    setHistoryIndex(-1);
    editHistoryRef.current = emptyEditHistory();
    setCanUndoEdit(false);
    previewDataRef.current = null;
    setLoadingStep(0);
    setStreamDone(false);
    setSmoothProgress(0);
    setIsSwitchingTemplate(false);
    if (switchTimerRef.current) {
      clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }
    streamedSectionsRef.current = {};
    streamedTokenRef.current = null;
    historyIndexRef.current = -1;
    loadingStepRef.current = 0;
    streamDoneRef.current = false;
    pendingResultRef.current = false;
    desiredStepRef.current = 0;
    prevStepRef.current = 0;
  }, []);

  return {
    previewState,
    setPreviewState,
    previewData,
    setPreviewData,
    updateField,
    streamedSections,
    setStreamedSections,
    sectionSources,
    setSectionSources,
    streamedDesignToken,
    setStreamedDesignToken,
    streamedTemplateId,
    setStreamedTemplateId,
    arrivedSections,
    setArrivedSections,
    templatePool,
    setTemplatePool,
    templatePoolIndex,
    setTemplatePoolIndex,
    setLayoutAlternatives,
    layoutAlternatives,
    getLayoutBase: () => layoutBaseRef.current,
    getBaseHeroImage: () => baseHeroImageRef.current,
    restorePoolSelection,
    layoutOptions,
    layoutOptionCount,
    layoutOptionIndex,
    selectLayoutOption,
    regenCount,
    setRegenCount,
    hasUnsavedEdits,
    setHasUnsavedEdits,
    canUndoEdit,
    undoEdit,
    clearEditHistory,
    previewHistory,
    setPreviewHistory,
    historyIndex,
    setHistoryIndex,
    loadingStep,
    setLoadingStep,
    stepElapsed,
    smoothProgress,
    setSmoothProgress,
    isSwitchingTemplate,
    setIsSwitchingTemplate,
    resultClear,
    previewBlurPx,
    currentName,
    streamedSectionsRef,
    streamedTokenRef,
    historyIndexRef,
    loadingStepRef,
    streamDone,
    setStreamDone,
    streamDoneRef,
    previewScrollRef,
    previewIframeRef,
    scrollPreviewPct,
    scrollPreviewToTop,
    handleSwitchTemplate,
    advanceLoadingStepFromSection,
    setLoadingPlan,
    resetPreview,
  };
}
