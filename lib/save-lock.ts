/**
 * Kunci simpan berstempel waktu (mencegah dua proses "Buat Situs" berjalan bersamaan)
 * dengan masa berlaku, supaya kunci yatim (tab ditutup di tengah simpan) tidak
 * memblokir selamanya. Proses yang sedang berjalan memperbarui stempelnya berkala.
 */
export interface LockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SAVE_LOCK_TTL_MS = 60_000;

/** true bila kunci berhasil diambil; false bila proses lain masih aktif (stempel < TTL). */
export function acquireLock(storage: LockStorage, key: string, now = Date.now(), ttlMs = SAVE_LOCK_TTL_MS): boolean {
  const at = Number(storage.getItem(key));
  if (Number.isFinite(at) && at > 0 && now - at < ttlMs) return false;
  storage.setItem(key, String(now));
  return true;
}

/** Perpanjang kunci milik proses yang sedang berjalan. */
export function refreshLock(storage: LockStorage, key: string, now = Date.now()): void {
  storage.setItem(key, String(now));
}

export function releaseLock(storage: LockStorage, key: string): void {
  storage.removeItem(key);
}
