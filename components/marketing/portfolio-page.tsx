"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Link2,
  MessageSquare,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { translations } from "@/lib/i18n/translations";
import { ThemeToggle } from "@/components/theme-toggle";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

export const PORTFOLIO_WIZARD_HREF = "/create?for=portfolio";

export function PortfolioPage({ lang }: { lang?: "id" | "en" } = {}) {
  const { locale } = useI18n();
  const isEN = (lang ?? locale) === "en";
  const L = translations[isEN ? "en" : "id"].landing;

  const faqs = [
    { q: L.portfolioFaq1Q, a: L.portfolioFaq1A },
    { q: L.portfolioFaq2Q, a: L.portfolioFaq2A },
    { q: L.portfolioFaq3Q, a: L.portfolioFaq3A },
    { q: L.portfolioFaq4Q, a: L.portfolioFaq4A },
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
  const [activeProfile, setActiveProfile] = useState(0);

  const profiles = [
    {
      name: isEN ? "Heri Heriyadi" : "Heri Heriyadi",
      role: isEN ? "Senior Software Engineer" : "Senior Software Engineer",
      tags: ["React", "Go", "Cloud"],
    },
    {
      name: isEN ? "Nadia Kusuma" : "Nadia Kusuma",
      role: isEN ? "Product & UI Designer" : "Desainer Produk & UI",
      tags: ["Figma", "Design System", "UX"],
    },
    {
      name: isEN ? "Raka Pratama" : "Raka Pratama",
      role: isEN ? "Freelance Photographer" : "Fotografer Lepas",
      tags: ["Editorial", "Brand", "Studio"],
    },
  ];

  useEffect(() => {
    const id = setInterval(() => {
      setActiveProfile((prev) => (prev + 1) % profiles.length);
    }, 3500);
    return () => clearInterval(id);
  }, [profiles.length]);

  const currentProfile = profiles[activeProfile];

  const features = [
    {
      icon: Target,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Built around your goal" : "Dirancang sesuai tujuan Anda",
      desc: isEN
        ? "Choose finding a job, finding clients, or both. Content and the main button adapt, for example a Download CV button for job seekers."
        : "Pilih cari kerja, cari klien, atau keduanya. Konten dan tombol utama menyesuaikan, misalnya tombol Unduh CV untuk pencari kerja.",
    },
    {
      icon: FileText,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Fill in from your CV" : "Isi otomatis dari CV Anda",
      desc: isEN
        ? "Upload a PDF CV. AI reads your role, experience, skills and profile links, and you review it before saving."
        : "Unggah CV PDF. AI membaca peran, pengalaman, keahlian, dan tautan profil Anda untuk ditinjau sebelum disimpan.",
    },
    {
      icon: ImageIcon,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Skills, work and gallery" : "Keahlian, karya, dan galeri",
      desc: isEN
        ? "Show your main skills, projects and a gallery of your work on one tidy page."
        : "Tampilkan keahlian utama, proyek, dan galeri hasil karya Anda dalam satu halaman yang rapi.",
    },
    {
      icon: Link2,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Profile links" : "Tautan profil lengkap",
      desc: isEN
        ? "Add GitHub, LinkedIn and other links so recruiters and clients can find you."
        : "Tambahkan GitHub, LinkedIn, dan tautan lainnya agar rekruter dan klien mudah menemukan Anda.",
    },
    {
      icon: MessageSquare,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Contact form to your dashboard" : "Formulir kontak ke dashboard",
      desc: isEN
        ? "Messages from visitors are saved in your dashboard so you can follow up."
        : "Pesan dari pengunjung tersimpan di dashboard Anda agar mudah ditindaklanjuti.",
    },
    {
      icon: Search,
      tier: isEN ? "Domain & SEO: Paid" : "Domain & SEO: Berbayar",
      isPaid: true,
      title: isEN ? "Your own address and SEO" : "Alamat web sendiri & SEO",
      desc: isEN
        ? "A free subdomain or your own domain, search title and description generated automatically."
        : "Subdomain gratis atau domain sendiri, dengan judul dan deskripsi SEO yang dibuat otomatis.",
    },
  ];

  const steps = [
    {
      num: 1,
      text: isEN
        ? "Pick your portfolio goal and describe your skills, or upload your CV."
        : "Pilih tujuan portofolio dan jelaskan keahlian Anda, atau unggah CV.",
    },
    {
      num: 2,
      text: isEN
        ? "Review what the AI wrote, then edit text and images right on the preview."
        : "Tinjau hasil tulisan AI, lalu edit teks dan gambar langsung di pratinjau.",
    },
    {
      num: 3,
      text: isEN
        ? "Choose colors and a style that fit you."
        : "Pilih warna dan gaya tampilan yang paling sesuai dengan Anda.",
    },
    {
      num: 4,
      text: isEN
        ? "Share your portfolio link with recruiters or prospective clients."
        : "Bagikan tautan portofolio Anda ke rekruter atau calon klien.",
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
            href={isEN ? "/portofolio" : "/en/portfolio"}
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
          <SculptedPurposeIcon id="portfolio" className="w-7 h-7" />
          {isEN ? "Portfolios for professionals and freelancers" : "Portofolio untuk profesional & freelancer"}
        </span>
      </div>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className="space-y-5 text-center md:text-left">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.1]">
              {isEN ? "An online portfolio ready to share, no coding" : "Portofolio online siap dibagikan, tanpa coding"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md mx-auto md:mx-0">
              {isEN
                ? "Describe your skills or upload your CV. AI builds a portfolio website on your own web address."
                : "Jelaskan keahlian Anda atau unggah CV. AI membangun situs portofolio di alamat web Anda sendiri."}
            </p>
            <div className="flex flex-col sm:flex-row items-center md:items-start gap-3 pt-1">
              <Link
                href={PORTFOLIO_WIZARD_HREF}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <span>{isEN ? "Build your portfolio" : "Buat portofolio Anda"}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href={isEN ? "/en?category=portfolio#examples" : "/?category=portfolio#examples"}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <span>{isEN ? "See example designs" : "Lihat contoh desain"}</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              <span>{isEN ? "Free! Upgrade only for more features." : "Gratis! Upgrade hanya untuk fitur lebih."}</span>
            </div>
          </div>

          <div className="relative flex justify-center">
            {/* Soft artistic blob behind card */}
            <div className="absolute -inset-4 rounded-full bg-muted/50 blur-2xl pointer-events-none" />

            <div className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-xl overflow-hidden transition-transform duration-500 hover:-rotate-1 hover:scale-[1.01]">
              {/* Browser top bar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/70 bg-muted/40">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-foreground/25" />
                  <span className="size-2.5 rounded-full bg-foreground/20" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                  <div className="ml-3 h-2.5 w-28 rounded-full bg-foreground/10" />
                </div>
                <div className="flex items-center gap-1">
                  {profiles.map((p, idx) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setActiveProfile(idx)}
                      aria-label={p.name}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeProfile ? "w-4 bg-foreground" : "w-1.5 bg-foreground/25 hover:bg-foreground/45"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Card body */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-4">
                  {/* Crisp monochrome avatar */}
                  <div className="size-20 sm:size-24 rounded-2xl bg-muted border border-border/60 flex items-end justify-center overflow-hidden shrink-0">
                    <svg viewBox="0 0 80 80" className="w-full h-full text-foreground/85 transition-transform duration-500" fill="none">
                      <circle cx="40" cy="28" r="14" fill="currentColor" opacity={activeProfile === 1 ? "0.75" : "0.85"} />
                      <path d="M14 78c0-14.36 11.64-24 26-24s26 9.64 26 24" fill="currentColor" opacity="0.9" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="space-y-0.5">
                      <p className="text-base font-bold tracking-tight truncate">
                        {currentProfile.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {currentProfile.role}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentProfile.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted border border-border/60 text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* About + mini gallery */}
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="col-span-2 space-y-2">
                    <div className="h-2.5 w-20 rounded-full bg-foreground/20" />
                    <div className="h-2 w-full rounded-full bg-foreground/10" />
                    <div className="h-2 w-5/6 rounded-full bg-foreground/10" />
                    <div className="h-2 w-2/3 rounded-full bg-foreground/10" />
                  </div>
                  <div className="rounded-xl bg-muted border border-border/60 flex items-center justify-center p-2">
                    <ImageIcon className="size-6 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>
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
              ? "Everything you need to showcase your skills and grow your career."
              : "Semua yang Anda butuhkan untuk menampilkan keahlian dan mengembangkan karier."}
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

      {/* From Zero to Shareable */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-1.5 text-center md:text-left">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "From zero to shareable" : "Dari nol hingga siap dibagikan"}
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

          <div className="flex justify-center">
            <div className="relative w-full max-w-md flex items-center justify-center py-4">
              {/* Desktop preview */}
              <div className="w-full rounded-2xl border border-border bg-card shadow-md overflow-hidden">
                <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b border-border/70 bg-muted/40">
                  <span className="size-2 rounded-full bg-foreground/25" />
                  <span className="size-2 rounded-full bg-foreground/20" />
                  <span className="size-2 rounded-full bg-foreground/15" />
                </div>
                <div className="p-4 grid grid-cols-5 gap-3 items-center">
                  <div className="col-span-2 aspect-[4/3] rounded-xl bg-muted border border-border/60 flex items-center justify-center">
                    <ImageIcon className="size-6 text-muted-foreground" />
                  </div>
                  <div className="col-span-3 space-y-2">
                    <div className="h-2.5 w-24 rounded-full bg-foreground/20" />
                    <div className="h-2 w-full rounded-full bg-foreground/10" />
                    <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
                    <div className="h-2 w-3/5 rounded-full bg-foreground/10" />
                  </div>
                </div>
              </div>

              {/* Floating mobile preview */}
              <div className="hidden sm:flex flex-col w-24 rounded-xl border border-border bg-card shadow-lg overflow-hidden -ml-8 mt-10 shrink-0">
                <div className="h-2 bg-muted/60 border-b border-border/60" />
                <div className="p-2 space-y-1.5">
                  <div className="aspect-video rounded bg-muted flex items-center justify-center">
                    <ImageIcon className="size-3.5 text-muted-foreground" />
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-foreground/15" />
                  <div className="h-1.5 w-3/4 rounded-full bg-foreground/10" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Good to Know */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <div className="rounded-2xl border border-border bg-muted/30 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="size-12 rounded-2xl border border-border bg-card flex items-center justify-center shrink-0">
            <Lightbulb className="size-6 text-foreground" />
          </div>
          <div className="space-y-2 flex-1">
            <h3 className="text-sm font-bold">{isEN ? "Good to know" : "Perlu diketahui"}</h3>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "Your CV is read by AI, not a manual parser. Results can be imperfect, so review them before saving."
                    : "CV Anda dibaca oleh AI, bukan parser manual. Hasilnya bisa kurang sempurna, jadi tinjau kembali sebelum menyimpan."}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
                <span>
                  {isEN
                    ? "Your own domain needs a paid plan. A Webjoz subdomain is free."
                    : "Domain sendiri membutuhkan paket berbayar. Subdomain Webjoz gratis."}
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
            {L.portfolioFaqTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {L.portfolioFaqSubtitle}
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
            href={PORTFOLIO_WIZARD_HREF}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>{isEN ? "Start your portfolio" : "Mulai portofolio Anda"}</span>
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
