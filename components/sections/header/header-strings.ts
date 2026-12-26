export const HEADER_ACTION_STRINGS = {
  id: {
    contactLabel: "Hubungi Kami",
    contactAria: "Hubungi {brand}",
    hireContactLabel: "Hubungi Saya",
    hireContactAria: "Hubungi saya",
    clientLabel: "Diskusi Proyek",
    clientAria: "Diskusi proyek dengan {brand}",
    cvLabel: "Unduh CV",
    cvAria: "Unduh CV ({format})",
    addCvLabel: "Tambah CV",
    addCvAria: "Tambah CV",
    formatPdf: "PDF",
    formatDocx: "DOCX",
    formatDoc: "DOC",
    formatGeneric: "berkas",
    brandFallback: "brand ini",
    clientBrandFallback: "pemilik portofolio",
    ourBrand: "Brand Kami",
    addTagline: "+ Tambah tagline",
    announcementPlaceholder: "Promo spesial! Hubungi kami hari ini untuk penawaran terbaik.",
    announcementCta: "Lihat Detail",
    closeAnnouncement: "Tutup pengumuman",
  },
  en: {
    contactLabel: "Get in Touch",
    contactAria: "Contact {brand}",
    hireContactLabel: "Contact Me",
    hireContactAria: "Contact me",
    clientLabel: "Discuss a Project",
    clientAria: "Discuss a project with {brand}",
    cvLabel: "Download CV",
    cvAria: "Download CV ({format})",
    addCvLabel: "Add CV",
    addCvAria: "Add CV",
    formatPdf: "PDF",
    formatDocx: "DOCX",
    formatDoc: "DOC",
    formatGeneric: "file",
    brandFallback: "this brand",
    clientBrandFallback: "this professional",
    ourBrand: "Our Brand",
    addTagline: "+ Add tagline",
    announcementPlaceholder: "Special offer! Reach out today for the best deal.",
    announcementCta: "View Details",
    closeAnnouncement: "Dismiss announcement",
  },
} as const;

export type HeaderActionLanguage = keyof typeof HEADER_ACTION_STRINGS;

export function headerActionStrings(language?: HeaderActionLanguage) {
  return HEADER_ACTION_STRINGS[language === "en" ? "en" : "id"];
}
