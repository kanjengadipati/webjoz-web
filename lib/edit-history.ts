/**
 * Riwayat edit murni (tanpa React) untuk wizard preview.
 * Menyimpan snapshot SEBELUM sebuah edit; edit teks beruntun pada field yang sama
 * digabung (snapshot paling awal dipertahankan), edit struktural (array/objek,
 * hapus item, ganti gambar) selalu menjadi satu langkah.
 */
export interface EditHistory<T> {
  past: T[];
  lastKey: string | null;
  lastAt: number;
}

export interface PushOptions {
  max?: number;
  coalesceMs?: number;
  /** true untuk edit non-teks: tidak pernah digabung. */
  structural?: boolean;
}

export const emptyEditHistory = <T,>(): EditHistory<T> => ({ past: [], lastKey: null, lastAt: 0 });

export function pushEdit<T>(
  history: EditHistory<T>,
  snapshot: T,
  key: string,
  now: number,
  { max = 20, coalesceMs = 800, structural = false }: PushOptions = {},
): EditHistory<T> {
  // Snapshot yang sama (referensi identik) berarti state belum berubah sejak langkah
  // terakhir, mis. beberapa updateField dalam satu aksi sebelum React merender ulang.
  if (history.past[0] === snapshot) return { ...history, lastKey: key, lastAt: now };
  const sameBurst = history.lastKey === key && now - history.lastAt < coalesceMs;
  // Edit teks beruntun pada field yang sama: jangan tambah langkah baru, tapi
  // perpanjang jendela supaya mengetik panjang tetap satu langkah undo.
  if (!structural && sameBurst) return { ...history, lastAt: now };
  // Beberapa updateField dalam satu aksi (mis. foto + kredit + posisi) = satu langkah.
  if (structural && history.lastKey === key && now - history.lastAt < 50) return { ...history, lastAt: now };
  return { past: [snapshot, ...history.past].slice(0, max), lastKey: key, lastAt: now };
}

export function popEdit<T>(history: EditHistory<T>): { history: EditHistory<T>; snapshot: T | undefined } {
  const [snapshot, ...rest] = history.past;
  return { history: { past: rest, lastKey: null, lastAt: 0 }, snapshot };
}
