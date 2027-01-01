"use client";

import React, { useRef, useState } from "react";
import { Download, Loader2, Plus } from "lucide-react";
import { EditableActionLink } from "../../inline-edit";
import { InlineText, navCtaHref } from "../../templates/shared";
import { headerActionStrings } from "./header-strings";
import { portfolioHeaderAction } from "./portfolio-goal";
import type { HeaderVariantProps } from "./types";
import { usePreviewEdit } from "../editor-chrome-context";
import { useAuthToken } from "@/lib/auth-store";
import { uploadCvFile } from "@/components/file-upload";
import { useToast } from "@/components/toast-provider";
import {
  clearPendingCvFromLocalStorage,
  savePendingCvToLocalStorage,
  validatePdfFile,
} from "@/lib/pending-cv-store";

type ActionProps = Pick<
  HeaderVariantProps,
  "header" | "design_token" | "language" | "onUpdateField" | "isEditorMode" | "editorChrome" | "isSelected" | "collapseSheetForInlineEdit" | "onEditingStateChange"
> & {
  className?: string;
  style?: React.CSSProperties;
  /** Menu seluler menaruh aksi ini sebagai item terakhir. */
  mobile?: boolean;
};

/**
 * Satu slot aksi header untuk semua varian. Untuk portofolio pribadi, CV
 * menggantikan CTA kontak bila tujuan hire/both dan cv_url tersedia.
 */
export default function HeaderAction({
  header,
  design_token,
  language,
  onUpdateField,
  isEditorMode,
  editorChrome,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  className = "",
  style,
  mobile = false,
}: ActionProps) {
  const action = portfolioHeaderAction(header, design_token, language);
  const strings = headerActionStrings(language);
  const previewEdit = usePreviewEdit();
  const editable = isEditorMode && editorChrome !== false;
  const canUploadCv = editable || (!!previewEdit && !!onUpdateField);
  const isEN = language === "en";
  const token = useAuthToken();
  const { pushToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleCvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      validatePdfFile(file);
    } catch (err: unknown) {
      pushToast(
        err instanceof Error ? err.message : isEN ? "File must be a PDF." : "Format file harus PDF.",
        "error",
      );
      return;
    }
    setUploading(true);
    try {
      const nextUrl = token
        ? await uploadCvFile(file)
        : (await savePendingCvToLocalStorage(file)).markerUrl;
      if (token) clearPendingCvFromLocalStorage();
      onUpdateField?.("header", "cv_url", nextUrl);
      if (!header?.cv_label) {
        onUpdateField?.("header", "cv_label", strings.cvLabel);
      }
      pushToast(
        token
          ? (isEN ? "CV uploaded!" : "CV berhasil diupload!")
          : (isEN ? "CV saved temporarily until you save the site." : "CV disimpan sementara sampai situs disimpan."),
        "success",
      );
    } catch (err: unknown) {
      pushToast(
        err instanceof Error ? err.message : isEN ? "Failed to upload CV." : "Gagal mengupload CV.",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  if (action.kind === "contact" && action.cvMissing && canUploadCv) {
    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => void handleCvFileChange(e)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
          aria-label={strings.addCvAria}
          title={isEN ? "Not set yet — click to upload PDF CV" : "Belum diisi — klik untuk upload CV PDF"}
          className={`${className} opacity-60 border border-dashed hover:opacity-100 hover:border-solid transition-opacity`}
          style={style}
        >
          {uploading ? (
            <Loader2 className={`${mobile ? "mr-2" : "mr-1.5"} h-3.5 w-3.5 animate-spin`} aria-hidden="true" />
          ) : (
            <Download className={`${mobile ? "mr-2" : "mr-1.5"} h-3.5 w-3.5`} aria-hidden="true" />
          )}
          <span className="truncate">{header?.cv_label || strings.cvLabel}</span>
        </button>
      </>
    );
  }

  if (action.kind === "cv") {
    return (
      <EditableActionLink
        href={action.href}
        target="_blank"
        rel="noopener"
        aria-label={action.ariaLabel}
        className={className}
        style={style}
        editable={editable}
        language={language}
      >
        <Download className={`${mobile ? "mr-2" : "mr-1.5"} h-3.5 w-3.5 shrink-0`} aria-hidden="true" />
        <span className="truncate">
          {action.label ? (
            <InlineText
              section="header"
              fieldKey="cv_label"
              value={action.label}
              onUpdateField={onUpdateField}
              isEditorMode={editable}
              isSelected={isSelected}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
              as="span"
              className="truncate"
              pencilAs="span"
            />
          ) : null}
        </span>
      </EditableActionLink>
    );
  }

  return (
    <EditableActionLink
      href={action.href ?? navCtaHref(header?.nav_cta_text, header?.nav_cta_href)}
      aria-label={action.ariaLabel}
      className={className}
      style={style}
      editable={editable}
      language={language}
    >
      <InlineText
        section="header"
        fieldKey="nav_cta_text"
        value={action.label}
        onUpdateField={onUpdateField}
        isEditorMode={editable}
        isSelected={isSelected}
        collapseSheetForInlineEdit={collapseSheetForInlineEdit}
        onEditingStateChange={onEditingStateChange}
        as="span"
        className="truncate"
        pencilAs="span"
      />
    </EditableActionLink>
  );
}
