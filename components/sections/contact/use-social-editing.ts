import { usePreviewEdit, useShowEditorOnly } from "../editor-chrome-context";

/** Tautan sosial bisa diedit di editor dashboard dan preview wizard; null = hanya lihat. */
export function useSocialEditing(
  isEditorMode?: boolean,
  onUpdateField?: (section: string, key: string, value: unknown) => void,
  onEditingStateChange?: (isEditing: boolean) => void,
) {
  const dashboard = useShowEditorOnly(isEditorMode);
  const preview = usePreviewEdit();
  if (preview) return preview;
  return dashboard && onUpdateField ? { onUpdateField, onEditingStateChange } : null;
}
