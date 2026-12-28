/**
 * Tampilan presentasi: testimoni contoh tetap terlihat (dengan label) walau
 * bukan mode edit. Hanya untuk data tampilan, jangan disimpan.
 */
export function showExampleTestimonials<T extends { testimonials?: unknown }>(content: T): T {
  const section = content?.testimonials as Record<string, unknown> | undefined;
  if (section?._is_example !== true) return content;
  const { _is_example, ...rest } = section;
  void _is_example;
  return { ...content, testimonials: { ...rest, _preview_example: true } };
}

/**
 * Pratinjau wizard: proyek dan keahlian contoh tetap terlihat (dengan label),
 * supaya portofolio tidak tampak kosong. Di situs publik tetap disembunyikan.
 */
export function showExamplePortfolio<T extends { works?: unknown; skills?: unknown }>(content: T): T {
  let out = content;
  for (const key of ["works", "skills"] as const) {
    const section = content?.[key] as Record<string, unknown> | undefined;
    if (section?._is_example !== true) continue;
    const { _is_example, ...rest } = section;
    void _is_example;
    out = { ...out, [key]: { ...rest, _preview_example: true } };
  }
  return out;
}
