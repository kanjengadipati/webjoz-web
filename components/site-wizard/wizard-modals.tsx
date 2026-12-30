"use client";
/* eslint-disable react-hooks/refs */

import React from "react";
import dynamic from "next/dynamic";
import { BrandSheet } from "./brand-panel";
import { MobileActionBar } from "./mobile-action-bar";
import { BusinessDetailsSheet } from "./business-details-sheet";
import { WizardUpgradeModal } from "./wizard-upgrade-modal";
import { WizardErrorModal } from "./error-modal";
import { PortfolioDetailsSheet } from "./portfolio-details-sheet";
import { pickCompatibleVariants } from "./wizard-theme-utils";
import type { useWizardChat } from "./use-wizard-chat";
import type { useWizardPreview } from "./use-wizard-preview";
import type { useWizardDevice } from "./use-wizard-device";
import type { useWizardGenerate } from "./use-wizard-generate";
import type { useThemeDraft } from "./use-theme-draft";

const ExampleShowcaseModal = dynamic(
  () => import("./chat/example-showcase-modal").then((m) => m.ExampleShowcaseModal),
  { ssr: false }
);

export interface WizardModalsProps {
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  generate: ReturnType<typeof useWizardGenerate>;
  themeDraft: ReturnType<typeof useThemeDraft>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  baseThemeToken: any;
  recommendedMoods: string[];
  themeSheetOpen: boolean;
  setThemeSheetOpen: (open: boolean) => void;
  showEditPublishHint: boolean;
  successModalOpen: boolean;
  rekomendasiHintOpen: boolean;
  setShowEditPublishHint: (val: boolean) => void;
  isInlineEditing: boolean;
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
  showUpgradeModal: boolean;
  setShowUpgradeModal: (open: boolean) => void;
  showExamplesModal: boolean;
  setShowExamplesModal: (open: boolean) => void;
  examplesModalInitialTab: string | undefined;
  setDismissedExamplePopup: (val: boolean) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedStyleInfo: (info: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialDesignTokenRef: React.MutableRefObject<any>;
  styleSourceArchetypeRef: React.MutableRefObject<string | null>;
  initialBusinessSubType?: string;
  initialBusinessType?: string;
  isIndonesian: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, fallback?: any) => any;
  pushToast: (msg: string, type?: "success" | "error" | "info") => void;
  handleCancelGenerationError: () => void;
  handleRetryGeneration: () => void;
  handleGoToEditor: () => Promise<void>;
  handleLogoApplied: (url: string, paletteMap: Record<string, string>, themeMode: "light" | "dark") => void;
  handleBrandColorApplied: (paletteMap: Record<string, string>, themeMode: "light" | "dark") => void;
  handleThemeMoodSelect: (mood: string) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleDetailsSheetSave: (whatsapp: string, serviceArea: string, extra?: any) => void;
}

