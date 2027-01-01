"use client";
import React from "react";
import { Globe, Palette, Pencil } from "lucide-react";
import { SOCIAL_PLATFORMS } from "../social-platforms";
import { useSocialEditing } from "./use-social-editing";
import InlineSocialEditor from "../footer/inline-social-editor";
import { useContactExamples } from "./contact-field";
import { safeHref } from "@/lib/safe-url";

export interface PreviewContactSample {
  links: string[];
  availability?: string;
}

const EXTRA: Record<string, { label: string; icon: React.ComponentType<{ size?: number }> }> = {
  behance: { label: "Behance", icon: Palette },
  dribbble: { label: "Dribbble", icon: Globe },
};

const platformDef = (key: string) =>
  SOCIAL_PLATFORMS[key.toLowerCase()] ?? EXTRA[key.toLowerCase()] ?? { label: key, icon: Globe };

interface Props {
  /** footer.social_links: satu-satunya tempat tautan disimpan. */
  links?: Array<{ platform: string; url: string }>;
  /** Contoh sesuai jenis usaha dari preview wizard, tidak pernah disimpan. */
  sample?: PreviewContactSample;
  /** Platform contoh bila `sample` tidak ada (editor). */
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
// Tombol tambah baru muncul saat section di-hover; di layar sentuh selalu ada.
const ADD_ON_HOVER = "opacity-0 [section:hover_&]:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity";

// Di baris yang rata tengah, tombol tambah yang tersembunyi tidak boleh menggeser chip.
const ADD_BELOW = "pointer-fine:absolute pointer-fine:top-full pointer-fine:left-1/2 pointer-fine:-translate-x-1/2 pointer-fine:z-10 pointer-fine:bg-[var(--dt-surface)] whitespace-nowrap";

// Email punya barisnya sendiri dan peta bukan media sosial.
const NOT_SOCIAL = new Set(["email", "maps"]);

export default function ContactLinks({ links = [], sample, suggestions, onUpdateField, isEditorMode, onEditingStateChange, language, center, hideFilled }: Props) {
  const editing = useSocialEditing(isEditorMode, onUpdateField, onEditingStateChange);
  const showExamples = useContactExamples(isEditorMode);
  const isEN = language === "en";

  const used = new Set(links.map((l) => l.platform.toLowerCase()));
  const exampleKeys = showExamples
    ? (sample?.links ?? ["whatsapp", ...(suggestions ?? ["instagram", "tiktok"])].slice(0, 3))
        .filter((key) => !NOT_SOCIAL.has(key) && !used.has(key))
    : [];
  const examples = exampleKeys.map((key) => {
    const def = platformDef(key);
    const Icon = def.icon;
    return {
      platform: key,
      node: (
        <span
          className={`${chip} group/chip relative opacity-60 hover:opacity-100 transition-opacity border border-dashed hover:border-solid`}
          style={{ borderColor: "color-mix(in srgb, var(--dt-primary) 35%, transparent)", color: "var(--dt-text)", textDecoration: "none" }}
          title={isEN ? "Not set yet — click to add link" : "Belum diisi — klik untuk isi tautan"}
        >
          <Icon size={15} />
          {def.label}
          {editing && (
            <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white opacity-0 shadow transition-opacity group-hover/chip:opacity-100">
              <Pencil size={10} />
            </span>
          )}
        </span>
      ),
    };
  });

  const filled = hideFilled || editing ? [] : links.filter((l) => safeHref(l.url, ""));
  // Varian dengan daftar sendiri mengedit di daftar itu bila tautannya sudah ada.
  const ownList = !!hideFilled && links.length > 0;
  const showEditor = !!editing && (!ownList || examples.length > 0);
  if (!showEditor && filled.length === 0 && examples.length === 0) return null;

  return (
    <div className={`flex flex-col gap-3 my-5 ${center ? "items-center" : "items-start"}`}>
      {sample?.availability && (
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "color-mix(in srgb, var(--dt-primary) 14%, transparent)", color: "var(--dt-text)" }}>
          {sample.availability}
        </span>
      )}
      {showEditor && editing ? (
        <InlineSocialEditor
          links={links}
          onUpdateField={editing.onUpdateField}
          onEditingStateChange={editing.onEditingStateChange}
          isEditorMode
          modal
          pill
          examples={examples}
          hideLinks={hideFilled}
          hideAdd={ownList}
          addInPreview
          addClassName={center ? `${ADD_ON_HOVER} ${ADD_BELOW}` : ADD_ON_HOVER}
          containerClassName={`relative flex flex-wrap items-center gap-2 ${center ? "justify-center" : ""}`}
        />
      ) : (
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
          {examples.map((ex) => <React.Fragment key={ex.platform}>{ex.node}</React.Fragment>)}
        </div>
      )}
    </div>
  );
}
