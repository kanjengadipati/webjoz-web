/**
 * Deteksi URL media sementara. Sengaja memakai pola (bukan sekadar startsWith)
 * supaya teks pengguna yang kebetulan diawali "blob:" / "pending-media:"
 * tidak dianggap media lalu dikosongkan.
 */
const BLOB_URL_RE = /^blob:\S+$/;
const PENDING_MEDIA_RE = /^pending-media:[\w-]{8,64}$/;

export const PENDING_MEDIA_PREFIX = "pending-media:";

export const isBlobUrl = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 2048 && BLOB_URL_RE.test(v);

export const isPendingMediaRef = (v: unknown): v is string =>
  typeof v === "string" && PENDING_MEDIA_RE.test(v);

export const pendingMediaId = (v: string): string => v.slice(PENDING_MEDIA_PREFIX.length);
