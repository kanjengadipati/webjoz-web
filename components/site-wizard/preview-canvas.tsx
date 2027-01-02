"use client";

import { showExampleContactLinks, showExampleSections } from "@/lib/preview-examples";
import { fallbackItemsToSeed, isExampleSection } from "@/lib/preview-inline-edit";
import React from "react";
import { useTaxonomyV2 } from "@/hooks/use-taxonomy";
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
import type { useThemeDraft } from "./use-theme-draft";
import { sampleTextMarks, withRealTestimonial } from "@/lib/sample-content";
import AddTestimonialDialog from "./add-testimonial-dialog";
import { EditorChromeProvider, PreviewEditProvider, SampleMarksProvider, AddTestimonialProvider } from "@/components/sections/editor-chrome-context";

interface PreviewCanvasProps {
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  themeDraft?: ReturnType<typeof useThemeDraft>;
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

export function PreviewCanvas({ chat, preview, device, themeDraft, onRegenRequest, onEditingStateChange }: PreviewCanvasProps) {
  const { locale } = useI18n();
  const { getIndustry } = useTaxonomyV2(locale === "en" ? "en" : "id");
  const previewContactLinks = chat.industryId ? getIndustry(chat.industryId)?.preview?.contact_links : undefined;

  const handleInlineRegen = React.useCallback(() => {
    onRegenRequest?.();
  }, [onRegenRequest]);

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

  // Edit langsung: teks dan foto, hanya setelah hasil jadi.
  const canEdit = previewState === "result" && !!previewData;
  // Handler stabil: section yang di-memo boleh menyimpan referensinya.
  const inlineUpdateRef = React.useRef<(section: string, key: string, value: unknown) => void>(() => { });
  const handleInlineUpdate = React.useCallback(
    (section: string, key: string, value: unknown) => inlineUpdateRef.current(section, key, value),
    [],
  );
  React.useEffect(() => {
    inlineUpdateRef.current = (section, key, value) => {
      if (!canEdit || !previewData) return;
      const stored = previewData.content as Record<string, Record<string, unknown> | undefined>;
      if (section !== "works" && section !== "testimonials" && isExampleSection(stored[section])) return;
      // Nama usaha, WhatsApp, dan email juga dipakai di luar previewData (header, tombol, simpan).
      const text = typeof value === "string" ? value.trim() : "";
      if (key === "brand_name") {
        if (text) chat.setBusinessName(text);
        return;
      }
      if (section === "contact" && key === "phone" && text) chat.setWhatsapp(text);
      if (section === "contact" && key === "email") chat.setEmail(text);

      const shown = buildFullContent(previewData, chat.businessName, chat.businessSubType || chat.businessType, chat.description, chat.whatsapp);
      const seed = fallbackItemsToSeed(stored, shown as unknown as typeof stored, section, key);
      if (seed) preview.updateField(section, "items", seed);
      preview.updateField(section, key, value);
    };
  });

  const previewEdit = React.useMemo(
    () => (canEdit ? { onUpdateField: handleInlineUpdate, onEditingStateChange } : null),
    [canEdit, handleInlineUpdate, onEditingStateChange],
  );

  const [addingTestimonial, setAddingTestimonial] = React.useState(false);
  const openAddTestimonial = React.useCallback(() => setAddingTestimonial(true), []);
  const saveTestimonial = (input: { name: string; quote: string; role: string }) => {
    setAddingTestimonial(false);
    const stored = (previewData?.content as Record<string, unknown> | undefined)?.testimonials;
    preview.updateField("testimonials", "items", withRealTestimonial(stored, input));
    preview.updateField("testimonials", "_is_example", false);
  };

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

  const shownContent = showExampleContactLinks(showExampleSections(buildFullContent(displayData, previewBusinessName, chat.businessSubType || chat.businessType, chat.description, chat.whatsapp)), `${chat.businessType} ${chat.businessSubType}`, previewContactLinks);

  const templatePreview = TemplateComponent ? (
    <React.Suspense fallback={null}>
    <PreviewErrorBoundary resetKey={`${liveTemplateId}-${regenCount}-${historyIndex}`}>
    {/* Tampil seperti website jadi; teks dan foto bisa diedit, struktur di Editor. */}
    <EditorChromeProvider value={false}>
    <PreviewEditProvider value={previewEdit}>
    <AddTestimonialProvider value={canEdit ? openAddTestimonial : null}>
    <SampleMarksProvider value={sampleTextMarks(shownContent)}>
    {/* eslint-disable-next-line react-hooks/static-components */}
    <TemplateComponent
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      content={shownContent as any}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      design_token={liveToken as any}
      language={(chat.siteLanguage || "id") as any}
      viewMode="wizard"
      isEditorMode={false}
      editorChrome={false}
      // Adapter di komponen section menulis lewat prop ini; tampilannya tetap publik.
      onUpdateField={handleInlineUpdate}
      arrivedSections={isStreamingLive ? arrivedSections : undefined}
      onSubmitLead={async () => { }}
    />
    </SampleMarksProvider>
    </AddTestimonialProvider>
    </PreviewEditProvider>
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
        {device.previewDevice === "mobile" ? (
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
      {addingTestimonial && canEdit && (
        <AddTestimonialDialog isEN={locale === "en"} onClose={() => setAddingTestimonial(false)} onSubmit={saveTestimonial} />
      )}
    </div>
  );
}
