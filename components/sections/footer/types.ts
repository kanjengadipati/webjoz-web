"use client";
import type { DesignToken } from "../../templates/types";

export interface FooterVariantProps {
  footer: {
    copyright_text?: string;
    tagline?: string;
    social_links?: Array<{ platform: string; url: string }>;
    slogan?: string;
    cta_text?: string;
    newsletter_title?: string;
    newsletter_description?: string;
    social_title?: string;
    [key: string]: unknown;
  };
  design_token?: DesignToken | null;
  brand_name?: string;
  /** URL logo brand — sama dengan header?.logo_url */
  logo_url?: string;
  /** Icon key brand — sama dengan header?.icon */
  logo_icon?: string;
  language?: "id" | "en";
  hasBlog?: boolean;
  /** Key section yang benar-benar punya konten (mis. "about", "faq"). Undefined = perilaku lama (semua link tampil). */
  presentSections?: string[];
  contactAddress?: string;
  contactMapsUrl?: string;
  contactOpeningHours?: string;
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  editorChrome?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}
