import type { TemplateProps, DesignToken } from "@/components/templates/types";

export interface ShowcasePreset {
  id: string;
  name: string;
  description: string;
  token: DesignToken;
}

export const SHOWCASE_PRESETS: ShowcasePreset[] = [
  {
    id: "modern-tech",
    name: "Modern Tech (Indigo)",
    description: "SaaS modern, profesional, clean light background",
    token: {
      palette: {
        primary: "#4F46E5",
        accent: "#06B6D4",
        background: "#F8FAFC",
        surface: "#FFFFFF",
        text: "#0F172A",
      },
      typography: {
        heading_font: "Outfit",
        body_font: "Inter",
        heading_weight: "700",
        heading_size_hero: "3.75rem",
      },
      layout: {
        corner_radius: "soft",
        section_spacing: "normal",
      },
      theme_mode: "light",
    },
  },
  {
    id: "dark-futuristic",
    name: "Dark Futuristic (Neon Cyan)",
    description: "Tema gelap tech & web3 dengan glow kontras tinggi",
    token: {
      palette: {
        primary: "#06B6D4",
        accent: "#A855F7",
        background: "#090D16",
        surface: "#111827",
        text: "#F1F5F9",
      },
      dark_palette: {
        primary: "#06B6D4",
        accent: "#A855F7",
        background: "#090D16",
        surface: "#111827",
        text: "#F1F5F9",
      },
      typography: {
        heading_font: "Space Grotesk",
        body_font: "Inter",
        heading_weight: "700",
        heading_size_hero: "3.75rem",
      },
      layout: {
        corner_radius: "soft",
        section_spacing: "normal",
      },
      theme_mode: "dark",
    },
  },
  {
    id: "warm-culinary",
    name: "Warm Culinary (Amber & Terracotta)",
    description: "Hangat, menggugah selera untuk kafe, resto, & F&B",
    token: {
      palette: {
        primary: "#D97706",
        accent: "#DC2626",
        background: "#FFFBEB",
        surface: "#FFFFFF",
        text: "#451A03",
      },
      typography: {
        heading_font: "Playfair Display",
        body_font: "Plus Jakarta Sans",
        heading_weight: "700",
        heading_size_hero: "3.75rem",
      },
      layout: {
        corner_radius: "soft",
        section_spacing: "normal",
      },
      theme_mode: "light",
    },
  },
  {
    id: "natural-organic",
    name: "Natural Organic (Emerald & Forest)",
    description: "Nuansa alami, ramah lingkungan, wellness & artisan",
    token: {
      palette: {
        primary: "#059669",
        accent: "#10B981",
        background: "#F0FDF4",
        surface: "#FFFFFF",
        text: "#064E3B",
      },
      typography: {
        heading_font: "Fraunces",
        body_font: "Plus Jakarta Sans",
        heading_weight: "600",
        heading_size_hero: "3.75rem",
      },
      layout: {
        corner_radius: "rounded",
        section_spacing: "relaxed",
      },
      theme_mode: "light",
    },
  },
  {
    id: "luxury-gold",
    name: "Luxury Obsidian (Gold & Black)",
    description: "Eksklusif, elegan premium untuk portofolio & boutique",
    token: {
      palette: {
        primary: "#EAB308",
        accent: "#CA8A04",
        background: "#0A0A0A",
        surface: "#18181B",
        text: "#F4F4F5",
      },
      dark_palette: {
        primary: "#EAB308",
        accent: "#CA8A04",
        background: "#0A0A0A",
        surface: "#18181B",
        text: "#F4F4F5",
      },
      typography: {
        heading_font: "Cinzel",
        body_font: "Inter",
        heading_weight: "700",
        heading_size_hero: "3.75rem",
      },
      layout: {
        corner_radius: "sharp",
        section_spacing: "relaxed",
      },
      theme_mode: "dark",
    },
  },
  {
    id: "neo-brutalist",
    name: "Neo-Brutalist (Monochrome + Accent)",
    description: "Border tegas, kontras tinggi, ekspresif dan berani",
    token: {
      palette: {
        primary: "#F59E0B",
        accent: "#EC4899",
        background: "#FFFDF0",
        surface: "#FFFFFF",
        text: "#000000",
      },
      typography: {
        heading_font: "Bricolage Grotesque",
        body_font: "Plus Jakarta Sans",
        heading_weight: "800",
        heading_size_hero: "4rem",
      },
      layout: {
        corner_radius: "sharp",
        section_spacing: "normal",
      },
      theme_mode: "light",
    },
  },
];

