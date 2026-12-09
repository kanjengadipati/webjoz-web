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

/**
 * Pertanyaan "bidang apa?" untuk picker manual (Bidang → spesialisasi), disesuaikan dengan
 * purpose: usaha, perusahaan, instansi, atau netral. Dipakai saat user melewati deskripsi,
 * AI belum yakin, maupun AI gagal (satu kalimat yang sama untuk ketiganya).
 */
export function pickFieldPromptForPurpose(purpose?: string | null): DescriptionPrompt {
  const line1 = "Agar kontennya sesuai, mari tentukan bidangnya.";
  switch (purpose) {
    case "business":
      return { key: "dashboard.wizard.pickFieldPromptBusiness", fallback: `${line1}\nUsaha Anda bergerak di bidang apa?` };
    case "company_profile":
      return { key: "dashboard.wizard.pickFieldPromptCompany", fallback: `${line1}\nPerusahaan Anda bergerak di bidang apa?` };
    case "institution":
      return { key: "dashboard.wizard.pickFieldPromptInstitution", fallback: `${line1}\nInstansi Anda menangani bidang apa?` };
    default:
      return { key: "dashboard.wizard.pickFieldPromptOther", fallback: `${line1}\nWebsite ini berkaitan dengan bidang apa?` };
  }
}
