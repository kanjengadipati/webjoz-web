"use client";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n/context";
import { Plus, X, Trash2, Check, Globe } from "lucide-react";
import {
  SocialIcon,
  SocialPlatformSelect,
  getSocialPlatformDef,
  SOCIAL_PLATFORMS,
} from "../social-platforms";
import { ownerWin, outsideDocs } from "@/lib/frame-dom";
import { normalizeWebUrl } from "@/lib/safe-url";
import { isPlaceholderLink } from "@/lib/placeholder-link";
import { InlineAddTile } from "../inline-add";

export interface SocialLinkItem {
  platform: string;
  url: string;
}

interface InlineSocialEditorProps {
  links: SocialLinkItem[];
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  defaultColor?: string;
  hoverColor?: string;
  iconSize?: number;
  pill?: boolean;
  labelClass?: string;
  containerClassName?: string;
  /** Tampilan item milik pemanggil (mis. kartu); kliknya membuka form edit. */
  renderItem?: (link: SocialLinkItem, index: number) => React.ReactNode;
  /** Form sebagai dialog di tengah layar: untuk wadah yang memotong popover. */
  modal?: boolean;
  /** Platform contoh: klik membuka form tambah untuk platform itu. Tidak disimpan. */
  examples?: Array<{ platform: string; node: React.ReactNode }>;
  /** Tautan terisi ditampilkan di tempat lain oleh pemanggil. */
  hideLinks?: boolean;
  hideAdd?: boolean;
  addClassName?: string;
  addInPreview?: boolean;
}

const URL_PREFIX: Record<string, string> = {
  whatsapp: "https://wa.me/",
  linkedin: "https://linkedin.com/in/",
  behance: "https://behance.net/",
};

