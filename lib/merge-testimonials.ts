// Dipakai saat "Timpa dengan versi saya": testimoni asli yang masuk lewat server
// (persetujuan / tambah manual) sejak editor terakhir sinkron tidak boleh hilang.
import { isSampleItem } from "./sample-content";

type Content = Record<string, any>;

const inboxItems = (content: Content | null | undefined): any[] =>
  (content?.testimonials?.items ?? []).filter((item: any) => item?.inbox_id);

/**
 * Gabungan tiga arah, khusus testimoni masuk:
 *   base   = konten terakhir yang tersinkron dengan server,
 *   theirs = konten server sekarang,
 *   mine   = konten di editor.
 * Yang sudah ada di base lalu dihapus pemilik tetap terhapus.
 * Mengembalikan `mine` apa adanya bila tidak ada yang perlu ditambahkan.
 */
export function mergeInboxTestimonials<T extends Content>(base: Content | null | undefined, mine: T, theirs: Content): T {
  const seen = new Set([...inboxItems(base), ...inboxItems(mine)].map((item) => item.inbox_id));
  const added = inboxItems(theirs).filter((item) => !seen.has(item.inbox_id));
  if (!added.length) return mine;

  const section: Content = mine.testimonials ?? { title: "", items: [] };
  // Sama seperti server: testimoni asli menggantikan item contoh.
  const kept = (section.items ?? []).filter((item: unknown) => !isSampleItem("testimonials", item));
  return { ...mine, testimonials: { ...section, items: [...kept, ...added] } };
}
