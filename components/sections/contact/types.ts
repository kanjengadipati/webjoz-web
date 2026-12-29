"use client";
import type { DesignToken, TemplateProps } from "../../templates/types";

export interface ContactVariantProps {
  contact: TemplateProps["content"]["contact"];
  design_token?: DesignToken | null;
  onSubmitLead?: TemplateProps["onSubmitLead"];
  leadSubmitting?: boolean;
  leadSuccess?: boolean;
  leadError?: string | null;
  footer?: TemplateProps["content"]["footer"];
  /** Platform yang ditawarkan di editor bila tautannya belum diisi. */
  linkSuggestions?: string[];
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  language?: "id" | "en";
}
