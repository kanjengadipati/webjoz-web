"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  FileText,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Palette,
  Search,
  Sparkles,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { translations } from "@/lib/i18n/translations";
import { ThemeToggle } from "@/components/theme-toggle";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

export const COMPANY_PROFILE_WIZARD_HREF = "/create?for=company";

export function CompanyProfilePage({ lang }: { lang?: "id" | "en" } = {}) {
  const { locale } = useI18n();
  const isEN = (lang ?? locale) === "en";
  const L = translations[isEN ? "en" : "id"].landing;

  const faqs = [
    { q: L.companyFaq1Q, a: L.companyFaq1A },
    { q: L.companyFaq2Q, a: L.companyFaq2A },
    { q: L.companyFaq3Q, a: L.companyFaq3A },
    { q: L.companyFaq4Q, a: L.companyFaq4A },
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
  const [activeCompany, setActiveCompany] = useState(0);

  const companies = [
    {
      name: isEN ? "Nusantara Studio" : "Studio Nusantara",
      sector: isEN ? "Architecture & Interior" : "Arsitektur & Interior",
      metric: "+140%",
    },
    {
      name: isEN ? "Karya Mandiri Tech" : "Karya Mandiri Tech",
      sector: isEN ? "IT & Cloud Consulting" : "Konsultan IT & Cloud",
      metric: "99.9%",
    },
    {
      name: isEN ? "Sinar Logistics" : "Sinar Logistik",
      sector: isEN ? "Supply Chain & Freight" : "Rantai Pasok & Ekspedisi",
      metric: "24/7",
    },
  ];

  useEffect(() => {
    const id = setInterval(() => {
      setActiveCompany((prev) => (prev + 1) % companies.length);
    }, 3500);
    return () => clearInterval(id);
  }, [companies.length]);

  const currentCompany = companies[activeCompany];

  const features = [
    {
      icon: Sparkles,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Content written by AI" : "Konten ditulis AI",
      desc: isEN
        ? "Hero, about us, services, FAQ and contact sections are drafted from your short story, and you can edit everything."
        : "Bagian utama, tentang kami, keunggulan, FAQ, dan kontak dibuat dari cerita singkat Anda, lalu bisa Anda ubah.",
    },
    {
      icon: Palette,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Edit directly on preview" : "Edit langsung di tampilan",
      desc: isEN
        ? "Change text and images right on the preview, and adjust colors and styles without coding."
        : "Ganti teks dan gambar langsung di preview, serta atur warna dan gaya tanpa coding.",
    },
    {
      icon: LayoutGrid,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Contact form to your dashboard" : "Formulir kontak masuk ke dashboard",
      desc: isEN
        ? "Prospective clients reach out through the form, and their messages are saved in your dashboard."
        : "Calon pelanggan menghubungi Anda lewat formulir, dan pesannya tersimpan di dashboard.",
    },
    {
      icon: FileText,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Testimonials and blog" : "Testimoni dan blog",
      desc: isEN
        ? "Showcase customer testimonials and publish articles to build trust and organic search traffic."
        : "Tampilkan testimoni pelanggan dan tulis artikel untuk menambah kepercayaan serta kunjungan dari pencarian.",
    },
    {
      icon: Globe,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Choose your site language" : "Pilih bahasa situs",
      desc: isEN
        ? "Pick Indonesian or English when creating your site. Your site uses the one language you choose."
        : "Saat membuat situs, pilih Bahasa Indonesia atau Inggris. Situs menggunakan satu bahasa sesuai pilihan Anda.",
    },
    {
      icon: Search,
      tier: isEN ? "Domain & SEO: Paid" : "Domain & SEO: Berbayar",
      isPaid: true,
      title: isEN ? "Your own address and SEO" : "Alamat sendiri dan SEO",
      desc: isEN
        ? "Free subdomain or your own domain, with search title and description generated automatically."
        : "Subdomain gratis atau domain sendiri, dengan judul dan deskripsi pencarian yang dibuat otomatis.",
    },
  ];

  const steps = [
    {
      num: 1,
      text: isEN
        ? "Tell us about your business, services, and target customers."
        : "Ceritakan usaha, layanan, dan target pelanggan Anda.",
    },
    {
      num: 2,
      text: isEN
        ? "Review the AI draft, then adjust text and images."
        : "Periksa hasil AI, lalu sesuaikan teks dan gambar.",
    },
    {
      num: 3,
      text: isEN
        ? "Pick colors and a style that match your brand."
        : "Pilih warna dan gaya yang cocok dengan merek Anda.",
    },
    {
      num: 4,
      text: isEN
        ? "Publish and share the link."
        : "Publikasikan dan bagikan link-nya.",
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
            href={isEN ? "/company-profile" : "/en/company-profile"}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {isEN ? "Bahasa Indonesia" : "English"}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Top Pill */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-4 flex justify-center md:justify-start">
        <span className="inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full border border-border bg-muted/40 text-sm font-semibold text-foreground">
          <SculptedPurposeIcon id="company" className="w-7 h-7" />
          {isEN ? "Company profiles for businesses and firms" : "Company profile untuk usaha dan perusahaan"}
        </span>
      </div>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className="space-y-5 text-center md:text-left">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.1]">
              {isEN ? "A tidy company profile website, no coding" : "Website company profile yang rapi, tanpa coding"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md mx-auto md:mx-0">
              {isEN
                ? "Tell us about your business. AI writes a complete company profile with a professional look and your own web address."
                : "Ceritakan usaha Anda. AI menulis profil perusahaan lengkap dengan tampilan profesional dan alamat web sendiri."}
            </p>
            <div className="flex flex-col sm:flex-row items-center md:items-start gap-3 pt-1">
              <Link
                href={COMPANY_PROFILE_WIZARD_HREF}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <span>{isEN ? "Build company profile" : "Buat company profile"}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href={isEN ? "/en?category=company#examples" : "/?category=company#examples"}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <span>{isEN ? "See example designs" : "Lihat contoh tampilan"}</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Check className="size-3.5 text-foreground" />
                {isEN ? "Free! Upgrade only for more features." : "Gratis! Upgrade hanya untuk fitur lebih."}
              </span>
            </div>
          </div>

          {/* Crisp Dynamic Browser + Floating Chart Card */}
          <div className="relative flex justify-center">
            <div className="absolute -inset-4 rounded-full bg-muted/50 blur-2xl pointer-events-none" />

            <div className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-xl overflow-visible transition-transform duration-500 hover:-rotate-1 hover:scale-[1.01]">
              {/* Browser top bar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/70 bg-muted/40 rounded-t-2xl">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-foreground/25" />
                  <span className="size-2.5 rounded-full bg-foreground/20" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                </div>
                <div className="flex items-center gap-1">
                  {companies.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setActiveCompany(idx)}
                      aria-label={c.name}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeCompany ? "w-4 bg-foreground" : "w-1.5 bg-foreground/25 hover:bg-foreground/45"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Card body */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-5 gap-4 items-center">
                  <div className="col-span-2 aspect-square rounded-xl bg-muted border border-border/60 flex items-center justify-center">
                    <ImageIcon className="size-8 text-muted-foreground" />
                  </div>
                  <div className="col-span-3 space-y-2">
                    <p className="text-sm font-bold tracking-tight truncate">{currentCompany.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{currentCompany.sector}</p>
                    <div className="space-y-1.5 pt-1">
                      <div className="h-2 w-full rounded-full bg-foreground/15" />
                      <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating metric badge */}
              <div className="absolute -bottom-4 -right-3 rounded-xl border border-border bg-card shadow-lg px-3.5 py-2.5 flex items-center gap-2.5">
                <BarChart3 className="size-5 text-foreground" />
                <div className="leading-tight">
                  <p className="text-xs font-black">{currentCompany.metric}</p>
                  <p className="text-[10px] text-muted-foreground">{isEN ? "Growth" : "Pertumbuhan"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-1.5">
          <span className="inline-block text-[11px] font-semibold px-3 py-1 rounded-full border border-border bg-muted/40 text-muted-foreground mb-1">
            {isEN ? "Key Features" : "Fitur Unggulan"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "What you get" : "Yang Anda dapat"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {isEN
              ? "All essential features to build a professional website, quickly and easily."
              : "Semua fitur penting untuk membuat website profesional, dengan cara yang mudah dan cepat."}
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
                <div className="size-10 shrink-0 rounded-xl bg-muted/60 border border-border/60 flex items-center justify-center">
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

      {/* From Zero to Online */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="space-y-2 text-center md:text-left">
          <span className="inline-block text-[11px] font-semibold px-3 py-1 rounded-full border border-border bg-muted/40 text-muted-foreground">
            {isEN ? "How It Works" : "Cara Kerja"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "From zero to online" : "Dari nol sampai online"}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <ol className="space-y-4">
            {steps.map((s) => (
              <li key={s.num} className="flex items-start gap-3">
                <span className="size-6 rounded-full bg-foreground text-background text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {s.num}
                </span>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>

          {/* Crisp laptop/browser preview */}
          <div className="flex justify-center">
            <div className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-lg p-5">
              <div className="grid grid-cols-5 gap-4 items-center">
                <div className="col-span-2 aspect-[4/3] rounded-xl bg-muted border border-border/60 flex items-center justify-center">
                  <ImageIcon className="size-7 text-muted-foreground" />
                </div>
                <div className="col-span-3 space-y-2">
                  <div className="h-2.5 w-28 rounded-full bg-foreground/20" />
                  <div className="h-2 w-full rounded-full bg-foreground/10" />
                  <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
                  <div className="h-2 w-2/3 rounded-full bg-foreground/10" />
                </div>
              </div>
              <div className="absolute -bottom-3 -right-3 size-10 rounded-full bg-foreground text-background flex items-center justify-center shadow-md">
                <Check className="size-5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Good to Know */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <div className="rounded-2xl border border-border bg-muted/30 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="size-12 rounded-2xl border border-border bg-card flex items-center justify-center shrink-0">
            <Sparkles className="size-6 text-foreground" />
          </div>
          <div className="space-y-2 flex-1">
            <h3 className="text-sm font-bold">{isEN ? "Good to know" : "Yang perlu Anda tahu"}</h3>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "Your own domain needs a paid plan. A Webjoz subdomain is free."
                    : "Domain sendiri memerlukan paket berbayar. Subdomain Webjoz gratis."}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "This page is for company profiles and introductions. If you want to accept orders and payments, choose an online store."
                    : "Halaman ini untuk profil dan pengenalan usaha. Kalau Anda ingin menerima pesanan dan pembayaran, pilih toko online."}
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
            {L.companyFaqTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {L.companyFaqSubtitle}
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
            href={COMPANY_PROFILE_WIZARD_HREF}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>{isEN ? "Start your company profile" : "Mulai buat company profile"}</span>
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
            href={isEN ? "/en/online-store" : "/toko-online"}
            className="hover:underline text-foreground font-medium"
          >
            {isEN ? "Online store" : "Toko online"}
          </Link>
          {" · "}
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
        </p>
      </section>
    </div>
  );
}
