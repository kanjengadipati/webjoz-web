/**
 * Util nomor WhatsApp/telepon untuk editor.
 * Satu sumber kebenaran untuk konversi nomor lokal -> format internasional (wa.me) dan sebaliknya.
 */

/** Kode negara default untuk nomor yang diawali satu angka 0 (format lokal). */
export const DEFAULT_WA_COUNTRY_CODE = "62";

/** Digit minimum agar nomor dianggap lengkap dan layak ditulis ke tautan. */
export const MIN_WA_DIGITS = 8;

const WA_URL_RE = /wa\.me|whatsapp\.com|whatsapp:\/\//i;

export const isWhatsAppUrl = (url: string | null | undefined): boolean =>
  !!url && WA_URL_RE.test(url);

/**
 * Normalisasi input ke digit internasional tanpa "+".
 * "+1 415 555 0100" / "001415..." -> apa adanya; "0812..." -> kode negara default + "812...".
 */
export function normalizeWaDigits(raw: string, countryCode = DEFAULT_WA_COUNTRY_CODE): string {
  const trimmed = (raw || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return countryCode + digits.slice(1);
  return digits;
}

/** Ambil digit nomor dari tautan wa.me / api.whatsapp.com?phone=. */
export function extractWaDigits(url: string | null | undefined): string {
  if (!url) return "";
  const cleaned = url.replace(/\s+/g, "");
  const match = cleaned.match(/(?:wa\.me\/|phone=)([0-9]+)/i);
  return match ? match[1] : "";
}

/** Bangun tautan wa.me, atau "" jika nomor belum lengkap. */
export function buildWaUrl(raw: string, countryCode = DEFAULT_WA_COUNTRY_CODE): string {
  const digits = normalizeWaDigits(raw, countryCode);
  return digits.length >= MIN_WA_DIGITS ? `https://wa.me/${digits}` : "";
}

/** Digit internasional -> tampilan lokal "0812..." bila kode negara default, selain itu "+<digit>". */
export function waDigitsToDisplay(digits: string, countryCode = DEFAULT_WA_COUNTRY_CODE): string {
  if (!digits) return "";
  if (digits.startsWith(countryCode)) return "0" + digits.slice(countryCode.length);
  return "+" + digits;
}