export const MOCK_SHOWCASE_DATA = {
  header: {
    brand_name: "Webjoz Studio",
    tagline: "Karya Digital & Solusi Bisnis Kreatif",
    logo_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
    nav_links: [
      { label: "Tentang Kami", href: "#about" },
      { label: "Keunggulan", href: "#benefits" },
      { label: "Katalog", href: "#catalog" },
      { label: "Menu", href: "#menu" },
      { label: "Portofolio", href: "#works" },
      { label: "Harga", href: "#pricing" },
      { label: "Kontak", href: "#contact" },
    ],
    cta_text: "Konsultasi Gratis",
    cta_url: "#contact",
  },
  hero: {
    badge: "Solusi Terpercaya 2026",
    badge_text: "Sejak 2018",
    eyebrow: "Dipercaya 500+ klien",
    headline: "Bangun Kehadiran Digital Terbaik untuk Bisnis Anda",
    subheadline: "Platform pembuatan website cerdas, cepat, dan teroptimasi untuk konversi tinggi dengan desain estetis modern.",
    cta_text: "Mulai Sekarang",
    cta_url: "#pricing",
    secondary_cta_text: "Pelajari Lebih Lanjut",
    secondary_cta_url: "#about",
    opening_hours: "Senin–Sabtu, 08.00–17.00",
    video_url: "https://www.w3schools.com/html/mov_bbb.mp4",
    image_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80",
    portrait_image_url: "https://res.cloudinary.com/dckbihkyp/image/upload/f_webp,q_auto/v1795067882/giwangan/profile-cutout.png",
    images: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=1600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&auto=format&fit=crop&q=80",
    ],
    stats: [
      { value: "500+", label: "Klien Puas" },
      { value: "99.9%", label: "Uptime Sistem" },
      { value: "10x", label: "Peningkatan Konversi" },
    ],
    badges: [
      { text: "Terverifikasi Resmi", icon: "shield-check" },
      { text: "Rating 4.9/5", icon: "star" },
      { text: "Dukungan 24/7", icon: "clock" },
    ],
    tags: ["Web Design", "SEO Ready", "E-Commerce", "High Speed"],
    accessories: [
      {
        type: "rating",
        label: "Kepuasan Klien",
        value: "4.9 / 5.0 (2,400+ ulasan)",
      },
      {
        type: "availability",
        label: "Ketersediaan Layanan",
        value: "Siap menerima proyek baru",
      },
    ],
    dashboard_widget: {
      tab_analytics_label: "Trafik & Penjualan",
      tab_deploy_label: "Deployment",
      tab_monitor_label: "Status Server",
      monitor_uptime_value: "99.98%",
      monitor_uptime_label: "Uptime Bulanan",
      monitor_latency_value: "28ms",
      monitor_latency_label: "Respons Global",
      monitor_errors_value: "0.01%",
      monitor_errors_label: "Error Rate",
      deploy_step_1: "Inisialisasi server & CDN edge",
      deploy_step_2: "Optimasi aset gambar & caching",
      deploy_step_3: "Situs siap melayani pengunjung",
    },
  },
  about: {
    eyebrow: "Tentang Kami",
    title: "Mendedikasikan Diri untuk Standar Visual Terbaik",
    body: "Kami adalah tim desainer, engineer, dan strategis digital yang berdedikasi menciptakan pengalaman web berkelas tinggi. Setiap detail dirancang untuk memberikan dampak nyata pada pertumbuhan bisnis Anda.",
    image_url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&auto=format&fit=crop&q=80",
    highlights: [
      "Lebih dari 8 tahun pengalaman dalam rekayasa website",
      "Kombinasi estetika kontemporer dan performa ultra-cepat",
      "Fokus pada konversi penjualan dan kemudahan navigasi",
      "Dukungan purnajual dan pemeliharaan berkesinambungan",
    ],
    stats: [
      { value: "120+", label: "Proyek Terselesaikan" },
      { value: "98%", label: "Tingkat Kepuasan" },
      { value: "15+", label: "Penghargaan Desain" },
    ],
    milestones: [
      { year: "2020", title: "Awal Berdiri", description: "Memulai sebagai studio desain independen dengan fokus pada brand lokal." },
      { year: "2022", title: "Ekspansi Digital", description: "Meluncurkan platform otomasi web builder dan menjangkau ribuan pengguna." },
      { year: "2024", title: "Inovasi AI & Edge", description: "Mengintegrasikan generasi desain cerdas dengan arsitektur web modern." },
      { year: "2026", title: "Standar Baru Industri", description: "Menjadi pilihan utama UMKM dan profesional untuk website bereputasi tinggi." },
    ],
    team_members: [
      {
        name: "Adipati Arya",
        role: "Chief Creative Officer",
        bio: "Berpengalaman 10 tahun memimpin arahan artistik dan branding global.",
        avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
      },
      {
        name: "Clarissa Dewi",
        role: "Head of Engineering",
        bio: "Fokus pada kecepatan rendering, arsitektur micro-frontend, dan keamanan data.",
        avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
      },
      {
        name: "Rian Pratama",
        role: "Lead UI/UX Architect",
        bio: "Spesialis dalam sistem tipografi modular dan micro-animations interaktif.",
        avatar_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
      },
    ],
  },
  benefits: {
    eyebrow: "Keunggulan Kami",
    title: "Mengapa Memilih Layanan Kami?",
    subtitle: "Fitur dan keunggulan dirancang untuk memberi Anda daya saing maksimal di pasar digital.",
    items: [
      {
        title: "Performa Kecepatan Tinggi",
        description: "Waktu muat di bawah 1 detik dengan optimasi CDN global dan caching cerdas.",
        icon: "zap",
        stat: "99/100",
        stat_label: "Google PageSpeed",
      },
      {
        title: "Desain Responsif Sempurna",
        description: "Tampilan mulus di ponsel, tablet, laptop, hingga layar monitor ultra-lebar.",
        icon: "smartphone",
        stat: "100%",
        stat_label: "Mobile Friendly",
      },
      {
        title: "Keamanan Tingkat Lanjut",
        description: "Perlindungan SSL otomatis, proteksi brute-force, dan isolasi data per akun.",
        icon: "shield",
        stat: "256-bit",
        stat_label: "Enkripsi Data",
      },
      {
        title: "Struktur SEO Terarah",
        description: "Markup schema, metadata otomatis, dan sitemap dinamis agar mudah ditemukan di Google.",
        icon: "search",
        stat: "3x",
        stat_label: "Trafik Organik",
      },
      {
        title: "Kemudahan Kustomisasi",
        description: "Editor intuitif tanpa perlu coding rumit, ubah teks dan gambar secara instan.",
        icon: "sliders",
        stat: "5 Menit",
        stat_label: "Waktu Setup",
      },
      {
        title: "Dukungan Prioritas 24/7",
        description: "Tim ahli kami selalu siap membantu via WhatsApp dan email kapan pun Anda butuh.",
        icon: "headphones",
        stat: "15 Menit",
        stat_label: "Rata-rata Respon",
      },
    ],
    comparison: {
      competitor_name: "Web Konvensional",
      rows: [
        { feature: "Waktu Pengerjaan", us: "1-2 Hari Kerja", them: "3-4 Minggu" },
        { feature: "Optimasi Mobile & SEO", us: "Bawaan Siap Pakai", them: "Biaya Tambahan" },
        { feature: "Biaya Pemeliharaan", us: "Sudah Termasuk", them: "Bulanan Mahal" },
        { feature: "Kemudahan Edit Konten", us: "Editor Mandiri", them: "Harus Hubungi Webmaster" },
      ],
    },
  },
  menu: {
    eyebrow: "Menu Kami",
    title: "Daftar Menu Pilihan",
    subtitle: "Diracik dari bahan berkualitas tinggi untuk sensasi rasa tak terlupakan.",
    categories: [
      {
        id: "cat-1",
        name: "Makanan Utama",
        items: [
          {
            id: "m-1",
            name: "Nasi Campur Bali Komplit",
            description: "Ayam suwir betutu, sate lilit ikan, lawar sayur segar, dan sambal matah harum.",
            price: "Rp 45.000",
            price_amount: 45000,
            promo_price: "Rp 38.000",
            promo_price_amount: 38000,
            badge: "Chef's Signature",
            tags: ["Favorit", "Pedas"],
            image_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
            delivery_platforms: [
              { name: "GoFood", url: "#" },
              { name: "GrabFood", url: "#" },
            ],
            variant_groups: [
              {
                id: "vg-spicy",
                name: "Level Pedas",
                type: "single",
                required: true,
                options: [
                  { id: "vg-spicy-mild",   name: "Tidak Pedas",   price_delta: 0 },
                  { id: "vg-spicy-medium", name: "Sedang",        price_delta: 0 },
                  { id: "vg-spicy-hot",    name: "Extra Pedas",   price_delta: 0 },
                ],
              },
              {
                id: "vg-extra",
                name: "Tambahan",
                type: "multiple",
                min: 0,
                max: 3,
                options: [
                  { id: "vg-extra-egg",   name: "Telur Ceplok",  price_delta: 5000,  price_display: "+Rp 5.000" },
                  { id: "vg-extra-tempe", name: "Tempe Goreng",  price_delta: 4000,  price_display: "+Rp 4.000" },
                  { id: "vg-extra-empal", name: "Empal Daging",  price_delta: 12000, price_display: "+Rp 12.000" },
                ],
              },
            ],
          },
          {
            id: "m-2",
            name: "Bebek Goreng Renyah Kremes",
            description: "Bebek bumbu rempah kuning digoreng garing renyah disajikan dengan lalapan dan sambal korek.",
            price: "Rp 55.000",
            price_amount: 55000,
            badge: "Best Seller",
            tags: ["Gurih", "Renyah"],
            image_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-portion",
                name: "Pilihan Porsi",
                type: "single",
                required: true,
                options: [
                  { id: "vg-portion-half",  name: "Setengah Porsi", price_delta: -10000, price_display: "-Rp 10.000" },
                  { id: "vg-portion-full",  name: "Satu Porsi",     price_delta: 0 },
                  { id: "vg-portion-jumbo", name: "Jumbo 1,5x",     price_delta: 20000,  price_display: "+Rp 20.000" },
                ],
              },
              {
                id: "vg-sambal",
                name: "Sambal",
                type: "single",
                options: [
                  { id: "vg-sambal-korek",  name: "Sambal Korek",  price_delta: 0 },
                  { id: "vg-sambal-matah",  name: "Sambal Matah",  price_delta: 0 },
                  { id: "vg-sambal-ijo",    name: "Sambal Ijo",    price_delta: 0 },
                ],
              },
            ],
          },
          {
            id: "m-3",
            name: "Sate Wagyu Maranggi",
            description: "Daging wagyu melt-in-mouth dipanggang arang dengan rendaman rempah khas Purwakarta.",
            price: "Rp 75.000",
            price_amount: 75000,
            badge: "Premium",
            tags: ["Wagyu", "Empuk"],
            image_url: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-qty",
                name: "Jumlah Tusuk",
                type: "single",
                required: true,
                options: [
                  { id: "vg-qty-5",  name: "5 Tusuk",  price_delta: 0 },
                  { id: "vg-qty-10", name: "10 Tusuk", price_delta: 75000, price_display: "+Rp 75.000" },
                ],
              },
            ],
          },
          {
            id: "m-6",
            name: "Gado-Gado Betawi",
            description: "Sayuran rebus, tahu, tempe, dan telur dengan siraman bumbu kacang gurih kental.",
            price: "Rp 28.000",
            price_amount: 28000,
            is_available: false,
            badge: "Habis",
            tags: ["Vegetarian"],
            image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&auto=format&fit=crop&q=80",
          },
        ],
      },
      {
        id: "cat-2",
        name: "Minuman & Kopi",
        items: [
          {
            id: "m-4",
            name: "Kopi Susu Gula Aren Spesial",
            description: "Espresso arabika Nusantara dengan susu oat gurih dan sirup gula aren murni.",
            price: "Rp 24.000",
            price_amount: 24000,
            badge: "Populer",
            tags: ["Dingin", "Manis Pas"],
            image_url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=600&auto=format&fit=crop&q=80",
            delivery_platforms: [
              { name: "GoFood", url: "#" },
            ],
            variant_groups: [
              {
                id: "vg-temp",
                name: "Suhu",
                type: "single",
                required: true,
                options: [
                  { id: "vg-temp-ice",  name: "Dingin (Es)",   price_delta: 0 },
                  { id: "vg-temp-hot",  name: "Panas",         price_delta: 0 },
                ],
              },
              {
                id: "vg-size",
                name: "Ukuran",
                type: "single",
                required: true,
                options: [
                  { id: "vg-size-regular", name: "Regular 250ml",  price_delta: 0 },
                  { id: "vg-size-large",   name: "Large 500ml",    price_delta: 8000, price_display: "+Rp 8.000" },
                ],
              },
              {
                id: "vg-topping",
                name: "Topping",
                type: "multiple",
                min: 0,
                max: 2,
                options: [
                  { id: "vg-top-boba",   name: "Boba Pearl",   price_delta: 5000, price_display: "+Rp 5.000" },
                  { id: "vg-top-cream",  name: "Cream Cheese", price_delta: 7000, price_display: "+Rp 7.000" },
                  { id: "vg-top-pudding", name: "Pudding Susu", price_delta: 4000, price_display: "+Rp 4.000",
                    is_available: false },
                ],
              },
            ],
          },
          {
            id: "m-5",
            name: "Artisan Matcha Latte",
            description: "Ceremonial grade matcha Jepang berpadu dengan susu steamed lembut.",
            price: "Rp 32.000",
            price_amount: 32000,
            tags: ["Non-Coffee"],
            image_url: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-matcha-temp",
                name: "Suhu",
                type: "single",
                required: true,
                options: [
                  { id: "vg-matcha-ice", name: "Dingin (Es)", price_delta: 0 },
                  { id: "vg-matcha-hot", name: "Panas",       price_delta: 0 },
                ],
              },
              {
                id: "vg-matcha-sweet",
                name: "Tingkat Kemanisan",
                type: "single",
                options: [
                  { id: "vg-ms-50",  name: "50%",  price_delta: 0 },
                  { id: "vg-ms-75",  name: "75%",  price_delta: 0 },
                  { id: "vg-ms-100", name: "100%", price_delta: 0 },
                ],
              },
            ],
          },
          {
            id: "m-7",
            name: "Jus Alpukat Keju",
            description: "Alpukat creamy segar diblender dengan susu kental manis dan taburan keju parut.",
            price: "Rp 22.000",
            price_amount: 22000,
            promo_price: "Rp 18.000",
            promo_price_amount: 18000,
            badge: "Promo",
            tags: ["Segar", "Favorit"],
            image_url: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=600&auto=format&fit=crop&q=80",
          },
        ],
      },
      {
        id: "cat-3",
        name: "Dessert & Camilan",
        items: [
          {
            id: "m-8",
            name: "Es Krim Artisan 3 Skup",
            description: "Tiga skup es krim premium pilihan Anda dari 8 varian rasa spesial buatan sendiri.",
            price: "Rp 35.000",
            price_amount: 35000,
            image_url: "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-scoop1",
                name: "Skup 1",
                type: "single",
                required: true,
                options: [
                  { id: "vg-s1-vanilla",    name: "Vanilla Bean",       price_delta: 0 },
                  { id: "vg-s1-chocolate",  name: "Belgian Chocolate",  price_delta: 0 },
                  { id: "vg-s1-matcha",     name: "Matcha Premium",     price_delta: 5000, price_display: "+Rp 5.000" },
                  { id: "vg-s1-mango",      name: "Mango Sorbet",       price_delta: 0 },
                ],
              },
              {
                id: "vg-scoop2",
                name: "Skup 2",
                type: "single",
                required: true,
                options: [
                  { id: "vg-s2-vanilla",    name: "Vanilla Bean",       price_delta: 0 },
                  { id: "vg-s2-chocolate",  name: "Belgian Chocolate",  price_delta: 0 },
                  { id: "vg-s2-matcha",     name: "Matcha Premium",     price_delta: 5000, price_display: "+Rp 5.000" },
                  { id: "vg-s2-strawberry", name: "Strawberry Swirl",   price_delta: 0 },
                ],
              },
              {
                id: "vg-scoop3",
                name: "Skup 3",
                type: "single",
                required: true,
                options: [
                  { id: "vg-s3-vanilla",    name: "Vanilla Bean",       price_delta: 0 },
                  { id: "vg-s3-chocolate",  name: "Belgian Chocolate",  price_delta: 0 },
                  { id: "vg-s3-caramel",    name: "Salted Caramel",     price_delta: 5000, price_display: "+Rp 5.000" },
                  { id: "vg-s3-coconut",    name: "Coconut Pandan",     price_delta: 0 },
                ],
              },
              {
                id: "vg-cone",
                name: "Wadah",
                type: "single",
                required: true,
                options: [
                  { id: "vg-cone-cup",    name: "Cup",         price_delta: 0 },
                  { id: "vg-cone-waffle", name: "Waffle Cone", price_delta: 5000, price_display: "+Rp 5.000" },
                ],
              },
            ],
          },
          {
            id: "m-9",
            name: "Pisang Goreng Crispy",
            description: "Pisang kepok goreng tepung renyah dengan topping saus karamel dan es krim mini.",
            price: "Rp 18.000",
            price_amount: 18000,
            badge: "Favorit",
            tags: ["Manis", "Hangat"],
            image_url: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600&auto=format&fit=crop&q=80",
          },
        ],
      },
    ],
  },
  catalog: {
    eyebrow: "Pilihan Terbaik",
    title: "Koleksi Produk Unggulan",
    subtitle: "Eksplorasi ragam pilihan produk berkualitas yang siap memenuhi kebutuhan Anda.",
    categories: [
      {
        id: "cat-p1",
        name: "Furnitur Kantor",
        items: [
          {
            id: "c-1",
            name: "Kursi Ergonomis Pro",
            description: "Lumbar support adaptif dan breathable mesh fabric untuk kerja seharian.",
            price: "Rp 2.499.000",
            price_amount: 2499000,
            promo_price: "Rp 1.999.000",
            promo_price_amount: 1999000,
            badge: "Paling Laris",
            features: ["Garansi 5 Tahun", "Adjustable Armrest", "Breathable Mesh"],
            image_url: "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-color",
                name: "Pilihan Warna",
                type: "single",
                required: true,
                options: [
                  { id: "vg-color-black",  name: "Hitam",  price_delta: 0 },
                  { id: "vg-color-grey",   name: "Abu-abu", price_delta: 0 },
                  { id: "vg-color-navy",   name: "Navy",   price_delta: 0 },
                  { id: "vg-color-white",  name: "Putih",  price_delta: 100000, price_display: "+Rp 100.000" },
                ],
              },
              {
                id: "vg-armrest",
                name: "Armrest",
                type: "single",
                required: true,
                options: [
                  { id: "vg-arm-2d",  name: "2D Standard",  price_delta: 0 },
                  { id: "vg-arm-4d",  name: "4D Premium",   price_delta: 250000, price_display: "+Rp 250.000" },
                ],
              },
              {
                id: "vg-headrest",
                name: "Add-on",
                type: "multiple",
                min: 0,
                max: 2,
                options: [
                  { id: "vg-hr-headrest", name: "Headrest Bantal", price_delta: 150000, price_display: "+Rp 150.000" },
                  { id: "vg-hr-lumbar",   name: "Lumbar Support Extra", price_delta: 120000, price_display: "+Rp 120.000" },
                  { id: "vg-hr-footrest", name: "Footrest", price_delta: 200000, price_display: "+Rp 200.000",
                    is_available: false },
                ],
              },
            ],
          },
          {
            id: "c-2",
            name: "Meja Kayu Ek Solid",
            description: "Meja kerja minimalis dengan manajemen kabel tersembunyi.",
            price: "Rp 3.850.000",
            price_amount: 3850000,
            features: ["Kayu Ek Solid", "Kabel Organizer", "Finishing Tahan Air"],
            image_url: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-size-desk",
                name: "Ukuran Meja",
                type: "single",
                required: true,
                options: [
                  { id: "vg-sd-120", name: "120×60 cm",  price_delta: 0 },
                  { id: "vg-sd-140", name: "140×70 cm",  price_delta: 350000, price_display: "+Rp 350.000" },
                  { id: "vg-sd-160", name: "160×80 cm",  price_delta: 700000, price_display: "+Rp 700.000" },
                ],
              },
              {
                id: "vg-finish",
                name: "Finishing",
                type: "single",
                required: true,
                options: [
                  { id: "vg-fin-natural", name: "Natural Oak",    price_delta: 0 },
                  { id: "vg-fin-walnut",  name: "Walnut Dark",   price_delta: 0 },
                  { id: "vg-fin-white",   name: "White Nordic",  price_delta: 0 },
                ],
              },
            ],
          },
          {
            id: "c-3",
            name: "Monitor Stand Aluminium",
            description: "Dudukan monitor ganda dari paduan aluminium anodized matte.",
            price: "Rp 850.000",
            price_amount: 850000,
            promo_price: "Rp 720.000",
            promo_price_amount: 720000,
            badge: "Diskon 15%",
            features: ["Aluminium Padat", "Muat 2 Monitor", "Slot Penyimpanan"],
            image_url: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
          },
        ],
      },
      {
        id: "cat-p2",
        name: "Aksesoris & Perangkat",
        items: [
          {
            id: "c-4",
            name: "Desk Mat Kulit Vegan",
            description: "Alas meja tahan tumpahan air dengan jahitan presisi.",
            price: "Rp 275.000",
            price_amount: 275000,
            features: ["Waterproof", "Lembut untuk Mouse", "Mudah Dibersihkan"],
            image_url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=600&auto=format&fit=crop&q=80",
            variant_groups: [
              {
                id: "vg-dm-size",
                name: "Ukuran",
                type: "single",
                required: true,
                options: [
                  { id: "vg-dm-s",  name: "Small 60×30 cm",   price_delta: 0 },
                  { id: "vg-dm-m",  name: "Medium 80×40 cm",  price_delta: 50000,  price_display: "+Rp 50.000" },
                  { id: "vg-dm-xl", name: "XL 120×60 cm",     price_delta: 125000, price_display: "+Rp 125.000" },
                ],
              },
              {
                id: "vg-dm-color",
                name: "Warna",
                type: "single",
                required: true,
                options: [
                  { id: "vg-dm-black",  name: "Hitam",      price_delta: 0 },
                  { id: "vg-dm-brown",  name: "Coklat",     price_delta: 0 },
                  { id: "vg-dm-green",  name: "Sage Green", price_delta: 0 },
                ],
              },
            ],
          },
          {
            id: "c-5",
            name: "Wireless Charging Pad 3-in-1",
            description: "Isi daya ponsel, earbuds, dan smartwatch secara bersamaan dengan teknologi Qi 15W.",
            price: "Rp 450.000",
            price_amount: 450000,
            promo_price: "Rp 380.000",
            promo_price_amount: 380000,
            badge: "Baru",
            features: ["Qi 15W Fast Charge", "3 Perangkat Sekaligus", "Lampu LED Status"],
            image_url: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&auto=format&fit=crop&q=80",
            is_available: true,
          },
          {
            id: "c-6",
            name: "Mechanical Keyboard TKL",
            description: "Keyboard tenkeyless dengan switch brown tactile, backlight RGB per-key.",
            price: "Rp 1.200.000",
            price_amount: 1200000,
            features: ["Switch Brown Tactile", "RGB Per-Key", "Hot-Swap PCB"],
            image_url: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&auto=format&fit=crop&q=80",
            is_available: false,
            badge: "Stok Habis",
            variant_groups: [
              {
                id: "vg-kb-layout",
                name: "Layout",
                type: "single",
                required: true,
                options: [
                  { id: "vg-kb-tkl",  name: "TKL (87 key)", price_delta: 0 },
                  { id: "vg-kb-full", name: "Full (104 key)", price_delta: 150000, price_display: "+Rp 150.000",
                    is_available: false },
                ],
              },
              {
                id: "vg-kb-switch",
                name: "Switch",
                type: "single",
                required: true,
                options: [
                  { id: "vg-kb-brown", name: "Brown (Tactile)", price_delta: 0 },
                  { id: "vg-kb-red",   name: "Red (Linear)",    price_delta: 0 },
                  { id: "vg-kb-blue",  name: "Blue (Clicky)",   price_delta: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "cat-p3",
        name: "Paket Bundling",
        items: [
          {
            id: "c-7",
            name: "Paket Workstation Starter",
            description: "Bundling hemat: Kursi Ergonomis + Desk Mat M + Wireless Charger. Hemat hingga Rp 350.000.",
            price: "Rp 2.499.000",
            price_amount: 2499000,
            promo_price: "Rp 2.149.000",
            promo_price_amount: 2149000,
            badge: "Bundling Hemat",
            features: ["Kursi Ergonomis Standard", "Desk Mat Medium", "Wireless Charger 3-in-1"],
            image_url: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&auto=format&fit=crop&q=80",
          },
        ],
      },
    ],
  },
  works: {
    eyebrow: "Portofolio",
    title: "Portofolio & Proyek Pilihan",
    subtitle: "Cuplikan karya terpilih yang telah membantu klien kami mencapai tujuan bisnisnya.",
    items: [
      {
        title: "Redesain Platform FinTech Nusantara",
        category: "Mobile & Web App",
        year: "2025",
        client: "PT Finansial Maju",
        description: "Meningkatkan engagement pengguna sebesar 42% melalui antarmuka bersih dan onboarding interaktif.",
        image_url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
        project_url: "#",
      },
      {
        title: "Identitas Visual & E-Commerce Kopi Gayo",
        category: "Branding & Store",
        year: "2025",
        client: "Gayo Roastery",
        description: "Pengembangan toko online direct-to-consumer dengan sistem checkout WhatsApp terotomasi.",
        image_url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80",
        project_url: "#",
      },
      {
        title: "Situs Korporat Green Energy Indonesia",
        category: "Corporate Website",
        year: "2024",
        client: "Energi Bersih Nusantara",
        description: "Landing page interaktif dengan visual storytelling data emisi karbon real-time.",
        image_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
        project_url: "#",
      },
      {
        title: "Aplikasi Reservasi Klinik Estetika",
        category: "Web Application",
        year: "2024",
        client: "Aura Glow Clinic",
        description: "Sistem jadwal dokter dan pembayaran instan dengan tingkat kehadiran janji temu 94%.",
        image_url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80",
        project_url: "#",
      },
    ],
  },
  gallery: {
    eyebrow: "Galeri",
    title: "Galeri Visual & Suasana",
    items: [
      {
        image_url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80",
        caption: "Ruang Kolaborasi Kreatif",
        video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      },
      {
        image_url: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80",
        caption: "Proses Wireframing & Prototyping",
      },
      {
        image_url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
        caption: "Sesi Diskusi Strategi Produk",
        video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      },
      {
        image_url: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80",
        caption: "Workshop Desain Bersama Klien",
      },
      {
        image_url: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800&auto=format&fit=crop&q=80",
        caption: "Suasana Kerja Dinamis",
      },
      {
        image_url: "https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=800&auto=format&fit=crop&q=80",
        caption: "Penyempurnaan Detail Visual",
      },
    ],
    before_after: {
      before_image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80",
      after_image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
      before_label: "Desain Lama",
      after_label: "Hasil Redesain Baru",
    },
  },
  stats: {
    eyebrow: "Angka Nyata",
    title: "Pencapaian dalam Angka",
    subtitle: "Metrik nyata yang mencerminkan dedikasi dan kepercayaan dari para pengguna kami.",
    items: [
      { value: "1,500+", label: "Website Aktif", description: "Melayani puluhan ribu pengunjung setiap hari" },
      { value: "99.98%", label: "Tingkat Uptime", description: "Infrastruktur cloud berstandar enterprise" },
      { value: "4.9/5", label: "Skor Kepuasan", description: "Berdasarkan lebih dari 800+ ulasan independen" },
      { value: "< 24 Jam", label: "Waktu Penerbitan", description: "Proses cepat dari konsep ke online" },
    ],
  },
  testimonials: {
    eyebrow: "Testimoni",
    title: "Apa Kata Mereka?",
    subtitle: "Cerita sukses dan pengalaman nyata dari mereka yang telah mempercayakan kehadiran webnya kepada kami.",
    items: [
      {
        quote: "Website baru kami meningkatkan lead pelanggan masuk hingga 3 kali lipat dalam bulan pertama peluncuran. Desainnya sangat profesional!",
        name: "Hendra Gunawan",
        role: "Founder & CEO",
        company: "PT Logistik Handal",
        avatar_initials: "HG",
        avatar_color: "#4F46E5",
        rating: 5,
        source: "google",
        video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
      },
      {
        quote: "Tampilan responsif dan cepat banget! Pelanggan kafe kami sering memuji kemudahan melihat menu dan pesan online lewat website.",
        name: "Siti Rahmawati",
        role: "Pemilik Bisnis",
        company: "Kopi Seduh Senja",
        avatar_initials: "SR",
        avatar_color: "#D97706",
        rating: 5,
        source: "google",
      },
      {
        quote: "Tim sangat komunikatif dan eksekusi desainnya melebihi ekspektasi kami. Layanan purnajualnya juga sangat responsif.",
        name: "Budi Santoso",
        role: "Marketing Director",
        company: "Nusantara Property",
        avatar_initials: "BS",
        avatar_color: "#059669",
        rating: 5,
        source: "google",
      },
    ],
  },
  partners: {
    eyebrow: "Mitra Kami",
    title: "Dipercaya oleh Brand Terkemuka",
    subtitle: "Berkolaborasi bersama berbagai perusahaan inovatif di seluruh nusantara.",
    items: [
      { name: "Bank Mandiri", category: "Finansial" },
      { name: "Telkomsel", category: "Telekomunikasi" },
      { name: "Gojek", category: "Teknologi" },
      { name: "Tokopedia", category: "E-Commerce" },
      { name: "Astra International", category: "Otomotif" },
      { name: "Indofood", category: "F&B" },
    ],
  },
  pricing: {
    eyebrow: "Harga",
    title: "Pilihan Paket Investasi",
    subtitle: "Harga transparan tanpa biaya tersembunyi. Pilih paket yang paling pas untuk skala usaha Anda.",
    plans: [
      {
        name: "Starter",
        price: "Rp 299.000",
        period: "/ tahun",
        description: "Ideal untuk portofolio pribadi, UMKM pemula, atau kartu nama digital.",
        features: [
          "1 Domain Website Kustom",
          "Hingga 5 Halaman Konten",
          "Sertifikat SSL Gratis",
          "Integrasi Tombol WhatsApp",
          "Hosting Cloud Standar",
        ],
        cta_text: "Pilih Paket Starter",
        cta_url: "#contact",
      },
      {
        name: "Professional",
        price: "Rp 599.000",
        period: "/ tahun",
        description: "Solusi lengkap untuk bisnis berkembang yang butuh katalog dan konversi maksimal.",
        is_featured: true,
        badge: "Paling Populer",
        features: [
          "Semua Fitur Starter",
          "Halaman Tak Terbatas",
          "Katalog Produk & Menu Interaktif",
          "Integrasi Google Analytics & SEO",
          "Prioritas Support WhatsApp 24/7",
          "Performa Kecepatan Ultra-Fast CDN",
        ],
        cta_text: "Mulai Paket Pro",
        cta_url: "#contact",
      },
      {
        name: "Enterprise",
        price: "Rp 1.499.000",
        period: "/ tahun",
        description: "Untuk korporasi dan brand dengan kebutuhan fitur kustom dan integrasi mendalam.",
        features: [
          "Semua Fitur Professional",
          "Custom API Integration",
          "Dedicated Server Instance",
          "Audit Desain & UX Berkala",
          "SLA Uptime 99.99%",
          "Dedicated Account Manager",
        ],
        cta_text: "Hubungi Sales",
        cta_url: "#contact",
      },
    ],
  },
  faq: {
    title: "Pertanyaan yang Sering Diajukan",
    items: [
      {
        question: "Berapa lama waktu yang dibutuhkan hingga website siap tayang?",
        answer: "Dengan teknologi builder kami, website Anda dapat langsung aktif dalam hitungan jam setelah konten dasar selesai diatur. Pengerjaan kustom umumnya membutuhkan 1-3 hari kerja.",
        category: "Umum",
      },
      {
        question: "Apakah tersedia panduan atau konsultasi gratis sebelum memulai?",
        answer: "Ya, tim support kami siap membantu memandu pemilihan template, struktur konten, hingga konfigurasi awal bisnis Anda.",
        category: "Umum",
      },
      {
        question: "Apakah saya bisa mengubah konten website sendiri di kemudian hari?",
        answer: "Tentu saja! Anda diberikan akses dashboard visual yang sangat mudah digunakan untuk mengganti foto, memperbarui harga menu/katalog, dan mengedit teks tanpa perlu kemampuan coding.",
        category: "Pengelolaan",
      },
      {
        question: "Apakah ada batasan jumlah produk atau artikel yang bisa ditambahkan?",
        answer: "Tidak ada batasan. Anda bebas menambah item katalog, menu, atau artikel blog sesuai kebutuhan pertumbuhan bisnis Anda.",
        category: "Pengelolaan",
      },
      {
        question: "Bagaimana dengan domain (.com / .id) dan hosting?",
        answer: "Paket kami sudah mencakup hosting awan berkecepatan tinggi dengan sertifikat keamanan SSL gratis. Anda juga dapat menghubungkan domain pribadi Anda dengan mudah.",
        category: "Teknis",
      },
      {
        question: "Apakah website ini sudah ramah pengguna mobile dan SEO?",
        answer: "Ya, 100% responsif di semua perangkat dan otomatis terpasang struktur metadata SEO agar mudah diindeks oleh mesin pencari Google.",
        category: "Teknis",
      },
    ],
  },
  cta: {
    headline: "Siap Membawa Bisnis Anda ke Level Berikutnya?",
    subheadline: "Konsultasikan kebutuhan kehadiran digital Anda bersama tim ahli kami hari ini tanpa komitmen.",
    cta_text: "Mulai Konsultasi Gratis",
    cta_url: "#contact",
    secondary_cta_text: "Lihat Contoh Website",
    secondary_cta_url: "#works",
    image_url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1000&auto=format&fit=crop&q=80",
  },
  contact: {
    eyebrow: "Kontak",
    title: "Hubungi Kami",
    subtitle: "Kami siap mendengar ide dan kebutuhan Anda. Kunjungi kantor kami atau kirim pesan cepat melalui WhatsApp.",
    phone: "+62 812-3456-7890",
    email: "halo@webjoz.id",
    address: "Jl. Giwangan No. 45, Umbulharjo, D.I. Yogyakarta 55163",
    hours: "Senin - Sabtu: 08:30 - 17:00 WIB",
    image_url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1000&auto=format&fit=crop&q=80",
    whatsapp: "6281234567890",
    map_embed_url: "https://maps.google.com/maps?q=-7.8288,110.3922&hl=id&z=14&output=embed",
    maps_url: "https://maps.google.com/maps?q=-7.8288,110.3922&hl=id&z=14&output=embed",
    map_tile_style: "default",
    show_map: true,
  },
  footer: {
    brand_name: "Webjoz Studio",
    description: "Platform pembuatan website modern bertenaga generasi cerdas, didesain untuk UMKM dan kreator digital Indonesia.",
    copyright: "© 2026 Webjoz Studio. Hak Cipta Dilindungi.",
    address: "Yogyakarta, Indonesia",
    hours: "08:30 - 17:00 WIB",
    social_links: [
      { platform: "instagram", url: "https://instagram.com" },
      { platform: "whatsapp", url: "https://wa.me/6281234567890" },
      { platform: "linkedin", url: "https://linkedin.com" },
      { platform: "youtube", url: "https://youtube.com" },
    ],
  },
  blog: {
    posts: [
      {
        id: 1,
        title: "5 Tren Desain Web 2026 yang Terbukti Meningkatkan Konversi Bisnis",
        slug: "tren-desain-web-2026",
        excerpt: "Pelajari bagaimana tata letak bento grid, tipografi ekspresif, dan micro-interaction memengaruhi psikologi belanja pengunjung web.",
        content_html: "<p>Artikel lengkap seputar tren desain...</p>",
        cover_image_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=80",
        published_at: "2026-03-15",
        created_at: "2026-03-15",
      },
      {
        id: 2,
        title: "Panduan Optimasi Google PageSpeed untuk Pemilik Toko Online",
        slug: "panduan-optimasi-pagespeed",
        excerpt: "Langkah demi langkah kompresi gambar generasi berikutnya dan pemanfaatan edge cache untuk skor 95+ di Core Web Vitals.",
        content_html: "<p>Tips teknis optimasi kecepatan web...</p>",
        cover_image_url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80",
        published_at: "2026-03-10",
        created_at: "2026-03-10",
      },
      {
        id: 3,
        title: "Strategi Copywriting Landing Page yang Menghipnotis Pelanggan",
        slug: "strategi-copywriting-landing-page",
        excerpt: "Formula headline kuat, penempatan social proof yang tepat, dan panggilan aksi (CTA) yang tidak bisa ditolak.",
        content_html: "<p>Struktur copywriting yang terbukti berhasil...</p>",
        cover_image_url: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=600&auto=format&fit=crop&q=80",
        published_at: "2026-03-01",
        created_at: "2026-03-01",
      },
    ],
  },
};

/**
 * Hero variants whose layout is built around a person's portrait. The showcase
 * shares one hero payload across every variant, so without this override these
 * variants would render the generic business photo on their portrait side.
 */
const PORTRAIT_HERO_VARIANTS = new Set([
  "personal-billboard",
  "profile-cutout",
  "typography-focus",
  "editorial-profile",
  "minimal-brutalist",
  "portrait-showcase",
]);

// Product-focused images for product-showcase variant
const PRODUCT_SHOWCASE_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=1200&auto=format&fit=crop&q=80",
  eyebrow: "Premium · Pilihan · Terbaik",
  headline: "Depth of Perfection",
  subheadline: "Koleksi perawatan kulit premium dari bahan alami terpilih, diformulasikan untuk merawat kecantikan alami Anda.",
  cta_text: "Lihat Koleksi",
  cta_secondary_text: "Pelajari Lebih Lanjut",
};

// Creative/visual images for cinematic variant
const CINEMATIC_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1536240478700-b869ad10a2eb?w=1200&auto=format&fit=crop&q=80",
  images: [
    "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1476041800959-2f6bb412c8ce?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80",
  ],
  eyebrow: "Sinematografi & Post",
  headline: "Every frame earns its place.",
  subheadline: "Weddings. Brand films. Event documentaries.\nShot and cut with intent.",
  cta_text: "Let's Make Something",
  cta_secondary_text: "Watch the Full Reel ↓",
};

// 01. Editorial Asymmetric Mock Data
const EDITORIAL_ASYMMETRIC_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=1200&auto=format&fit=crop&q=80",
  eyebrow: "Overview · Strategic Platform",
  headline: "The Future of Decision - Making Made Simple",
  subheadline: "Crafted for designers and developers alike, Spectra offers an unrivaled innovative analytics platform.",
  cta_text: "See All Reviews",
  cta_secondary_text: "Watch Video (1:24)",
  cta_secondary_url: "#video",
  badge_text: "Verified Delivery Standard | In Progress",
};

