import { NextResponse } from "next/server";
import { API_BASE_URL, tenantSiteUrl } from "@/lib/site-config";
import { collectProducts } from "@/lib/product-page";

const xmlEscape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function fetchSite(subdomain: string) {
  const host = `${subdomain}.${process.env.NEXT_PUBLIC_BASE_DOMAIN ?? "webjoz.com"}`;
  const res = await fetch(`${API_BASE_URL}/public/sites?host=${host}`, {
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    const envelope = await res.json().catch(() => null);
    if (envelope?.code === "ERR_PLAN_EXPIRED" || envelope?.code === "ERR_SITE_LOCKED") {
      return "suspended";
    }
    return null;
  }
  const envelope = await res.json();
  if (envelope.status !== "success" || !envelope.data) return null;
  return envelope.data;
}

const EMPTY_URLSET =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subdomain: string }> },
) {
  const { subdomain } = await params;
  const siteUrl = tenantSiteUrl(subdomain);

  const site = await fetchSite(subdomain);

  // A parked site (expired plan) must not advertise any URLs.
  if (site === "suspended") {
    return new NextResponse(EMPTY_URLSET, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  const entries: Array<{ loc: string; lastmod: string; priority: string }> = [
    { loc: siteUrl, lastmod: new Date().toISOString().split("T")[0], priority: "1.0" },
    { loc: `${siteUrl}/blog`, lastmod: new Date().toISOString().split("T")[0], priority: "0.8" },
  ];

  try {
    const siteId = site && typeof site === "object" ? site.site?.id : undefined;
    if (siteId) {
      const blogRes = await fetch(`${API_BASE_URL}/public/sites/${siteId}/blog-posts`, {
        next: { revalidate: 300 },
      });
      if (blogRes.ok) {
        const blogEnvelope = await blogRes.json();
        const posts: Array<{ slug?: string; updated_at?: string; published_at?: string }> =
          blogEnvelope.data ?? [];
        for (const post of posts) {
          if (!post.slug) continue;
          const lastmod = (post.updated_at || post.published_at || "")
            .slice(0, 10);
          entries.push({
            loc: `${siteUrl}/blog/${post.slug}`,
            lastmod: lastmod || new Date().toISOString().split("T")[0],
            priority: "0.6",
          });
        }
      }
    }
  } catch {
    // fall back to the minimal entry set
  }

  // One entry per catalog item that has a stable id (see lib/product-page.ts).
  try {
    if (site && typeof site === "object") {
      for (const ref of collectProducts(site.content)) {
        entries.push({
          loc: `${siteUrl}/p/${ref.slug}`,
          lastmod: new Date().toISOString().split("T")[0],
          priority: "0.7",
        });
      }
    }
  } catch {
    // product entries are best-effort
  }

  const urlset = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      (e) =>
        `  <url>\n    <loc>${xmlEscape(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join("\n")}\n</urlset>\n`;

  return new NextResponse(urlset, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
