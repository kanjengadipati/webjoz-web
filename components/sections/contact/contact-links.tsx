"use client";
import React from "react";
import { Globe, Mail, MapPin, Palette } from "lucide-react";
import { SOCIAL_PLATFORMS } from "../social-platforms";
import { useSocialEditing } from "./use-social-editing";
import InlineSocialEditor from "../footer/inline-social-editor";
import { safeHref } from "@/lib/safe-url";

export interface PreviewContactSample {
  links: string[];
  availability?: string;
}

const EXTRA: Record<string, { label: string; icon: React.ComponentType<{ size?: number }> }> = {
  behance: { label: "Behance", icon: Palette },
  dribbble: { label: "Dribbble", icon: Globe },
  maps: { label: "Google Maps", icon: MapPin },
  email: { label: "Email", icon: Mail },
};

const platformDef = (key: string) =>
  SOCIAL_PLATFORMS[key.toLowerCase()] ?? EXTRA[key.toLowerCase()] ?? { label: key, icon: Globe };

interface Props {
  /** footer.social_links: satu-satunya tempat tautan disimpan. */
  links?: Array<{ platform: string; url: string }>;
  /** Contoh di preview wizard, tidak pernah disimpan. */
  sample?: PreviewContactSample;
  /** Platform yang ditawarkan di editor bila belum diisi. */
  suggestions?: string[];
  onUpdateField?: (section: string, key: string, value: unknown) => void;
  isEditorMode?: boolean;
  onEditingStateChange?: (isEditing: boolean) => void;
  language?: string;
  center?: boolean;
  /** Varian yang sudah menampilkan tautannya sendiri: di sini cukup tombol tambah dan contoh. */
  hideFilled?: boolean;
}

const chip = "inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold";
const chipStyle: React.CSSProperties = { border: "1px solid color-mix(in srgb, var(--dt-primary) 25%, transparent)", color: "var(--dt-text)", textDecoration: "none" };

export default function ContactLinks({ links = [], sample, onUpdateField, isEditorMode, onEditingStateChange, language, center, hideFilled }: Props) {
  const editing = useSocialEditing(isEditorMode, onUpdateField, onEditingStateChange);
  const isEN = language === "en";

  // Varian dengan daftar sendiri mengedit di daftar itu; di sini hanya bila belum ada tautan.
  const showEditor = !!editing && (!hideFilled || links.length === 0);
  const filled = hideFilled || editing ? [] : links.filter((l) => safeHref(l.url, ""));
  if (!sample && filled.length === 0 && !showEditor) return null;

  return (
    <div className={`flex flex-col gap-3 my-5 ${center ? "items-center" : "items-start"}`}>
      {sample && (
        <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--dt-text-muted)" }}>
          {isEN ? "Have something in mind? Let's talk." : "Ada yang ingin dibicarakan? Yuk ngobrol."}
        </p>
      )}
      {sample?.availability && (
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "color-mix(in srgb, var(--dt-primary) 14%, transparent)", color: "var(--dt-text)" }}>
          {sample.availability}
        </span>
      )}
      <div className={`flex flex-wrap items-center gap-2 ${center ? "justify-center" : ""}`}>
        {filled.map((l, i) => {
          const def = platformDef(l.platform);
          const Icon = def.icon;
          return (
            <a key={i} href={safeHref(l.url, "")} target="_blank" rel="noopener noreferrer" className={chip} style={chipStyle}>
              <Icon size={15} />
              {def.label}
            </a>
          );
        })}
        {sample?.links.map((key) => {
          const def = platformDef(key);
          const Icon = def.icon;
          return (
            <span key={key} className={chip} style={chipStyle}>
              <Icon size={15} />
              {def.label}
            </span>
          );
        })}
      </div>
      {showEditor && editing && (
        <InlineSocialEditor
          links={links}
          onUpdateField={editing.onUpdateField}
          onEditingStateChange={editing.onEditingStateChange}
          isEditorMode
          modal
          pill
        />
      )}
    </div>
  );
}
