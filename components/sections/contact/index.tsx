"use client";
import React from "react";
import { MapPin } from "lucide-react";
import type { ContactVariantProps } from "./types";

import { useEditorChromeEnabled } from "../editor-chrome-context";
import { resolveVariant } from "../variant-meta";
import { CONTACT_VARIANTS } from "./variants";

export default function ContactSection(props: ContactVariantProps) {
  // Chrome hanya dimatikan di pratinjau wizard.
  const inWizardPreview = !useEditorChromeEnabled();
  const showMap = props.contact?.show_map !== false;
  let variant = props.design_token?.layout?.section_variants?.contact ?? "classic-split";
  // overlay-map dibangun di sekitar peta; tanpa peta pakai layout form biasa.
  if (!showMap && variant === "overlay-map") variant = "classic-split";
  const Renderer = resolveVariant<ContactVariantProps>(CONTACT_VARIANTS, variant, "classic-split");
  const section = <Renderer {...props} linkSuggestions={props.linkSuggestions ?? ["instagram", "facebook", "tiktok"]} language={props.language} />;

  const { isEditorMode, onUpdateField, language } = props;
  const c = props.contact;
  const noChannel = !c?.phone && !c?.email && !c?.address && !props.footer?.social_links?.length;
  if (inWizardPreview && noChannel) {
    return (
      <>
        {section}
        <p className="border-y border-dashed px-4 py-3 text-center text-sm" style={{ background: "var(--dt-surface)", color: "var(--dt-text)" }}>
          {language === "en"
            ? "The contacts above are samples and won't be published. Replace them with your WhatsApp number or email."
            : "Kontak di atas masih contoh dan tidak ikut terbit. Ganti dengan nomor WhatsApp atau email Anda."}
        </p>
      </>
    );
  }
  if (!isEditorMode || !onUpdateField) return section;

  const isEN = language === "en";
  return (
    <div className="relative">
      {section}
      <button
        type="button"
        className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
        onClick={(e) => {
          e.stopPropagation();
          onUpdateField("contact", "show_map", !showMap);
        }}
      >
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        {showMap ? (isEN ? "Hide map" : "Sembunyikan peta") : (isEN ? "Show map" : "Tampilkan peta")}
      </button>
    </div>
  );
}
