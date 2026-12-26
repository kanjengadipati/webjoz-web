import { stripHeavyOverrides, isEmptyOverrides } from "@/lib/theme-overrides";
import type { WizardResumeSnapshot } from "./wizard-persistence";
import { toResumePreview } from "./wizard-persistence";

type AnyObj = Record<string, any>;

export function buildWizardSnapshot(args: {
  resumeSnapshotProgress: boolean;
  chat: AnyObj;
  preview: AnyObj;
  baseThemeToken: AnyObj | null;
  themeApplied: AnyObj;
}): WizardResumeSnapshot | null {
  const { resumeSnapshotProgress, chat, preview, baseThemeToken, themeApplied } = args;
  if (!resumeSnapshotProgress) return null;
  const baseToken =
    preview.previewHistory[preview.historyIndex]?.design_token ??
    baseThemeToken ??
    preview.previewData?.design_token;

  return {
    version: 1,
    savedAt: Date.now(),
    businessName: chat.businessName,
    chat: {
      chatStage: chat.chatStage,
      messages: chat.messages.filter((m: any) => m.id !== "typing" && !m.isTyping),
      businessName: chat.businessName,
      businessType: chat.businessType,
      businessSubType: chat.businessSubType,
      description: chat.description,
      descriptionSource: chat.descriptionSource,
      descriptionVariants: chat.descriptionVariantsRef.current,
      categoryCache: Object.fromEntries(chat.categoryCacheRef.current),
      whatsapp: chat.whatsapp,
      email: chat.email,
      serviceArea: chat.serviceArea,
      mood: chat.mood,
      siteLanguage: chat.siteLanguageRef.current ?? chat.siteLanguage ?? null,
      awaitingNameConfirm: chat.awaitingNameConfirm,
      inferenceResult: chat.inferenceResult,
      typeWasInferred: chat.typeWasInferred,
      archetype: chat.archetype || undefined,
      industryId: chat.industryId || undefined,
      industryCustom: chat.industryCustom || undefined,
      entity: chat.entity || undefined,
      entitySource: chat.entitySource || undefined,
      manualPicker: chat.manualPicker,
      selectedBidang: chat.selectedBidang,
      suggestedIndustryId: chat.suggestedIndustryId || undefined,
      brandLogoUrl: chat.brandLogoUrl || undefined,
      brandLogoPalette: chat.brandLogoPalette || undefined,
      brandLogoThemeMode: chat.brandLogoThemeMode || undefined,
      sitePurpose: chat.sitePurpose || undefined,
      archetypeHint: chat.archetypeHint || undefined,
      onlineOnly: chat.onlineOnly ?? undefined,
      portfolioGoal: chat.portfolioGoal || "hire",
      portfolioDetails: chat.portfolioDetails,
      portfolioDetailsConfirmed: chat.portfolioDetailsConfirmed,
      sellingPoints: chat.sellingPoints.length ? chat.sellingPoints : undefined,
      tagline: chat.tagline || undefined,
      proof: chat.proof || undefined,
    },
    preview: preview.previewData
      ? {
          ...toResumePreview(preview.previewData, baseToken),
          ...(preview.layoutAlternatives.length
            ? {
                layoutAlternatives: preview.layoutAlternatives,
                layoutBase: preview.getLayoutBase() ?? undefined,
                layoutOptionIndex: preview.layoutOptionIndex,
                baseHeroImage: preview.getBaseHeroImage() ?? undefined,
              }
            : {}),
        }
      : undefined,
    theme: !isEmptyOverrides(themeApplied) ? { applied: stripHeavyOverrides(themeApplied) } : undefined,
  };
}
