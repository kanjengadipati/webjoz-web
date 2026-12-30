import { itemizeExampleWorks } from "./sample-content";

const EXAMPLE_SECTIONS = ["testimonials", "skills", "stats", "partners", "pricing"] as const;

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
  // Karya bisa diedit langsung: statusnya per item, bukan per section.
  const works = next.works as Record<string, unknown> | undefined;
  if (works) next.works = itemizeExampleWorks(works);
  return next as T;
}

// Alias kompatibilitas lama.
export const showExampleTestimonials = showExampleSections;
export const showExamplePortfolio = showExampleSections;

/** Contoh tautan kontak sesuai jenis usaha, bila pemilik belum punya tautan sendiri. */
export function showExampleContactLinks<T extends { contact?: unknown; footer?: unknown; hero?: unknown; works?: unknown }>(content: T, business: string): T {
  const contact = content?.contact as Record<string, unknown> | undefined;
  const social = (content?.footer as { social_links?: unknown[] } | undefined)?.social_links;
  if (!contact || (social?.length ?? 0) > 0) return content;

  const kind = business.toLowerCase();
  let links = ["whatsapp", "instagram", "email"];
  if (content.works) {
    links = /developer|programmer|software|engineer/.test(kind)
      ? ["linkedin", "github", "email"]
      : /foto|photo|video/.test(kind)
        ? ["instagram", "whatsapp", "email"]
        : ["linkedin", "behance", "dribbble"];
  } else if (/kuliner|makan|resto|cafe|kafe|kopi|warung|bakery|catering|food|jasa|service|bengkel|salon|laundry|klinik/.test(kind)) {
    links = ["whatsapp", "instagram", "maps"];
  } else if (/toko|produk|shop|store|retail|fashion/.test(kind)) {
    links = ["whatsapp", "instagram", "tiktok"];
  }

  // Status "open to work" hanya kalau memang sudah ada di konten hero.
  const accessory = (content.hero as { accessory?: { type?: string; value?: string } } | undefined)?.accessory;
  const availability = accessory?.type === "availability" ? accessory.value : undefined;
  return { ...content, contact: { ...contact, _preview_contact: { links, availability } } };
}
