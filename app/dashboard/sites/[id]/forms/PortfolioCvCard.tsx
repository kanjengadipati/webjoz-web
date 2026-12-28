"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import { resolveCv } from "@/lib/portfolio-cv";
import { CvUrlField, SIDEBAR_FIELD_CLASS } from "./shared";
import type { BaseSectionFormProps } from "./types";

/** Satu kartu CV portofolio; tampil di tab Header, About, dan Kontak dengan data yang sama. */
export function PortfolioCvCard({
  content,
  updateField,
  designToken,
}: Pick<BaseSectionFormProps, "content" | "updateField" | "designToken">) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const cv = resolveCv(content);
  const header = content.header as Record<string, any> | undefined;

  // Menulis ke header dan mengosongkan salinan lama, agar CV yang dihapus
  // tidak muncul lagi lewat fallback about/contact.
  const setUrl = (url: string) => {
    if (cv.label && !header?.cv_label) updateField("header", "cv_label", cv.label);
    updateField("header", "cv_url", url);
    if ((content.about as any)?.cv_url) updateField("about", "cv_url", "");
    if ((content.contact as any)?.cv_url) updateField("contact", "cv_url", "");
  };

  const setLabel = (label: string) => {
    if (cv.url && !header?.cv_url) setUrl(cv.url);
    updateField("header", "cv_label", label);
  };

  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-2.5">
      <p className="text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">
        CV / Resume
      </p>
      <p className="text-[10px] text-sidebar-subtle-foreground leading-snug">
        {isEN
          ? "One CV for the header, About and Contact. Anyone with the link can open the file, so check the personal details in it."
          : "Satu CV untuk Header, About, dan Kontak. Siapa pun yang punya tautannya bisa membuka file ini, jadi periksa data pribadi di dalamnya."}
      </p>
      <CvUrlField id="field-header.cv_url" value={header?.cv_url || cv.url} onChange={setUrl} />
      <div className="space-y-1">
        <label className="text-[10px] text-sidebar-muted-foreground block">
          {isEN ? "Button text" : "Teks tombol"}
        </label>
        <input
          id="field-header.cv_label"
          type="text"
          value={header?.cv_label ?? cv.label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={isEN ? "Download CV" : "Unduh CV"}
          className={`${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground placeholder-sidebar-subtle-foreground`}
        />
      </div>
      {designToken?.layout?.portfolio_goal === "clients" && (
        <p className="text-[10px] text-sidebar-subtle-foreground leading-snug">
          {isEN
            ? "Your goal is finding clients, so the header keeps the contact button. The CV still appears in sections that support it."
            : "Tujuan situs ini mencari klien, jadi tombol di header tetap tombol kontak. CV tetap tampil di section yang mendukungnya."}
        </p>
      )}
    </div>
  );
}
