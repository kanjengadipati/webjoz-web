// CV situs portofolio perorangan punya satu sumber: header.cv_url / header.cv_label.
// About dan Kontak membaca nilai yang sama. Data lama yang menyimpan CV di
// about/contact tetap terbaca sebagai fallback. Situs lain tidak diubah.

type Section = Record<string, any> | undefined | null;
type CvContent = { header?: Section; about?: Section; contact?: Section };
type CvToken = { layout?: { entity?: string; portfolio_goal?: string | null } } | null | undefined;

export const CV_SECTIONS = ["header", "about", "contact"] as const;

export function isPortfolioCvSite(token: CvToken): boolean {
  return token?.layout?.entity === "individual" && Boolean(token.layout.portfolio_goal);
}

export function resolveCv(content: CvContent): { url: string; label: string } {
  for (const key of CV_SECTIONS) {
    const url = String(content[key]?.cv_url ?? "").trim();
    if (!url) continue;
    const label = String(content.header?.cv_label || content[key]?.cv_label || "").trim();
    return { url, label };
  }
  return { url: "", label: "" };
}

/** Salinan konten untuk dirender; konten yang disimpan tidak disentuh. */
export function withSharedCv<T extends CvContent>(content: T, token: CvToken, language?: string): T {
  if (!isPortfolioCvSite(token)) return content;
  const { url, label } = resolveCv(content);
  if (!url) return content;
  const shared = { cv_url: url, cv_label: label || (language === "en" ? "Download CV" : "Unduh CV") };
  const next: CvContent = { ...content };
  for (const key of CV_SECTIONS) {
    if (content[key]) next[key] = { ...content[key], ...shared };
  }
  return next as T;
}

/** Inline edit label CV di About/Kontak disimpan ke header. */
export function cvEditTarget(section: string, key: string, content: CvContent, token: CvToken): string {
  const shared =
    isPortfolioCvSite(token) &&
    (key === "cv_label" || key === "cv_url") &&
    (section === "about" || section === "contact") &&
    resolveCv(content).url !== "";
  return shared ? "header" : section;
}
