import { archetypeGroup } from "@/lib/showcase-archetypes";
import { uploadFontFile } from "@/components/file-upload";
import { dataUrlToBlob, fontExtFromMime } from "@/lib/wizard-font-storage";

export const QUALITY_GATE_THRESHOLD = 70;
export const MAX_QUALITY_RETRIES = 1;

export async function persistCustomFonts(
  typography: Record<string, any> | undefined,
  baseTypography: Record<string, any> | undefined,
  notifyFail: (slot: "heading" | "body") => void
) {
  if (!typography) return typography;
  const next = { ...typography };
  for (const slot of ["heading", "body"] as const) {
    const urlKey = `${slot}_font_url`;
    const nameKey = `${slot}_font`;
    const url: string | undefined = next[urlKey];
    if (!url?.startsWith("data:")) continue;
    try {
      const blob = dataUrlToBlob(url);
      const ext = fontExtFromMime(blob.type);
      next[urlKey] = await uploadFontFile(
        new File([blob], `${slot}-font.${ext}`, { type: blob.type })
      );
    } catch (err) {
      console.error(`[wizard] failed to upload ${slot} font before save`, err);
      // Kembalikan NAMA font juga, bukan hanya URL, agar template tidak meminta
      // nama font kustom itu ke Google Fonts.
      next[urlKey] = "";
      next[nameKey] = baseTypography?.[nameKey] ?? "Inter";
      notifyFail(slot);
    }
  }
  return next;
}

/**
 * Pick section variants to carry from an inspiration style:
 * - Always carry header, hero, and footer (universal across all business types).
 * - Carry all section variants when source and target belong to the same parent group.
 */
export function pickCompatibleVariants(
  variants: Record<string, any> | undefined,
  sourceArchetype?: string | null,
  targetArchetype?: string | null,
): Record<string, any> | undefined {
  if (!variants || typeof variants !== "object") return undefined;
  const sameGroup =
    Boolean(sourceArchetype && targetArchetype) &&
    archetypeGroup(sourceArchetype!).key === archetypeGroup(targetArchetype!).key;
  if (sameGroup) return { ...variants };
  const core: Record<string, any> = {};
  for (const k of ["header", "hero", "footer"]) {
    if (variants[k]) core[k] = variants[k];
  }
  return Object.keys(core).length > 0 ? core : undefined;
}
