import { NextResponse } from "next/server";
import { BASE_DOMAIN, tenantSiteUrl } from "@/lib/site-config";
import { buildSitemapXml, fetchSiteForSitemap, SITEMAP_HEADERS } from "@/lib/site-sitemap";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subdomain: string }> },
) {
  const { subdomain } = await params;
  const site = await fetchSiteForSitemap(`${subdomain}.${BASE_DOMAIN}`);
  const xml = await buildSitemapXml(tenantSiteUrl(subdomain), site);
  return new NextResponse(xml, { headers: SITEMAP_HEADERS });
}
