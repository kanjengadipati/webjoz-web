"use client";

import React from "react";
import { Download, Plus } from "lucide-react";
import { EditableActionLink } from "../../inline-edit";
import { InlineText, navCtaHref } from "../../templates/shared";
import { headerActionStrings } from "./header-strings";
import { portfolioHeaderAction } from "./portfolio-goal";
import type { HeaderVariantProps } from "./types";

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
  const editable = isEditorMode && editorChrome !== false;

  if (action.kind === "contact" && action.cvMissing && editable) {
    return (
      <EditableActionLink
        href="#contact"
        aria-label={strings.addCvAria}
        className={className}
        style={style}
        editable={editable}
        language={language}
      >
        <Plus className={`${mobile ? "mr-2" : "mr-1.5"} h-3.5 w-3.5`} aria-hidden="true" />
        <span className="truncate">
          <InlineText
            section="header"
            fieldKey="nav_cta_text"
            value={header?.nav_cta_text || strings.addCvLabel}
            onUpdateField={onUpdateField}
            isEditorMode={editable}
            isSelected={isSelected}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
            as="span"
            className="truncate"
            pencilAs="span"
            alwaysShowPencil
          />
        </span>
      </EditableActionLink>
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
              alwaysShowPencil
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
        alwaysShowPencil
      />
    </EditableActionLink>
  );
}
