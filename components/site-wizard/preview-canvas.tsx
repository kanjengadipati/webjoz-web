"use client";

import React from "react";
import { PreviewData } from "./types";
import { getTemplateComponent, getTemplatePool, resolveBusinessName } from "./helpers";
import { buildFullContent } from "@/lib/build-full-content";
import { resolveSiteTheme } from "@/components/templates/helpers";
import { DevicePreviewFrame } from "./device-frame";
import { PreviewErrorBoundary } from "./preview-error-boundary";
import { Wireframe } from "./wireframe";
import { useWizardChat } from "./use-wizard-chat";
import { useWizardPreview } from "./use-wizard-preview";
import { useWizardDevice } from "./use-wizard-device";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import type { useThemeDraft } from "./use-theme-draft";
import { EditorChromeProvider } from "@/components/sections/editor-chrome-context";

interface PreviewCanvasProps {
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  themeDraft?: ReturnType<typeof useThemeDraft>;
  fullPage?: boolean;
  onGoToEditor?: () => void;
  onRegenRequest?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

const MOOD_PREVIEW_TOKENS: Record<string, Record<string, any>> = {
  "clean-modern": {
    theme_mode: "light",
    palette: { primary: "#2563EB", accent: "#0EA5E9", background: "#F8FAFC", surface: "#FFFFFF", text: "#0F172A", muted: "#64748B" },
  },
  "warm-earthy": {
    theme_mode: "dark",
    palette: { primary: "#4F8A6B", accent: "#A3B18A", background: "#141D18", surface: "#1E2A23", text: "#ECF2EE", muted: "#9DB2A4" },
  },
  "bold-vibrant": {
    theme_mode: "dark",
    palette: { primary: "#F97316", accent: "#FB923C", background: "#1A1210", surface: "#261A16", text: "#FFF7ED", muted: "#FDBA74" },
  },
  "dark-premium": {
    theme_mode: "dark",
    palette: { primary: "#D4AF37", accent: "#F3E5AB", background: "#0B0B0D", surface: "#151518", text: "#FAFAFA", muted: "#A1A1AA" },
  },
  "bold-dark": {
    theme_mode: "dark",
    palette: { primary: "#EF4444", accent: "#F87171", background: "#0E0E10", surface: "#1A1A1E", text: "#F8FAFC", muted: "#A1A1AA" },
  },
  retro: {
    theme_mode: "light",
    palette: { primary: "#9A3412", accent: "#C2410C", background: "#F5EFE6", surface: "#EAE0D0", text: "#2C221A", muted: "#6E5A47" },
  },
  futuristic: {
    theme_mode: "dark",
    palette: { primary: "#06B6D4", accent: "#38BDF8", background: "#060D1A", surface: "#0E1A2E", text: "#E0F2FE", muted: "#7DD3FC" },
  },
};

export function PreviewCanvas({ chat, preview, device, themeDraft, fullPage, onRegenRequest, onEditingStateChange }: PreviewCanvasProps) {
  const { t, locale } = useI18n();
  const { pushToast } = useToast();

  const handleInlineRegen = React.useCallback(() => {
    onRegenRequest?.();
  }, [onRegenRequest]);

  // Edit inline: catat riwayat, dan tawarkan Undo saat item dihapus.
  const { updateField, undoEdit, previewData: currentPreviewData } = preview;
  const handleInlineUpdate = React.useCallback(
    (section: string, key: string, value: unknown) => {
      const prevVal = (
        currentPreviewData?.content as Record<string, Record<string, unknown> | undefined> | undefined
      )?.[section]?.[key.split(".")[0]];
      const removedItem =
        Array.isArray(prevVal) && Array.isArray(value) && value.length < prevVal.length;
      updateField(section, key, value);
      if (removedItem) {
        pushToast(t("dashboard.wizard.inlineItemRemoved", "Item dihapus"), "info", {
          durationMs: 5000,
          actionLabel: t("dashboard.wizard.undo", "Urungkan"),
          onAction: () => undoEdit(),
        });
      }
    },
    [currentPreviewData, updateField, undoEdit, pushToast, t],
  );

  const {
    previewState,
    previewData,
    streamedSections,
    streamedDesignToken,
    streamedTemplateId,
    arrivedSections,
    regenCount,
    historyIndex,
    isSwitchingTemplate,
    previewBlurPx,
    previewScrollRef,
    previewIframeRef,
    streamDone
  } = preview;

  const hasLiveData = Object.keys(streamedSections).length > 0;
  const isStreamingLive = previewState === "loading" && !streamDone;
  // While streaming, only treat previewData as usable AFTER live sections arrive.
  // Before that, old previewData from a prior generation must not be shown —
  // it would produce a flash of the previous result at the start of the new stream.
  const hasPreviewData = isStreamingLive ? hasLiveData : !!previewData;

  const siteLang: "id" | "en" = (chat.siteLanguage || (locale === "en" ? "en" : "id")) as "id" | "en";
  const previewBusinessName = resolveBusinessName(
    chat.businessName,
    previewData?.content
  );
  // Prioritaskan refined_text AI sebagai tagline wireframe; fallback ke deskripsi user
  const wireframeDescription = chat.refinedText || chat.description;

  const effectiveWireframeToken = streamedDesignToken ?? (chat.mood ? MOOD_PREVIEW_TOKENS[chat.mood] ?? null : null);

  if (!hasLiveData && !hasPreviewData) {
    return (
      <Wireframe
        businessName={chat.businessName}
        businessType={chat.businessType}
        businessSubType={chat.businessSubType}
        description={wireframeDescription}
        chatStage={chat.chatStage}
        designToken={effectiveWireframeToken}
        language={siteLang}
        logoUrl={chat.brandLogoUrl}
        archetype={chat.archetype}
      />
    );
  }
  const candidatePool = getTemplatePool(chat.businessType, chat.mood);
  const fallbackTemplateId = candidatePool[0] || "TEMPLATE_JASA02";
  const liveContent = isStreamingLive ? streamedSections : (previewData?.content || {});
  const liveToken = isStreamingLive
    ? (streamedDesignToken ?? {})
    : (themeDraft?.previewToken ?? previewData?.design_token ?? {});
  const liveTemplateId = isStreamingLive
    ? (streamedTemplateId || (streamedDesignToken as any)?.template_id || fallbackTemplateId)
    : (previewData?.template_id || fallbackTemplateId);
  const siteTheme = resolveSiteTheme(liveToken as any);
  const TemplateComponent = liveTemplateId ? getTemplateComponent(liveTemplateId) : null;
  const displayData: PreviewData & { logo_url?: string | null } = {
    content: liveContent,
    design_token: liveToken,
    template_id: liveTemplateId,
    logo_url: chat.brandLogoUrl,
  };

  const templatePreview = TemplateComponent ? (
    <React.Suspense fallback={null}>
    <PreviewErrorBoundary resetKey={`${liveTemplateId}-${regenCount}-${historyIndex}`}>
    <EditorChromeProvider value={previewState === "result"}>
    {/* eslint-disable-next-line react-hooks/static-components */}
    <TemplateComponent
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      content={buildFullContent(displayData, previewBusinessName, chat.businessSubType || chat.businessType, chat.description, chat.whatsapp) as any}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      design_token={liveToken as any}
      language={(chat.siteLanguage || "id") as any}
      viewMode="wizard"
      isEditorMode={previewState === "result"}
      editorChrome={previewState === "result"}
      onUpdateField={previewState === "result" ? handleInlineUpdate : undefined}
      onEditingStateChange={onEditingStateChange}
      arrivedSections={isStreamingLive ? arrivedSections : undefined}
      onSubmitLead={async () => { }}
    />
    </EditorChromeProvider>
    </PreviewErrorBoundary>
    </React.Suspense>
  ) : (
    <Wireframe
      businessName={chat.businessName}
      businessType={chat.businessType}
      businessSubType={chat.businessSubType}
      description={wireframeDescription}
      chatStage={chat.chatStage}
      designToken={streamedDesignToken ?? null}
      language={siteLang}
      logoUrl={chat.brandLogoUrl}
    />
  );

  return (
    <div className="h-full flex flex-col overflow-hidden relative bg-background">
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${isSwitchingTemplate ? "opacity-0 scale-[0.98] pointer-events-none" : "opacity-100 scale-100"}`} style={{
        filter: `blur(${previewBlurPx}px)`,
        transition: "filter 0.8s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s, transform 0.3s",
      }}>
        {fullPage ? (
          /* Full-page mode: render content directly, no device frame */
          <div ref={previewScrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-background" key={`fullpage-${regenCount}-${historyIndex}`}>
            <DevicePreviewFrame device="desktop" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
              {templatePreview}
            </DevicePreviewFrame>
          </div>
        ) : device.previewDevice === "mobile" ? (
          device.isMobile ? (
            /* Di perangkat mobile fisik: tampilkan preview full-frame tanpa border tiruan agar responsif terhadap keyboard */
            <div className="flex-1 min-h-0 w-full h-full overflow-hidden bg-background" key={`mobile-${regenCount}-${historyIndex}`}>
              <DevicePreviewFrame device="mobile" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
                {templatePreview}
              </DevicePreviewFrame>
            </div>
          ) : (
            /* Di perangkat desktop: tampilkan frame mockup smartphone yang realistis */
            <div className="flex-1 min-h-0 overflow-auto bg-background p-4 flex items-center justify-center" key={`mobile-${regenCount}-${historyIndex}`}>
              <div className="relative mx-auto my-auto h-[840px] w-[412px] max-w-full flex-shrink-0 rounded-[44px] border-[10px] border-slate-900 bg-slate-950 shadow-2xl ring-4 ring-slate-800">
                <div className="absolute left-1/2 top-3 z-50 h-4 w-28 -translate-x-1/2 rounded-full bg-slate-900" />
                <div className="relative z-10 h-full w-full overflow-hidden rounded-[34px] bg-white">
                  <DevicePreviewFrame device="mobile" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
                    {templatePreview}
                  </DevicePreviewFrame>
                </div>
                <div className="absolute bottom-2 left-1/2 z-50 h-1.5 w-28 -translate-x-1/2 rounded-full bg-slate-700" />
              </div>
            </div>
          )
        ) : device.previewDevice === "tablet" ? (
          device.isMobile ? (
            <div className="flex-1 min-h-0 w-full h-full overflow-hidden bg-background" key={`tablet-${regenCount}-${historyIndex}`}>
              <DevicePreviewFrame device="tablet" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
                {templatePreview}
              </DevicePreviewFrame>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto bg-background p-4 flex items-center justify-center" key={`tablet-${regenCount}-${historyIndex}`}>
              <div className="relative mx-auto my-auto h-[880px] w-[640px] max-w-full flex-shrink-0 rounded-[24px] border-8 border-slate-900 bg-slate-950 shadow-2xl ring-4 ring-slate-800">
                <div className="relative z-10 h-full w-full overflow-hidden rounded-[16px] bg-white">
                  <DevicePreviewFrame device="tablet" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
                    {templatePreview}
                  </DevicePreviewFrame>
                </div>
              </div>
            </div>
          )
        ) : (
          <div ref={previewScrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-background pb-8" key={`desktop-${regenCount}-${historyIndex}`}>
            <DevicePreviewFrame device="desktop" iframeRef={previewIframeRef} typography={liveToken?.typography} siteTheme={siteTheme}>
              {templatePreview}
            </DevicePreviewFrame>
          </div>
        )}
      </div>
      {isSwitchingTemplate && (
        <div className="absolute inset-0 z-30 overflow-hidden bg-background">
          <Wireframe
            businessName={chat.businessName}
            businessType={chat.businessType}
            businessSubType={chat.businessSubType}
            description={wireframeDescription}
            chatStage="name"
            language={siteLang}
            logoUrl={chat.brandLogoUrl}
          />
        </div>
      )}
    </div>
  );
}
