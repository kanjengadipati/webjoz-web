"use client";
import { usePreviewEdit } from "../editor-chrome-context";
import React from "react";
import { ArrowUp, Pencil } from "lucide-react";
import type { FooterVariantProps } from "./types";
import InlineSocialEditor from "./inline-social-editor";
import { SOCIAL_PLATFORMS } from "../social-platforms";
import { InlineText } from "../../templates/shared";
import { footerStrings } from "./footer-strings";
import { footerNavContext } from "./nav-context";

const FOOTER_BG = "var(--dt-surface)";
const TXT_HIGH = "color-mix(in srgb, var(--dt-text) 95%, transparent)";
const TXT_MED = "color-mix(in srgb, var(--dt-text) 60%, transparent)";
const TXT_LOW = "color-mix(in srgb, var(--dt-text) 40%, transparent)";
const TXT_LINK = "color-mix(in srgb, var(--dt-text) 70%, transparent)";
const BORDER_LIGHT = "color-mix(in srgb, var(--dt-primary) 12%, transparent)";

export default function ColumnsWithNav({
  footer,
  brand_name,
  hasBlog,
  presentSections,
  design_token,
  language = "id",
  onUpdateField,
  isEditorMode = false, editorChrome,
  isSelected = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: FooterVariantProps) {
  const previewEditing = !!usePreviewEdit();
  const isEN = language === "en";
  const nav = footerNavContext({ presentSections, design_token, language });
  const L = footerStrings(language);
  const displayBrand = brand_name || (isEN ? "Our Business" : "Bisnis Kami");
  const displayTagline = footer?.tagline || "";
  const displayCopyright = footer?.copyright_text || `© ${new Date().getFullYear()} ${displayBrand}. ${L.copyrightSuffix}`;
  const links = footer?.social_links ?? [];

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer
      className="py-12 px-6 text-xs"
      style={{
        background: `linear-gradient(180deg, color-mix(in srgb, var(--dt-surface) 95%, var(--dt-bg)) 0%, var(--dt-surface) 100%)`,
        borderTop: `1px solid ${BORDER_LIGHT}`,
      }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Kolom 1: Brand & Tagline */}
          <div className="md:col-span-2 space-y-3">
            <p className="text-base font-bold tracking-tight" style={{ color: TXT_HIGH, fontFamily: "var(--dt-heading-font)" }}>
              <InlineText section="header" fieldKey="brand_name" value={displayBrand ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode && editorChrome !== false} isSelected={isSelected} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} as="span" />
            </p>
            {(displayTagline || isEditorMode) && (
              <p className="text-xs leading-relaxed max-w-sm" style={{ color: TXT_MED }}>
                {isEditorMode || previewEditing ? (
                  <InlineText
                    section="footer"
                    fieldKey="tagline"
                    value={displayTagline}
                    placeholder={L.taglinePlaceholder}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    isSelected={isSelected}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    as="span"
                  />
                ) : (
                  displayTagline
                )}
              </p>
            )}
          </div>

          {/* Kolom 2: Navigasi Cepat (Quick Links) */}
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--dt-primary)" }}>
              {isEN ? "Navigation" : "Navigasi"}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#hero" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                  {isEN ? "Home" : "Beranda"}
                </a>
              </li>
              {nav.has("about") && (
              <li>
                <a href="#about" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                  {nav.aboutLabel}
                </a>
              </li>
              )}
              {nav.has("benefits") && (
              <li>
                <a href="#benefits" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                  {isEN ? "Features" : "Keunggulan"}
                </a>
              </li>
              )}
              {nav.individual && nav.has("works") && (
                <li>
                  <a href="#works" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                    {isEN ? "Portfolio" : "Portofolio"}
                  </a>
                </li>
              )}
              {nav.individual && nav.has("skills") && (
                <li>
                  <a href="#skills" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                    {isEN ? "Skills" : "Keahlian"}
                  </a>
                </li>
              )}
              {nav.has("faq") && (
              <li>
                <a href="#faq" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                  {isEN ? "FAQ" : "Tanya Jawab (FAQ)"}
                </a>
              </li>
              )}
              {hasBlog && (
                <li>
                  <a href="#blog" className="transition-colors hover:text-[var(--dt-text)]" style={{ color: TXT_LINK }}>
                    {isEN ? "Blog & News" : "Blog & Berita"}
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Kolom 3: Media Sosial & Back to Top */}
          <div className="space-y-4">
            {(links.length > 0 || isEditorMode) && (() => {
              const used = new Set(links.map((l) => l.platform.toLowerCase()));
              const exampleKeys = isEditorMode
                ? ["whatsapp", "instagram", "tiktok"].filter((k) => !used.has(k))
                : [];
              const examples = exampleKeys.map((key) => {
                const def = SOCIAL_PLATFORMS[key];
                const Icon = def.icon;
                return {
                  platform: key,
                  node: (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold group/chip relative opacity-60 hover:opacity-100 transition-opacity border border-dashed hover:border-solid"
                      style={{ borderColor: "color-mix(in srgb, var(--dt-primary) 35%, transparent)", color: "var(--dt-text)" }}
                      title={isEN ? "Not set yet — click to add link" : "Belum diisi — klik untuk isi tautan"}
                    >
                      <Icon size={13} />
                      {def.label}
                      <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-white opacity-0 shadow transition-opacity group-hover/chip:opacity-100">
                        <Pencil size={9} />
                      </span>
                    </span>
                  ),
                };
              });
              return (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--dt-primary)" }}>
                    {isEN ? "Social Media" : "Media Sosial"}
                  </p>
                  <InlineSocialEditor
                    links={links}
                    onUpdateField={onUpdateField}
                    isEditorMode={isEditorMode}
                    collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                    onEditingStateChange={onEditingStateChange}
                    pill
                    modal
                    examples={examples}
                    addInPreview
                    addClassName="opacity-0 [footer:hover_&]:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity"
                    iconSize={13}
                    labelClass="text-[11px]"
                  />
                </div>
              );
            })()}

            {/* Back to top button */}
            <div>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-muted/50 text-[11px] font-medium transition-all hover:bg-white/[0.1] hover:border-border cursor-pointer"
                style={{ color: TXT_HIGH }}
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>{language === "en" ? "Back to top" : "Kembali ke atas"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom copyright row */}
        <div
          className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[11px]"
          style={{ borderTop: `1px solid ${BORDER_LIGHT}`, color: TXT_LOW }}
        >
          <p>
            {isEditorMode || previewEditing ? (
              <InlineText
                section="footer"
                fieldKey="copyright_text"
                value={displayCopyright}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : (
              displayCopyright
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
