import type { FooterVariantProps } from "./types";

/**
 * Konteks navigasi footer: link hanya untuk section yang ada, dan suara
 * "saya" untuk portofolio pribadi (entity: individual).
 */
export function footerNavContext(p: Pick<FooterVariantProps, "presentSections" | "design_token" | "language">) {
  const isEN = p.language === "en";
  const individual = p.design_token?.layout?.entity === "individual";
  const has = (key: string) => !p.presentSections || p.presentSections.includes(key);
  const aboutLabel = individual ? (isEN ? "About Me" : "Tentang Saya") : (isEN ? "About Us" : "Tentang Kami");
  return { isEN, individual, has, aboutLabel };
}