export function WizardModals({
  chat,
  preview,
  device,
  generate,
  themeDraft,
  baseThemeToken,
  recommendedMoods,
  themeSheetOpen,
  setThemeSheetOpen,
  showEditPublishHint,
  successModalOpen,
  rekomendasiHintOpen,
  setShowEditPublishHint,
  isInlineEditing,
  sheetOpen,
  setSheetOpen,
  showUpgradeModal,
  setShowUpgradeModal,
  showExamplesModal,
  setShowExamplesModal,
  examplesModalInitialTab,
  setDismissedExamplePopup,
  setSelectedStyleInfo,
  initialDesignTokenRef,
  styleSourceArchetypeRef,
  initialBusinessSubType,
  initialBusinessType,
  isIndonesian,
  t,
  pushToast,
  handleCancelGenerationError,
  handleRetryGeneration,
  handleGoToEditor,
  handleLogoApplied,
  handleBrandColorApplied,
  handleThemeMoodSelect,
  handleDetailsSheetSave,
}: WizardModalsProps) {
  return (
    <>
      <WizardErrorModal
        open={generate.tooManyRequests}
        title={t("dashboard.wizard.tooFastTitle", "Terlalu cepat!")}
        message={t("dashboard.wizard.tooFastMessage", "Kamu sudah generate beberapa kali dalam waktu singkat. Tunggu 30 detik, lalu coba lagi ya.")}
        variant="warning"
        onCancel={handleCancelGenerationError}
        onRetry={handleRetryGeneration}
      />

      <WizardErrorModal
        open={!!generate.generationError}
        title={t("dashboard.wizard.generationFailed", "Generate belum berhasil")}
        message={generate.generationError || t("dashboard.wizard.generationErrorMessage", "Terjadi kesalahan saat membuat preview.")}
        onCancel={handleCancelGenerationError}
        onRetry={handleRetryGeneration}
      />

      {!themeSheetOpen && (
        <MobileActionBar
          preview={preview}
          device={device}
          onGoToEditor={() => { setShowEditPublishHint(false); handleGoToEditor(); }}
          onOpenTheme={() => setThemeSheetOpen(true)}
          showEditPublishHint={showEditPublishHint}
          successModalOpen={successModalOpen}
          rekomendasiHintOpen={rekomendasiHintOpen}
          onDismissEditHint={() => setShowEditPublishHint(false)}
          isInlineEditing={isInlineEditing}
        />
      )}

      <BrandSheet
        open={themeSheetOpen}
        mood={chat.moodRef.current || chat.mood || "clean-modern"}
        theme={themeDraft}
        baseToken={baseThemeToken}
        brandPalette={chat.brandLogoPalette}
        brandThemeMode={chat.brandLogoThemeMode}
        businessSubType={chat.inferenceResult?.industryLabel || chat.businessSubType || undefined}
        onClose={() => setThemeSheetOpen(false)}
        onLogoApplied={handleLogoApplied}
        onBrandColorApplied={handleBrandColorApplied}
        onSelectMood={handleThemeMoodSelect}
        recommendedMoods={recommendedMoods}
      />

      {/* Business details dialog — ditampilkan di semua ukuran layar via Dialog */}
      <BusinessDetailsSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        chat={chat}
        onSave={handleDetailsSheetSave}
      />

      {chat.portfolioDetailsOpen && (
        <PortfolioDetailsSheet
          isOpen
          initialDetails={chat.portfolioDetails}
          initialWhatsapp={chat.whatsapp}
          initialEmail={chat.email}
          goal={chat.portfolioGoal}
          roleHint={chat.inferenceResult?.industryLabel || chat.inferenceResult?.subType || chat.industryCustom || ""}
          onSave={chat.handleSavePortfolioDetails}
          onSkip={chat.handleSkipPortfolioDetails}
          onDismiss={() => chat.setPortfolioDetailsOpen(false)}
        />
      )}

      <WizardUpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        businessName={chat.businessName}
        onUpgradeSuccess={handleGoToEditor}
      />

      {showExamplesModal && (
        <ExampleShowcaseModal
          open={showExamplesModal}
          onClose={() => setShowExamplesModal(false)}
          initialGroupKey={examplesModalInitialTab}
          onUseStyle={(styleToken, sourceName, sourceArchetype) => {
            initialDesignTokenRef.current = styleToken;
            styleSourceArchetypeRef.current = sourceArchetype || null;
            setDismissedExamplePopup(true);
            setSelectedStyleInfo({
              name: sourceName || (isIndonesian ? "Gaya Pilihan" : "Selected Style"),
              primaryColor: styleToken.palette?.primary,
            });
            if (styleToken.mood) {
              chat.setMood(styleToken.mood);
              chat.moodRef.current = styleToken.mood;
            }
            if (preview.previewState === "result") {
              themeDraft.hardReset();
              const currentUserArch = chat.archetypeRef.current || null;
              const compatVariants = pickCompatibleVariants(
                styleToken.layout?.section_variants,
                sourceArchetype,
                currentUserArch,
              );
              preview.setPreviewData((prev) => {
                if (!prev) return prev;
                const merged = {
                  ...(prev.design_token || {}),
                  palette: styleToken.palette ?? prev.design_token?.palette,
                  typography: styleToken.typography ?? prev.design_token?.typography,
                  mood: styleToken.mood ?? prev.design_token?.mood,
                  theme_mode: styleToken.theme_mode ?? prev.design_token?.theme_mode,
                  layout: {
                    ...(prev.design_token?.layout || {}),
                    ...(styleToken.layout?.corner_radius ? { corner_radius: styleToken.layout.corner_radius } : {}),
                    ...(styleToken.layout?.hero_style ? { hero_style: styleToken.layout.hero_style } : {}),
                    ...(compatVariants
                      ? {
                        section_variants: {
                          ...(prev.design_token?.layout?.section_variants || {}),
                          ...compatVariants,
                        },
                      }
                      : {}),
                  },
                };
                preview.setStreamedDesignToken(merged);
                preview.streamedTokenRef.current = merged;
                const nextHeroStyle = merged.layout?.section_variants?.hero || merged.layout?.hero_style;
                const shouldResetStockHero =
                  nextHeroStyle === "profile-cutout" && Boolean(prev.content?.hero?.image_credit?.name);
                const nextContent = shouldResetStockHero
                  ? {
                    ...prev.content,
                    hero: {
                      ...prev.content.hero,
                      image_url: "",
                      image_credit: null,
                    },
                  }
                  : prev.content;
                return { ...prev, design_token: merged, content: nextContent };
              });
              preview.setHasUnsavedEdits(true);
            } else {
              preview.setStreamedDesignToken(styleToken);
              preview.streamedTokenRef.current = styleToken;
            }
            pushToast(
              isIndonesian
                ? `Gaya "${sourceName || "pilihan"}" diterapkan`
                : `Style "${sourceName || "selected"}" applied`,
              "success"
            );
            if (device.isMobile) device.setMobileScreen("chat");
            chat.inputRef.current?.focus();
          }}
          onStartCustom={() => {
            initialDesignTokenRef.current = null;
            styleSourceArchetypeRef.current = null;
            setSelectedStyleInfo(null);
            preview.setStreamedDesignToken(null);
            preview.streamedTokenRef.current = null;
            chat.setMood("");
            chat.moodRef.current = "";
            if (device.isMobile) device.setMobileScreen("chat");
            chat.inputRef.current?.focus();
          }}
          initialBusinessType={chat.businessSubType || chat.businessType || initialBusinessSubType || initialBusinessType}
        />
      )}
    </>
  );
}
