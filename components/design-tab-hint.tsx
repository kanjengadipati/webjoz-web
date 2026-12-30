"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/context";

const STORAGE_KEY = "webjoz_editor_design_hint_seen";

/** One-time note shown the first time the Design tab is opened. */
export function DesignTabHint() {
  const { t } = useI18n();
  // The editor only renders this on the client, so storage can be read up front.
  const [show, setShow] = useState(() => {
    try { return !localStorage.getItem(STORAGE_KEY); } catch { return false; }
  });

  if (!show) return null;

  const dismiss = () => {
    setShow(false);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch { /* storage unavailable */ }
  };

  return (
    <div className="mb-3 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/10 p-2.5">
      <p className="flex-1 text-[11px] leading-snug text-sidebar-foreground">{t("dashboard.sitesEditor.designHintText")}</p>
      <button type="button" onClick={dismiss} className="shrink-0 text-[11px] font-bold text-primary cursor-pointer">
        {t("dashboard.sitesEditor.designHintClose")}
      </button>
    </div>
  );
}
