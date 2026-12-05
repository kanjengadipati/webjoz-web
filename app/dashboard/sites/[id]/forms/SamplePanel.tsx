"use client";

import React, { useRef } from "react";
import { useI18n } from "@/lib/i18n/context";
import {
  SAMPLE_LABEL_KEYS,
  confirmSample,
  listSamples,
  removeSamples,
  type SampleEntry,
} from "@/lib/sample-content";
import { getSectionLabel } from "../editor-utils";
import type { BaseSectionFormProps } from "./types";

interface SamplePanelProps {
  content: BaseSectionFormProps["content"];
  activeTab: string;
  updateField: BaseSectionFormProps["updateField"];
  onSelectSection?: (section: string) => void;
}

const buttonClass =
  "px-2 py-1 rounded-md border border-border text-[11px] font-semibold cursor-pointer transition-colors hover:bg-sidebar-muted";

/** Teks di dalam unit contoh, untuk mencari input yang menampilkannya. */
function textsOf(value: any): string[] {
  if (typeof value === "string") return value.trim() ? [value] : [];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value)
    .filter(([k]) => !k.startsWith("_") && k !== "id")
    .flatMap(([, v]) => textsOf(v));
}

/**
 * Daftar isi contoh yang belum ikut tayang: yang ada di section aktif bisa
 * diisi / dinyatakan benar / dihapus, sisanya jadi pintasan ke section-nya.
 */
export function SamplePanel({ content, activeTab, updateField, onSelectSection }: SamplePanelProps) {
  const { t, locale } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const doc = content as Record<string, any>;
  const entries = listSamples(doc);
  if (!entries.length) return null;

  // Info bayar & kirim tidak punya tab sendiri; formnya menempel di menu/katalog.
  const tabOf = (entry: SampleEntry) =>
    entry.section === "payments" ? (doc.menu ? "menu" : "catalog") : entry.section;

  const here = entries.filter((e) => tabOf(e) === activeTab);
  const elsewhere = new Map<string, number>();
  for (const e of entries) {
    const tab = tabOf(e);
    if (tab !== activeTab) elsewhere.set(tab, (elsewhere.get(tab) ?? 0) + 1);
  }

  const apply = (section: string, next: Record<string, any>) => {
    const prev = doc[section] ?? {};
    for (const key of new Set([...Object.keys(prev), ...Object.keys(next)])) {
      if (prev[key] !== next[key]) updateField(section, key, next[key]);
    }
  };

  const confirmMany = (targets: SampleEntry[]) => {
    const section = targets[0].section;
    apply(section, targets.reduce(confirmSample, doc[section]));
  };

  const focusInput = (entry: SampleEntry) => {
    const root = panelRef.current?.parentElement;
    if (!root) return;
    const base = `field-${entry.section}.${entry.path.join(".")}`;
    const unit = entry.path.reduce<any>((node, key) => node?.[key], doc[entry.section]);
    const texts = textsOf(unit);
    const inputs = Array.from(root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea"));
    const target =
      inputs.find((el) => el.id === base || (entry.path.length > 0 && el.id.startsWith(`${base}.`))) ??
      inputs.find((el) => texts.includes(el.value));
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
  };

  const priceEntries = here.filter((e) => e.key === "menu.prices" || e.key === "catalog.prices");

  return (
    <div
      ref={panelRef}
      className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 mb-3 space-y-2 text-[12px] text-sidebar-foreground"
    >
      <p className="font-semibold">{t("dashboard.sites.samplePanelTitle", undefined, { count: String(entries.length) })}</p>
      <p className="text-[11px] text-sidebar-muted-foreground leading-relaxed">{t("dashboard.sites.samplePanelDesc")}</p>

      {here.length > 0 && (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto">
          {here.map((entry) => (
            <li key={entry.id} className="rounded-lg border border-border bg-sidebar px-2.5 py-2 space-y-1.5">
              <p className="text-[10px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">
                {t("dashboard.sites.sampleBadge")} · {t(SAMPLE_LABEL_KEYS[entry.key])}
              </p>
              {entry.preview && <p className="truncate" title={entry.preview}>{entry.preview}</p>}
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={buttonClass} onClick={() => focusInput(entry)}>
                  {t("dashboard.sites.sampleFill")}
                </button>
                <button type="button" className={buttonClass} onClick={() => confirmMany([entry])}>
                  {t("dashboard.sites.sampleConfirm")}
                </button>
                <button
                  type="button"
                  className={`${buttonClass} text-red-500`}
                  onClick={() => apply(entry.section, removeSamples(doc[entry.section], [entry]))}
                >
                  {t("dashboard.sites.sampleRemove")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {priceEntries.length > 1 && (
        <button type="button" className={buttonClass} onClick={() => confirmMany(priceEntries)}>
          {t("dashboard.sites.sampleConfirmAll")}
        </button>
      )}

      {elsewhere.size > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">
            {t("dashboard.sites.sampleOtherSections")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[...elsewhere].map(([tab, count]) => (
              <button
                key={tab}
                type="button"
                disabled={!onSelectSection}
                className={buttonClass}
                onClick={() => onSelectSection?.(tab)}
              >
                {getSectionLabel(tab, locale)} ({count})
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
