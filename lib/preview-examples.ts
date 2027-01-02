import { itemizeExample } from "./sample-content";

const EXAMPLE_SECTIONS = ["skills", "stats", "partners", "pricing"] as const;

/**
 * Preview wizard: section contoh tetap terlihat (dengan label) walau bukan mode
 * edit. Hanya untuk data tampilan, jangan disimpan; web publish tetap membaca
 * `_is_example` dan menyembunyikannya.
 */
export function showExampleSections<T extends object>(content: T): T {
  const next = { ...content } as Record<string, unknown>;
  for (const key of EXAMPLE_SECTIONS) {
    const section = next[key] as Record<string, unknown> | undefined;
    if (section?._is_example !== true) continue;
    const { _is_example, ...rest } = section;
    void _is_example;
    next[key] = { ...rest, _preview_example: true };
  }
  // Karya dan testimoni bisa diedit langsung: statusnya per item, bukan per section.
  for (const name of ["works", "testimonials"]) {
    const section = next[name] as Record<string, unknown> | undefined;
    if (section) next[name] = itemizeExample(name, section);
  }
  return next as T;
}

// Alias kompatibilitas lama.
export const showExampleTestimonials = showExampleSections;
export const showExamplePortfolio = showExampleSections;

/**
 * Satu-satunya aturan contoh tautan kontak, dipakai preview wizard dan editor.
 * `business` = jenis + sub-jenis usaha; editor belum menyimpannya, jadi kosong.
 */
export function contactLinkSuggestions(
  business: string,
  hasWorks: boolean,
  previewLinks?: string[],
): string[] {
  if (previewLinks && previewLinks.length > 0) return previewLinks;
  const kind = business.toLowerCase();
  if (/tokoh publik|public figure/.test(kind)) return ["instagram", "youtube", "linkedin"];
  if (hasWorks) {
    if (/developer|programmer|software|engineer/.test(kind)) return ["linkedin", "github", "email"];
    if (/foto|photo|video/.test(kind)) return ["instagram", "whatsapp", "email"];
    return ["linkedin", "behance", "dribbble"];
  }
  if (/kuliner|makan|resto|cafe|kafe|kopi|warung|bakery|catering|food|jasa|service|bengkel|salon|laundry|klinik/.test(kind)) return ["whatsapp", "instagram", "maps"];
  if (/toko|produk|shop|store|retail|fashion/.test(kind)) return ["whatsapp", "instagram", "tiktok"];
  return kind ? ["whatsapp", "instagram", "email"] : ["whatsapp", "instagram", "facebook"];
}

/** Contoh tautan kontak sesuai jenis usaha; platform yang sudah diisi disaring saat render. */
export function showExampleContactLinks<T extends { contact?: unknown; footer?: unknown; hero?: unknown; works?: unknown }>(content: T, business: string, previewLinks?: string[]): T {
  const contact = content?.contact as Record<string, unknown> | undefined;
  if (!contact) return content;

  const links = contactLinkSuggestions(business, Boolean(content.works), previewLinks);

  // Status "open to work" hanya kalau memang sudah ada di konten hero.
  const accessory = (content.hero as { accessory?: { type?: string; value?: string } } | undefined)?.accessory;
  const availability = accessory?.type === "availability" ? accessory.value : undefined;
  return { ...content, contact: { ...contact, _preview_contact: { links, availability } } };
}
