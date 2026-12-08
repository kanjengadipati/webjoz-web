import { NextResponse } from "next/server";
import { EMPTY_URLSET, buildSitemapXml, fetchSiteForSitemap, SITEMAP_HEADERS } from "@/lib/site-sitemap";

// Hosts reaching this route were rewritten by proxy.ts from a verified custom
// domain; anything that is not a plain hostname is rejected.
const HOST_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ host: string }> },
) {
  const { host: rawHost } = await params;
  const host = decodeURIComponent(rawHost).toLowerCase();
  if (!HOST_RE.test(host)) {
    return new NextResponse(EMPTY_URLSET, { status: 404, headers: SITEMAP_HEADERS });
  }
  const site = await fetchSiteForSitemap(host);
  if (site === null) {
    return new NextResponse(EMPTY_URLSET, { status: 404, headers: SITEMAP_HEADERS });
  }
  const xml = await buildSitemapXml(`https://${host}`, site);
  return new NextResponse(xml, { headers: SITEMAP_HEADERS });
}
