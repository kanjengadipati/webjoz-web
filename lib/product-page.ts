// Product URLs for shop sites. Catalog items live as JSON inside the site
// content, so a product's public URL is derived from its name and stable id:
//   /p/kaos-polos-hitam-aB3dE9fGh1   (slug of the name + "-" + item id)
// The id (alphanumeric) after the last "-" is what we resolve on, so renaming
// an item never breaks existing links: any slug with the right id still works,
// and the canonical URL points at the current name.

import { activePromoAmount } from "@/lib/utils";

export interface ProductRef {
  id: string;
  slug: string;
  item: any;
  categoryName: string;
  sectionKey: "menu" | "catalog";
}

const MAX_SLUG_WORDS_LEN = 60;

export function slugifyName(name: string): string {
  const s = (name || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_WORDS_LEN)
    .replace(/-+$/g, "");
  return s || "produk";
}

export function productSlug(item: { id?: string; name?: string }): string | null {
  if (!item?.id || !/^[A-Za-z0-9]+$/.test(item.id)) return null;
  return `${slugifyName(item.name ?? "")}-${item.id}`;
}

export function idFromSlug(slug: string): string | null {
  const i = slug.lastIndexOf("-");
  const id = i >= 0 ? slug.slice(i + 1) : slug;
  return /^[A-Za-z0-9]+$/.test(id) ? id : null;
}

/** Every item that can have its own page (needs a stable alphanumeric id). */
export function collectProducts(content: any): ProductRef[] {
  const out: ProductRef[] = [];
  for (const sectionKey of ["catalog", "menu"] as const) {
    const cats = content?.[sectionKey]?.categories;
    if (!Array.isArray(cats)) continue;
    for (const cat of cats) {
      if (!Array.isArray(cat?.items)) continue;
      for (const item of cat.items) {
        const slug = productSlug(item);
        if (slug) out.push({ id: item.id, slug, item, categoryName: cat.name ?? "", sectionKey });
      }
    }
  }
  return out;
}

export function findProduct(content: any, slug: string): ProductRef | null {
  const id = idFromSlug(slug);
  if (!id) return null;
  return collectProducts(content).find((p) => p.id === id) ?? null;
}

export function unitPrice(item: any): number | null {
  const promo = activePromoAmount(item);
  const base = item?.price_amount;
  if (promo !== null) return promo;
  if (typeof base === "number" && base > 0) return base;
  return null;
}

export function productImages(item: any): string[] {
  const list: string[] = [];
  if (Array.isArray(item?.image_urls)) list.push(...item.image_urls.filter((u: unknown) => typeof u === "string" && u));
  if (typeof item?.image_url === "string" && item.image_url) list.unshift(item.image_url);
  return Array.from(new Set(list));
}

/** Safe to embed inside <script type="application/ld+json">. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function buildProductJsonLd(opts: {
  ref: ProductRef;
  url: string;
  siteName: string;
  soldOut: boolean;
}) {
  const { ref, url, siteName, soldOut } = opts;
  const item = ref.item;
  const price = unitPrice(item);
  const images = productImages(item);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    ...(item.description ? { description: item.description } : {}),
    ...(images.length ? { image: images } : {}),
    sku: ref.id,
    url,
    brand: { "@type": "Brand", name: siteName },
    // Google requires a price for Product rich results, so omit offers when unknown.
    ...(price !== null
      ? {
          offers: {
            "@type": "Offer",
            url,
            price: String(price),
            priceCurrency: "IDR",
            availability: soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            seller: { "@type": "Organization", name: siteName },
          },
        }
      : {}),
  };
}
