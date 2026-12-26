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
