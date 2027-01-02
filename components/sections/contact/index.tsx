"use client";
import React from "react";
import { MapPin } from "lucide-react";
import type { ContactVariantProps } from "./types";

import { resolveVariant } from "../variant-meta";
import { CONTACT_VARIANTS } from "./variants";

export default function ContactSection(props: ContactVariantProps) {
  const showMap = props.contact?.show_map !== false;
  let variant = props.design_token?.layout?.section_variants?.contact ?? "classic-split";
  // overlay-map dibangun di sekitar peta; tanpa peta pakai layout form biasa.
  if (!showMap && variant === "overlay-map") variant = "classic-split";
  const Renderer = resolveVariant<ContactVariantProps>(CONTACT_VARIANTS, variant, "classic-split");
  const section = <Renderer {...props} linkSuggestions={props.linkSuggestions ?? ["whatsapp", "instagram", "facebook"]} language={props.language} />;

  const { isEditorMode, onUpdateField, language } = props;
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
