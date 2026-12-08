/**
 * Hanya terima path internal ("/foo?x=1"). Menolak URL absolut, protocol-relative
 * ("//evil.com"), backslash, dan skema seperti javascript:, supaya parameter
 * ?redirect= tidak bisa dipakai sebagai open redirect / XSS.
 */
export function safeRedirectPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const s = value.trim();
  if (!s.startsWith("/") || s.startsWith("//")) return null;
  if (s.includes("\\") || /[\u0000-\u001f]/.test(s)) return null;
  return s;
}
