import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/site-config";

// Generated once at build time — no runtime cost.
export const dynamic = "force-static";

export async function GET() {
  const content = `# Webjoz

> Webjoz adalah platform AI untuk membuat website bisnis UMKM, perusahaan, dan profesional Indonesia dalam hitungan menit — cukup ngobrol dengan AI, website langsung jadi lengkap dengan konten, desain, dan domain.

Base URL: ${SITE_URL}/

Webjoz menggunakan AI generatif untuk mengekstrak informasi dari percakapan pengguna, lalu secara otomatis menghasilkan konten website (hero, about, benefits, FAQ, kontak, testimoni) sekaligus design token (palet warna, tipografi, mood visual). Website dapat langsung diedit secara inline, dipersonalisasi desainnya, dan dipublish dengan subdomain gratis atau domain custom.

Cocok untuk:
- UMKM (kuliner, toko, jasa, produk)
- Profesional & freelancer (desainer, fotografer, developer, konsultan)
- Portofolio personal (UI/UX, web dev, creative director)
- Company profile (startup, CV, PT, lembaga)
- Instansi & organisasi (yayasan, komunitas, sekolah)

## Fitur Utama

- [Buat Website via AI](/create): Wizard percakapan — masukkan nama bisnis dan deskripsi singkat, AI menghasilkan website lengkap dalam ~30 detik. Mendukung Bahasa Indonesia dan Inggris.
- [Template Gallery](/template-gallery): Koleksi template siap pakai untuk berbagai jenis bisnis dan profesi, dapat dijadikan titik awal sebelum personalisasi.
- [Editor Visual Inline](/dashboard/sites): Edit teks dan gambar langsung di preview website, ganti palet warna, tipografi, dan mood tanpa coding.
- [Custom Domain](/dashboard/domains): Pasang domain sendiri (misalnya namabisnis.com) ke website Webjoz.
- [Lead Management](/dashboard/leads): Formulir kontak di website otomatis tersambung ke inbox dashboard untuk follow-up prospek.
- [Toko Online](/toko-online): Buka toko online dengan katalog, stok dan varian, pesanan, bayar online lewat akun Midtrans sendiri atau transfer manual, ongkir diisi penjual, invoice, dan lacak pesanan.
- [Halaman Portofolio](/portofolio-online) dan [Company Profile](/company-profile-online): Ringkasan fitur dan cara mulai untuk portofolio profesional dan profil perusahaan.

- [Portofolio Personal](/create): Khusus untuk profesional — wizard mengenali tujuan (cari klien / cari kerja / personal brand) dan menghasilkan konten portofolio yang sesuai, termasuk section skills, CV, GitHub, LinkedIn, dan galeri karya.

## Harga & Paket

- [Paket & Harga](/dashboard/billing): Free tier tersedia tanpa kartu kredit. Paket Pro untuk custom domain, lebih banyak website, dan fitur lanjutan.
- [Upgrade](/dashboard/upgrade): Detail manfaat paket berbayar.

## Contoh Website yang Dibuat Webjoz

- [Testimoni Pengguna](/testimoni): Koleksi website nyata yang dibuat pengguna Webjoz dari berbagai jenis bisnis.
- [Gallery Template](/template-gallery): Preview desain dan gaya visual yang tersedia.

## Informasi Teknis

- Website di-host di subdomain gratis \`namabisnis.webjoz.com\` atau domain custom.
- AI menggunakan model generatif (Groq, Gemini, OpenRouter) dengan fallback otomatis.
- Konten website digenerate dalam format JSON terstruktur, dapat diedit field per field.
- Mendukung dark mode dan light mode per website.
- SEO otomatis: meta title, meta description, og:image digenerate bersamaan dengan konten.

## Kebijakan & Legal

- [Privacy Policy](/privacy-policy)
- [Terms of Service](/terms)
- [Refund Policy](/refund-policy)
- [Kontak & Bantuan](/contact)
- [Help Center](/help)
`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
    },
  });
}
