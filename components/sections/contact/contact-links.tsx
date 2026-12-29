"use client";
import React, { useState } from "react";
import { Globe, Mail, MapPin, Palette, Plus } from "lucide-react";
import { SOCIAL_PLATFORMS } from "../social-platforms";
import { useShowEditorOnly } from "../editor-chrome-context";
import { normalizeWebUrl, safeHref } from "@/lib/safe-url";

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

export default function ContactLinks({ links = [], sample, suggestions = [], onUpdateField, isEditorMode, onEditingStateChange, language, center, hideFilled }: Props) {
  const canEdit = useShowEditorOnly(isEditorMode) && Boolean(onUpdateField);
  const [adding, setAdding] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [invalid, setInvalid] = useState(false);
  const isEN = language === "en";

  const filled = hideFilled ? [] : links.filter((l) => safeHref(l.url, ""));
  const missing = canEdit ? suggestions.filter((s) => !links.some((l) => l.platform.toLowerCase() === s)) : [];
  if (!sample && filled.length === 0 && missing.length === 0) return null;

  const close = () => {
    setAdding(null);
    setUrl("");
    setInvalid(false);
    onEditingStateChange?.(false);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeWebUrl(url);
    if (!adding || !clean) return setInvalid(true);
    onUpdateField?.("footer", "social_links", [...links, { platform: adding, url: clean }]);
    close();
  };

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
        {sample && (
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--dt-text-muted)" }}>
            {isEN ? "Example" : "Contoh"}
          </span>
        )}
        {missing.map((key) => (
          <button
            key={key}
            type="button"
            className={`${chip} cursor-pointer`}
            style={{ ...chipStyle, borderStyle: "dashed", background: "transparent" }}
            onClick={(e) => {
              e.stopPropagation();
              setAdding(key);
              setUrl("");
              setInvalid(false);
              onEditingStateChange?.(true);
            }}
          >
            <Plus size={13} />
            {platformDef(key).label}
          </button>
        ))}
      </div>
      {canEdit && adding && (
        <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center gap-2">
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && close()}
            aria-label={`Link ${platformDef(adding).label}`}
            placeholder={isEN ? `Paste your ${platformDef(adding).label} link` : `Tempel link ${platformDef(adding).label}`}
            className="rounded-lg px-3 py-2 text-xs"
            style={{ background: "var(--dt-surface)", color: "var(--dt-text)", border: "1px solid var(--dt-border)", minWidth: "16rem" }}
          />
          <button type="submit" className={`${chip} cursor-pointer`} style={chipStyle}>{isEN ? "Save" : "Simpan"}</button>
          <button type="button" onClick={close} className="text-xs cursor-pointer" style={{ color: "var(--dt-text-muted)" }}>{isEN ? "Cancel" : "Batal"}</button>
          {invalid && <span role="alert" className="text-xs w-full" style={{ color: "#f87171" }}>{isEN ? "That link is not valid." : "Link belum valid."}</span>}
        </form>
      )}
    </div>
  );
}
