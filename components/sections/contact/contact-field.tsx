"use client";
import React from "react";
import { InlineText } from "../../templates/shared";
import { useEditorChromeEnabled } from "../editor-chrome-context";

/**
 * Contoh kontak di editor dan preview wizard. Hanya dirender, tidak pernah
 * disimpan, jadi tidak ikut terbit.
 */
export function useContactExamples(isEditorMode?: boolean): boolean {
  const inWizardPreview = !useEditorChromeEnabled();
  return inWizardPreview || !!isEditorMode;
}

export const contactExample = (field: "phone" | "email", language?: string) =>
  field === "phone"
    ? "0812-3456-7890"
    : language === "en" ? "hello@yourbusiness.com" : "halo@usahaanda.com";

/** Baris kontak: pensil muncul saat ikon atau teksnya di-hover. */
export const CONTACT_ROW_CLASS =
  "[&:hover_[data-inline-pencil]]:!opacity-100 [&:hover_[data-inline-pencil]]:!pointer-events-auto";

interface Props {
  field: "phone" | "email";
  value?: string;
  language?: string;
  as?: React.ElementType;
  style?: React.CSSProperties;
  pencilAs?: "button" | "span";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- sama dengan tipe InlineText
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export default function ContactField({ field, value, language, as = "span", ...rest }: Props) {
  const examples = useContactExamples(rest.isEditorMode);
  return (
    <InlineText
      {...rest}
      section="contact"
      fieldKey={field}
      value={value ?? ""}
      as={as}
      example={examples}
      placeholder={examples ? contactExample(field, language) : undefined}
    />
  );
}
