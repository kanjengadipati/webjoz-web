"use client";
import { useOwnRow, FLOAT_ADD_CLASS, FLOAT_ADD_SLOT_CLASS, ADD_PILL_CLASS } from "../inline-add";
import { usePreviewEdit } from "../editor-chrome-context";
import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Check, Camera, Link2, Loader2, X, ExternalLink, Play } from "lucide-react";
import type { WorksItem, DesignToken } from "@/components/templates/types";
import { InlineText, InlineImage } from "../../templates/shared";
import { useGalleryUpload, getVideoEmbedUrl } from "../gallery/shared";
import { SparkleIcon } from "@/components/sparkle-icon";
import { safeHref, isExternalHref } from "@/lib/safe-url";
import { useI18n } from "@/lib/i18n/context";
import { useEditCapabilities } from "../editor-chrome-context";
import { DuplicateItemContext, ItemToolbar } from "../item-toolbar";
import { isSampleItem } from "@/lib/sample-content";
import { useContext } from "react";

export interface WorksVariantProps {
  works: {
    title: string;
    eyebrow?: string;
    subtitle?: string;
    layout?: string;
    items: WorksItem[];
    _is_example?: boolean;
  };
  design_token?: DesignToken | null;
  sectionStyle?: React.CSSProperties;
  onUpdateField?: (section: string, key: string, value: unknown) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  onReplaceImage?: (idx: number, url: string) => void;
  onRemoveItem?: (idx: number) => void;
  onMoveItem?: (idx: number, dir: -1 | 1) => void;
  onAddItem?: (url: string) => void;
  language?: "id" | "en";
}

export function getRadius(designToken?: DesignToken | null): string {
  const map: Record<string, string> = { sharp: "0px", soft: "8px", rounded: "16px" };
  return map[designToken?.layout?.corner_radius ?? "rounded"] || "16px";
}

export interface WorksRackProps {
  items: WorksItem[];
  radius: string;
  isEditorMode?: boolean;
  isSelected?: boolean;
  isEN?: boolean;
  onUpdateItem: (idx: number, key: string, val: unknown) => void;
  onReplaceImage?: (idx: number, url: string) => void;
  onRemoveItem?: (idx: number) => void;
  onMoveItem?: (idx: number, dir: -1 | 1) => void;
  onAddItem?: (url: string) => void;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  /** Override aspect ratio for masonry varying heights. */
  itemAspect?: string;
}

export function WorksSectionHeader({
  works,
  design_token,
  isEditorMode,
  isSelected,
  onUpdateField,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  onAddItem,
  language,
}: Pick<
  WorksVariantProps,
  "works" | "design_token" | "isEditorMode" | "isSelected" | "onUpdateField" | "collapseSheetForInlineEdit" | "onEditingStateChange" | "onAddItem" | "language"
>) {
  const previewEditing = !!usePreviewEdit();
  const isEN = language === "en";
  return (
    <div className="text-center space-y-2">
      {(works.eyebrow || isEditorMode) && (
        <span
          className="text-xs font-bold uppercase tracking-widest block"
          style={{ color: design_token?.palette?.primary || "var(--dt-primary, #b45309)" }}
        >
          {isEditorMode || previewEditing ? (
            <InlineText
              section="works"
              fieldKey="eyebrow"
              value={works.eyebrow || ""}
              placeholder={isEN ? "Add eyebrow..." : "Tambah label..."}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          ) : works.eyebrow}
        </span>
      )}
      <h2
        className="text-3xl md:text-4xl font-bold"
        style={{ fontFamily: "var(--dt-heading-font)", color: "var(--dt-text)" }}
      >
        {isEditorMode || previewEditing ? (
          <InlineText
            section="works"
            fieldKey="title"
            value={works.title}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            as="span"
          />
        ) : works.title}
      </h2>
      {(works.subtitle || isEditorMode) && (
        <p
          className="max-w-2xl mx-auto text-sm md:text-base leading-relaxed mb-4"
          style={{ color: "var(--dt-text-muted)" }}
        >
          {isEditorMode || previewEditing ? (
            <InlineText
              section="works"
              fieldKey="subtitle"
              value={works.subtitle || ""}
              placeholder={isEN ? "Add short description..." : "Tambah deskripsi singkat..."}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              multiline
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          ) : works.subtitle}
        </p>
      )}
      {isEditorMode && onAddItem && (
        <div className="pt-1">
          <WorksAddButton onAdd={onAddItem} collapseSheetForInlineEdit={collapseSheetForInlineEdit} isEN={isEN} />
        </div>
      )}
    </div>
  );
}

