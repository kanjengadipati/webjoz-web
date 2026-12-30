"use client";

import { useAuthToken } from "@/lib/auth-store";

import React, { useEffect, useState } from "react";
import { Palette, Pencil } from "lucide-react";
import { useWizardPreview } from "./use-wizard-preview";
import { useWizardDevice } from "./use-wizard-device";
import { useI18n } from "@/lib/i18n/context";
import { BottomNavBar, type BottomNavItem } from "webjoz-ui";

interface MobileActionBarProps {
  preview: ReturnType<typeof useWizardPreview>;
  device: ReturnType<typeof useWizardDevice>;
  onGoToEditor: () => void;
  onOpenTheme: () => void;
  showEditPublishHint?: boolean;
  successModalOpen?: boolean;
  rekomendasiHintOpen?: boolean;
  onDismissEditHint?: () => void;
  isInlineEditing?: boolean;
}

/** Tooltip bubble — reused for both edu tooltip and hints */
// A span, not a button: the bubble is rendered inside the action bar's buttons.
function TooltipBubble({ title, desc, note, onClose, alignStart }: { title: string; desc: string; note?: string; onClose?: () => void; alignStart?: boolean }) {
  return (
    // alignStart: for the leftmost item, grow to the right so the bubble stays on screen.
    <div className="w-max" style={alignStart ? { transform: "translateX(calc(50% - 28px))" } : undefined}>
    <div className="animate-in fade-in slide-in-from-bottom-1 duration-300">
      <div className="relative bg-[#1a2236] border border-white/20 rounded-xl px-3 py-2 shadow-lg whitespace-nowrap text-center pointer-events-auto">
        {onClose && (
          <span
            role="button"
            tabIndex={0}
            aria-label="OK"
            onClick={(e) => { e.stopPropagation(); e.preventDefault(); onClose(); }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); e.preventDefault(); onClose(); } }}
            className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-[#1a2236] text-[11px] text-slate-300 cursor-pointer"
          >
            ×
          </span>
        )}
        <p className="text-[11px] font-semibold text-white leading-snug">{title}</p>
        <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{desc}</p>
        {note && <p className="text-[10px] font-semibold text-white mt-0.5 leading-snug">{note}</p>}
        <div
          className={`absolute top-full -translate-x-1/2 w-0 h-0 ${alignStart ? "left-7" : "left-1/2"}`}
          style={{ borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "6px solid rgba(255,255,255,0.2)" }}
        />
      </div>
    </div>
    </div>
  );
}

export function MobileActionBar({
  preview,
  device,
  onGoToEditor,
  onOpenTheme,
  showEditPublishHint = false,
  successModalOpen = false,
  rekomendasiHintOpen = false,
  onDismissEditHint,
  isInlineEditing = false,
}: MobileActionBarProps) {
  const token = useAuthToken();
  const { t, locale } = useI18n();
  const isEN = locale === "en";

  // Show "Tema" edu tooltip only on first visit
  const [showTemaHint, setShowTemaHint] = useState(false);
  useEffect(() => {
    if (!device.isMobile || device.mobileScreen !== "preview" || preview.previewState !== "result") return;
    // Wait until the success toast and the Edit & Publish hint are gone.
    if (successModalOpen || showEditPublishHint || rekomendasiHintOpen) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!localStorage.getItem("wiz_tema_hint_seen")) {
        timer = setTimeout(() => setShowTemaHint(true), 1000);
      }
    } catch { /* localStorage unavailable */ }
    return () => {
      clearTimeout(timer);
      setShowTemaHint(false);
    };
  }, [device.isMobile, device.mobileScreen, preview.previewState, successModalOpen, showEditPublishHint, rekomendasiHintOpen]);

  if (!device.isMobile || device.mobileScreen !== "preview" || preview.previewState !== "result") {
    return null;
  }

  const temaLabel = t("dashboard.wizard.theme.openPanelShort", isEN ? "Colors & Font" : "Warna & Font");
  const editLabel = t("dashboard.wizard.btnEditPublish", "Edit & Publish");

  const activePalette = preview.previewData?.design_token?.palette ?? preview.streamedDesignToken?.palette;
  const dotPrimary = activePalette?.primary ?? "#1e4d3b";
  const dotAccent = activePalette?.accent ?? "#ea8a3c";
  const dotBg = activePalette?.background ?? "#e7dfcf";
  const PaletteDotsIcon: React.FC<{ className?: string }> = () => (
    <span className="flex items-center -space-x-1" aria-hidden="true">
      <span className="h-4 w-4 rounded-full ring-2 ring-[#1c1c1e]" style={{ background: dotPrimary }} />
      <span className="h-4 w-4 rounded-full ring-2 ring-[#1c1c1e]" style={{ background: dotAccent }} />
      <span className="h-4 w-4 rounded-full ring-2 ring-[#1c1c1e]" style={{ background: dotBg }} />
    </span>
  );

  // Hint tooltips above center and right items
  const editPublishHintNode = showEditPublishHint ? (
    <TooltipBubble
      onClose={onDismissEditHint}
      title={t("dashboard.wizard.mobileEditPublishHintTitle", "✏️ Bebas atur & sesuaikan!")}
      desc={t("dashboard.wizard.mobileEditPublishHintDesc", "Full edit, ubah, atau hapus section")}
      note={token ? undefined : t("dashboard.wizard.guestSaveNote", "Daftar gratis untuk menyimpan & mengedit.")}
    />
  ) : undefined;

  // Edu tooltip for Branding (first visit)
  const temaTooltipNode = showTemaHint ? (
    <TooltipBubble
      onClose={() => {
        setShowTemaHint(false);
        try { localStorage.setItem("wiz_tema_hint_seen", "1"); } catch { /* noop */ }
      }}
      alignStart
      title={t("dashboard.wizard.temaHintTitle", "🎨 Branding Website")}
      desc={t("dashboard.wizard.temaHintDesc", "Atur warna & font sesuai brand kamu")}
    />
  ) : undefined;

  // Center: pill-shaped "Edit & Publish" button (not the standard Plus FAB)
  const centerContent = (
    <button
      type="button"
      onClick={onGoToEditor}
      className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
    >
      <div className="h-12 px-5 rounded-full bg-white text-black flex items-center justify-center gap-2 shadow-lg ring-4 ring-[#1c1c1e] group-hover:scale-105 transition-all whitespace-nowrap">
        <Pencil className="size-4 stroke-[2] shrink-0" />
        <span className="text-[13px] font-bold">{editLabel}</span>
      </div>
      {editPublishHintNode && (
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 pointer-events-none z-10">
          {editPublishHintNode}
        </div>
      )}
    </button>
  );

  // Item samping: hanya "Branding". BottomNavBar menjaga pill "Edit & Publish" tetap
  // di tengah (spacer otomatis).
  const sideItems: BottomNavItem[] = [
    {
      id: "tema",
      icon: PaletteDotsIcon,
      label: temaLabel,
      active: true,
      onClick: () => {
        setShowTemaHint(false);
        try { localStorage.setItem("wiz_tema_hint_seen", "1"); } catch { /* noop */ }
        onOpenTheme();
      },
      tooltip: temaTooltipNode,
    },
  ];

  return (
    <div
      className={`absolute bottom-0 left-0 right-0 z-50 transition-all duration-300 ease-out ${
        isInlineEditing ? "translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
      }`}
    >
      <BottomNavBar
        className="relative inset-auto"
        ariaLabel="Wizard actions"
        centerLabel={editLabel}
        onCenterPress={onGoToEditor}
        centerContent={centerContent}
        items={sideItems}
      />
    </div>
  );
}
