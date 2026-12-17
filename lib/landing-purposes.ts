import type { WizardPresetId } from "@/components/site-wizard/presets";

export type LandingLang = "id" | "en";

export interface LandingCopy {
  /** <title> and OG title. */
  title: string;
  description: string;
  keywords: string[];
  badge: string;
  h1: string;
  lead: string;
  cta: string;
  ctaNote: string;
  featuresTitle: string;
  features: [string, string][];
  stepsTitle: string;
  steps: string[];
  honestTitle: string;
  honest: string[];
  finalCta: string;
  /** Short name used in cross-links between landing pages. */
  linkLabel: string;
}

export interface LandingPurpose {
  id: string;
  /** Wizard preset the CTA opens (/create?for=<preset>). */
  preset: WizardPresetId;
  /** Public path per language. */
  path: Record<LandingLang, string>;
  copy: Record<LandingLang, LandingCopy>;
}

/**
 * One entry per entry-point landing page. The page component, metadata, sitemap and
 * cross-links are all generated from this list: a new purpose = a new entry + two route files.
 * Only claim features that exist in the product.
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
        badge: "Toko online untuk UMKM",
        h1: "Buka toko online sendiri, tanpa coding",
        lead: "Ceritakan jualan Anda ke AI. Toko dengan katalog, stok, dan pesanan langsung jadi, lengkap dengan alamat web sendiri.",
        cta: "Buka toko online",
        ctaNote: "Gratis untuk mulai. Tanpa kartu kredit.",
        featuresTitle: "Yang Anda dapat",
        features: [
          ["Katalog dengan varian dan stok", "Foto, harga, pilihan ukuran atau rasa, dan stok per produk atau per pilihan. Yang habis otomatis ditandai."],
          ["Pesanan masuk ke dashboard", "Setiap pesanan punya nomor, status, catatan, dan riwayat perubahan. Pembeli juga bisa mengirim detail lewat WhatsApp."],
          ["Ongkir diisi sendiri", "Anda menentukan ongkos kirim per pesanan. Pembeli membayar total setelah ongkir dikonfirmasi."],
          ["Bayar online atau transfer", "Hubungkan akun Midtrans milik Anda (paket berbayar), atau terima transfer manual dengan bukti bayar. Uang masuk ke Anda, bukan ke Webjoz."],
          ["Invoice dan lacak pesanan", "Pembeli mendapat halaman lacak dengan status, resi, dan tombol bayar. Email status terkirim otomatis bila pembeli mengisi email."],
          ["Laporan dan pengaturan toko", "Ringkasan pesanan dan omzet, ekspor CSV, serta tombol tutup toko, minimal pesanan, dan batas bayar."],
        ],
        stepsTitle: "Dari nol sampai uang masuk",
        steps: [
          "Ceritakan usaha dan produk Anda ke AI.",
          "Periksa tampilan toko, lalu sesuaikan produk dan harga.",
          "Bagikan link toko ke pelanggan.",
          "Terima pesanan, isi ongkir, dan terima pembayaran.",
        ],
        honestTitle: "Yang perlu Anda tahu",
        honest: [
          "Ongkir diisi manual oleh penjual. Belum ada hitung ongkir otomatis dari kurir.",
          "Bayar online lewat Midtrans memerlukan akun Midtrans sendiri dan paket berbayar. Biaya gateway ditanggung penjual.",
        ],
        finalCta: "Mulai buka toko Anda",
        linkLabel: "Toko online",
      },
      en: {
        title: "Create a Free Online Store for Small Businesses | Webjoz",
        description:
          "Open your own online store with AI: catalog, stock, orders, online payment, shipping fees, invoices and order tracking. No coding.",
        keywords: ["create online store", "free online store", "small business online store", "sell online indonesia", "webjoz"],
        badge: "Online stores for small businesses",
        h1: "Open your own online store, no coding",
        lead: "Tell the AI what you sell. A store with a catalog, stock and orders is ready in minutes, on your own web address.",
        cta: "Open your online store",
        ctaNote: "Free to start. No credit card.",
        featuresTitle: "What you get",
        features: [
          ["Catalog with variants and stock", "Photos, prices, size or flavor options, and stock per product or per option. Sold-out items are marked automatically."],
          ["Orders in your dashboard", "Every order has a number, status, notes and a change history. Buyers can also send the details over WhatsApp."],
          ["Shipping fee set by you", "You set the shipping fee per order. The buyer pays the total once the fee is confirmed."],
          ["Pay online or by transfer", "Connect your own Midtrans account (paid plan), or accept manual transfers with a proof of payment. The money goes to you, not to Webjoz."],
          ["Invoice and order tracking", "Buyers get a tracking page with status, tracking number and a pay button. Status emails are sent automatically when the buyer gives an email."],
          ["Reports and store settings", "Order and revenue summary, CSV export, plus a close-store switch, minimum order and payment deadline."],
        ],
        stepsTitle: "From zero to getting paid",
        steps: [
          "Tell the AI about your business and products.",
          "Review the store, then adjust products and prices.",
          "Share the store link with your customers.",
          "Receive orders, set the shipping fee and get paid.",
        ],
        honestTitle: "Good to know",
        honest: [
          "Shipping fees are entered manually by the seller. There is no automatic courier rate lookup yet.",
          "Online payment through Midtrans needs your own Midtrans account and a paid plan. Gateway fees are paid by the seller.",
        ],
        finalCta: "Start your store",
        linkLabel: "Online store",
      },
    },
  },
  {
    id: "portfolio",
    preset: "portfolio",
    path: { id: "/portofolio-online", en: "/en/online-portfolio" },
    copy: {
      id: {
        title: "Buat Website Portofolio dan CV Online dengan AI | Webjoz",
        description:
          "Buat website portofolio untuk cari kerja atau cari klien. Unggah CV, AI mengisi profil, keahlian, dan karya Anda. Tanpa coding.",
        keywords: ["buat portofolio online", "website portofolio", "cv online", "portofolio freelancer", "webjoz"],
        badge: "Portofolio untuk profesional dan freelancer",
        h1: "Portofolio online yang siap dibagikan, tanpa coding",
        lead: "Ceritakan keahlian Anda atau unggah CV. AI menyusun website portofolio dengan alamat web sendiri.",
        cta: "Buat portofolio",
        ctaNote: "Gratis untuk mulai. Tanpa kartu kredit.",
        featuresTitle: "Yang Anda dapat",
        features: [
          ["Sesuai tujuan Anda", "Pilih cari kerja, cari klien, atau keduanya. Isi dan tombol utama menyesuaikan, misalnya tombol Unduh CV untuk pelamar kerja."],
          ["Isi otomatis dari CV", "Unggah CV berformat PDF. AI membaca peran, pengalaman, keahlian, dan tautan profil, lalu Anda memeriksanya sebelum disimpan."],
          ["Keahlian, karya, dan galeri", "Tampilkan keahlian utama, proyek, dan galeri karya dalam satu halaman yang rapi."],
          ["Tautan profil", "Sertakan GitHub, LinkedIn, dan tautan lain agar calon klien atau perekrut mudah menemukan Anda."],
          ["Formulir kontak masuk ke dashboard", "Pesan dari pengunjung tersimpan di dashboard Anda untuk ditindaklanjuti."],
          ["Alamat sendiri dan SEO", "Subdomain gratis atau domain sendiri, dengan judul dan deskripsi pencarian yang dibuat otomatis."],
        ],
        stepsTitle: "Dari nol sampai bisa dibagikan",
        steps: [
          "Pilih tujuan portofolio dan ceritakan keahlian Anda, atau unggah CV.",
          "Periksa hasil AI, lalu ubah teks dan gambar langsung di tampilan.",
          "Pilih warna dan gaya yang cocok dengan Anda.",
          "Bagikan link portofolio ke perekrut atau calon klien.",
        ],
        honestTitle: "Yang perlu Anda tahu",
        honest: [
          "CV dibaca oleh AI, bukan parser manual. Hasilnya bisa kurang tepat, jadi periksa lagi sebelum disimpan.",
          "Domain sendiri memerlukan paket berbayar. Subdomain Webjoz gratis.",
        ],
        finalCta: "Mulai buat portofolio",
        linkLabel: "Portofolio",
      },
      en: {
        title: "Build a Portfolio and Online CV Website with AI | Webjoz",
        description:
          "Build a portfolio website to find a job or win clients. Upload your CV and AI fills in your profile, skills and work. No coding.",
        keywords: ["create online portfolio", "portfolio website", "online cv", "freelancer portfolio", "webjoz"],
        badge: "Portfolios for professionals and freelancers",
        h1: "An online portfolio ready to share, no coding",
        lead: "Describe your skills or upload your CV. AI builds a portfolio website on your own web address.",
        cta: "Build your portfolio",
        ctaNote: "Free to start. No credit card.",
        featuresTitle: "What you get",
        features: [
          ["Built around your goal", "Choose finding a job, finding clients, or both. Content and the main button adapt, for example a Download CV button for job seekers."],
          ["Fill in from your CV", "Upload a PDF CV. AI reads your role, experience, skills and profile links, and you review it before saving."],
          ["Skills, work and gallery", "Show your main skills, projects and a gallery of your work on one tidy page."],
          ["Profile links", "Add GitHub, LinkedIn and other links so recruiters and clients can find you."],
          ["Contact form to your dashboard", "Messages from visitors are saved in your dashboard so you can follow up."],
          ["Your own address and SEO", "A free subdomain or your own domain, with search title and description generated automatically."],
        ],
        stepsTitle: "From zero to shareable",
        steps: [
          "Pick your portfolio goal and describe your skills, or upload your CV.",
          "Review what the AI wrote, then edit text and images right on the preview.",
          "Choose colors and a style that fit you.",
          "Share your portfolio link with recruiters or prospective clients.",
        ],
        honestTitle: "Good to know",
        honest: [
          "Your CV is read by AI, not a manual parser. Results can be imperfect, so review them before saving.",
          "Your own domain needs a paid plan. A Webjoz subdomain is free.",
        ],
        finalCta: "Start your portfolio",
        linkLabel: "Portfolio",
      },
    },
  },
  {
    id: "company",
    preset: "company",
    path: { id: "/company-profile-online", en: "/en/online-company-profile" },
    copy: {
      id: {
        title: "Buat Website Company Profile dengan AI | Webjoz",
        description:
          "Buat website company profile untuk usaha, CV, PT, atau startup. AI menulis profil, layanan, FAQ, dan kontak. Tanpa coding.",
        keywords: ["buat company profile", "website company profile", "profil perusahaan online", "website perusahaan", "webjoz"],
        badge: "Company profile untuk usaha dan perusahaan",
        h1: "Website company profile yang rapi, tanpa coding",
        lead: "Ceritakan usaha Anda. AI menulis profil perusahaan lengkap dengan tampilan profesional dan alamat web sendiri.",
        cta: "Buat company profile",
        ctaNote: "Gratis untuk mulai. Tanpa kartu kredit.",
        featuresTitle: "Yang Anda dapat",
        features: [
          ["Konten ditulis AI", "Bagian utama, tentang kami, keunggulan, FAQ, dan kontak dibuat dari cerita singkat Anda, lalu bisa Anda ubah."],
          ["Edit langsung di tampilan", "Ganti teks dan gambar langsung di preview, serta atur warna dan gaya tanpa coding."],
          ["Formulir kontak masuk ke dashboard", "Calon pelanggan menghubungi Anda lewat formulir, dan pesannya tersimpan di dashboard."],
          ["Testimoni dan blog", "Tampilkan testimoni pelanggan dan tulis artikel untuk menambah kepercayaan serta kunjungan dari pencarian."],
          ["Dua bahasa", "Situs bisa disajikan dalam Bahasa Indonesia dan Inggris."],
          ["Alamat sendiri dan SEO", "Subdomain gratis atau domain sendiri, dengan judul dan deskripsi pencarian yang dibuat otomatis."],
        ],
        stepsTitle: "Dari nol sampai online",
        steps: [
          "Ceritakan usaha, layanan, dan target pelanggan Anda.",
          "Periksa hasil AI, lalu sesuaikan teks dan gambar.",
          "Pilih warna dan gaya yang cocok dengan merek Anda.",
          "Publikasikan dan bagikan link-nya.",
        ],
        honestTitle: "Yang perlu Anda tahu",
        honest: [
          "Domain sendiri memerlukan paket berbayar. Subdomain Webjoz gratis.",
          "Halaman ini untuk profil dan pengenalan usaha. Kalau Anda ingin menerima pesanan dan pembayaran, pilih toko online.",
        ],
        finalCta: "Mulai buat company profile",
        linkLabel: "Company profile",
      },
      en: {
        title: "Build a Company Profile Website with AI | Webjoz",
        description:
          "Build a company profile website for your business, startup or firm. AI writes your profile, services, FAQ and contact page. No coding.",
        keywords: ["create company profile", "company profile website", "business website", "corporate website", "webjoz"],
        badge: "Company profiles for businesses",
        h1: "A tidy company profile website, no coding",
        lead: "Tell the AI about your business. It writes a complete company profile with a professional look on your own web address.",
        cta: "Build your company profile",
        ctaNote: "Free to start. No credit card.",
        featuresTitle: "What you get",
        features: [
          ["AI-written content", "Hero, about, benefits, FAQ and contact sections are written from your short description, and you can edit them."],
          ["Edit right on the preview", "Change text and images directly, and adjust colors and style without coding."],
          ["Contact form to your dashboard", "Prospects reach you through the form, and their messages are saved in your dashboard."],
          ["Testimonials and blog", "Show customer testimonials and publish articles to build trust and bring in search visits."],
          ["Two languages", "Your site can be presented in Indonesian and English."],
          ["Your own address and SEO", "A free subdomain or your own domain, with search title and description generated automatically."],
        ],
        stepsTitle: "From zero to online",
        steps: [
          "Tell the AI about your business, services and customers.",
          "Review the result, then adjust text and images.",
          "Pick colors and a style that fit your brand.",
          "Publish and share the link.",
        ],
        honestTitle: "Good to know",
        honest: [
          "Your own domain needs a paid plan. A Webjoz subdomain is free.",
          "This page is for presenting your business. If you want to take orders and payments, choose the online store.",
        ],
        finalCta: "Start your company profile",
        linkLabel: "Company profile",
      },
    },
  },
];

export function landingPurpose(id: string): LandingPurpose {
  const p = LANDING_PURPOSES.find((x) => x.id === id);
  if (!p) throw new Error(`unknown landing purpose: ${id}`);
  return p;
}

export function wizardHref(p: LandingPurpose): string {
  return `/create?for=${p.preset}`;
}
