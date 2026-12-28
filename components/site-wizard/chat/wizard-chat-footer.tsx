"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface WizardChatFooterProps {
  previewState: string;
  chatStage: string;
  isAnalyzingDescription: boolean;
  isAiTyping: boolean;
  messagesCount: number;
  inputValue: string;
  clock: Date;
  handleResetChat: () => void;
  locale?: string;
  t: (key: string, fallback?: string) => string;
}

export function WizardChatFooter({
  previewState,
  chatStage,
  isAnalyzingDescription,
  isAiTyping,
  messagesCount,
  inputValue,
  clock,
  handleResetChat,
  locale,
  t,
}: WizardChatFooterProps) {
  const isEN = locale === "en";
  // Reset menghapus seluruh chat dan pilihan, jadi butuh dua ketukan; kembali sendiri setelah 4 detik.
  const [confirmingReset, setConfirmingReset] = React.useState(false);
  React.useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmingReset]);
  React.useEffect(() => {
    setConfirmingReset(false);
  }, [chatStage, messagesCount]);
  return (
    <>
    <div className="px-5 pt-0.5 pb-1.5 shrink-0 flex items-center justify-between">
      <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
        <div
          className={`w-2 h-2 rounded-full shrink-0 transition-all duration-500 ${
            previewState === "loading" || isAnalyzingDescription
              ? "bg-primary animate-pulse"
              : "bg-slate-300"
          }`}
        />
        <span className="transition-all duration-300">
          {previewState === "wireframe" &&
            (chatStage === "name" ||
              chatStage === "description" ||
              chatStage === "type" ||
              chatStage === "mood" ||
              chatStage === "portfolio-goal" ||
              chatStage === "brand-logo") &&
            (isAnalyzingDescription
              ? t("dashboard.wizard.statusAnalyzingName", "AI menganalisis nama...")
              : t("dashboard.wizard.statusWaitingInput", "Menunggu input..."))}
          {previewState === "loading" &&
            t("dashboard.wizard.statusAiGenerating", "AI sedang generate...")}
          {previewState === "result" &&
            t("dashboard.wizard.statusPreviewReady", "Preview siap ✓")}
          {previewState === "wireframe" &&
            chatStage === "done" &&
            t("dashboard.wizard.statusPreparingAi", "Menyiapkan AI...")}
        </span>
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleResetChat}
          disabled={
            previewState === "loading" ||
            isAiTyping ||
            (chatStage === "name" && messagesCount <= 1 && !inputValue.trim())
          }
          className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-200 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer py-0.5 px-1 rounded-md active:scale-95"
          title={t("dashboard.wizard.resetChatTooltip", "Mulai ulang chat dari awal")}
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t("dashboard.wizard.resetChatBtn", "Reset Chat")}</span>
        </button>
        <span className="text-[11px] text-slate-500 hidden sm:inline" suppressHydrationWarning>
          {clock.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
        </span>
      </div>
    </div>
    <p className="px-5 pt-1 pb-2.5 text-center text-[10px] leading-snug text-slate-500/80 shrink-0">
      {t("dashboard.wizard.privacyNoticePrefix", isEN ? "By continuing, you agree to our" : "Dengan melanjutkan, Anda menyetujui")}{" "}
      <a href={isEN ? "/en/terms" : "/terms"} target="_blank" rel="noopener" className="underline hover:text-slate-300">
        {t("dashboard.wizard.privacyNoticeTerms", isEN ? "Terms & Conditions" : "Syarat & Ketentuan")}
      </a>{" "}
      {t("dashboard.wizard.privacyNoticeAnd", isEN ? "and" : "dan")}{" "}
      <a href={isEN ? "/en/privacy-policy" : "/privacy-policy"} target="_blank" rel="noopener" className="underline hover:text-slate-300">
        {t("dashboard.wizard.privacyNoticePolicy", isEN ? "Privacy Policy" : "Kebijakan Privasi")}
      </a>
      .
    </p>
    </>
  );
}

