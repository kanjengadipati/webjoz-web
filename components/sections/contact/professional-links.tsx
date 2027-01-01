"use client";
import ContactField, { CONTACT_ROW_CLASS, useContactExamples } from "./contact-field";
import InlineSocialEditor from "../footer/inline-social-editor";
import { useSocialEditing } from "./use-social-editing";
import ContactLinks, { type PreviewContactSample } from "./contact-links";
import { InlineContactDialog } from "./inline-contact-dialog";
import React from "react";
import {
  Mail,
  Phone,
  Globe,
  FileText,
  ExternalLink,
  Send,
  Code2,
  Briefcase,
  Link as LinkIcon,
} from "lucide-react";
import type { ContactVariantProps } from "./types";
import { InlineText } from "../../templates/shared";

// ── Platform icon map (lucide only — no brand icons) ─────────────────────────
type IconComp = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

const PLATFORM_ICONS: Record<string, IconComp> = {
  github:    Code2,
  gitlab:    Code2,
  linkedin:  Briefcase,
  twitter:   Send,
  x:         Send,
  instagram: Globe,
  youtube:   Globe,
  tiktok:    Globe,
  website:   Globe,
  portfolio: Globe,
  telegram:  Send,
};

function platformIcon(platform: string): IconComp {
  return PLATFORM_ICONS[platform.toLowerCase().trim()] ?? LinkIcon;
}

