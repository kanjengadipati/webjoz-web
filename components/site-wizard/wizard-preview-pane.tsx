"use client";

import { useAuthToken } from "@/lib/auth-store";
/* eslint-disable react-hooks/refs */

import React from "react";
import {
  ArrowRight,
  ChevronLeft,
  Monitor,
  Palette,
  Pencil,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { MoonIcon, SunIcon } from "webjoz-ui";
import { resolveSiteTheme } from "@/components/templates/helpers";
import { SparkleGenAI } from "@/components/sparkle-icon";
import { PreviewCanvas } from "./preview-canvas";
import { LoadingModal } from "./loading-modal";
import { RecommendationDropdown } from "./recommendation-dropdown";
import { WizardSuccessToast } from "./success-toast";
import type { useWizardChat } from "./use-wizard-chat";
import type { useWizardPreview } from "./use-wizard-preview";
import type { useWizardDevice } from "./use-wizard-device";
import type { useThemeDraft } from "./use-theme-draft";

export interface WizardPreviewPaneProps {
  chat: ReturnType<typeof useWizardChat>;
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  themeDraft: ReturnType<typeof useThemeDraft>;
  themeSheetOpen: boolean;
  setThemeSheetOpen: (open: boolean) => void;
  desktopBrandPanelOpen?: boolean;
  setDesktopBrandPanelOpen?: (open: boolean) => void;
  showEditPublishHint: boolean;
  setShowEditPublishHint: (val: boolean) => void;
  isIndonesian: boolean;
  showRekomendasiHint: boolean;
  setShowRekomendasiHint: (val: boolean) => void;
  setRegenModalOpen: (open: boolean) => void;
  isInlineEditing: boolean;
  setIsInlineEditing: (val: boolean) => void;
  previewContainerRef: React.RefObject<HTMLDivElement | null>;
  writtenCharCount: number;
  sectionSnippet: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loadingPlan: { steps: any[] };
  successModalOpen: boolean;
  setSuccessModalOpen: (open: boolean) => void;
  handleGoToEditor: () => Promise<void>;
  onBack?: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, fallback?: any) => any;
}

