/**
 * Helper DOM untuk komponen yang dirender di dalam <iframe> preview wizard.
 * Kode React berjalan di realm halaman induk, tetapi elemennya milik dokumen iframe,
 * sehingga `document`/`window` global TIDAK boleh dipakai untuk seleksi, posisi,
 * portal, atau listener yang berhubungan dengan elemen itu.
 */
export const ownerDoc = (el: { ownerDocument?: Document | null } | null | undefined): Document =>
  el?.ownerDocument ?? document;

export const ownerWin = (el: { ownerDocument?: Document | null } | null | undefined): Window =>
  ownerDoc(el).defaultView ?? window;

/** Dokumen yang dipantau untuk "klik di luar / Escape": dokumen elemen + dokumen induk bila berbeda. */
export const outsideDocs = (el: { ownerDocument?: Document | null } | null | undefined): Document[] => {
  const d = ownerDoc(el);
  return d === document ? [d] : [d, document];
};