function platformLabel(platform: string): string {
  const map: Record<string, string> = {
    github:    "GitHub",
    gitlab:    "GitLab",
    linkedin:  "LinkedIn",
    twitter:   "X / Twitter",
    x:         "X / Twitter",
    instagram: "Instagram",
    youtube:   "YouTube",
    tiktok:    "TikTok",
    website:   "Website",
    portfolio: "Portfolio",
    telegram:  "Telegram",
  };
  return map[platform.toLowerCase().trim()] ?? platform;
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ProfessionalLinks({
  contact: c,
  footer,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language = "id", linkSuggestions,
}: ContactVariantProps) {
  const examples = useContactExamples(isEditorMode);
  const isEN = language === "en";

  const primary     = "var(--dt-primary)";
  const bg          = "var(--dt-bg)";
  const surface     = "var(--dt-surface)";
  const text        = "var(--dt-text)";
  const muted       = "var(--dt-text-muted)";
  const radius      = "var(--dt-radius, 0.5rem)";
  const radiusLg    = "var(--dt-radius-lg, 1rem)";

  const socialLinks  = footer?.social_links ?? [];
  const [editingField, setEditingField] = React.useState<"email" | "phone" | null>(null);
  const editing      = useSocialEditing(isEditorMode, onUpdateField, onEditingStateChange);
  const cvUrl        = (c as any).cv_url as string | undefined;
  const cvLabel      = (c as any).cv_label as string | undefined;

  const defaultEyebrow = isEN ? "Let's Work Together" : "Mari Berkolaborasi";
  const defaultTitle   = isEN ? "Get in Touch" : "Mari Terhubung";
  const defaultSubtitle = isEN
    ? "Pick whichever way is easiest to get in touch."
    : "Pilih cara yang paling mudah untuk terhubung.";

  // ── CTA tiles ──────────────────────────────────────────────────────────────
  type Tile = { icon: React.ComponentType<any>; label: string; value: string; href: string; primary?: boolean; field?: "phone" | "email" };
  const tiles: Tile[] = [];

  if (c.email || examples)
    tiles.push({ icon: Mail, field: "email", label: "Email", value: c.email || "", href: c.email ? `mailto:${c.email}` : "#" });
  if (c.phone || examples)
    tiles.push({ icon: Phone, field: "phone", label: isEN ? "Phone / WhatsApp" : "Telepon / WhatsApp", value: c.phone || "", href: (c.phone || "").replace(/\D/g, "") ? `https://wa.me/${(c.phone || "").replace(/\D/g, "")}` : "#" });
  if (cvUrl)
    tiles.push({ icon: FileText, label: cvLabel || (isEN ? "Download CV" : "Unduh CV"), value: isEN ? "Resume / CV" : "Resume / CV", href: cvUrl || "#" });

  // Tile utama = tile pertama yang benar-benar terisi; bila belum ada yang
  // terisi (mode editor), tile pertama. Dulu selalu Email walau kosong.
  const filled = (t: Tile) => t.href !== "#";
  const primaryIdx = Math.max(0, tiles.findIndex(filled));
  if (tiles[primaryIdx]) tiles[primaryIdx].primary = true;

  // ── Social link cards ─────────────────────────────────────────────────────
  const socials = socialLinks.filter((s) => s.url?.trim());

  const renderSocial = (s: { platform: string; url: string }, i: number, total: number) => {
                const Icon = platformIcon(s.platform);
                const label = platformLabel(s.platform);
                return (
                  <a
                    key={i}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.875rem 1.5rem",
                      color: text,
                      textDecoration: "none",
                      borderBottom: i < total - 1
                        ? `1px solid color-mix(in srgb, ${primary} 7%, transparent)`
                        : "none",
                      transition: "background 0.12s ease",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        `color-mix(in srgb, ${primary} 6%, transparent)`;
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = "";
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "2rem",
                          height: "2rem",
                          borderRadius: radius,
                          background: `color-mix(in srgb, ${primary} 10%, transparent)`,
                        }}
                      >
                        <Icon className="w-4 h-4" style={{ color: primary }} />
                      </span>
                      <span>
                        <span style={{ display: "block", fontWeight: 600, fontSize: "0.9rem" }}>
                          {label}
                        </span>
                        <span style={{ display: "block", fontSize: "0.75rem", color: muted, overflowWrap: "anywhere" }}>
                          {s.url.replace(/^https?:\/\/(www\.)?/, "")}
                        </span>
                      </span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" style={{ color: muted, flexShrink: 0 }} />
                  </a>
                );
  };

  return (
    <section
      id="contact"
      style={{
        padding: "var(--dt-spacing, 5rem) 1.5rem",
        background: bg,
        borderTop: `1px solid color-mix(in srgb, ${primary} 10%, transparent)`,
      }}
    >
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>

        {/* ── Header ── */}
        <div className="flex flex-col items-center text-center mb-10">
          <div className="mb-3">
            <InlineText
              section="contact"
              fieldKey="eyebrow"
              value={c.eyebrow || defaultEyebrow}
              placeholder={defaultEyebrow}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="span"
              style={{
                display: "inline-block",
                padding: "0.25rem 0.9rem",
                fontSize: "0.65rem",
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                borderRadius: "9999px",
                background: `color-mix(in srgb, ${primary} 12%, transparent)`,
                color: primary,
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>

          <div className="w-full">
            <InlineText
              section="contact"
              fieldKey="title"
              value={c.title || defaultTitle}
              placeholder={defaultTitle}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="h2"
              multiline
              style={{
                display: "block",
                fontFamily: "var(--dt-heading-font)",
                fontWeight: "var(--dt-heading-weight)",
                fontSize: "clamp(1.75rem, 4.5vw, 2.75rem)",
                color: text,
                margin: "0 0 0.75rem",
                lineHeight: 1.2,
              } as any}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>

          <InlineText
            section="contact"
            fieldKey="subtitle"
            value={c.subtitle || defaultSubtitle}
            placeholder={defaultSubtitle}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="p"
            multiline
            style={{
              color: muted,
              fontSize: "1rem",
              maxWidth: "36rem",
              margin: "0 auto",
              lineHeight: 1.7,
            } as any}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
            <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} center hideFilled />
        </div>

        {/* ── CTA Tiles: email / WA / CV ── */}
        {tiles.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${Math.min(tiles.length, 3)}, 1fr)`,
              gap: "1rem",
              marginBottom: "2.5rem",
            }}
          >
            {tiles.map((tile, i) => {
              const Icon = tile.icon;
              return (
                <a
                  key={i}
                  className={CONTACT_ROW_CLASS}
                  href={tile.href === "#" ? undefined : tile.href}
                  target={tile.href.startsWith("mailto") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  onClick={
                    tile.field && (isEditorMode || examples) && onUpdateField
                      ? (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditingField(tile.field!);
                        }
                      : undefined
                  }
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.6rem",
                    padding: "1.5rem 1rem",
                    borderRadius: radiusLg,
                    background: tile.primary
                      ? primary
                      : surface,
                    border: tile.primary
                      ? "none"
                      : `1px solid color-mix(in srgb, ${primary} 18%, transparent)`,
                    color: tile.primary ? "var(--dt-primary-foreground, #fff)" : text,
                    textDecoration: "none",
                    textAlign: "center",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px color-mix(in srgb, ${primary} 20%, transparent)`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.transform = "";
                    (e.currentTarget as HTMLElement).style.boxShadow = "";
                  }}
                >
                  <Icon
                    className="w-6 h-6"
                    style={{ color: tile.primary ? "inherit" : primary }}
                  />
                  <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", opacity: tile.primary ? 0.85 : 1, color: tile.primary ? "inherit" : muted }}>
                    {tile.label}
                  </span>
                  <span style={{ fontSize: "0.875rem", fontWeight: 500, overflowWrap: "anywhere" }}>
                    {tile.field ? (
                      <ContactField field={tile.field} language={language} value={tile.value} pencilAs="span" onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                    ) : tile.value}
                  </span>
                </a>
              );
            })}
          </div>
        )}

        {/* ── Social / Professional Links ── */}
        {socials.length > 0 && (
          <div
            style={{
              borderRadius: radiusLg,
              border: `1px solid color-mix(in srgb, ${primary} 14%, transparent)`,
              background: surface,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "1rem 1.5rem",
                borderBottom: `1px solid color-mix(in srgb, ${primary} 10%, transparent)`,
                fontSize: "0.75rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: muted,
              }}
            >
              {isEN ? "Find me online" : "Temukan saya di"}
            </div>

            <div style={{ padding: "0.5rem 0" }}>
              {editing && socialLinks.length > 0 ? (
                <InlineSocialEditor
                  links={socialLinks}
                  onUpdateField={editing.onUpdateField}
                  onEditingStateChange={editing.onEditingStateChange}
                  isEditorMode
                  modal
                  containerClassName="flex flex-col [&>button]:mx-6 [&>button]:my-2 [&>button]:self-start"
                  renderItem={(s, i) => renderSocial(s, i, socialLinks.length)}
                />
              ) : (
                socials.map((s, i) => renderSocial(s, i, socials.length))
              )}
            </div>
          </div>
        )}

      </div>
      {editingField && onUpdateField && (
        <InlineContactDialog
          field={editingField}
          initialValue={editingField === "email" ? (c.email ?? "") : (c.phone ?? "")}
          language={language}
          onSave={(val) => onUpdateField("contact", editingField, val)}
          onClose={() => setEditingField(null)}
        />
      )}
    </section>
  );
}
