import Link from "next/link";
import { Check } from "lucide-react";

export type StoreLang = "id" | "en";

/** Deep link: opens the wizard with the store type preselected. */
export const STORE_WIZARD_HREF = "/create?for=store";

const COPY = {
  id: {
    home: "/",
    homeLabel: "Webjoz",
    badge: "Toko online untuk UMKM",
    title: "Buka toko online sendiri, tanpa coding",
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
    pricing: "Lihat paket dan harga",
    finalCta: "Mulai buka toko Anda",
    alt: { label: "English", href: "/en/online-store" },
  },
  en: {
    home: "/en",
    homeLabel: "Webjoz",
    badge: "Online stores for small businesses",
    title: "Open your own online store, no coding",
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
    pricing: "See plans and pricing",
    finalCta: "Start your store",
    alt: { label: "Bahasa Indonesia", href: "/toko-online" },
  },
} as const;

export function OnlineStorePage({ lang }: { lang: StoreLang }) {
  const c = COPY[lang];
  const pricingHref = lang === "en" ? "/en#pricing" : "/#pricing";
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href={c.home} className="font-extrabold text-lg">
          {c.homeLabel}
        </Link>
        <Link href={c.alt.href} className="text-sm text-muted-foreground hover:text-foreground">
          {c.alt.label}
        </Link>
      </header>

      <section className="max-w-3xl mx-auto px-4 pt-10 pb-14 text-center space-y-5">
        <p className="inline-block rounded-full bg-primary/10 text-primary text-xs font-bold px-3 py-1">{c.badge}</p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">{c.title}</h1>
        <p className="text-base sm:text-lg text-muted-foreground text-balance">{c.lead}</p>
        <div className="space-y-2 pt-2">
          <Link
            href={STORE_WIZARD_HREF}
            className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold px-7 py-3 text-sm sm:text-base shadow-md hover:bg-primary/90"
          >
            {c.cta}
          </Link>
          <p className="text-xs text-muted-foreground">{c.ctaNote}</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold mb-6 text-center">{c.featuresTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.features.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-border/50 bg-card p-5 space-y-1.5">
              <h3 className="font-bold text-sm">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold mb-6 text-center">{c.stepsTitle}</h2>
        <ol className="space-y-3">
          {c.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="shrink-0 size-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="pt-0.5 text-sm sm:text-base">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-14">
        <div className="rounded-2xl border border-border/50 bg-muted/40 p-5 space-y-2">
          <h2 className="font-bold text-sm">{c.honestTitle}</h2>
          <ul className="space-y-1.5">
            {c.honest.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="size-4 mt-0.5 shrink-0 text-primary" />
                {h}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-20 text-center space-y-3">
        <Link
          href={STORE_WIZARD_HREF}
          className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold px-7 py-3 text-sm sm:text-base shadow-md hover:bg-primary/90"
        >
          {c.finalCta}
        </Link>
        <div>
          <Link href={pricingHref} className="text-sm text-primary underline">
            {c.pricing}
          </Link>
        </div>
      </section>
    </main>
  );
}
