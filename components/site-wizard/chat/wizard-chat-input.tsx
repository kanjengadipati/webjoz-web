"use client";

import React from "react";
import { Loader2, Square, Mic, ArrowRight, FileText } from "lucide-react";
import { AudioWaveform } from "../audio-waveform";
import { MicOnboardingHint } from "../mic-onboarding-hint";
import { getDynamicDescriptionPlaceholder } from "../helpers";
import { WIZARD_PRESETS, type WizardPresetId } from "../presets";
import type { PortfolioGoal, SitePurpose } from "../types";
import { WIZARD_MAX_DESCRIPTION, WIZARD_MAX_NAME, WIZARD_MAX_SHORT_TEXT } from "../types";

interface WizardChatInputProps {
  chat: {
    isRecording: boolean;
    isMicConnecting: boolean;
    isSpeaking: boolean;
    audioLevel: number;
    recordingDuration: number;
    sttLang: string;
    interimTranscript: string;
    toggleSttLang: () => void;
    stopRecording: () => void;
    cancelRecording: () => void;
    startRecording: () => void;
    inputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
    inputValue: string;
    setInputValue: (val: string) => void;
    chatEndRef: React.RefObject<HTMLDivElement | null>;
    isAiTyping: boolean;
    isAnalyzingDescription: boolean;
    isProcessingAudio: boolean;
    awaitingNameConfirm: boolean;
    chatStage: string;
    sitePurpose?: SitePurpose | null;
    portfolioGoal?: PortfolioGoal;
    archetypeHint?: string;
    onlineOnly?: boolean | null;
    /** Entry-point preset from /create?for=… (drives name placeholder examples). */
    entryPreset?: WizardPresetId | null;
    messages: { widget?: string }[];
  };
  isKeyboardOpen: boolean;
  transcriptScrollRef: React.RefObject<HTMLDivElement | null>;
  handleSendText: (e: React.FormEvent) => void;
  locale?: string;
  t: (key: string, fallback?: string) => string;
}

