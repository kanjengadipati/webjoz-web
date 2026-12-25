"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  MessageSquare,
  Pencil,
  Share2,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { translations } from "@/lib/i18n/translations";
import { ThemeToggle } from "@/components/theme-toggle";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

export const STORE_WIZARD_HREF = "/create?for=store";

export function OnlineStorePage({ lang }: { lang?: "id" | "en" } = {}) {
  const { locale } = useI18n();
  const isEN = (lang ?? locale) === "en";
  const L = translations[isEN ? "en" : "id"].landing;

  const faqs = [
    { q: L.storeFaq1Q, a: L.storeFaq1A },
    { q: L.storeFaq2Q, a: L.storeFaq2A },
    { q: L.storeFaq3Q, a: L.storeFaq3A },
    { q: L.storeFaq4Q, a: L.storeFaq4A },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const features = [
    {
      icon: Database,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Catalog, variants, stock & CSV/Excel import" : "Katalog, varian, stok & impor CSV/Excel",
      desc: isEN
        ? "Photos, prices, variants, weights, and stock per product. Bulk import from Shopee, Tokopedia, or CSV templates."
        : "Foto, harga, varian, berat, dan stok per produk. Bisa impor massal dari Shopee, Tokopedia, atau template CSV.",
    },
    {
      icon: ClipboardList,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Orders in your dashboard" : "Pesanan di dashboard Anda",
      desc: isEN
        ? "Every order has a number, status, notes and a change history. Buyers can also send the details over WhatsApp."
        : "Setiap pesanan punya nomor, status, catatan, dan riwayat perubahan. Pembeli juga bisa kirim detailnya lewat WhatsApp.",
    },
    {
      icon: Truck,
      tier: isEN ? "Auto: Paid plan" : "Otomatis: Berbayar",
      isPaid: true,
      title: isEN ? "Automatic or manual shipping" : "Ongkir otomatis atau manual",
      desc: isEN
        ? "Enable automatic courier rate calculation by origin city and weight, or set shipping fees manually per order."
        : "Aktifkan hitung ongkir otomatis berdasarkan kota asal, kurir, dan berat barang, atau atur ongkir manual per pesanan.",
    },
    {
      icon: CreditCard,
      tier: isEN ? "Midtrans: Paid plan" : "Midtrans: Berbayar",
      isPaid: true,
      title: isEN ? "Pay online or by transfer" : "Bayar online atau transfer",
      desc: isEN
        ? "Connect your own Midtrans account (paid plan), or accept manual transfers with a proof of payment. The money goes to you, not to Webjoz."
        : "Hubungkan akun Midtrans Anda sendiri (paket berbayar), atau terima transfer manual dengan bukti bayar. Uang langsung masuk ke Anda.",
    },
    {
      icon: FileText,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Invoice and order tracking" : "Invoice dan lacak pesanan",
      desc: isEN
        ? "Buyers get a tracking page with status, tracking number and a pay button. Status emails are sent automatically when the buyer gives an email."
        : "Pembeli mendapat halaman lacak berisi status, nomor resi, dan tombol bayar. Email status terkirim otomatis jika pembeli mengisi email.",
    },
    {
      icon: BarChart3,
      tier: isEN ? "Vouchers: Paid plan" : "Voucher: Berbayar",
      isPaid: true,
      title: isEN ? "Store vouchers & reports" : "Voucher toko & laporan",
      desc: isEN
        ? "Create discount codes buyers enter at checkout (paid plan), view order/revenue summaries, export CSV, and toggle close-store."
        : "Buat kode diskon yang dipakai pembeli saat checkout (paket berbayar), lihat ringkasan omzet, ekspor CSV, serta atur sakelar tutup toko.",
    },
  ];

  const steps = [
    {
      num: 1,
      icon: MessageSquare,
      text: isEN
        ? "Tell the AI about your business and products."
        : "Ceritakan usaha dan produk Anda ke AI.",
    },
    {
      num: 2,
      icon: Pencil,
      text: isEN
        ? "Review the store, then adjust products and prices."
        : "Tinjau toko yang jadi, lalu sesuaikan produk dan harga.",
    },
    {
      num: 3,
      icon: Share2,
      text: isEN
        ? "Share the store link with your customers."
        : "Bagikan tautan toko ke pelanggan Anda.",
    },
    {
      num: 4,
      icon: ShoppingBag,
      text: isEN
        ? "Receive orders, set the shipping fee and get paid."
        : "Terima pesanan, atur ongkir, dan terima pembayaran.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={isEN ? "/en" : "/"} className="text-base font-black tracking-tight">
            Webjoz
          </Link>
          <Link
            href={isEN ? "/en" : "/"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>{isEN ? "Home" : "Beranda"}</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={isEN ? "/toko-online" : "/en/online-store"}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {isEN ? "Bahasa Indonesia" : "English"}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Top Pill */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-4 flex justify-center">
        <span className="inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full border border-border bg-muted/40 text-sm font-semibold text-foreground">
          <SculptedPurposeIcon id="store" className="w-7 h-7" />
          {isEN ? "Online stores for small businesses" : "Toko online untuk usaha kecil"}
        </span>
      </div>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className="space-y-5 text-center md:text-left">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.1]">
              {isEN ? "Open your own online store, no coding" : "Buka toko online sendiri, tanpa coding"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md mx-auto md:mx-0">
              {isEN
                ? "Tell the AI what you sell. A store with a catalog, stock and orders is ready in minutes, on your own web address."
                : "Ceritakan apa yang Anda jual ke AI. Toko lengkap dengan katalog, stok, dan pesanan siap dalam hitungan menit di alamat web Anda sendiri."}
            </p>
            <div className="flex flex-col items-center md:items-start gap-2 pt-1">
              <Link
                href={STORE_WIZARD_HREF}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <span>{isEN ? "Open your online store" : "Buka toko online Anda"}</span>
                <ArrowRight className="size-4" />
              </Link>
              <span className="text-xs text-muted-foreground">
                {isEN ? "Free! Upgrade only for more features." : "Gratis! Upgrade hanya untuk fitur lebih."}
              </span>
            </div>
          </div>

          <div className="flex justify-center">
            <img
              src="/online-store/hero-store-preview.png"
              alt={isEN ? "Online store preview" : "Pratinjau toko online"}
              className="w-full max-w-2xl md:scale-110 rounded-2xl object-contain dark:invert"
            />
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "What you get" : "Apa yang Anda dapatkan"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEN
              ? "Everything you need to run your online store, effortlessly."
              : "Semua yang Anda butuhkan untuk menjalankan toko online dengan mudah."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-border bg-card p-5 flex items-start gap-4 shadow-xs"
              >
                <div className="size-11 shrink-0 rounded-xl bg-muted/60 border border-border/60 flex items-center justify-center">
                  <Icon className="size-5 text-foreground" />
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold leading-snug">{f.title}</h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                        f.isPaid
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      }`}
                    >
                      {f.tier}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* From Zero to Getting Paid */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "From zero to getting paid" : "Dari nol sampai terima pembayaran"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEN
              ? "Just a few simple steps to launch your online store."
              : "Hanya beberapa langkah sederhana untuk meluncurkan toko online Anda."}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6 sm:gap-6 relative">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="flex flex-col items-center text-center space-y-3">
                <div className="relative">
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 size-5 rounded-full bg-foreground text-background text-[11px] font-bold flex items-center justify-center z-10">
                    {s.num}
                  </span>
                  <div className="size-16 rounded-full border border-border dark:border-white/20 bg-card dark:bg-white/[0.06] flex items-center justify-center shadow-xs pt-1">
                    <Icon className="size-6 text-foreground" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px]">
                  {s.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Good to Know */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <div className="rounded-2xl border border-border bg-muted/30 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
          <img
            src="/online-store/good-to-know-illustration.png"
            alt=""
            className="w-24 h-24 shrink-0 object-contain dark:invert"
          />
          <div className="space-y-2.5 flex-1">
            <h3 className="text-sm font-bold">{isEN ? "Good to know" : "Perlu diketahui"}</h3>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "Automatic shipping rates use your store's origin city, selected couriers, and product weight (in grams). You can also switch to manual shipping anytime."
                    : "Ongkir otomatis menggunakan kota asal toko, kurir pilihan, dan berat produk (gram). Anda juga bisa memakai ongkir manual kapan saja."}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "Online payment through Midtrans needs your own Midtrans account and a paid plan. Gateway fees are paid by the seller."
                    : "Pembayaran online via Midtrans membutuhkan akun Midtrans sendiri dan paket berbayar. Biaya gateway ditanggung penjual."}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {L.storeFaqTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {L.storeFaqSubtitle}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((item) => (
            <div key={item.q} className="rounded-2xl border border-border bg-card p-5 space-y-2 shadow-xs">
              <h3 className="text-sm font-bold leading-snug">{item.q}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-16 text-center space-y-4">
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href={STORE_WIZARD_HREF}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>{isEN ? "Start your store" : "Mulai toko Anda"}</span>
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href={isEN ? "/en#pricing" : "/#pricing"}
            className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {isEN ? "See plans and pricing" : "Lihat paket dan harga"}
          </Link>
        </div>

        <p className="text-xs text-muted-foreground pt-2">
          {isEN ? "Other needs:" : "Kebutuhan lain:"}{" "}
          <Link
            href={isEN ? "/en/services" : "/jasa"}
            className="hover:underline text-foreground font-medium"
          >
            {isEN ? "Services" : "Jasa"}
          </Link>
          {" · "}
          <Link
            href={isEN ? "/en/portfolio" : "/portofolio"}
            className="hover:underline text-foreground font-medium"
          >
            {isEN ? "Portfolio" : "Portofolio"}
          </Link>
          {" · "}
          <Link
            href={isEN ? "/en/company-profile" : "/company-profile"}
            className="hover:underline text-foreground font-medium"
          >
            {isEN ? "Company profile" : "Profil perusahaan"}
          </Link>
        </p>
      </section>
    </div>
  );
}
