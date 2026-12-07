"use client";

import React, { useEffect, useState } from "react";
import { Zap, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

interface MicOnboardingHintProps {
  onDismiss?: () => void;
  visible: boolean;
}

const STORAGE_KEY = "webjoz_wizard_mic_hint_seen";

export function MicOnboardingHint({ onDismiss, visible }: MicOnboardingHintProps) {
  const { t, locale } = useI18n();
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShouldShow(false);
      return;
    }
    const hasSeen = localStorage.getItem(STORAGE_KEY);
    if (!hasSeen) {
      setShouldShow(true);
    }
  }, [visible]);

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setShouldShow(false);
    onDismiss?.();
  };

  if (!shouldShow) return null;

  return (
    <div className="absolute bottom-[calc(100%+12px)] right-[-24px] w-[250px] max-w-[calc(100vw-40px)] z-30 animate-in fade-in slide-in-from-bottom-2 duration-300 pointer-events-auto">
      <div className="relative bg-[#1a1d24] border border-white/10 text-slate-200 rounded-2xl p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.6)] backdrop-blur-md">
        {/* Close button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-2.5 right-2.5 text-slate-500 hover:text-white transition-colors p-0.5 rounded cursor-pointer"
          aria-label={locale === "en" ? "Close hint" : "Tutup hint"}
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-start gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-3.5 h-3.5 text-slate-200 fill-slate-200" />
          </div>
          <div className="space-y-1 pr-3">
            <p className="text-xs font-bold text-slate-100 leading-tight">
              {t("dashboard.wizard.micHintTitle", "Bicara lebih cepat dengan AI")}
            </p>
            <p className="text-[11px] text-slate-400 leading-snug">
              {t("dashboard.wizard.micHintDesc", "Tekan tombol mic untuk menjelaskan bisnis Anda.")}
            </p>
            <p className="text-[10px] text-slate-500 leading-snug">
              {locale === "en"
                ? "Audio is processed in your browser and not stored on our servers."
                : "Audio diproses di browser dan tidak disimpan di server."}
            </p>
          </div>
        </div>

        {/* Pointer Arrow pointing directly to the center of the Mic Button */}
        <div className="absolute -bottom-1.5 right-[33px] w-3 h-3 bg-[#1a1d24] border-r border-b border-white/10 transform rotate-45" />
      </div>
    </div>
  );
}

export function markMicHintAsSeen() {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, "true");
  }
}
