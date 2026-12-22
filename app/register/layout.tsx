import type { Metadata } from "next";
import { siteUrl } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Daftar Gratis — Webjoz | Buat Website Bisnis dengan AI",
  description:
    "Daftar gratis di Webjoz dan buat website bisnis profesional dalam 5 menit dengan AI. Tanpa coding, gratis dan upgrade hanya untuk fitur lebih. Cocok untuk UMKM Indonesia.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: siteUrl("/register"),
  },
  openGraph: {
    title: "Daftar Gratis — Webjoz",
    description: "Daftar gratis dan buat website bisnis profesional dalam 5 menit dengan AI.",
    url: siteUrl("/register"),
    siteName: "Webjoz",
    images: [{ url: "https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067989/giwangan/opengraph-image.png", width: 1200, height: 630 }],
    locale: "id_ID",
    type: "website",
  },
};

export default function RegisterLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