export function WizardPreviewPane({
  chat,
  preview,
  device,
  themeDraft,
  themeSheetOpen,
  setThemeSheetOpen,
  desktopBrandPanelOpen = false,
  setDesktopBrandPanelOpen,
  showEditPublishHint,
  setShowEditPublishHint,
  isIndonesian,
  showRekomendasiHint,
  setShowRekomendasiHint,
  setRegenModalOpen,
  isInlineEditing,
  setIsInlineEditing,
  previewContainerRef,
  writtenCharCount,
  sectionSnippet,
  loadingPlan,
  successModalOpen,
  setSuccessModalOpen,
  handleGoToEditor,
  onBack,
  t,
}: WizardPreviewPaneProps) {
  const token = useAuthToken();
  return (
      <div
        className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background transition-all duration-300 ease-out absolute inset-0 z-30 md:relative md:inset-auto md:z-0 md:translate-x-0 ${device.isMobile
              ? device.mobileScreen === "preview" || device.mobileScreen === "loading"
                ? "translate-x-0"
                : "translate-x-full"
              : device.mobilePreviewOpen
                ? "translate-x-0"
                : "translate-x-full"
            }`}
      >
        <div className="h-12 flex items-center px-4 gap-3 shrink-0" style={{ background: "#111318", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          {preview.previewState === "result" && !desktopBrandPanelOpen && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={isIndonesian ? "Kembali" : "Back"}
              className="hidden md:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-slate-300 hover:bg-white/15 hover:text-white transition-all cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <div className="hidden md:flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.06] p-0.5">
            <button
              type="button"
              onClick={() => device.setPreviewDevice("desktop")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "desktop" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau desktop" : "Desktop preview"}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => device.setPreviewDevice("tablet")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "tablet" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau tablet" : "Tablet preview"}
            >
              <Tablet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => device.setPreviewDevice("mobile")}
              className={`flex h-6 w-8 items-center justify-center rounded-md text-[12px] transition-all cursor-pointer ${device.previewDevice === "mobile" ? "bg-white/20 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"}`}
              aria-label={isIndonesian ? "Pratinjau mobile" : "Mobile preview"}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Preview Dark / Light Mode Toggle */}
          {preview.previewState === "result" && (() => {
            const activeToken =
              themeDraft.previewToken ??
              preview.previewData?.design_token ??
              preview.streamedDesignToken;
            const previewIsDark = resolveSiteTheme(activeToken as any) === "dark";
            const toggleLabel = previewIsDark
              ? (isIndonesian ? "Mode Terang" : "Light Mode")
              : (isIndonesian ? "Mode Gelap" : "Dark Mode");
            return (
              <button
                type="button"
                onClick={() => {
                  const nextThemeMode = previewIsDark ? "light" : "dark";
                  themeDraft.applyNow({ theme_mode: nextThemeMode });
                }}
                title={toggleLabel}
                aria-label={toggleLabel}
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
              >
                {previewIsDark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
                <span className="hidden sm:inline">{previewIsDark ? (isIndonesian ? "Terang" : "Light") : (isIndonesian ? "Gelap" : "Dark")}</span>
              </button>
            );
          })()}

          {preview.layoutOptionCount > 1 && preview.previewState === "result" && (
            <div className="relative z-50 shrink-0">
              <RecommendationDropdown
                options={preview.layoutOptions}
                activeIndex={preview.layoutOptionIndex}
                designToken={preview.previewData?.design_token}
                heroImageUrl={
                  preview.previewData?.content?.hero?.image_url ||
                  preview.previewData?.content?.hero?.images?.[0]?.url ||
                  (preview.streamedSections?.hero as Record<string, any> | undefined)?.image_url
                }
                siteName={chat.businessName || preview.previewData?.content?.hero?.title}
                onSelect={(idx) => {
                  setShowRekomendasiHint(false);
                  preview.selectLayoutOption(idx);
                }}
                onOpenChange={(open) => {
                  if (open) setShowRekomendasiHint(false);
                }}
              />
              {showRekomendasiHint && (
                <div className="absolute top-full left-0 mt-3 w-[220px] animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="relative bg-[#1a1d24] border border-white/10 rounded-2xl p-3 shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
                    <div className="absolute -top-1.5 left-6 w-3 h-3 bg-[#1a1d24] border-l border-t border-white/10 rotate-45" />
                    <button
                      type="button"
                      onClick={() => setShowRekomendasiHint(false)}
                      aria-label={isIndonesian ? "Tutup" : "Close"}
                      className="absolute top-2 right-2 text-slate-500 hover:text-white p-0.5 rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <p className="text-xs font-bold text-slate-100 leading-tight pr-5">{t("dashboard.wizard.rekomendasiHintTitle", "Coba tampilan lain")}</p>
                    <p className="text-[11px] text-slate-400 leading-snug mt-1">{t("dashboard.wizard.rekomendasiHintDesc", "Pilih rekomendasi tampilan lainnya lewat menu ini.")}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 min-w-0">
            {preview.previewState === "loading" && (
              <span className="ml-auto text-[10px] font-semibold text-slate-300 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full w-fit block">Draft Preview</span>
            )}
            {preview.previewState === "result" && (
              <span className="hidden sm:block ml-auto text-[10px] font-semibold text-slate-200 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full w-fit">Live Preview</span>
            )}
          </div>

          {/* Single AI regenerate action (replaces the per-text refresh icon) */}
          {preview.previewState === "result" && (
            <button
              type="button"
              onClick={() => setRegenModalOpen(true)}
              title={t("dashboard.wizard.btnRegenAi", "Regenerate dengan AI")}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-200 border border-white/10 bg-white/[0.06] transition-all hover:bg-white/10 hover:border-white/20 hover:text-white active:scale-95 cursor-pointer"
            >
              <SparkleGenAI className="h-3 w-3" />
              <span className="hidden sm:inline">{t("dashboard.wizard.btnRegenAi", "Regenerate dengan AI")}</span>
            </button>
          )}
        </div>

        <div
          className="flex-1 overflow-hidden relative bg-background"
          ref={previewContainerRef}
          style={{ paddingBottom: device.isMobile && themeSheetOpen ? "45dvh" : undefined }}
        >
          <PreviewCanvas
            chat={chat}
            preview={preview}
            device={device}
            themeDraft={themeDraft}
            onGoToEditor={handleGoToEditor}
            onRegenRequest={() => setRegenModalOpen(true)}
            onEditingStateChange={setIsInlineEditing}
          />

          {preview.previewState === "loading" && !device.isMobile && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/10">
              <LoadingModal loadingStep={preview.loadingStep} progressPercent={preview.smoothProgress} businessType={chat.businessType} businessName={chat.businessName} charCount={writtenCharCount} sectionSnippet={sectionSnippet} stepElapsed={preview.stepElapsed} streamDone={preview.streamDone} steps={loadingPlan.steps} />
            </div>
          )}

          {preview.previewState === "loading" && device.isMobile && (
            <div className="absolute inset-0 z-40 bg-black/10">
              <LoadingModal loadingStep={preview.loadingStep} progressPercent={preview.smoothProgress} businessType={chat.businessType} businessName={chat.businessName} center stepElapsed={preview.stepElapsed} streamDone={preview.streamDone} steps={loadingPlan.steps} />
            </div>
          )}

          {preview.previewState === "result" && !(device.isMobile && device.mobileScreen === "preview") && (
            <div className="flex absolute bottom-6 right-6 z-40 gap-2.5 items-end">
              {/* Toggle Brand Panel */}
              <button
                type="button"
                onClick={() => setDesktopBrandPanelOpen?.(!desktopBrandPanelOpen)}
                className="flex items-center gap-2.5 rounded-full bg-[#1a1d24]/95 backdrop-blur-md border border-white/15 px-4 py-3 text-sm font-bold text-white shadow-[0_14px_35px_rgba(0,0,0,0.35)] transition-all hover:bg-[#232730] hover:border-white/25 active:scale-95 cursor-pointer"
              >
                <span className="flex items-center -space-x-1.5" aria-hidden="true">
                  <span className="h-3.5 w-3.5 rounded-full border border-[#1a1d24]" style={{ background: themeDraft.previewToken?.palette?.primary ?? preview.previewData?.design_token?.palette?.primary ?? "#1e4d3b" }} />
                  <span className="h-3.5 w-3.5 rounded-full border border-[#1a1d24]" style={{ background: themeDraft.previewToken?.palette?.accent ?? preview.previewData?.design_token?.palette?.accent ?? "#ea8a3c" }} />
                  <span className="h-3.5 w-3.5 rounded-full border border-[#1a1d24]" style={{ background: themeDraft.previewToken?.palette?.background ?? preview.previewData?.design_token?.palette?.background ?? "#e7dfcf" }} />
                </span>
                <span>
                  {desktopBrandPanelOpen
                    ? t("dashboard.wizard.btnCloseBrandPanel", isIndonesian ? "Tutup panel" : "Close panel")
                    : t("dashboard.wizard.btnEditColorsFont", isIndonesian ? "Ubah warna & font" : "Edit colors & font")}
                </span>
              </button>

              {/* Edit & Publikasikan */}
              <div className="relative">
                {showEditPublishHint && (
                  <div className="absolute bottom-full right-0 mb-3 z-50 pointer-events-auto animate-in fade-in slide-in-from-bottom-2 duration-300 w-[240px]">
                    <div className="relative bg-[#1a1d24] border border-white/10 text-slate-200 rounded-2xl p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.6)] backdrop-blur-md">
                      <button
                        type="button"
                        onClick={() => setShowEditPublishHint(false)}
                        className="absolute top-2.5 right-2.5 text-slate-500 hover:text-white transition-colors p-0.5 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                          <Pencil className="w-3.5 h-3.5 text-slate-200" />
                        </div>
                        <div className="space-y-1 pr-3">
                          <p className="text-xs font-bold text-slate-100 leading-tight">
                            {t("dashboard.wizard.editPublishHintTitle", "Bebas atur & sesuaikan!")}
                          </p>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {t("dashboard.wizard.editPublishHintDesc", "Bisa full edit, ubah tampilan, atau hapus section di Editor.")}
                          </p>
                          {!token && (
                            <p className="text-[11px] font-semibold text-slate-200 leading-snug">
                              {t("dashboard.wizard.guestSaveNote", "Daftar gratis untuk menyimpan & mengedit.")}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="absolute -bottom-1.5 right-[28px] w-3 h-3 bg-[#1a1d24] border-r border-b border-white/10 transform rotate-45" />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => { setShowEditPublishHint(false); handleGoToEditor(); }}
                  className="btn-primary flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold shadow-[0_14px_35px_rgba(0,0,0,0.25)] transition-all hover:scale-105 active:scale-95"
                >
                  <Pencil className="h-4 w-4" />
                  {t("dashboard.wizard.btnEditPublish", "Edit & Publikasikan")}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

            </div>
          )}

          <WizardSuccessToast
            open={successModalOpen}
            onDismiss={() => setSuccessModalOpen(false)}
            onGoToEditor={() => { setSuccessModalOpen(false); handleGoToEditor(); }}
            containerRef={previewContainerRef}
            // Di atas MobileActionBar (mobile) atau deretan tombol kanan bawah (desktop)
            bottomOffset={device.isMobile ? 88 : 64}
          />
        </div>
      </div>
  );
}