// 02. Floating Layers Mock Data
const FLOATING_LAYERS_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80",
  eyebrow: "Dynamic Platform · Cloud AI",
  headline: "Ideas That Inspire, Designs That Connect.",
  subheadline: "We create bespoke digital experiences that help brands scale and stand out with intelligent workflows.",
  cta_text: "Start Free Trial",
  cta_secondary_text: "Explore Architecture",
  badge_text: "Trusted by 200+ clients worldwide",
};

// 04. Cinematic Immersive Mock Data
const CINEMATIC_IMMERSIVE_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1600&auto=format&fit=crop&q=85",
  eyebrow: "Highland Retreat · Exclusive Sanctuary",
  headline: "Master skills at true depth",
  subheadline: "We help startups and teams turn complex AI ideas into clear, usable products that drive meaningful real-world impact.",
  cta_text: "Get Started",
  cta_secondary_text: "Explore Experience",
  badge_text: "4.9/5 · 300+ Happy Guests",
};

// 05. Visual Mosaic Mock Data
const VISUAL_MOSAIC_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80",
  images: [
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&auto=format&fit=crop&q=80",
  ],
  eyebrow: "Brand · Womens · Mens · Spr22",
  headline: "Kove",
  subheadline: "High quality fabrics, designed & made in Iceland with sustainable architectural precision.",
  cta_text: "Play Film",
  badge_text: "KOVE 2026 ARCHIVE",
};

