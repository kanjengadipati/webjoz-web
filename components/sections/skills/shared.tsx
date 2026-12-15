import type { DesignToken, TemplateProps } from "@/components/templates/types";
import { skillsStrings } from "./skills-strings";

export interface SkillsVariantProps {
  skills: NonNullable<TemplateProps["content"]["skills"]>;
  design_token?: DesignToken | null;
  language?: "id" | "en";
  onUpdateField?: (section: string, key: string, value: any) => void;
  isEditorMode?: boolean;
  isSelected?: boolean;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
}

export function getLevelPercent(level?: "beginner" | "intermediate" | "expert"): number {
  switch (level) {
    case "beginner":
      return 33;
    case "intermediate":
      return 66;
    case "expert":
      return 100;
    default:
      return 75;
  }
}

export function getLevelLabel(level?: "beginner" | "intermediate" | "expert", lang: "id" | "en" = "id"): string {
  if (!level) return "";
  const L = skillsStrings(lang);
  switch (level) {
    case "beginner":
      return L.levelBeginner;
    case "intermediate":
      return L.levelIntermediate;
    case "expert":
      return L.levelExpert;
  }
}
