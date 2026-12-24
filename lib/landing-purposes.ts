import type { WizardPresetId } from "@/components/site-wizard/presets";

export type LandingLang = "id" | "en";

/** Search/share metadata and the short label used in menus for one language. */
export interface LandingMeta {
  /** <title> and OG title. */
  title: string;
  description: string;
  keywords: string[];
  /** Short name used in menus and cross-links. */
  linkLabel: string;
  /** One-line summary for menus and the mobile Solusi drawer (falls back to description). */
  tagline?: string;
}

export interface LandingPurpose {
  id: string;
  /** Wizard preset the page's buttons open (/create?for=<preset>). */
  preset: WizardPresetId;
  /** Public path per language. */
  path: Record<LandingLang, string>;
  copy: Record<LandingLang, LandingMeta>;
}

/**
 * One entry per entry-point landing page: URL paths, metadata, menu label and wizard
 * preset. The page body copy lives in each page component (components/marketing/online-*-page.tsx).
 * Menu, sitemap and metadata are generated from this list.
 */
export const LANDING_PURPOSES: LandingPurpose[] = [
  {
    id: "store",
    preset: "store",
    path: { id: "/toko-online", en: "/en/online-store" },
    copy: {
      id: {
        title: "Buat Toko Online Gratis untuk UMKM | Webjoz",
        description:
          "Buka toko online sendiri dengan AI: katalog, stok, pesanan, bayar online, ongkir, invoice, dan lacak pesanan. Tanpa coding.",
        keywords: ["buat toko online", "toko online gratis", "toko online umkm", "jualan online", "webjoz"],
        linkLabel: "Toko online",
      },
      en: {
        title: "Create a Free Online Store for Small Businesses | Webjoz",
        description:
          "Open your own online store with AI: catalog, stock, orders, online payment, shipping fees, invoices and order tracking. No coding.",
        keywords: ["create online store", "free online store", "small business online store", "sell online indonesia", "webjoz"],
        linkLabel: "Online store",
      },
    },
  },
  {
    id: "service",
    preset: "service",
    path: { id: "/jasa", en: "/en/services" },
    copy: {
      id: {
        title: "Buat Website Jasa & Layanan Tanpa Coding | Webjoz",
        description:
          "Buat website usaha jasa dengan AI: daftar layanan, tarif, tombol WhatsApp, form permintaan, testimoni, dan FAQ. Tanpa coding.",
        keywords: ["buat website jasa", "website usaha jasa", "website layanan", "landing page jasa", "webjoz"],
        linkLabel: "Jasa",
        tagline: "Tawarkan layanan Anda lengkap dengan tarif, FAQ, testimoni, dan kontak WhatsApp.",
      },
      en: {
        title: "Build a Service Business Website with AI | Webjoz",
        description:
          "Build a website for your service business with AI: service list, pricing, WhatsApp button, inquiry form, testimonials and FAQ. No coding.",
        keywords: ["service business website", "website for services", "local service website", "create service site", "webjoz"],
        linkLabel: "Services",
        tagline: "Showcase your services with pricing, FAQs, testimonials and WhatsApp contact.",
      },
    },
  },
  {
    id: "portfolio",
    preset: "portfolio",
    path: { id: "/portofolio", en: "/en/portfolio" },
    copy: {
      id: {
        title: "Buat Website Portofolio dan CV Online dengan AI | Webjoz",
        description:
          "Buat website portofolio untuk cari kerja atau cari klien. Unggah CV, AI mengisi profil, keahlian, dan karya Anda. Tanpa coding.",
        keywords: ["buat portofolio online", "website portofolio", "cv online", "portofolio freelancer", "webjoz"],
        linkLabel: "Portofolio",
      },
      en: {
        title: "Build a Portfolio and Online CV Website with AI | Webjoz",
        description:
          "Build a portfolio website to find a job or win clients. Upload your CV and AI fills in your profile, skills and work. No coding.",
        keywords: ["create online portfolio", "portfolio website", "online cv", "freelancer portfolio", "webjoz"],
        linkLabel: "Portfolio",
      },
    },
  },
  {
    id: "company",
    preset: "company",
    path: { id: "/company-profile", en: "/en/company-profile" },
    copy: {
      id: {
        title: "Buat Website Company Profile dengan AI | Webjoz",
        description:
          "Buat website company profile untuk usaha, CV, PT, atau startup. AI menulis profil, layanan, FAQ, dan kontak. Tanpa coding.",
        keywords: ["buat company profile", "website company profile", "profil perusahaan online", "website perusahaan", "webjoz"],
        linkLabel: "Company profile",
      },
      en: {
        title: "Build a Company Profile Website with AI | Webjoz",
        description:
          "Build a company profile website for your business, startup or firm. AI writes your profile, services, FAQ and contact page. No coding.",
        keywords: ["create company profile", "company profile website", "business website", "corporate website", "webjoz"],
        linkLabel: "Company profile",
        tagline: "A professional company page with services and contact details.",
      },
    },
  },
];

export function landingPurpose(id: string): LandingPurpose {
  const p = LANDING_PURPOSES.find((x) => x.id === id);
  if (!p) throw new Error(`unknown landing purpose: ${id}`);
  return p;
}
