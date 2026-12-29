/**
 * Edit langsung di preview wizard (teks dan foto saja; struktur tetap di Editor).
 */

type Content = Record<string, Record<string, unknown> | undefined>;

/** Section contoh hanya untuk dilihat: editannya tidak akan ikut terbit. */
export function isExampleSection(section: unknown): boolean {
  const s = section as { _is_example?: unknown; _preview_example?: unknown } | undefined;
  return s?._is_example === true || s?._preview_example === true;
}

/**
 * Sebagian daftar di preview adalah cadangan dari buildFullContent (belum ada di data).
 * Menulis "items.0.title" langsung akan membuang item cadangan lainnya, jadi daftar
 * yang sedang tampil disalin dulu. Mengembalikan undefined bila tidak perlu.
 */
export function fallbackItemsToSeed(stored: Content | undefined, shown: Content, section: string, key: string): unknown[] | undefined {
  if (!key.startsWith("items.")) return undefined;
  const has = stored?.[section]?.items as unknown[] | undefined;
  if (has?.length) return undefined;
  const items = shown[section]?.items as unknown[] | undefined;
  return items?.length ? items : undefined;
}