export default function InlineSocialEditor({
  links = [],
  onUpdateField,
  isEditorMode = false,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  defaultColor,
  hoverColor,
  iconSize = 14,
  pill = false,
  labelClass,
  containerClassName = "flex flex-wrap items-center gap-2.5",
  renderItem,
  modal = false,
  examples,
  hideLinks,
  hideAdd,
  addClassName,
  addInPreview,
}: InlineSocialEditorProps) {
  const isEN = useI18n().locale === "en";
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState("");
  const [editingUrl, setEditingUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isCustomPlatform, setIsCustomPlatform] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const closePopover = () => {
    setActiveIndex(null);
    setIsAddingNew(false);
    setUrlError(null);
    onEditingStateChange?.(false);
  };

  // Close popover when clicking outside or pressing Escape (pantau dokumen iframe + induk)
  useEffect(() => {
    if (activeIndex === null && !isAddingNew) return;
    const docs = outsideDocs(popoverRef.current);
    const handleClickOutside = (e: Event) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setActiveIndex(null);
        setIsAddingNew(false);
        setUrlError(null);
        onEditingStateChange?.(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
        setIsAddingNew(false);
        setUrlError(null);
        onEditingStateChange?.(false);
      }
    };
    docs.forEach((d) => {
      if (!modal) d.addEventListener("pointerdown", handleClickOutside);
      d.addEventListener("keydown", handleKeyDown as EventListener);
    });
    return () => {
      docs.forEach((d) => {
        d.removeEventListener("pointerdown", handleClickOutside);
        d.removeEventListener("keydown", handleKeyDown as EventListener);
      });
    };
  }, [activeIndex, isAddingNew, onEditingStateChange, modal]);

  const showPopover = activeIndex !== null || isAddingNew;

  // Ensure popover stays within horizontal viewport and scrolls into view if near screen bottom
  useEffect(() => {
    if (!modal && showPopover && popoverRef.current) {
      const win = ownerWin(popoverRef.current);
      const rect = popoverRef.current.getBoundingClientRect();
      if (rect.right > win.innerWidth - 16) {
        popoverRef.current.style.left = "auto";
        popoverRef.current.style.right = "0px";
      }
      popoverRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [showPopover, modal]);

  // Lepas status "mengedit" bila komponen di-unmount saat popover terbuka.
  const showPopoverRef = useRef(false);
  const onEditingStateChangeRef = useRef(onEditingStateChange);
  useEffect(() => { showPopoverRef.current = showPopover; }, [showPopover]);
  useEffect(() => { onEditingStateChangeRef.current = onEditingStateChange; }, [onEditingStateChange]);
  useEffect(() => () => {
    if (showPopoverRef.current) onEditingStateChangeRef.current?.(false);
  }, []);

  const openEdit = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    collapseSheetForInlineEdit?.();
    onEditingStateChange?.(true);

    const item = links[index];
    const platform = item?.platform || "instagram";
    const isCustom = !getSocialPlatformDef(platform);

    setActiveIndex(index);
    setIsAddingNew(false);
    setEditingPlatform(platform);
    setIsCustomPlatform(isCustom);
    setEditingUrl(item?.url || "");

    setTimeout(() => urlInputRef.current?.focus(), 50);
  };

  const openAddNew = (e?: React.MouseEvent, platform = "instagram") => {
    e?.preventDefault();
    e?.stopPropagation();
    collapseSheetForInlineEdit?.();
    onEditingStateChange?.(true);

    setActiveIndex(null);
    setIsAddingNew(true);
    setEditingPlatform(platform);
    setIsCustomPlatform(!getSocialPlatformDef(platform));
    setEditingUrl(URL_PREFIX[platform] ?? `https://${platform}.com/`);

    setTimeout(() => urlInputRef.current?.focus(), 50);
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    e?.stopPropagation();

    const platformName = (editingPlatform || "instagram").trim();
    const normalized = normalizeWebUrl(editingUrl); // "" kosong, null tidak valid, selain itu http(s)
    if (!normalized) {
      setUrlError(isEN ? "Enter a valid http(s) URL." : "Masukkan URL http(s) yang valid.");
      return;
    }
    // "https://github.com/" saja belum menunjuk profil siapa pun dan tidak ikut terbit.
    if (isPlaceholderLink(normalized)) {
      setUrlError(isEN ? "Add your profile name to the link." : "Lengkapi link dengan nama profil Anda.");
      return;
    }
    setUrlError(null);
    const url = normalized;

    let updated = [...links];
    if (isAddingNew) {
      updated.push({ platform: platformName, url });
    } else if (activeIndex !== null && activeIndex >= 0 && activeIndex < links.length) {
      updated[activeIndex] = { platform: platformName, url };
    }

    onUpdateField?.("footer", "social_links", updated);
    closePopover();
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (activeIndex !== null && activeIndex >= 0 && activeIndex < links.length) {
      const updated = links.filter((_, i) => i !== activeIndex);
      onUpdateField?.("footer", "social_links", updated);
    }
    closePopover();
  };

  // If in preview mode (not editor), render standard links
  if (!isEditorMode) {
    if (links.length === 0) return null;
    return (
      <div className={containerClassName}>
        {links.map((link, i) => {
          const def = getSocialPlatformDef(link.platform);
          const label = def?.label || link.platform;
          if (pill) {
            return (
              <a
                key={i}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--dt-radius)] border border-white/10 bg-muted/40 transition-all hover:bg-white/[0.08] hover:border-border"
                style={{ color: defaultColor || "var(--dt-text)" }}
                title={label}
              >
                <SocialIcon platform={link.platform} size={iconSize} />
                <span className={labelClass || "text-[11px]"}>{label}</span>
              </a>
            );
          }
          return (
            <a
              key={i}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 transition-colors"
              style={{ color: defaultColor }}
              onMouseEnter={(e) => {
                if (hoverColor) e.currentTarget.style.color = hoverColor;
              }}
              onMouseLeave={(e) => {
                if (defaultColor) e.currentTarget.style.color = defaultColor;
              }}
              title={label}
            >
              <SocialIcon platform={link.platform} size={iconSize} />
              <span className={labelClass}>{label}</span>
            </a>
          );
        })}
      </div>
    );
  }

  // Portal ke body dokumen kanvas: panel bawah wizard dan kartu overflow:hidden
  // tidak boleh menutupi dialog. Klik latar dihentikan agar section tidak terpilih.
  const place = (panel: React.ReactElement) => {
    if (!modal || !root) return panel;
    return createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center"
        onClick={(e) => { e.stopPropagation(); closePopover(); }}
      >
        {panel}
      </div>,
      root.ownerDocument.body,
    );
  };

  // In Editor Mode: Interactive items with popover
  return (
    <div className="relative" ref={setRoot}>
      <div className={containerClassName}>
        {!hideLinks && links.map((link, i) => {
          const def = getSocialPlatformDef(link.platform);
          const label = def?.label || link.platform;
          const isCurrentActive = activeIndex === i;

          if (renderItem) {
            return <div key={i} onClickCapture={(e) => openEdit(i, e)}>{renderItem(link, i)}</div>;
          }

          if (pill) {
            return (
              <button
                key={i}
                type="button"
                onClick={(e) => openEdit(i, e)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--dt-radius)] border transition-all cursor-pointer ${
                  isCurrentActive
                    ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40"
                    : "border-white/10 bg-muted/40 hover:border-primary/50 hover:bg-white/[0.08]"
                }`}
                style={{ color: defaultColor || "var(--dt-text)" }}
                title={isEN ? `Click to edit ${label}` : `Klik untuk edit ${label}`}
              >
                <SocialIcon platform={link.platform} size={iconSize} />
                <span className={labelClass || "text-[11px]"}>{label}</span>
              </button>
            );
          }

          return (
            <button
              key={i}
              type="button"
              onClick={(e) => openEdit(i, e)}
              className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                isCurrentActive
                  ? "bg-primary/15 text-primary ring-1 ring-primary/40"
                  : "hover:bg-white/10"
              }`}
              style={{ color: isCurrentActive ? undefined : defaultColor }}
              title={isEN ? `Click to edit ${label}` : `Klik untuk edit ${label}`}
            >
              <SocialIcon platform={link.platform} size={iconSize} />
              <span className={labelClass}>{label}</span>
            </button>
          );
        })}

        {examples?.map((ex) => (
          <button
            key={ex.platform}
            type="button"
            onClick={(e) => openAddNew(e, ex.platform)}
            className="cursor-pointer border-0 bg-transparent p-0"
            title={isEN ? "Example: click to add your link" : "Contoh: klik untuk isi tautan Anda"}
          >
            {ex.node}
          </button>
        ))}

        {/* Add Button */}
        {!hideAdd && (
          <div className={addClassName}>
            <InlineAddTile
              variant="pill"
              inPreview={addInPreview}
              label={links.length === 0 ? (isEN ? "Add Social Media" : "Tambah Media Sosial") : (isEN ? "Add" : "Tambah")}
              onClick={() => openAddNew()}
            />
          </div>
        )}
      </div>

      {/* Inline Popover Editor */}
      {showPopover && place(
        <div
          ref={popoverRef}
          onClick={(e) => e.stopPropagation()}
          className={`${modal ? "" : "absolute left-0 top-full mt-2 z-50 "}w-72 max-w-[calc(100vw-2rem)] text-left rounded-xl border border-border/80 bg-popover text-popover-foreground p-3.5 shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95 duration-150`}
          style={{
            boxShadow: "0 16px 40px -8px rgba(0,0,0,0.4), 0 0 0 1px var(--border)",
          }}
        >
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-border/60">
            <span className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
              {isAddingNew ? (
                <>
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  {isEN ? "Add Social Media" : "Tambah Media Sosial"}
                </>
              ) : (
                <>
                  <SocialIcon platform={editingPlatform} size={14} className="text-primary" />
                  {isEN ? "Edit Social Media" : "Edit Media Sosial"}
                </>
              )}
            </span>
            <button
              type="button"
              onClick={closePopover}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title={isEN ? "Close" : "Tutup"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-2.5">
            {/* Platform Selection */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Platform
              </label>
              {isCustomPlatform ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editingPlatform}
                    onChange={(e) => setEditingPlatform(e.target.value)}
                    placeholder={isEN ? "Platform name (e.g. Threads)" : "Nama platform (cth. Threads)"}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background outline-none focus:border-primary/80 focus:ring-1 focus:ring-primary/20"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomPlatform(false);
                      setEditingPlatform("instagram");
                    }}
                    className="text-[11px] text-muted-foreground hover:text-foreground px-1.5 py-1"
                  >
                    {isEN ? "Cancel" : "Batal"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg border border-border bg-muted/30 flex items-center justify-center shrink-0">
                    {getSocialPlatformDef(editingPlatform) ? (
                      <SocialIcon platform={editingPlatform} size={15} />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <SocialPlatformSelect
                    isEN={isEN}
                    value={editingPlatform}
                    onChange={(v) => {
                      if (v === "__custom__") {
                        setIsCustomPlatform(true);
                        setEditingPlatform("");
                      } else {
                        setEditingPlatform(v);
                        // Autofill URL prefix if empty or matching default
                        if (!editingUrl || editingUrl.startsWith("https://")) {
                          const def = SOCIAL_PLATFORMS[v];
                          if (def) {
                            setEditingUrl(`https://${v}.com/`);
                          }
                        }
                      }
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background outline-none focus:border-primary/80 focus:ring-1 focus:ring-primary/20"
                  />
                </div>
              )}
            </div>

            {/* URL Input */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {isEN ? "Link / URL" : "Tautan / URL"}
              </label>
              <input
                ref={urlInputRef}
                type="text"
                value={editingUrl}
                onChange={(e) => {
                  setEditingUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://instagram.com/akun"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background outline-none focus:border-primary/80 focus:ring-1 focus:ring-primary/20"
              />
              {urlError && <p role="alert" className="mt-1 text-[11px] text-red-500">{urlError}</p>}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-border/50">
              {!isAddingNew ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 text-[11px] text-red-500 hover:text-red-400 py-1 px-1.5 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                  title={isEN ? "Delete this social media" : "Hapus media sosial ini"}
                >
                  <Trash2 className="w-3 h-3" />
                  {isEN ? "Delete" : "Hapus"}
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={closePopover}
                  className="px-2.5 py-1 text-[11px] rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  {isEN ? "Cancel" : "Batal"}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium rounded-lg bg-primary text-primary-foreground hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-sm"
                >
                  <Check className="w-3 h-3" />
                  {isEN ? "Save" : "Simpan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
