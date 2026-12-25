"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  HelpCircle,
  LayoutList,
  MessageCircle,
  MessageSquare,
  Pencil,
  Share2,
  Star,
  UserCheck,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { translations } from "@/lib/i18n/translations";
import { ThemeToggle } from "@/components/theme-toggle";
import { SculptedPurposeIcon } from "@/components/landing/sculpted-purpose-icon";

export const SERVICE_WIZARD_HREF = "/create?for=service";

export function ServicesPage({ lang }: { lang?: "id" | "en" } = {}) {
  const { locale } = useI18n();
  const isEN = (lang ?? locale) === "en";
  const L = translations[isEN ? "en" : "id"].landing;

  const faqs = [
    { q: L.serviceFaq1Q, a: L.serviceFaq1A },
    { q: L.serviceFaq2Q, a: L.serviceFaq2A },
    { q: L.serviceFaq3Q, a: L.serviceFaq3A },
    { q: L.serviceFaq4Q, a: L.serviceFaq4A },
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
      icon: LayoutList,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Service list and pricing" : "Daftar layanan dan tarif",
      desc: isEN
        ? "Present each service clearly with descriptions, starting prices or packages, and service areas."
        : "Tampilkan setiap layanan secara jelas lengkap dengan penjelasan, kisaran tarif atau paket, dan area layanan.",
    },
    {
      icon: MessageCircle,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "WhatsApp & inquiry form" : "Tombol WhatsApp & form permintaan",
      desc: isEN
        ? "Customers can message you straight on WhatsApp or send a request form that appears in your dashboard."
        : "Pelanggan bisa langsung chat via WhatsApp atau mengirim formulir permintaan yang masuk ke dashboard Anda.",
    },
    {
      icon: Star,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Customer testimonials" : "Testimoni pelanggan",
      desc: isEN
        ? "Collect and display real reviews from clients using a shareable testimonial link."
        : "Kumpulkan dan tampilkan ulasan nyata dari pelanggan menggunakan tautan testimoni yang bisa dibagikan.",
    },
    {
      icon: HelpCircle,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "FAQ to answer common questions" : "FAQ untuk pertanyaan umum",
      desc: isEN
        ? "Explain your process, turnaround time, and terms up front so you spend less time repeating answers."
        : "Jelaskan proses kerja, estimasi waktu, dan ketentuan sejak awal agar tidak perlu menjawab pertanyaan yang sama berulang kali.",
    },
    {
      icon: Clock,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Hours, location and contact" : "Jam operasional, lokasi & kontak",
      desc: isEN
        ? "Share opening hours, service area, address and contact details so customers know when and where you operate."
        : "Cantumkan jam buka, wilayah layanan, alamat, dan kontak agar pelanggan tahu kapan dan di mana Anda melayani.",
    },
    {
      icon: UserCheck,
      tier: isEN ? "Free" : "Gratis",
      isPaid: false,
      title: isEN ? "Easy to edit anytime" : "Mudah diubah kapan saja",
      desc: isEN
        ? "Update service details, prices, photos and wording directly from the visual editor without coding."
        : "Perbarui detail layanan, tarif, foto, dan teks langsung dari editor visual tanpa perlu coding.",
    },
  ];

  const steps = [
    {
      num: 1,
      icon: MessageSquare,
      text: isEN
        ? "Tell the AI what services you offer and where you operate."
        : "Ceritakan jasa dan area layanan Anda ke AI.",
    },
    {
      num: 2,
      icon: Pencil,
      text: isEN
        ? "Review the website, then adjust your services, pricing and contact."
        : "Tinjau website yang jadi, lalu sesuaikan layanan, tarif, dan kontak.",
    },
    {
      num: 3,
      icon: Share2,
      text: isEN
        ? "Share your website link on WhatsApp, Instagram or Google."
        : "Bagikan tautan website ke WhatsApp, Instagram, atau Google.",
    },
    {
      num: 4,
      icon: MessageCircle,
      text: isEN
        ? "Receive inquiries and bookings via WhatsApp or your dashboard."
        : "Terima pertanyaan dan pesanan lewat WhatsApp atau dashboard.",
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
            href={isEN ? "/jasa" : "/en/services"}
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
          <SculptedPurposeIcon id="service" className="w-7 h-7" />
          {isEN ? "Websites for service businesses" : "Website untuk usaha jasa"}
        </span>
      </div>

      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-14 text-center space-y-5">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.1]">
          {isEN
            ? "Introduce your services and get more inquiries, no coding"
            : "Tawarkan jasa Anda secara profesional, tanpa coding"}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          {isEN
            ? "Built for technicians, studios, salons, cleaning crews, consultants and local service providers. Tell the AI what you offer and your site is ready in minutes."
            : "Cocok untuk teknisi, studio, salon, jasa kebersihan, renovasi, MUA, hingga konsultan. Ceritakan layanan Anda ke AI dan website siap dalam hitungan menit."}
        </p>
        <div className="flex flex-col items-center gap-2 pt-2">
          <Link
            href={SERVICE_WIZARD_HREF}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>{isEN ? "Create your service website" : "Buat website jasa Anda"}</span>
            <ArrowRight className="size-4" />
          </Link>
          <span className="text-xs text-muted-foreground">
            {isEN ? "Free! Upgrade only for more features." : "Gratis! Upgrade hanya untuk fitur lebih."}
          </span>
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
              ? "Everything customers look for before reaching out to a service provider."
              : "Semua informasi yang dibutuhkan pelanggan sebelum menghubungi jasa Anda."}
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

      {/* How It Works */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEN ? "From idea to first inquiry" : "Dari ide sampai terima pesanan"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEN
              ? "Just a few simple steps to launch your service website."
              : "Hanya beberapa langkah sederhana untuk meluncurkan website jasa Anda."}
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
        <div className="rounded-2xl border border-border bg-muted/30 p-5 sm:p-6 space-y-2.5">
          <h3 className="text-sm font-bold">{isEN ? "Good to know" : "Perlu diketahui"}</h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li className="flex items-start gap-2">
              <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
              <span>
                {isEN
                  ? "Requests sent through the contact form are saved in your dashboard, and customers can also reach you directly on WhatsApp."
                  : "Permintaan yang dikirim melalui formulir kontak tersimpan di dashboard Anda, dan pelanggan juga bisa langsung menghubungi via WhatsApp."}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="size-3.5 text-foreground shrink-0 mt-0.5" />
              <span>
                {isEN
                  ? "Real-time calendar slot booking is not built in yet—schedules are confirmed directly with customers after they reach out."
                  : "Kalender slot jadwal real-time belum tersedia secara bawaan—jadwal dikonfirmasi langsung dengan pelanggan setelah mereka menghubungi Anda."}
              </span>
            </li>
          </ul>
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
            {L.serviceFaqTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {L.serviceFaqSubtitle}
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
            href={SERVICE_WIZARD_HREF}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>{isEN ? "Start your service website" : "Mulai website jasa Anda"}</span>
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
            {isEN ? "Company profile" : "Company profile"}
          </Link>
        </p>
      </section>
    </div>
  );
}
