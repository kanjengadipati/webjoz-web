import type { Metadata } from "next";
import { OnlineStorePage } from "@/components/marketing/online-store-page";
import { siteUrl } from "@/lib/site-config";

const TITLE = "Create a Free Online Store for Small Businesses | Webjoz";
const DESC =
  "Open your own online store with AI: catalog, stock, orders, online payment, shipping fees, invoices and order tracking. No coding.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ["create online store", "free online store", "small business online store", "sell online indonesia", "webjoz"],
  alternates: {
    canonical: siteUrl("/en/online-store"),
    languages: { id: siteUrl("/toko-online"), en: siteUrl("/en/online-store") },
  },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: siteUrl("/en/online-store"),
    siteName: "Webjoz",
    images: [{ url: siteUrl("/og-id.jpg"), width: 1024, height: 576, alt: TITLE }],
    locale: "en_US",
    alternateLocale: ["id_ID"],
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export default function OnlineStoreEnPage() {
  return <OnlineStorePage lang="en" />;
}