// 07. Bento Hero Mock Data
const BENTO_HERO_IMAGES = {
  image_url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=80",
  images: [
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80",
  ],
  eyebrow: "Introducing Contemporary Focus",
  headline: "Introducing our Intentions in Focus",
  subheadline: "To deliver innovative solutions that enhance everyday life through user-centric design. To be a global leader in design, inspiring creativity and innovation.",
  cta_text: "Get Started",
  badge_text: "Modern Team & Infrastructure",
  stats: [
    { value: "100", label: "Dedication & Focus" },
    { value: "35", label: "Team Members" },
    { value: "500", label: "ROI Achieved" },
  ],
};

export function getShowcaseHero(variantKey: string) {
  const hero = MOCK_SHOWCASE_DATA.hero;
  if (variantKey === "product-showcase") {
    return { ...hero, ...PRODUCT_SHOWCASE_IMAGES };
  }
  if (variantKey === "cinematic") {
    return { ...hero, ...CINEMATIC_IMAGES };
  }
  if (variantKey === "editorial-asymmetric") {
    return { ...hero, ...EDITORIAL_ASYMMETRIC_IMAGES };
  }
  if (variantKey === "floating-layers") {
    return { ...hero, ...FLOATING_LAYERS_IMAGES };
  }
  if (variantKey === "cinematic-immersive") {
    return { ...hero, ...CINEMATIC_IMMERSIVE_IMAGES };
  }
  if (variantKey === "visual-mosaic") {
    return { ...hero, ...VISUAL_MOSAIC_IMAGES };
  }
  if (variantKey === "bento-hero") {
    return { ...hero, ...BENTO_HERO_IMAGES };
  }
  if (!PORTRAIT_HERO_VARIANTS.has(variantKey)) return hero;
  return { ...hero, image_url: hero.portrait_image_url };
}
