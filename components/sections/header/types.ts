"use client";
import type { DesignToken } from "../../templates/types";

export interface HeaderVariantProps {
  header: {
    brand_name?: string;
    tagline?: string;
    logo_url?: string;
    /** Logo versi terang (opsional) untuk header transparan di atas hero gelap. */
    logo_url_light?: string;
    icon?: string;
    nav_cta_text?: string;
    nav_cta_hidden?: boolean;
    nav_cta_href?: string;
    nav_labels?: Record<string, string>;
    cv_url?: string;
    cv_label?: string;
  };
  design_token?: DesignToken | null;
  sectionOrder: string[];
  hiddenSections?: string[];
  navLinkClass?: string;
  drawerStyle?: React.CSSProperties;
  extraLinks?: { label: string; href: string }[];
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  editorChrome?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}
