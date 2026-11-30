/**
 * Rute yang merender SITUS HASIL GENERATE (bukan UI platform Webjoz).
 * Di rute ini tema gelap platform (.dark) tidak boleh dipasang: situs punya
 * tema sendiri (design_token.theme_mode + toggle pengunjung).
 *
 * Dipakai proxy.ts (header x-webjoz-site, termasuk hasil rewrite subdomain /
 * custom domain), RootLayout, dan Providers (navigasi sisi klien).
 */
export const SITE_ROUTE_PREFIXES = ["/s/", "/site/", "/site-by-domain/", "/preview/"] as const;

export function isSiteRoutePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return SITE_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}
