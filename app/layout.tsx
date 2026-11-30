import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { VercelAnalytics } from "@/components/analytics";
import { MarketingPixels } from "@/components/marketing-pixels";
import { CookieBanner } from "@/components/cookie-banner";
import { Geist, Geist_Mono } from "next/font/google";
import type { Locale } from "@/lib/i18n/translations";
import { LOCALE_STORAGE_KEY } from "@/lib/i18n/context";
import { Providers } from "@/components/providers";
import { SupportWidget } from "@/components/support-widget";
import { SITE_URL, siteUrl } from "@/lib/site-config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Webjoz — AI Website Builder untuk Bisnis",
  description:
    "Buat website bisnis profesional dalam 5 menit dengan AI. Isi profil bisnis, pilih template, dan website Anda langsung aktif — tanpa coding, tanpa tunggu tim.",
  keywords: [
    "ai website builder",
    "buat website bisnis",
    "website UMKM",
    "webjoz",
    "website otomatis AI",
    "website tanpa coding",
    "landing page AI",
    "website Indonesia",
  ],
  authors: [{ name: "Webjoz", url: SITE_URL }],
  openGraph: {
    title: "Webjoz — AI Website Builder untuk Bisnis",
    description: "Buat website bisnis profesional dalam hitungan menit dengan AI.",
    url: SITE_URL,
    siteName: "Webjoz",
    images: [
      {
        url: siteUrl("/og-id.jpg"),
        width: 1024,
        height: 576,
        alt: "Webjoz — AI Website Builder untuk Bisnis",
      },
    ],
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Webjoz — AI Website Builder untuk Bisnis",
    description: "Buat website bisnis profesional dalam hitungan menit dengan AI.",
    site: "@webjoz",
    images: [
      {
        url: siteUrl("/og-id.jpg"),
        alt: "Webjoz — AI Website Builder untuk Bisnis",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: siteUrl(),
    languages: {
      id: siteUrl(),
      en: siteUrl("/en"),
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieLocale = (await cookies()).get(LOCALE_STORAGE_KEY)?.value;
  const cookieTheme = (await cookies()).get("webjoz_theme")?.value;
  const requestHeaders = await headers();
  // Situs hasil generate punya tema sendiri (theme_mode + toggle pengunjung).
  // Tema platform (.dark dari cookie/localStorage/jam) tidak boleh bocor ke sana.
  const isSiteRoute = requestHeaders.get("x-webjoz-site") === "1";
  const isDark = !isSiteRoute && cookieTheme === "dark";
  const path = requestHeaders.get("x-webjoz-path") || "";
  const pathIsEn = path === "/en" || path.startsWith("/en/");
  const pathIsId = path === "/id" || path.startsWith("/id/");
  const defaultLocale: Locale =
    pathIsEn ? "en" : pathIsId ? "id" : cookieLocale === "en" ? "en" : "id";
  return (
    <html lang={defaultLocale === "en" ? "en-US" : "id-ID"} suppressHydrationWarning data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased${isDark ? " dark" : ""}`} data-theme={isDark ? "dark" : undefined} data-site-route={isSiteRoute ? "1" : undefined}>
      <head>
        {!isSiteRoute && (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var el=document.documentElement;var t=localStorage.getItem("webjoz_theme")||"auto";var dark;if(t==="light"){dark=false;}else if(t==="dark"){dark=true;}else{var h=new Date().getHours();dark=!(h>=6&&h<18);}el.classList.toggle("dark",dark);el.dataset.theme=dark?"dark":"light";el.style.backgroundColor=dark?"#111318":"#f8f8f7";el.style.colorScheme=dark?"dark":"light";try{document.cookie="webjoz_theme="+(dark?"dark":"light")+"; path=/; max-age=31536000; SameSite=Lax";}catch(e){}}catch(e){}})();`,
          }}
        />
        )}
      </head>
      <body className="min-h-full font-sans">
        <Providers defaultLocale={defaultLocale}>
          <div className="flex min-h-screen flex-col">
            <div className="flex-1">{children}</div>
          </div>
        </Providers>
        <VercelAnalytics />
        <MarketingPixels />
        <CookieBanner />
        <SupportWidget />
      </body>
    </html>
  );
}