export function WizardChatInput({
  chat,
  isKeyboardOpen,
  transcriptScrollRef,
  handleSendText,
  locale,
  t,
}: WizardChatInputProps) {
  // Di mobile, autoFocus akan membuka keyboard saat halaman pertama dimuat —
  // sebelum user berniat mengetik. Nonaktifkan autoFocus hanya pada touch device.
  const [isTouchDevice] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches
  );
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);

  const rawVariants = t("dashboard.wizard.inputPlaceholderNameVariants") as unknown;
  // Entry-point presets (/create?for=…) show examples that match the purpose.
  const presetNameVariants = chat.entryPreset
    ? WIZARD_PRESETS[chat.entryPreset].namePlaceholders[locale === "en" ? "en" : "id"]
    : null;
  // When no preset, adapt name examples to the chosen/inferred industry (archetype)
  // so popular industries get relevant placeholders (same idea as description placeholders).
  const archetypeNameVariants: string[] | null = React.useMemo(() => {
    const isEN = locale === "en";
    const hint = chat.archetypeHint;
    if (hint === "food_venue") {
      return isEN
        ? ["e.g. Amber Cafe & Roastery (Coffee Shop)", "e.g. Sari's Kitchen (Restaurant)", "e.g. Melati Bakery (Bakery)", "e.g. Rasa Nusantara Catering (Catering)"]
        : ["Cth: Kopi Kenanga (Kedai Kopi)", "Cth: Warung Makan Bu Sari (Rumah Makan)", "Cth: Roti Melati (Toko Roti)", "Cth: Rasa Nusantara (Katering)"];
    }
    if (hint === "retail_catalog") {
      if (chat.onlineOnly) {
        return isEN
          ? ["e.g. Nara Skincare (Beauty Store)", "e.g. Loom & Co (Fashion)", "e.g. Rina's Snack House (Snacks)", "e.g. Gadget Corner (Electronics)"]
          : ["Cth: Nara Skincare (Skincare & Kosmetik)", "Cth: Loom & Co (Fashion)", "Cth: Rumah Snack Bu Rina (Camilan)", "Cth: Gadget Corner (Elektronik)"];
      }
      return isEN
        ? ["e.g. Sumber Jaya Hardware (Hardware Store)", "e.g. Gadget Corner (Electronics Shop)", "e.g. Melati Bakery (Bakery)", "e.g. Sehat Sentosa Pharmacy (Pharmacy)"]
        : ["Cth: Toko Bangunan Sumber Jaya (Toko Bangunan)", "Cth: Gadget Corner Jogja (Toko Gadget)", "Cth: Toko Roti Melati (Toko Roti)", "Cth: Apotek Sehat Sentosa (Apotek)"];
    }
    if (hint === "booking_service") {
      return isEN
        ? ["e.g. Glow & Co Studio (Salon & Barbershop)", "e.g. SwiftWash Laundry (Laundry)", "e.g. Prime Auto Garage (Auto Repair)", "e.g. FitZone Studio (Gym / Fitness)"]
        : ["Cth: Glow & Co Salon (Salon & Barbershop)", "Cth: Cuci Kilat Berkah (Laundry)", "Cth: Bengkel Jaya Motor (Bengkel)", "Cth: FitZone Studio (Gym / Fitness)"];
    }
    if (hint === "lodging") {
      return isEN
        ? ["e.g. Hillside Homestay (Homestay)", "e.g. Puncak Asri Villa (Villa)", "e.g. The Nara Guesthouse (Guesthouse)", "e.g. Seaview Inn (Inn)"]
        : ["Cth: Homestay Puncak Asri (Homestay)", "Cth: Villa Puncak Asri (Villa)", "Cth: The Nara Guesthouse (Guesthouse)", "Cth: Penginapan Seaview (Penginapan)"];
    }
    if (hint === "professional_firm") {
      return isEN
        ? ["e.g. Lumina Studio (Design Studio)", "e.g. Apex Consulting (Consulting Firm)", "e.g. Frame & Co (Photography Studio)", "e.g. Cakra Digital (Agency)"]
        : ["Cth: Studio Lensa Kreatif (Studio Foto/Video)", "Cth: Cakra Digital (Agensi Digital)", "Cth: Arunika Konsultan (Konsultan)", "Cth: Studio Desain Nara (Studio Desain)"];
    }
    if (hint === "corporate_org") {
      return isEN
        ? ["e.g. Apex Construction Co (Contractor)", "e.g. Nusantara Logistics (Logistics)", "e.g. Cakra Digital (Software House)", "e.g. Sinar Agro Group (Agribusiness)"]
        : ["Cth: CV Jaya Bangun Persada (Kontraktor)", "Cth: PT Nusantara Logistik (Logistik)", "Cth: Teknologi Cakra Digital (Software House)", "Cth: PT Sinar Agro Mandiri (Agribisnis)"];
    }
    if (hint === "institution_org") {
      return isEN
        ? ["e.g. Bright Future Foundation (Education Foundation)", "e.g. Riverside Vocational School (School)", "e.g. Youth Forum Yogyakarta (Community)", "e.g. Skills Academy (Training Center)"]
        : ["Cth: Yayasan Cahaya Ilmu (Yayasan Pendidikan)", "Cth: SMK Negeri 2 Yogyakarta (Sekolah)", "Cth: Karang Taruna Sinar Muda (Komunitas)", "Cth: Pelatihan Kerja Mandiri (Lembaga Kursus)"];
    }
    if (hint === "destination") {
      return isEN
        ? ["e.g. Blue Lagoon Beach (Tourist Spot)", "e.g. Heritage City Tour (Tour & Travel)", "e.g. Puncak Sunrise Camp (Nature Destination)", "e.g. Old Town Museum (Attraction)"]
        : ["Cth: Pantai Teluk Biru (Wisata Alam)", "Cth: Heritage City Tour (Tur & Travel)", "Cth: Camping Sunrise Puncak (Wisata Alam)", "Cth: Museum Kota Lama (Destinasi Wisata)"];
    }
    if (hint === "software_product") {
      return isEN
        ? ["e.g. Flowboard (Productivity App)", "e.g. Paylink (Fintech Product)", "e.g. KlinikOS (SaaS Platform)", "e.g. Shipfast (Developer Tool)"]
        : ["Cth: Flowboard (Aplikasi Produktivitas)", "Cth: Paylink (Produk Fintech)", "Cth: KlinikOS (Platform SaaS)", "Cth: Shipfast (Developer Tool)"];
    }
    // Purpose-based fallback for personal (portfolio) when no archetype hint yet.
    if (chat.sitePurpose === "personal") {
      return isEN
        ? ["e.g. Alex Morgan (UI/UX Designer)", "e.g. Maya Chen (Photographer)", "e.g. Daniel Reyes (Software Engineer)", "e.g. Sofia Lindqvist (Illustrator)"]
        : ["Cth: Dimas Pratama (Desainer UI/UX)", "Cth: Rina Anggraini (Fotografer)", "Cth: Bagas Wicaksono (Software Engineer)", "Cth: Alya Putri (Ilustrator)"];
    }
    if (chat.sitePurpose === "company_profile") {
      return isEN
        ? ["e.g. Apex Construction Co (Contractor)", "e.g. Nusantara Logistics (Logistics)", "e.g. Cakra Digital (Software House)", "e.g. Sinar Agro Group (Agribusiness)"]
        : ["Cth: CV Jaya Bangun Persada (Kontraktor)", "Cth: PT Nusantara Logistik (Logistik)", "Cth: Teknologi Cakra Digital (Software House)", "Cth: PT Sinar Agro Mandiri (Agribisnis)"];
    }
    if (chat.sitePurpose === "institution") {
      return isEN
        ? ["e.g. Bright Future Foundation (Education Foundation)", "e.g. Riverside Vocational School (School)", "e.g. Youth Forum Yogyakarta (Community)", "e.g. Skills Academy (Training Center)"]
        : ["Cth: Yayasan Cahaya Ilmu (Yayasan Pendidikan)", "Cth: SMK Negeri 2 Yogyakarta (Sekolah)", "Cth: Karang Taruna Sinar Muda (Komunitas)", "Cth: Pelatihan Kerja Mandiri (Lembaga Kursus)"];
    }
    return null;
  }, [locale, chat.archetypeHint, chat.onlineOnly, chat.sitePurpose]);

  const namePlaceholderVariants: string[] =
    presetNameVariants && presetNameVariants.length > 0
      ? [...presetNameVariants]
      : archetypeNameVariants && archetypeNameVariants.length > 0
      ? archetypeNameVariants
      : Array.isArray(rawVariants) && rawVariants.length > 0
      ? (rawVariants as string[])
      : locale === "en"
      ? [
          "e.g. Amber Cafe & Roastery (Coffee Shop)",
          "e.g. Sari's Kitchen (Restaurant)",
          "e.g. Glow & Co Studio (Salon & Barbershop)",
          "e.g. SwiftWash Laundry (Laundry)",
          "e.g. BrightCare Clinic (Clinic/Pharmacy)",
          "e.g. Prime Auto Garage (Auto Repair)",
          "e.g. Hillside Homestay (Lodging)",
          "e.g. Apex Construction Co (Contractor)",
          "e.g. Alex Morgan (Portfolio)",
        ]
      : [
          "Cth: Kopi Kenanga (Kedai Kopi)",
          "Cth: Warung Makan Bu Sari (Kuliner)",
          "Cth: Glow & Co Salon (Salon & Barbershop)",
          "Cth: Cuci Kilat Berkah (Laundry)",
          "Cth: Apotek Sehat Sentosa (Apotek/Klinik)",
          "Cth: Bengkel Jaya Motor (Bengkel)",
          "Cth: Homestay Puncak Asri (Penginapan)",
          "Cth: CV Jaya Bangun Persada (Kontraktor)",
          "Cth: Dimas Pratama (Portofolio)",
        ];

  const descriptionPlaceholderVariants: string[] = React.useMemo(() => {
    const isEN = locale === "en";
    if (chat.sitePurpose === "personal") {
      if (chat.portfolioGoal === "hire") {
        return isEN
          ? [
              "e.g. Frontend engineer, 4 yrs React & TypeScript, ex-fintech",
              "e.g. Fresh graduate in Informatics, UI/UX & product design focus",
            ]
          : [
              "Cth: Software engineer 4 tahun di React & Go, fokus backend",
              "Cth: Fresh graduate Manajemen, berpengalaman di digital marketing",
            ];
      }
      if (chat.portfolioGoal === "brand") {
        return isEN
          ? ["e.g. Tech writer and speaker on digital literacy", "e.g. Community advocate focused on education and small businesses"]
          : ["Cth: Penulis & pembicara tentang literasi digital", "Cth: Pegiat komunitas yang fokus pada pendidikan dan UMKM"];
      }
      if (chat.portfolioGoal === "clients") {
        return isEN
          ? [
              "e.g. Freelance UI/UX designer & brand illustrator for startups",
              "e.g. Wedding & commercial photographer based in Bali",
            ]
          : [
              "Cth: Desainer UI/UX lepas untuk aplikasi & landing page UMKM",
              "Cth: Fotografer & videografer komersial berbasis di Jakarta",
            ];
      }
      return isEN
        ? [
            "e.g. Product designer, open to full-time and freelance work",
            "e.g. Web developer looking for a role, also taking side projects",
          ]
        : [
            "Cth: Desainer produk, terbuka untuk kerja tetap dan freelance",
            "Cth: Web developer yang mencari kerja sekaligus menerima proyek",
          ];
    }
    if (chat.sitePurpose === "company_profile") {
      return isEN
        ? [
            "e.g. B2B logistics & supply chain company across Java",
            "e.g. Software house & IT consulting serving enterprise clients",
          ]
        : [
            "Cth: Perusahaan konstruksi sipil & kontraktor gedung komersial",
            "Cth: Konsultan IT & software house untuk klien korporasi",
          ];
    }
    if (chat.sitePurpose === "institution") {
      return isEN
        ? [
            "e.g. Vocational training center with coding & design programs",
            "e.g. Community foundation focused on literacy & youth education",
          ]
        : [
            "Cth: Lembaga kursus & pelatihan kerja bidang digital marketing",
            "Cth: Yayasan pendidikan & sosial dengan program beasiswa daerah",
          ];
    }
    if (chat.sitePurpose === "business") {
      if (chat.archetypeHint === "food_venue") {
        return isEN
          ? [
              "e.g. Specialty coffee shop in Jakarta, dine-in & takeaway",
              "e.g. Authentic Nusantara restaurant & catering service",
            ]
          : [
              "Cth: Kedai kopi spesialti di Jogja, dine-in & pesan antar",
              "Cth: Warung makan masakan Nusantara & terima pesanan katering",
            ];
      }
      if (chat.archetypeHint === "retail_catalog") {
        if (chat.onlineOnly) {
          return isEN
            ? [
                "e.g. Skincare & cosmetics store, nationwide shipping & COD",
                "e.g. Handmade fashion & bags, order via WhatsApp & marketplace",
              ]
            : [
                "Cth: Toko skincare & kosmetik BPOM, kirim seluruh Indonesia, bisa COD",
                "Cth: Toko sepatu & tas handmade, order online seluruh Indonesia",
              ];
        }
        return isEN
          ? [
              "e.g. Building materials & hardware store in Jakarta, open daily",
              "e.g. Official smartphone & gadget store with physical showroom",
            ]
          : [
              "Cth: Toko bahan bangunan lengkap di Semarang, buka 08.00–17.00",
              "Cth: Toko gadget & aksesoris bergaransi resmi di Jogja",
            ];
      }
      if (chat.archetypeHint === "booking_service") {
        return isEN
          ? [
              "e.g. Home AC repair & maintenance service in Jakarta",
              "e.g. Bridal makeup artist (MUA) & wedding package",
            ]
          : [
              "Cth: Jasa servis & cuci AC panggilan area Jabodetabek",
              "Cth: Jasa rias pengantin (MUA) & paket pernikahan lengkap",
            ];
      }
      if (chat.archetypeHint === "lodging") {
        return isEN
          ? [
              "e.g. Private pool villa near Ubud, daily & weekly stay",
              "e.g. Cozy guesthouse & homestay near city center",
            ]
          : [
              "Cth: Villa keluarga dengan kolam renang pribadi di Ubud",
              "Cth: Homestay nyaman dekat pusat kota, sewa harian & mingguan",
            ];
      }
      return isEN
        ? [
            "e.g. Specialty coffee shop in Jakarta, dine-in & wholesale beans",
            "e.g. Home renovation & custom interior contractor",
          ]
        : [
            "Cth: Kedai kopi spesialti di Jogja, dine-in & jual biji sangrai",
            "Cth: Jasa renovasi rumah & interior custom area Jabodetabek",
          ];
    }
    return isEN
      ? [
          "e.g. Full-stack web developer with 5 yrs experience in React & Go",
          "e.g. Specialty coffee shop in Jakarta, dine-in & wholesale beans",
          "e.g. Freelance UI/UX designer & brand illustrator based in Bali",
          "e.g. Residential renovation & interior design contractor",
        ]
      : [
          "Contoh: Web developer 5 tahun berpengalaman di React & Go",
          "Contoh: Jual kopi spesial di Jogja, melayani pesanan partai besar",
          "Contoh: Desainer UI/UX & ilustrator lepas berbasis di Jakarta",
          "Contoh: Jasa renovasi rumah & desain interior area Jabodetabek",
        ];
  }, [locale, chat.sitePurpose, chat.portfolioGoal, chat.archetypeHint, chat.onlineOnly]);

  const [isTemplateUntouched, setIsTemplateUntouched] = React.useState(false);

  React.useEffect(() => {
    if (chat.chatStage !== "description" || !chat.inputValue) {
      setIsTemplateUntouched(false);
    }
  }, [chat.chatStage, chat.inputValue]);

  const descriptionTemplates = React.useMemo(() => {
    const isEN = locale === "en";
    if (chat.sitePurpose === "personal") {
      if (chat.portfolioGoal === "hire") {
        return isEN
          ? [
              {
                label: "Experienced profile",
                text: "I work as a UI/UX Designer with 4 years of experience in mobile apps & branding. Previously worked on fintech & e-commerce products.",
              },
              {
                label: "Fresh graduate",
                text: "I graduated in Informatics and focus on web development. I have built a campus event app and completed an internship in frontend engineering.",
              },
            ]
          : [
              {
                label: "Sudah berpengalaman",
                text: "Saya bekerja sebagai Desainer Grafis dengan pengalaman 3 tahun di bidang desain logo & media sosial. Pernah mengerjakan kampanye brand lokal.",
              },
              {
                label: "Baru lulus / pemula",
                text: "Saya lulusan Manajemen dengan minat di digital marketing. Pernah membuat proyek promosi UMKM saat magang.",
              },
            ];
      }
      if (chat.portfolioGoal === "brand") {
        return isEN
          ? [{ label: "Personal brand", text: "I am a writer and speaker focused on career growth. I want to share my ideas and connect with young professionals." }]
          : [{ label: "Template personal brand", text: "Saya penulis dan pembicara yang fokus pada pengembangan karier. Saya ingin berbagi gagasan dan terhubung dengan profesional muda." }];
      }
      if (chat.portfolioGoal === "clients") {
        return isEN
          ? [
              {
                label: "Freelance service",
                text: "I am a freelance Web Developer with 3 years of experience helping small businesses build fast company websites.",
              },
            ]
          : [
              {
                label: "Template jasa freelance",
                text: "Saya seorang Fotografer lepas dengan pengalaman 4 tahun, membantu UMKM & brand lokal mengerjakan foto produk dan katalog.",
              },
            ];
      }
      return isEN
        ? [
            {
              label: "Work & freelance",
              text: "I am a UI/UX Designer with 3 years of experience, open to full-time roles and freelance projects.",
            },
          ]
        : [
            {
              label: "Kerja & freelance",
              text: "Saya Desainer UI/UX dengan pengalaman 3 tahun, terbuka untuk kerja tetap dan proyek freelance.",
            },
          ];
    }
    if (chat.sitePurpose === "company_profile") {
      return isEN
        ? [
            {
              label: "Company profile",
              text: "We are a company in IT consulting providing custom software & cloud setup for retail & logistics companies.",
            },
          ]
        : [
            {
              label: "Template profil perusahaan",
              text: "Kami perusahaan di bidang konstruksi sipil yang melayani bangun gedung & renovasi kantor untuk klien korporasi di Jawa.",
            },
          ];
    }
    if (chat.sitePurpose === "institution") {
      return isEN
        ? [
            {
              label: "Institution profile",
              text: "We are an organization in vocational education running coding & design bootcamps for young professionals.",
            },
          ]
        : [
            {
              label: "Template profil instansi",
              text: "Kami lembaga di bidang pelatihan kerja yang menyelenggarakan kursus desain & pemasaran digital untuk pelajar dan pencari kerja.",
            },
          ];
    }
    if (chat.sitePurpose === "business") {
      if (chat.archetypeHint === "retail_catalog") {
        if (chat.onlineOnly) {
          return isEN
            ? [
                {
                  label: "Online store description",
                  text: "We sell BPOM-certified skincare & beauty products with nationwide shipping, COD available, and official warranty.",
                },
              ]
            : [
                {
                  label: "Template deskripsi toko online",
                  text: "Kami menjual produk skincare & kosmetik BPOM original, melayani pengiriman ke seluruh Indonesia, bisa COD, dan garansi produk asli.",
                },
              ];
        }
        return isEN
          ? [
              {
                label: "Retail store description",
                text: "We are a complete building materials & hardware store in Semarang, open daily 08:00–17:00 with ready stock and delivery.",
              },
            ]
          : [
              {
                label: "Template deskripsi toko retail",
                text: "Kami toko bahan bangunan & perlengkapan rumah di Semarang, buka setiap hari 08.00–17.00 dengan stok lengkap dan siap antar.",
              },
            ];
      }
      if (chat.archetypeHint === "booking_service") {
        return isEN
          ? [
              {
                label: "Service description",
                text: "We provide home AC repair & maintenance in Jakarta with experienced technicians, transparent pricing, and service warranty.",
              },
            ]
          : [
              {
                label: "Template deskripsi jasa",
                text: "Kami melayani jasa servis & cuci AC panggilan area Jabodetabek dengan teknisi berpengalaman, harga transparan, dan bergaransi.",
              },
            ];
      }
      if (chat.archetypeHint === "lodging") {
        return isEN
          ? [
              {
                label: "Lodging description",
                text: "Cozy family villa with private pool in Ubud, available for daily and weekly stays near popular attractions.",
              },
            ]
          : [
              {
                label: "Template deskripsi penginapan",
                text: "Villa keluarga nyaman dengan kolam renang pribadi di Jogja, tersedia sewa harian & mingguan dekat pusat wisata.",
              },
            ];
      }
      return isEN
        ? [
            {
              label: "Business description",
              text: "We offer specialty coffee & pastries in South Jakarta, known for freshly roasted local beans for dine-in & events.",
            },
          ]
        : [
            {
              label: "Template deskripsi usaha",
              text: "Kami menyediakan kopi susu & roti panggang di Jogja dengan keunggulan bahan segar tanpa pengawet untuk anak muda & pekerja.",
            },
          ];
    }
    return isEN
      ? [
          {
            label: "Use template",
            text: "Focused on creative design, offering logo & website services for local businesses.",
          },
        ]
      : [
          {
            label: "Gunakan contoh kalimat",
            text: "Saya fokus di bidang desain kreatif, menawarkan jasa pembuatan logo & website untuk UMKM.",
          },
        ];
  }, [locale, chat.sitePurpose, chat.portfolioGoal, chat.archetypeHint, chat.onlineOnly]);

  const handleApplyTemplate = (templateText: string) => {
    chat.setInputValue(templateText);
    setIsTemplateUntouched(true);
    requestAnimationFrame(() => {
      chat.inputRef.current?.focus();
    });
  };

  React.useEffect(() => {
    if (chat.chatStage !== "description") return;
    const el = chat.inputRef.current;
    if (!el || el.tagName !== "TEXTAREA") return;
    if (!chat.inputValue) {
      el.style.height = "auto";
      return;
    }
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [chat.inputValue, chat.chatStage, chat.inputRef]);

  React.useEffect(() => {
    if (chat.chatStage !== "name" && chat.chatStage !== "description") return;
    const len =
      chat.chatStage === "description"
        ? descriptionPlaceholderVariants.length
        : namePlaceholderVariants.length;
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % len);
    }, 3200);
    return () => clearInterval(interval);
  }, [chat.chatStage, namePlaceholderVariants.length, descriptionPlaceholderVariants.length]);

  const currentNamePlaceholder =
    namePlaceholderVariants[placeholderIndex % namePlaceholderVariants.length] ||
    namePlaceholderVariants[0];

  const currentDescriptionPlaceholder =
    descriptionPlaceholderVariants[placeholderIndex % descriptionPlaceholderVariants.length] ||
    getDynamicDescriptionPlaceholder(locale);

  const isSelectionStage =
    chat.chatStage === "purpose" ||
    chat.chatStage === "personal-subgoal" ||
    chat.chatStage === "business-kind" ||
    chat.chatStage === "type" ||
    chat.chatStage === "language" ||
    chat.chatStage === "mood" ||
    chat.chatStage === "portfolio-goal" ||
    chat.chatStage === "done";

  const isBrandLogoStage = chat.chatStage === "brand-logo";
  const hasActiveConfirmCard = chat.messages.some(
    (m) => m.widget === "inference-confirm-card"
  );
  const isMultilineDesc = chat.chatStage === "description" && Boolean(chat.inputValue);
  const isInputDisabled =
    chat.isAiTyping ||
    chat.isAnalyzingDescription ||
    chat.isProcessingAudio ||
    chat.awaitingNameConfirm ||
    hasActiveConfirmCard ||
    isBrandLogoStage ||
    isSelectionStage;

  return (
    <div
      className={`shrink-0 px-4 pt-2 md:pt-2.5 md:pb-0.5 relative transition-all duration-150 ${
        isKeyboardOpen ? "pb-0.5" : "pb-0.5"
      }`}
    >
      {chat.isRecording || chat.isMicConnecting ? (
        <div className="flex flex-col gap-2.5 p-3 rounded-2xl bg-white/[0.04] border border-white/10 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between gap-3">
            {/* Status & Timer */}
            <div className="flex items-center gap-2 shrink-0">
              {chat.isMicConnecting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-slate-300 animate-spin shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    {t("dashboard.wizard.sttConnecting", "Menyiapkan mic...")}
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                  </span>
                  <span className="text-xs font-semibold text-slate-200 hidden sm:inline">
                    {t("dashboard.wizard.sttListening", "Mendengarkan...")}
                  </span>
                  <span className="text-xs font-mono font-bold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                    {Math.floor(chat.recordingDuration / 60)
                      .toString()
                      .padStart(2, "0")}
                    :{(chat.recordingDuration % 60).toString().padStart(2, "0")}
                  </span>
                </>
              )}
            </div>

            {/* Waveform Visualizer */}
            <div className="flex-1 flex justify-center min-w-0">
              <AudioWaveform
                isRecording={chat.isRecording}
                isConnecting={chat.isMicConnecting}
                isSpeaking={chat.isSpeaking}
                audioLevel={chat.audioLevel}
              />
            </div>

            {/* Language Toggle & Round Stop Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={chat.toggleSttLang}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 transition-all active:scale-95 cursor-pointer shadow-xs"
                title={
                  chat.sttLang === "id-ID"
                    ? "Bahasa: Indonesia (Klik untuk ganti ke English)"
                    : "Language: English (Click to switch to Bahasa Indonesia)"
                }
              >
                {chat.sttLang === "id-ID" ? "🇮🇩 ID" : "🇬🇧 EN"}
              </button>

              <button
                type="button"
                onClick={chat.stopRecording}
                className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-900 shadow-md hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
                title={t("dashboard.wizard.sttBtnDone", "Selesai")}
              >
                <Square className="w-3.5 h-3.5 fill-slate-900" />
              </button>
            </div>
          </div>

          {/* Bottom Action Row: Live Transcript + Selesai & Batal */}
          <div className="flex items-center justify-between pt-1 border-t border-white/10 gap-2">
            <div
              ref={transcriptScrollRef}
              className="text-[11px] text-slate-300 flex-1 font-medium overflow-x-auto whitespace-nowrap scroll-smooth flex items-center min-w-0 pr-1"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {chat.interimTranscript ? (
                <span className="text-slate-200 italic flex items-center gap-1">
                  &ldquo;{chat.interimTranscript}&rdquo;
                  {chat.isRecording && (
                    <span className="inline-block w-1.5 h-3 bg-slate-300 rounded-xs animate-pulse shrink-0 align-middle" />
                  )}
                </span>
              ) : (
                <span className="text-slate-400 shrink-0">
                  {t("dashboard.wizard.sttPromptGuide", "Ceritakan bisnis Anda...")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={chat.cancelRecording}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-200 px-2 py-1 transition-colors cursor-pointer"
              >
                {t("dashboard.wizard.sttBtnCancel", "Batal")}
              </button>
              <button
                type="button"
                onClick={chat.stopRecording}
                className="text-[11px] font-bold text-slate-900 bg-white hover:bg-slate-100 px-3 py-1 rounded-lg shadow transition-all active:scale-95 cursor-pointer"
              >
                {t("dashboard.wizard.sttBtnDone", "Selesai")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {chat.chatStage === "description" && !chat.inputValue.trim() && !isInputDisabled && (
            <div className="flex flex-wrap items-center gap-1.5 px-1 animate-in fade-in slide-in-from-bottom-1 duration-200">
              {descriptionTemplates.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl.text)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 transition-all active:scale-95 cursor-pointer"
                >
                  <FileText className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{tpl.label}</span>
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={
              isBrandLogoStage || isTemplateUntouched
                ? (e) => e.preventDefault()
                : handleSendText
            }
            className={`flex ${isMultilineDesc ? "items-end rounded-2xl py-2" : "items-center rounded-full py-1.5"} pl-4 pr-1.5 gap-2 transition-all ${
              isBrandLogoStage ? "opacity-40 cursor-not-allowed" : ""
            }`}
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            {chat.chatStage === "description" ? (
              <textarea
                ref={chat.inputRef as React.RefObject<HTMLTextAreaElement | null>}
                rows={1}
                onPointerDown={() => {
                  if (isTemplateUntouched) setIsTemplateUntouched(false);
                }}
                onFocus={() => {
                  setTimeout(() => {
                    window.scrollTo(0, 0);
                    chat.chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
                  }, 120);
                }}
                value={chat.inputValue}
                maxLength={WIZARD_MAX_DESCRIPTION}
                onChange={(e) => {
                  if (isTemplateUntouched) setIsTemplateUntouched(false);
                  chat.setInputValue(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (isTemplateUntouched) return;
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  chat.isRecording
                    ? t("dashboard.wizard.sttListening", "Mendengarkan...")
                    : currentDescriptionPlaceholder
                }
                autoFocus={!isTouchDevice}
                disabled={isInputDisabled}
                className={`flex-1 bg-transparent border-none text-base md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none disabled:opacity-50 min-w-0 resize-none max-h-24 ${
                  isMultilineDesc
                    ? "py-1 leading-relaxed overflow-y-auto"
                    : "py-1.5 whitespace-nowrap overflow-hidden text-ellipsis"
                }`}
              />
            ) : (
              <input
                ref={chat.inputRef as React.RefObject<HTMLInputElement | null>}
                type="text"
                maxLength={chat.chatStage === "name" ? WIZARD_MAX_NAME : WIZARD_MAX_SHORT_TEXT}
                readOnly={isBrandLogoStage}
                onFocus={
                  isBrandLogoStage
                    ? (e) => e.target.blur()
                    : () => {
                        setTimeout(() => {
                          window.scrollTo(0, 0);
                          chat.chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
                        }, 120);
                      }
                }
                value={isBrandLogoStage || isSelectionStage || hasActiveConfirmCard ? "" : chat.inputValue}
                onChange={
                  isBrandLogoStage || isSelectionStage || hasActiveConfirmCard
                    ? undefined
                    : (e) => chat.setInputValue(e.target.value)
                }
                placeholder={
                  chat.isRecording
                    ? t("dashboard.wizard.sttListening", "Mendengarkan...")
                    : chat.awaitingNameConfirm
                    ? t("dashboard.wizard.nameConfirmPlaceholder", "Ketik 'ya' untuk lanjut, atau nama yang benar...")
                    : isBrandLogoStage
                    ? t(
                        "dashboard.wizard.inputDisabledBrandLogo",
                        "Klik 'Buat website saya' di atas untuk melanjutkan..."
                      )
                    : chat.chatStage === "done"
                    ? t(
                        "dashboard.wizard.inputDisabledDone",
                        locale === "en" ? "Your website is ready!" : "Website Anda sudah siap!"
                      )
                    : isSelectionStage || hasActiveConfirmCard
                    ? t(
                        "dashboard.wizard.inputDisabledSelectOption",
                        locale === "en"
                          ? "Choose an option above to continue..."
                          : "Pilih opsi di atas untuk melanjutkan..."
                      )
                    : currentNamePlaceholder
                }
                autoFocus={!isInputDisabled && !isTouchDevice}
                disabled={isInputDisabled}
                className={`flex-1 bg-transparent border-none py-1.5 text-base md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none disabled:opacity-50 min-w-0 ${
                  isInputDisabled ? "cursor-not-allowed select-none" : ""
                }`}
                style={{ textOverflow: "ellipsis" }}
              />
            )}
          {chat.chatStage === "description" && (
            <div className="relative shrink-0 flex items-center">
              <MicOnboardingHint
                visible={!chat.isRecording && !chat.isProcessingAudio && !chat.isAnalyzingDescription}
              />
              <button
                type="button"
                onClick={chat.startRecording}
                disabled={isInputDisabled}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.12] transition-all disabled:opacity-30 shrink-0 active:scale-95 animate-mic-pulse cursor-pointer"
                title={t("dashboard.wizard.sttStartRecording", "Bicara dengan mic")}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={
              isInputDisabled ||
              isTemplateUntouched ||
              (chat.chatStage === "name" && !chat.inputValue.trim())
            }
            className={`w-8 h-8 flex items-center justify-center rounded-full bg-[#e5e5e5] text-slate-900 hover:bg-white transition-all disabled:opacity-30 shrink-0 shadow-xs ${
              isBrandLogoStage ? "cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            {chat.isAnalyzingDescription ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" />
            )}
          </button>
          </form>
        </div>
      )}
    </div>
  );
}

