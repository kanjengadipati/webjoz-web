/**
 * business-kind.ts — pure helpers for the "Usaha → jenis usaha" onboarding step.
 *
 * Kept free of imports so Node's TS stripper can load it in script tests.
 * The chip list itself (ids, order, labels) comes from the API via
 * archetype-meta.ts (archetypeChipsForPurpose); this file only decides which
 * description prompt each chosen archetype gets.
 */

export interface DescriptionPrompt {
  key: string;
  fallback: string;
}

const TAIL = "Tak perlu lengkap — nanti AI bantu rapikan.";

/** Prompt deskripsi per archetype yang bisa dipilih lewat chip jenis usaha. */
const DESCRIPTION_PROMPTS: Record<string, DescriptionPrompt> = {
  food_venue: {
    key: "dashboard.wizard.descriptionPromptFoodVenue",
    fallback: `Ceritakan usaha makanan atau minuman Anda — menu andalan, suasana, dan cara pelanggan memesan. ${TAIL}`,
  },
  retail_catalog: {
    key: "dashboard.wizard.descriptionPromptRetail",
    fallback: `Ceritakan produk yang Anda jual — jenis barangnya, keunggulannya, dan cara pelanggan membeli. ${TAIL}`,
  },
  booking_service: {
    key: "dashboard.wizard.descriptionPromptBooking",
    fallback: `Ceritakan layanan Anda — jenis layanan, area jangkauan, dan cara pelanggan memesan. ${TAIL}`,
  },
  lodging: {
    key: "dashboard.wizard.descriptionPromptLodging",
    fallback: `Ceritakan penginapan Anda — jenis kamar atau unit, fasilitas, dan lokasinya. ${TAIL}`,
  },
};

/**
 * Description prompt for the archetype the user picked, or null when there is
 * none (the caller then uses the generic "Usaha" prompt).
 */
export function descriptionPromptForArchetype(archetypeId?: string | null): DescriptionPrompt | null {
  if (!archetypeId) return null;
  return Object.prototype.hasOwnProperty.call(DESCRIPTION_PROMPTS, archetypeId)
    ? DESCRIPTION_PROMPTS[archetypeId]
    : null;
}