export function WorksTileOverlay({
  idx,
  total,
  isSelected,
  onReplace,
  onRemove,
  onMove,
  collapseSheetForInlineEdit,
}: {
  idx: number;
  total: number;
  isSelected?: boolean;
  onReplace?: (idx: number, url: string) => void;
  onRemove?: (idx: number) => void;
  onMove?: (idx: number, dir: -1 | 1) => void;
  collapseSheetForInlineEdit?: () => void;
}) {
  const isEN = useI18n().locale === "en";
  const {
    fileInputRef,
    uploading,
    stop,
    openPicker,
    handleFile,
    random,
    showUrlInput,
    urlInput,
    setUrlInput,
    urlInputRef,
    openUrlInput,
    submitUrl,
    cancelUrl,
  } = useGalleryUpload({
    onUrl: (url) => onReplace?.(idx, url),
    collapseSheetForInlineEdit,
  });

  return (
    <div
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/40 backdrop-blur-[1.5px] opacity-0 group-hover:opacity-100 group-hover:pointer-events-auto pointer-events-none transition-opacity duration-200 ${
        isSelected || showUrlInput ? "opacity-100 pointer-events-auto" : ""
      } pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto`}
      onClick={stop}
      onPointerDown={stop}
      onTouchStart={stop}
    >
      <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFile} className="hidden" />

      {showUrlInput ? (
        <div
          className="flex items-center gap-1.5 p-1 bg-slate-900/95 border border-white/20 rounded-full shadow-2xl backdrop-blur-md max-w-[92%] w-64 sm:w-72 pointer-events-auto animate-in fade-in zoom-in-95 duration-150"
          onClick={stop}
          onPointerDown={stop}
          onTouchStart={stop}
        >
          <div className="pl-2 text-slate-400 shrink-0">
            <Link2 className="w-3.5 h-3.5" />
          </div>
          <input
            ref={urlInputRef}
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                e.preventDefault();
                submitUrl();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelUrl();
              }
            }}
            placeholder="https://... (URL foto)"
            className="flex-1 bg-transparent text-white text-xs px-1 py-1 focus:outline-none placeholder:text-slate-400 min-w-0"
            autoFocus
          />
          <button
            type="button"
            onClick={(e) => { stop(e); submitUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Save URL" : "Simpan URL"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 transition-colors active:scale-95 cursor-pointer shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); cancelUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Cancel" : "Batal"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white shrink-0 transition-colors active:scale-95 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 max-w-[92%]">
          <button
            type="button"
            onClick={(e) => { stop(e); openPicker(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            disabled={uploading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/90 text-white text-[11px] font-semibold shadow-xl border border-white/20 hover:bg-slate-950 active:scale-95 transition-all cursor-pointer disabled:opacity-50 backdrop-blur-sm"
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : <Camera className="w-3.5 h-3.5 text-white" />}
            <span>Ganti Foto</span>
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); random(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Replace with random photo (Unsplash)" : "Ganti foto acak (Unsplash)"}
            aria-label={isEN ? "Replace with random photo" : "Ganti foto acak"}
            className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900/90 text-amber-300 hover:text-amber-200 shadow-xl border border-white/20 hover:bg-slate-950 active:scale-95 transition-all cursor-pointer backdrop-blur-sm"
          >
            <SparkleIcon className="w-3.5 h-3.5 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); openUrlInput(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Enter photo URL" : "Masukkan URL foto"}
            aria-label={isEN ? "Enter photo URL" : "Masukkan URL foto"}
            className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900/90 text-white/90 hover:text-white shadow-xl border border-white/20 hover:bg-slate-950 active:scale-95 transition-all cursor-pointer backdrop-blur-sm"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function WorksAddTile({
  onAdd,
  collapseSheetForInlineEdit,
  style,
  isEN,
}: {
  onAdd?: (url: string) => void;
  collapseSheetForInlineEdit?: () => void;
  style?: React.CSSProperties;
  isEN?: boolean;
}) {
  const { ref: rowRef, ownRow } = useOwnRow();
  const {
    fileInputRef,
    uploading,
    stop,
    openPicker,
    handleFile,
    random,
    showUrlInput,
    urlInput,
    setUrlInput,
    urlInputRef,
    openUrlInput,
    submitUrl,
    cancelUrl,
  } = useGalleryUpload({
    onUrl: (url) => onAdd?.(url),
    collapseSheetForInlineEdit,
  });

  const label = isEN ? "Add project" : "Tambah proyek";

  if (ownRow) {
    return (
      <div ref={rowRef} className={FLOAT_ADD_CLASS}>
        <div className={FLOAT_ADD_SLOT_CLASS}>
          <button
            type="button"
            title={label}
            aria-label={label}
            onClick={(e) => { stop(e); openPicker(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            className={ADD_PILL_CLASS}
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>{label}</span>
          </button>
          <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFile} className="hidden" />
          
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rowRef}
      className="wj-works-add-control group flex flex-col items-center justify-center gap-3 border border-dashed transition-all duration-200 cursor-pointer p-5 select-none min-h-[180px]"
      style={{
        borderColor: "color-mix(in srgb, var(--dt-text, #64748b) 22%, transparent)",
        background: "transparent",
        ...style,
      }}
      onClick={(e) => { stop(e); openPicker(); }}
      onPointerDown={stop}
      onTouchStart={stop}
    >
      <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFile} className="hidden" />

      <div
        className="flex items-center justify-center w-9 h-9 rounded-full transition-transform duration-200 group-hover:scale-110"
        style={{
          background: "color-mix(in srgb, var(--dt-primary, #6366f1) 18%, rgba(100, 116, 139, 0.12))",
          color: "var(--dt-primary, #6366f1)",
          border: "1px solid color-mix(in srgb, var(--dt-primary, #6366f1) 30%, transparent)",
        }}
      >
        {uploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Plus className="w-4 h-4 stroke-[2]" />
        )}
      </div>

      <span
        className="text-xs font-bold tracking-wide"
        style={{ color: "var(--dt-text, currentColor)" }}
      >
        {label}
      </span>

      {showUrlInput && (
        <div
          className="flex items-center gap-1.5 p-1 bg-slate-900/95 border border-white/20 rounded-full shadow-2xl backdrop-blur-md max-w-[92%] w-64 sm:w-72 pointer-events-auto"
          onClick={stop}
          onPointerDown={stop}
          onTouchStart={stop}
        >
          <div className="pl-2 text-slate-400 shrink-0">
            <Link2 className="w-3.5 h-3.5" />
          </div>
          <input
            ref={urlInputRef}
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                e.preventDefault();
                submitUrl();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelUrl();
              }
            }}
            placeholder="https://... (URL foto)"
            className="flex-1 bg-transparent text-white text-xs px-1 py-1 focus:outline-none placeholder:text-slate-400 min-w-0"
            autoFocus
          />
          <button
            type="button"
            onClick={(e) => { stop(e); submitUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Save URL" : "Simpan URL"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 transition-colors active:scale-95 cursor-pointer shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); cancelUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Cancel" : "Batal"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white shrink-0 transition-colors active:scale-95 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className={`flex flex-wrap items-center justify-center gap-1.5 ${showUrlInput ? "hidden" : ""}`}>
        <button
          type="button"
          onClick={(e) => { stop(e); random(); }}
          onPointerDown={stop}
          onTouchStart={stop}
          title={isEN ? "Random image (Unsplash)" : "Foto acak (Unsplash)"}
          aria-label={isEN ? "Random image" : "Foto acak"}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-amber-600 hover:bg-slate-200 shadow-sm transition-colors active:scale-95 cursor-pointer"
        >
          <SparkleIcon className="w-4 h-4 text-amber-500" />
        </button>
        <button
          type="button"
          onClick={(e) => { stop(e); openUrlInput(); }}
          onPointerDown={stop}
          onTouchStart={stop}
          title={isEN ? "Enter image URL" : "Masukkan URL foto"}
          aria-label={isEN ? "Enter image URL" : "Masukkan URL foto"}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 shadow-sm transition-colors active:scale-95 cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function WorksAddButton({
  onAdd,
  collapseSheetForInlineEdit,
  isEN,
}: {
  onAdd?: (url: string) => void;
  collapseSheetForInlineEdit?: () => void;
  isEN?: boolean;
}) {
  const {
    stop,
    openPicker,
    fileInputRef,
    uploading,
    handleFile,
    openUrlInput,
    submitUrl,
    cancelUrl,
    showUrlInput,
    urlInput,
    setUrlInput,
    urlInputRef,
    random,
  } = useGalleryUpload({
    onUrl: (url) => onAdd?.(url),
    collapseSheetForInlineEdit,
  });

  const label = isEN ? "Add project" : "Tambah Proyek";

  return (
    <div className="inline-block">
      <button
        type="button"
        onClick={(e) => { stop(e); openPicker(); }}
        onPointerDown={stop}
        onTouchStart={stop}
        disabled={uploading}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
        style={{
          background: "color-mix(in srgb, var(--dt-primary, #6366f1) 10%, transparent)",
          color: "var(--dt-primary, #6366f1)",
          border: "1px solid color-mix(in srgb, var(--dt-primary, #6366f1) 30%, transparent)",
        }}
      >
        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 stroke-[2.5]" />}
        {label}
      </button>
      <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFile} className="hidden" />
      {showUrlInput && (
        <div className="flex items-center gap-1.5 p-1 bg-slate-900/95 border border-white/20 rounded-full shadow-2xl backdrop-blur-md max-w-[92%] w-64 sm:w-72 pointer-events-auto">
          <div className="pl-2 text-slate-400 shrink-0">
            <Link2 className="w-3.5 h-3.5" />
          </div>
          <input
            ref={urlInputRef}
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                e.preventDefault();
                submitUrl();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelUrl();
              }
            }}
            placeholder="https://... (URL foto)"
            className="flex-1 bg-transparent text-white text-xs px-1 py-1 focus:outline-none placeholder:text-slate-400 min-w-0"
            autoFocus
          />
          <button
            type="button"
            onClick={(e) => { stop(e); submitUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Save URL" : "Simpan URL"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 transition-colors active:scale-95 cursor-pointer shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); cancelUrl(); }}
            onPointerDown={stop}
            onTouchStart={stop}
            title={isEN ? "Cancel" : "Batal"}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white shrink-0 transition-colors active:scale-95 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1.5 mt-2 justify-center">
        <button
          type="button"
          onClick={(e) => { stop(e); random(); }}
          onPointerDown={stop}
          onTouchStart={stop}
          title={isEN ? "Random image (Unsplash)" : "Foto acak (Unsplash)"}
          aria-label={isEN ? "Random image" : "Foto acak"}
          className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-amber-600 hover:bg-slate-300 shadow-sm transition-colors active:scale-95 cursor-pointer"
        >
          <SparkleIcon className="w-3.5 h-3.5 text-amber-500" />
        </button>
        <button
          type="button"
          onClick={(e) => { stop(e); openUrlInput(); }}
          onPointerDown={stop}
          onTouchStart={stop}
          title={isEN ? "Enter image URL" : "Masukkan URL foto"}
          aria-label={isEN ? "Enter image URL" : "Masukkan URL foto"}
          className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 shadow-sm transition-colors active:scale-95 cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

const YT_ID_RE = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/;
const RAW_VIDEO_RE = /\.(mp4|webm|ogg|mov)(\?.*)?$/i;

/** Thumbnail otomatis untuk link YouTube. Vimeo/mp4 tidak punya thumbnail tanpa API, jadi null. */
function getVideoThumb(url?: string | null): string | null {
  const m = url ? url.match(YT_ID_RE) : null;
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}

/** Lightbox video proyek. Di-portal ke body supaya tidak terpotong overflow/transform kartu. */
function WorksVideoModal({ url, title, isEN, onClose }: { url: string; title: string; isEN?: boolean; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const embed = getVideoEmbedUrl(url);
  if (!embed || typeof document === "undefined") return null;
  const isRaw = RAW_VIDEO_RE.test(embed);
  // File mentah hanya boleh http(s); embed YouTube/Vimeo dibangun dari ID sehingga aman.
  if (isRaw && !/^https?:\/\//i.test(embed)) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEN ? `Video: ${title}` : `Video: ${title}`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={isEN ? "Close video" : "Tutup video"}
        className="absolute right-4 top-4 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70 cursor-pointer"
      >
        <X className="h-6 w-6" />
      </button>
      <div onClick={(e) => e.stopPropagation()}>
        {isRaw ? (
          <video
            src={embed}
            controls
            autoPlay
            className="max-h-[75vh] max-w-full rounded-lg bg-black shadow-2xl"
            style={{ minWidth: "min(640px, 90vw)" }}
          />
        ) : (
          <iframe
            src={embed}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="rounded-lg bg-black shadow-2xl"
            style={{ width: "min(840px, 90vw)", height: "min(473px, 60vh)", border: "none" }}
          />
        )}
      </div>
    </div>,
    document.body
  );
}

/** Penanda karya contoh: apa yang masih perlu diganti agar ikut terbit. */
export function WorksSampleBadge({ item, isEN, isEditorMode, className = "absolute bottom-3 left-3 right-3 z-30 flex justify-start" }: {
  item: WorksItem;
  isEN?: boolean;
  isEditorMode?: boolean;
  className?: string;
}) {
  const previewEditing = !!usePreviewEdit();
  if (!isEditorMode && !previewEditing) return null;
  const title = isSampleItem("works", item);
  const photo = isSampleItem("works.photos", item);
  if (!title && !photo) return null;
  const label = title && photo
    ? isEN ? "Sample: change title and photo to publish" : "Contoh: ganti judul dan foto agar tayang"
    : title
      ? isEN ? "Sample: change title to publish" : "Contoh: ganti judul agar tayang"
      : isEN ? "Sample photo: replace to publish" : "Foto contoh: ganti agar tayang";
  return (
    <span className={`pointer-events-none ${className}`}>
      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold leading-tight text-amber-900 shadow">
        {label}
      </span>
    </span>
  );
}

export function WorksCard({
  item,
  idx,
  total,
  radius,
  featured,
  reverse,
  aspect,
  isEditorMode,
  isSelected,
  isEN,
  onUpdateItem,
  onReplaceImage,
  onRemoveItem: onRemoveItemProp,
  onMoveItem: onMoveItemProp,
  collapseSheetForInlineEdit,
  onEditingStateChange,
}: {
  item: WorksItem;
  idx: number;
  total: number;
  radius: string;
  featured?: boolean;
  /** Reverse image/text order for showcase-featured alternating layout. */
  reverse?: boolean;
  /** Override aspect ratio (e.g. masonry varying heights). */
  aspect?: string;
  isEditorMode?: boolean;
  isSelected?: boolean;
  isEN?: boolean;
  onUpdateItem: (idx: number, key: string, val: unknown) => void;
  onReplaceImage?: (idx: number, url: string) => void;
  onRemoveItem?: (idx: number) => void;
  onMoveItem?: (idx: number, dir: -1 | 1) => void;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}) {
  const previewEditing = !!usePreviewEdit();
  const upd = useCallback(
    (key: string) => (_: string, __: string, val: unknown) => onUpdateItem(idx, key, val),
    [idx, onUpdateItem]
  );

  // Remove / move are structural: not offered in the wizard (image replace stays).
  const { structure } = useEditCapabilities();
  const onRemoveItem = structure ? onRemoveItemProp : undefined;
  const onMoveItem = structure ? onMoveItemProp : undefined;
  const duplicateItem = useContext(DuplicateItemContext);
  const duplicate = structure ? duplicateItem : undefined;

  const viewLabel = isEN ? "View Project" : "Lihat Proyek";

  // Video proyek (opsional): link YouTube/Vimeo/mp4. Dibuka di lightbox, bukan tab baru.
  const hasVideo = Boolean(getVideoEmbedUrl(item.video_url || ""));
  const videoThumb = !item.image_url ? getVideoThumb(item.video_url) : null;
  const [videoOpen, setVideoOpen] = useState(false);
  const closeVideo = useCallback(() => setVideoOpen(false), []);

  // Safe link validation (P1-2): prevents javascript: / data: execution
  const href = safeHref(item.project_url, "");
  const external = isExternalHref(href);

  return (
    <article
      className={`group relative flex flex-col overflow-hidden bg-[var(--dt-surface, #f8fafc)] border border-[var(--dt-border)] shadow-sm hover:shadow-lg transition-all duration-300 ${
        featured ? (reverse ? "lg:flex-row-reverse" : "lg:flex-row") : ""
      }`}
      style={{ borderRadius: radius }}
    >
      {/* Tanpa handler hapus/geser, toolbar datang dari pembungkus sortable (varian grid). */}
      {isEditorMode && (onRemoveItem || onMoveItem) && (total > 1 || duplicate) && (
        <ItemToolbar
          className="absolute top-3 right-3 z-30"
          actions={{
            index: idx,
            total,
            onMove: onMoveItem && total > 1 ? (from: number, to: number) => onMoveItem(from, to > from ? 1 : -1) : undefined,
            onDuplicate: duplicate ? () => duplicate(idx) : undefined,
          }}
          onDelete={onRemoveItem && total > 1 ? () => onRemoveItem(idx) : undefined}
        />
      )}
      <div
        className={`relative overflow-hidden bg-cover bg-center shrink-0 ${featured ? "w-full lg:w-1/2" : "w-full"}`}
        style={{ aspectRatio: aspect || (featured ? "16 / 10" : "4 / 3"), background: "var(--dt-surface, #f1f5f9)" }}
      >
        {item.image_url ? (
          isEditorMode || previewEditing ? (
            <InlineImage
              section="works"
              fieldKey={`items.${idx}.image_url`}
              src={item.image_url}
              alt={item.alt_text || item.title}
              onUpdateField={upd("image_url")}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt={item.alt_text || item.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const parent = e.currentTarget.parentElement;
                if (parent) {
                  const fallback = parent.querySelector(".works-img-fallback") as HTMLElement | null;
                  if (fallback) fallback.style.display = "flex";
                }
              }}
            />
          )
        ) : null}
        {videoThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={videoThumb}
            alt={item.alt_text || item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : null}
        {/* Fallback placeholder shown when image fails to load or no URL */}
        <div
          className={`works-img-fallback w-full h-full items-center justify-center text-slate-300 bg-[var(--dt-primary-soft, #f8fafc)] absolute inset-0 ${(item.image_url && !isEditorMode) || videoThumb ? "hidden" : "flex"}`}
        >
          <Camera className="w-10 h-10" />
        </div>
        {isEditorMode && (
          <WorksTileOverlay
            idx={idx}
            total={total}
            isSelected={isSelected}
            onReplace={onReplaceImage}
            onRemove={onRemoveItem}
            onMove={onMoveItem}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
          />
        )}
        {hasVideo &&
          (isEditorMode ? (
            <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                <Play className="h-6 w-6 translate-x-0.5 fill-current" />
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              aria-label={isEN ? `Play video: ${item.title}` : `Putar video: ${item.title}`}
              className="absolute inset-0 z-10 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/25 cursor-pointer"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                <Play className="h-6 w-6 translate-x-0.5 fill-current" />
              </span>
            </button>
          ))}
        <WorksSampleBadge item={item} isEN={isEN} isEditorMode={isEditorMode} />
        {item.year ? (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-bold rounded-full text-white bg-black/55 backdrop-blur-sm ${isEditorMode ? "z-30 pointer-events-auto" : "z-10"}`}
          >
            <InlineText
              section="works"
              fieldKey={`items.${idx}.year`}
              value={item.year ?? ""}
              onUpdateField={upd("year")}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="span"
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </span>
        ) : null}
      </div>

      <div className={`flex flex-col gap-3 p-5 md:p-6 flex-1 ${featured ? "lg:justify-center" : ""}`}>
        {(item.category || isEditorMode) && (
          <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--dt-primary)" }}>
            <InlineText
              section="works"
              fieldKey={`items.${idx}.category`}
              value={item.category ?? ""}
              placeholder={isEN ? "Category (e.g. Branding)..." : "Kategori (mis. Branding)..."}
              onUpdateField={upd("category")}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="span"
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </span>
        )}
        <h3 className="text-lg md:text-xl font-bold leading-snug" style={{ color: "var(--dt-text)", fontFamily: "var(--dt-heading-font)" }}>
          <InlineText
            section="works"
            fieldKey={`items.${idx}.title`}
            value={item.title}
            placeholder={isEN ? "Project title..." : "Judul proyek..."}
            onUpdateField={upd("title")}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            as="span"
          />
        </h3>
        {/* P2-4: Publik hanya tampilkan client (year & category sudah ada di tempat lain) */}
        {item.client && !isEditorMode && (
          <p className="text-xs text-[var(--dt-text-muted)]">
            {isEN ? "Client: " : "Klien: "}{item.client}
          </p>
        )}
        {/* P2-5: Editor hanya 1 field client (year ada di badge foto, category ada di atas) */}
        {isEditorMode && (
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--dt-text-muted)]">
            <InlineText
              section="works"
              fieldKey={`items.${idx}.client`}
              value={item.client || ""}
              placeholder={isEN ? "Client..." : "Klien..."}
              onUpdateField={upd("client")}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          </p>
        )}
        {(item.description || isEditorMode) && (
          <p className="text-sm leading-relaxed text-[var(--dt-text-muted)]">
            {isEditorMode || previewEditing ? (
              <InlineText
                section="works"
                fieldKey={`items.${idx}.description`}
                value={item.description || ""}
                placeholder={isEN ? "Describe this project..." : "Deskripsikan proyek ini..."}
                onUpdateField={upd("description")}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                multiline
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                as="span"
              />
            ) : item.description}
          </p>
        )}
        {isEditorMode ? (
          <span className="text-xs font-semibold" style={{ color: "var(--dt-primary)" }}>
            <InlineText
              section="works"
              fieldKey={`items.${idx}.project_url`}
              value={item.project_url || ""}
              placeholder={isEN ? "Project link (URL)..." : "Link proyek (URL)..."}
              onUpdateField={upd("project_url")}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
            />
          </span>
        ) : href ? (
          <a
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="inline-flex items-center gap-1.5 text-sm font-semibold w-fit hover:underline"
            style={{ color: "var(--dt-primary)" }}
          >
            {external && <ExternalLink className="w-4 h-4" />}
            {viewLabel}
          </a>
        ) : null}
      </div>
    {videoOpen && item.video_url ? (
        <WorksVideoModal url={item.video_url} title={item.title} isEN={isEN} onClose={closeVideo} />
      ) : null}
    </article>
  );
}