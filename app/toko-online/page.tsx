import type { Metadata } from "next";
import { OnlineStorePage } from "@/components/marketing/online-store-page";
import { siteUrl } from "@/lib/site-config";

const TITLE = "Buat Toko Online Gratis untuk UMKM | Webjoz";
const DESC =
  "Buka toko online sendiri dengan AI: katalog, stok, pesanan, bayar online, ongkir, invoice, dan lacak pesanan. Tanpa coding.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ["buat toko online", "toko online gratis", "toko online umkm", "jualan online", "webjoz"],
  alternates: {
    canonical: siteUrl("/toko-online"),
    languages: { id: siteUrl("/toko-online"), en: siteUrl("/en/online-store") },
  },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: siteUrl("/toko-online"),
    siteName: "Webjoz",
    images: [{ url: siteUrl("/og-id.jpg"), width: 1024, height: 576, alt: TITLE }],
    locale: "id_ID",
    alternateLocale: ["en_US"],
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export default function TokoOnlinePage() {
  return <OnlineStorePage lang="id" />;
}
