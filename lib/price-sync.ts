/** Menjaga teks harga (yang dilihat pelanggan) dan nominal (yang ditagih server) tetap sama. */

const SIMPLE_PRICE = /^\s*(?:rp\.?|idr)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(?:\d{1,2}|-))?\s*$/i;

export function parseSimplePrice(text: string): number | null {
  const match = SIMPLE_PRICE.exec(text);
  return match ? Number(match[1].replace(/\./g, "")) : null;
}

export const formatPrice = (amount: number) => `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;

/** Nominal mengikuti teks kalau teksnya harga polos; teks bebas membiarkan nominal. */
export function amountFromDisplay(text: string, current: number | null | undefined): number | null {
  if (!text.trim()) return null;
  return parseSimplePrice(text) ?? current ?? null;
}

/** Teks mengikuti nominal kecuali penjual menulis teks khusus. */
export function displayFromAmount(display: string, previous: number | null | undefined, next: number | null): string {
  const isAuto = !display.trim() || (previous != null && parseSimplePrice(display) === previous);
  if (!isAuto) return display;
  return next == null ? "" : formatPrice(next);
}

/** true kalau teks memuat angka harga, tetapi tidak satu pun sama dengan nominal. */
export function priceMismatch(display: string, amount: number | null | undefined): boolean {
  const numbers = (display.match(/\d{1,3}(?:\.\d{3})+|\d+/g) ?? [])
    .map((n) => Number(n.replace(/\./g, "")))
    .filter((n) => n >= 100);
  return numbers.length > 0 && !numbers.includes(amount ?? -1);
}
