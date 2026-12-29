/** "?preview_token=…" dari alamat halaman, agar ikut ke halaman preview lain. */
export function previewQuery(search: string): string {
  const token = new URLSearchParams(search).get("preview_token");
  return token ? `?preview_token=${encodeURIComponent(token)}` : "";
}
