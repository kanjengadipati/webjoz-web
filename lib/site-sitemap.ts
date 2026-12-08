import { API_BASE_URL } from "@/lib/site-config";
import { collectProducts } from "@/lib/product-page";

const xmlEscape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const EMPTY_URLSET =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`;

export const SITEMAP_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

/** Result of GET /public/sites?host=...: the site payload, "suspended" for a parked site, or null. */
export type SitemapSite = { site?: { id?: number }; content?: unknown } | "suspended" | null;

export async function fetchSiteForSitemap(host: string): Promise<SitemapSite> {
  const res = await fetch(`${API_BASE_URL}/public/sites?host=${encodeURIComponent(host)}`, {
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

/**
 * Builds the sitemap XML for one site: home, blog index, blog posts and one
 * entry per catalog item that has a stable id. `siteUrl` is the public origin
 * (subdomain or custom domain) without a trailing slash.
 */
export async function buildSitemapXml(siteUrl: string, site: SitemapSite): Promise<string> {
  // A parked site (expired plan) must not advertise any URLs.
  if (site === "suspended") return EMPTY_URLSET;

  const today = new Date().toISOString().split("T")[0];
  const entries: Array<{ loc: string; lastmod: string; priority: string }> = [
    { loc: siteUrl, lastmod: today, priority: "1.0" },
    { loc: `${siteUrl}/blog`, lastmod: today, priority: "0.8" },
  ];

  try {
    const siteId = site?.site?.id;
    if (siteId) {
      const blogRes = await fetch(`${API_BASE_URL}/public/sites/${siteId}/blog-posts`, {
        next: { revalidate: 300 },
      });
      if (blogRes.ok) {
        const blogEnvelope = await blogRes.json();
        const posts: Array<{ slug?: string; updated_at?: string; published_at?: string }> = blogEnvelope.data ?? [];
        for (const post of posts) {
          if (!post.slug) continue;
          const lastmod = (post.updated_at || post.published_at || "").slice(0, 10);
          entries.push({ loc: `${siteUrl}/blog/${post.slug}`, lastmod: lastmod || today, priority: "0.6" });
        }
      }
    }
  } catch {
    // fall back to the minimal entry set
  }

  try {
    if (site && typeof site === "object") {
      for (const ref of collectProducts(site.content)) {
        entries.push({ loc: `${siteUrl}/p/${ref.slug}`, lastmod: today, priority: "0.7" });
      }
    }
  } catch {
    // product entries are best-effort
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      (e) =>
        `  <url>\n    <loc>${xmlEscape(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join("\n")}\n</urlset>\n`;
}
