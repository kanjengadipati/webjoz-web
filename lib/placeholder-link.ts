// Tautan yang hanya menunjuk halaman depan platform ("https://github.com"):
// pengisi di preview wizard yang belum diisi pemilik dan tidak ikut terbit.
// Harus sama dengan bareSocialURL di webjoz-api (placeholder_strip.go).
const BARE_SOCIAL_URL =
  /^(https?:\/\/)?(www\.)?(github\.com|linkedin\.com(\/in)?|instagram\.com|facebook\.com|twitter\.com|x\.com|youtube\.com|tiktok\.com|behance\.net|dribbble\.com)\/?$/i;

export function isPlaceholderLink(url: string | null | undefined): boolean {
  return BARE_SOCIAL_URL.test((url ?? "").trim());
}
