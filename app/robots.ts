import { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard/",
          "/api/",
          "/auth/",
          "/_next/",
          "/admin/",
          "/preview/",
          "/template-gallery/",
        ],
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
