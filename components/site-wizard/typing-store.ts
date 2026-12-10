/**
 * Store mini untuk teks parsial animasi mengetik.
 *
 * Sebelumnya setiap tick memanggil `setMessages`, sehingga seluruh wizard (message list,
 * preview, footer) di-render ulang puluhan kali per pesan. Sekarang teks parsial hidup di sini
 * dan hanya <TypingText> yang berlangganan; `messages` berubah 2–3 kali saja per pesan
 * (placeholder masuk, lalu teks final).
 */
const texts = new Map<string, string>();
const subs = new Map<string, Set<() => void>>();

export const typingStore = {
  set(id: string, text: string) {
    texts.set(id, text);
    subs.get(id)?.forEach((fn) => fn());
  },
  get(id: string): string {
    return texts.get(id) ?? "";
  },
  clear(id: string) {
    texts.delete(id);
    // Beri tahu pelanggan terakhir sebelum dilepas, lalu bersihkan.
    subs.get(id)?.forEach((fn) => fn());
    subs.delete(id);
  },
  subscribe(id: string, fn: () => void) {
    let set = subs.get(id);
    if (!set) {
      set = new Set();
      subs.set(id, set);
    }
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  },
};
