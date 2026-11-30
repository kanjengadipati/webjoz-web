"use client";

import React from "react";
import { Loader2, Square, Mic, ArrowRight } from "lucide-react";
import { AudioWaveform } from "../audio-waveform";
import { MicOnboardingHint } from "../mic-onboarding-hint";
import { getDynamicDescriptionPlaceholder } from "../helpers";

interface WizardChatInputProps {
  chat: {
    isRecording: boolean;
    isMicConnecting: boolean;
    isSpeaking: boolean;
    audioLevel: number;
    recordingDuration: number;
    sttLang: string;
    interimTranscript: string;
    toggleSttLang: () => void;
    stopRecording: () => void;
    cancelRecording: () => void;
    startRecording: () => void;
    inputRef: React.RefObject<HTMLInputElement | null>;
    inputValue: string;
    setInputValue: (val: string) => void;
    chatEndRef: React.RefObject<HTMLDivElement | null>;
    isAiTyping: boolean;
    isAnalyzingDescription: boolean;
    isProcessingAudio: boolean;
    awaitingNameConfirm: boolean;
    chatStage: string;
    messages: { widget?: string }[];
  };
  isKeyboardOpen: boolean;
  transcriptScrollRef: React.RefObject<HTMLDivElement | null>;
  handleSendText: (e: React.FormEvent) => void;
  locale?: string;
  t: (key: string, fallback?: string) => string;
}

