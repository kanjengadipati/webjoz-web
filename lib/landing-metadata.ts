import type { Metadata } from "next";
import { landingPurpose, LANDING_PURPOSES, type LandingLang } from "@/lib/landing-purposes";
import { siteUrl } from "@/lib/site-config";

/** Next.js metadata for one entry-point landing page, with hreflang to its other language. */
export function landingMetadata(purposeId: string, lang: LandingLang): Metadata {
  const p = landingPurpose(purposeId);
  const c = p.copy[lang];
  const url = siteUrl(p.path[lang]);
  const ogImagePath =
    purposeId === "store"
      ? "/og-store.jpg"
      : purposeId === "portfolio"
        ? "/og-portfolio.jpg"
        : "/og-id.jpg";
  const ogImageUrl = siteUrl(ogImagePath);
  return {
    title: c.title,
    description: c.description,
    keywords: c.keywords,
    alternates: {
      canonical: url,
      languages: { id: siteUrl(p.path.id), en: siteUrl(p.path.en) },
    },
    openGraph: {
      title: c.title,
      description: c.description,
      url,
      siteName: "Webjoz",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: c.title }],
      locale: lang === "en" ? "en_US" : "id_ID",
      alternateLocale: [lang === "en" ? "id_ID" : "en_US"],
      type: "website",
    },
    twitter: { card: "summary_large_image", title: c.title, description: c.description, images: [ogImageUrl] },
  };
}

export function landingSitemapEntries() {
  return LANDING_PURPOSES.flatMap((p) =>
    (["id", "en"] as const).map((lang) => ({
      url: siteUrl(p.path[lang]),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: lang === "id" ? 0.9 : 0.8,
      alternates: { languages: { id: siteUrl(p.path.id), en: siteUrl(p.path.en) } },
    }))
  );
}
