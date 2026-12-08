"use client";
/* eslint-disable react-hooks/refs */

import { useState, useRef, useEffect } from "react";
import { PreviewData } from "./types";
import {
  clearCustomFontStorage,
  loadCustomFontStorage,
  restoreCustomFontUrls,
} from "@/lib/wizard-font-storage";
import { preloadTemplate, resolveBusinessName, getTemplatePool } from "./helpers";
import { sanitizeClassificationPair } from "./taxonomy";
import {
  clearWizardSnapshot,
  WizardResumeSnapshot,
} from "./wizard-persistence";
import {
  isEmptyOverrides,
  mergeThemeOverrides,
  ensureReadableText,
} from "@/lib/theme-overrides";
import type { useWizardChat } from "./use-wizard-chat";
import type { useWizardPreview } from "./use-wizard-preview";
import type { useWizardDevice } from "./use-wizard-device";
import type { useThemeDraft } from "./use-theme-draft";

interface UseWizardSessionOptions {
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  themeDraft: ReturnType<typeof useThemeDraft>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  runGenerate: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedStyleInfo: (info: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialDesignTokenRef: React.MutableRefObject<any>;
  styleSourceArchetypeRef: React.MutableRefObject<string | null>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, fallback?: any, vars?: Record<string, string>) => any;
}

export function useWizardSession({
  chat,
  preview,
  device,
  themeDraft,
  runGenerate,
  setSelectedStyleInfo,
  initialDesignTokenRef,
  styleSourceArchetypeRef,
  t,
}: UseWizardSessionOptions) {
  const [resumeDraft, setResumeDraft] = useState<WizardResumeSnapshot | null>(null);
  const [resumeSavedText, setResumeSavedText] = useState("");
  const isResumedRef = useRef(false);

  const formatSavedTime = (savedAt: number) => {
    const mins = Math.floor((Date.now() - savedAt) / 60000);
    if (mins < 1) return t("dashboard.wizard.timeJustNow", "baru saja");
    if (mins < 60) return t("dashboard.wizard.timeMinutesAgo", "{count} menit lalu", { count: String(mins) });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t("dashboard.wizard.timeHoursAgo", "{count} jam lalu", { count: String(hours) });
    const days = Math.floor(hours / 24);
    return t("dashboard.wizard.timeDaysAgo", "{count} hari lalu", { count: String(days) });
  };

  useEffect(() => {
    if (!resumeDraft) return;
    setResumeSavedText(formatSavedTime(resumeDraft.savedAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeDraft]);

  const handleResume = () => {
    if (!resumeDraft) return;
    isResumedRef.current = true;
    setResumeDraft(null);
    chat.hydrate(resumeDraft.chat);

    const resumedName = resolveBusinessName(
      resumeDraft.chat?.businessName,
      resumeDraft.preview?.content
    );
    if (resumedName && !resumeDraft.chat?.businessName) {
      chat.setBusinessName(resumedName);
      chat.businessNameRef.current = resumedName;
    }

    const restoredApplied = restoreCustomFontUrls(
      { ...(resumeDraft.theme?.applied ?? {}) },
      loadCustomFontStorage()
    );
    themeDraft.rehydrate(restoredApplied);

    if (resumeDraft.preview) {
      void preloadTemplate(resumeDraft.preview.templateId);
      const baseToken =
        resumeDraft.preview.baseDesignToken ??
        resumeDraft.preview.designToken ??
        {};
      const savedAlts = resumeDraft.preview.layoutAlternatives ?? [];
      const savedOptionIdx = resumeDraft.preview.layoutOptionIndex;
      const restoredLayoutIdx =
        resumeDraft.preview.templateId === "TEMPLATE_DYNAMIC" &&
        typeof savedOptionIdx === "number" &&
        Number.isInteger(savedOptionIdx) &&
        savedOptionIdx > 0 &&
        savedOptionIdx <= savedAlts.length
          ? savedOptionIdx
          : 0;

      let appliedToken = !isEmptyOverrides(restoredApplied)
        ? ensureReadableText(mergeThemeOverrides(baseToken, restoredApplied))
        : (resumeDraft.preview.designToken ?? baseToken);

      if (restoredLayoutIdx > 0 && resumeDraft.preview.designToken?.layout) {
        appliedToken = { ...appliedToken, layout: resumeDraft.preview.designToken.layout };
      }

      const basePreview: PreviewData = {
        content: resumeDraft.preview.content,
        design_token: baseToken,
        template_id: resumeDraft.preview.templateId,
      };
      const activePreview: PreviewData = {
        content: resumeDraft.preview.content,
        design_token: appliedToken,
        template_id: resumeDraft.preview.templateId,
      };

      preview.setPreviewData(activePreview);
      preview.setPreviewHistory([basePreview]);
      preview.setHistoryIndex(0);
      preview.setStreamedSections(resumeDraft.preview.content);
      preview.streamedSectionsRef.current = resumeDraft.preview.content;
      preview.setStreamedDesignToken(appliedToken);
      preview.streamedTokenRef.current = appliedToken;
      preview.setStreamedTemplateId(resumeDraft.preview.templateId ?? "");
      preview.setPreviewState("result");
      preview.streamDoneRef.current = true;
      preview.setStreamDone(true);

      const mood = resumeDraft.chat.mood;
      const restoredPair = sanitizeClassificationPair(
        resumeDraft.chat.businessType,
        resumeDraft.chat.businessSubType
      );
      const pool = getTemplatePool(restoredPair.businessType || restoredPair.businessSubType, mood);
      preview.setTemplatePool(pool);

      const poolIdx = Math.max(0, pool.indexOf(resumeDraft.preview.templateId ?? ""));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      preview.restorePoolSelection(poolIdx, poolIdx > 0 ? (baseToken as Record<string, any>) : null);

      if (savedAlts.length) {
        preview.setLayoutAlternatives(
          savedAlts,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          resumeDraft.preview.layoutBase ?? (baseToken as Record<string, any>)?.layout ?? null,
          { index: restoredLayoutIdx, baseHeroImage: resumeDraft.preview.baseHeroImage ?? null }
        );
      } else {
        preview.setLayoutAlternatives([], null);
      }

      device.setMobilePreviewOpen(true);
      if (device.isMobileRef.current) {
        device.setMobileScreen("preview");
      }
    } else if (resumeDraft.chat.chatStage === "done") {
      runGenerate(
        resumeDraft.chat.businessName,
        resumeDraft.chat.businessType,
        {
          businessSubType: resumeDraft.chat.businessSubType,
          mood: resumeDraft.chat.mood,
          language: resumeDraft.chat.siteLanguage ?? "id",
          logoUrl: resumeDraft.chat.brandLogoUrl || undefined,
          brandPalette: resumeDraft.chat.brandLogoPalette || undefined,
          brandLogoThemeMode: resumeDraft.chat.brandLogoThemeMode || undefined,
        }
      );
    } else if (resumeDraft.chat.brandLogoPalette) {
      preview.setStreamedDesignToken({
        palette: resumeDraft.chat.brandLogoPalette,
        theme_mode: resumeDraft.chat.brandLogoThemeMode || "light",
      });
    }

    setResumeDraft(null);
  };

  const handleStartFresh = () => {
    clearWizardSnapshot();
    clearCustomFontStorage();
    setResumeDraft(null);
    setSelectedStyleInfo(null);
    initialDesignTokenRef.current = null;
    styleSourceArchetypeRef.current = null;
  };

  return {
    resumeDraft,
    setResumeDraft,
    resumeSavedText,
    isResumedRef,
    handleResume,
    handleStartFresh,
  };
}
