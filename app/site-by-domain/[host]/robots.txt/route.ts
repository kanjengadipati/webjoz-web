import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/site-config";

const defaultRobots = (host: string) => `User-agent: *
Allow: /

Sitemap: https://${host}/sitemap.xml
`;

// A parked site (expired plan) must not be crawled at all.
const SUSPENDED_ROBOTS = `User-agent: *
Disallow: /
`;

async function resolveRobots(host: string): Promise<string> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/public/sites?host=${encodeURIComponent(host)}`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) {
      const envelope = await res.json().catch(() => null);
      if (envelope?.code === "ERR_PLAN_EXPIRED") return SUSPENDED_ROBOTS;
      if (envelope?.code === "ERR_SITE_LOCKED") return SUSPENDED_ROBOTS;
      return defaultRobots(host);
    }
    const envelope = await res.json();
    if (envelope.status !== "success") return defaultRobots(host);
    const custom = envelope.data?.content?.seo?.custom_robots_txt;
    return typeof custom === "string" && custom.trim() ? custom : defaultRobots(host);
  } catch {
    return defaultRobots(host);
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ host: string }> },
) {
  const { host: rawHost } = await params;
  const host = decodeURIComponent(rawHost).toLowerCase();
  const body = await resolveRobots(host);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