export function WizardChatInput({
  chat,
  isKeyboardOpen,
  transcriptScrollRef,
  handleSendText,
  locale,
  t,
}: WizardChatInputProps) {
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);

  const rawVariants = t("dashboard.wizard.inputPlaceholderNameVariants") as unknown;
  const namePlaceholderVariants: string[] =
    Array.isArray(rawVariants) && rawVariants.length > 0
      ? (rawVariants as string[])
      : locale === "en"
      ? [
          "e.g. Amber Cafe & Roastery (Café)",
          "e.g. Apex Construction Co (Contractor)",
          "e.g. Alex Morgan (Portfolio)",
          "e.g. Studio Lumina Design (Design Studio)",
        ]
      : [
          "Cth: Kopi Kenanga (Toko Kopi)",
          "Cth: CV Jaya Bangun Persada (Kontraktor)",
          "Cth: Dimas Pratama (Portofolio)",
          "Cth: Studio Lensa Kreatif (Fotografer)",
        ];

  const descriptionPlaceholderVariants: string[] =
    locale === "en"
      ? [
          "e.g. Full-stack web developer with 5 yrs experience in React & Go (Enter to skip)",
          "e.g. Specialty coffee shop in Jakarta, dine-in & wholesale beans (Enter to skip)",
          "e.g. Freelance UI/UX designer & brand illustrator based in Bali (Enter to skip)",
          "e.g. Residential renovation & interior design contractor (Enter to skip)",
        ]
      : [
          "Contoh: Web developer 5 tahun berpengalaman di React & Go (Enter untuk lewati)",
          "Contoh: Jual kopi spesial di Jogja, melayani pesanan partai besar (Enter untuk lewati)",
          "Contoh: Desainer UI/UX & ilustrator lepas berbasis di Jakarta (Enter untuk lewati)",
          "Contoh: Jasa renovasi rumah & desain interior area Jabodetabek (Enter untuk lewati)",
        ];

  React.useEffect(() => {
    if (chat.chatStage !== "name" && chat.chatStage !== "description") return;
    const len =
      chat.chatStage === "description"
        ? descriptionPlaceholderVariants.length
        : namePlaceholderVariants.length;
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % len);
    }, 3200);
    return () => clearInterval(interval);
  }, [chat.chatStage, namePlaceholderVariants.length, descriptionPlaceholderVariants.length]);

  const currentNamePlaceholder =
    namePlaceholderVariants[placeholderIndex % namePlaceholderVariants.length] ||
    namePlaceholderVariants[0];

  const currentDescriptionPlaceholder =
    descriptionPlaceholderVariants[placeholderIndex % descriptionPlaceholderVariants.length] ||
    getDynamicDescriptionPlaceholder(locale);

  if (
    chat.chatStage === "type" ||
    chat.chatStage === "language" ||
    chat.chatStage === "mood" ||
    chat.chatStage === "portfolio-goal" ||
    chat.chatStage === "done"
  ) {
    return null;
  }

  const isBrandLogoStage = chat.chatStage === "brand-logo";
  const hasActiveConfirmCard = chat.messages.some(
    (m) => m.widget === "inference-confirm-card"
  );
  const isInputDisabled =
    chat.isAiTyping ||
    chat.isAnalyzingDescription ||
    chat.isProcessingAudio ||
    chat.awaitingNameConfirm ||
    hasActiveConfirmCard ||
    isBrandLogoStage;

  return (
    <div
      className={`shrink-0 px-4 pt-2 md:pt-2.5 md:pb-2 relative transition-all duration-150 ${
        isKeyboardOpen ? "pb-1.5" : "pb-2"
      }`}
    >
      {chat.isRecording || chat.isMicConnecting ? (
        <div className="flex flex-col gap-2.5 p-3 rounded-2xl bg-white/[0.04] border border-white/10 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between gap-3">
            {/* Status & Timer */}
            <div className="flex items-center gap-2 shrink-0">
              {chat.isMicConnecting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-slate-300 animate-spin shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    {t("dashboard.wizard.sttConnecting", "Menyiapkan mic...")}
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                  </span>
                  <span className="text-xs font-semibold text-slate-200 hidden sm:inline">
                    {t("dashboard.wizard.sttListening", "Mendengarkan...")}
                  </span>
                  <span className="text-xs font-mono font-bold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                    {Math.floor(chat.recordingDuration / 60)
                      .toString()
                      .padStart(2, "0")}
                    :{(chat.recordingDuration % 60).toString().padStart(2, "0")}
                  </span>
                </>
              )}
            </div>

            {/* Waveform Visualizer */}
            <div className="flex-1 flex justify-center min-w-0">
              <AudioWaveform
                isRecording={chat.isRecording}
                isConnecting={chat.isMicConnecting}
                isSpeaking={chat.isSpeaking}
                audioLevel={chat.audioLevel}
              />
            </div>

            {/* Language Toggle & Round Stop Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={chat.toggleSttLang}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 transition-all active:scale-95 cursor-pointer shadow-xs"
                title={
                  chat.sttLang === "id-ID"
                    ? "Bahasa: Indonesia (Klik untuk ganti ke English)"
                    : "Language: English (Click to switch to Bahasa Indonesia)"
                }
              >
                {chat.sttLang === "id-ID" ? "🇮🇩 ID" : "🇬🇧 EN"}
              </button>

              <button
                type="button"
                onClick={chat.stopRecording}
                className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-900 shadow-md hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
                title={t("dashboard.wizard.sttBtnDone", "Selesai")}
              >
                <Square className="w-3.5 h-3.5 fill-slate-900" />
              </button>
            </div>
          </div>

          {/* Bottom Action Row: Live Transcript + Selesai & Batal */}
          <div className="flex items-center justify-between pt-1 border-t border-white/10 gap-2">
            <div
              ref={transcriptScrollRef}
              className="text-[11px] text-slate-300 flex-1 font-medium overflow-x-auto whitespace-nowrap scroll-smooth flex items-center min-w-0 pr-1"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {chat.interimTranscript ? (
                <span className="text-slate-200 italic flex items-center gap-1">
                  &ldquo;{chat.interimTranscript}&rdquo;
                  {chat.isRecording && (
                    <span className="inline-block w-1.5 h-3 bg-slate-300 rounded-xs animate-pulse shrink-0 align-middle" />
                  )}
                </span>
              ) : (
                <span className="text-slate-400 shrink-0">
                  {t("dashboard.wizard.sttPromptGuide", "Ceritakan bisnis Anda...")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={chat.cancelRecording}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-200 px-2 py-1 transition-colors cursor-pointer"
              >
                {t("dashboard.wizard.sttBtnCancel", "Batal")}
              </button>
              <button
                type="button"
                onClick={chat.stopRecording}
                className="text-[11px] font-bold text-slate-900 bg-white hover:bg-slate-100 px-3 py-1 rounded-lg shadow transition-all active:scale-95 cursor-pointer"
              >
                {t("dashboard.wizard.sttBtnDone", "Selesai")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={isBrandLogoStage ? (e) => e.preventDefault() : handleSendText}
          className={`flex items-center rounded-full pl-4 pr-1.5 py-1.5 gap-2 transition-all ${
            isBrandLogoStage ? "opacity-40 cursor-not-allowed" : ""
          }`}
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <input
            ref={chat.inputRef}
            type="text"
            readOnly={isBrandLogoStage}
            onFocus={
              isBrandLogoStage
                ? (e) => e.target.blur()
                : () => {
                    setTimeout(() => {
                      window.scrollTo(0, 0);
                      chat.chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
                    }, 120);
                  }
            }
            value={isBrandLogoStage ? "" : chat.inputValue}
            onChange={isBrandLogoStage ? undefined : (e) => chat.setInputValue(e.target.value)}
            placeholder={
              chat.isRecording
                ? t("dashboard.wizard.sttListening", "Mendengarkan...")
                : chat.awaitingNameConfirm
                ? t("dashboard.wizard.nameConfirmPlaceholder", "Ketik 'ya' untuk lanjut, atau nama yang benar...")
                : chat.chatStage === "description"
                ? currentDescriptionPlaceholder
                : isBrandLogoStage
                ? t(
                    "dashboard.wizard.inputDisabledBrandLogo",
                    "Klik 'Buat website saya' di atas untuk melanjutkan..."
                  )
                : currentNamePlaceholder
            }
            autoFocus={!isBrandLogoStage}
            disabled={isInputDisabled}
            className={`flex-1 bg-transparent border-none py-1.5 text-base md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none disabled:opacity-50 min-w-0 ${
              isBrandLogoStage ? "cursor-not-allowed select-none" : ""
            }`}
            style={{ textOverflow: "ellipsis" }}
          />
          {chat.chatStage === "description" && (
            <div className="relative shrink-0 flex items-center">
              <MicOnboardingHint
                visible={!chat.isRecording && !chat.isProcessingAudio && !chat.isAnalyzingDescription}
              />
              <button
                type="button"
                onClick={chat.startRecording}
                disabled={isInputDisabled}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.12] transition-all disabled:opacity-30 shrink-0 active:scale-95 animate-mic-pulse cursor-pointer"
                title={t("dashboard.wizard.sttStartRecording", "Bicara dengan mic")}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={
              isInputDisabled ||
              (chat.chatStage === "name" && !chat.inputValue.trim())
            }
            className={`w-8 h-8 flex items-center justify-center rounded-full bg-[#e5e5e5] text-slate-900 hover:bg-white transition-all disabled:opacity-30 shrink-0 shadow-xs ${
              isBrandLogoStage ? "cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            {chat.isAnalyzingDescription ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" />
            )}
          </button>
        </form>
      )}
    </div>
  );
}

