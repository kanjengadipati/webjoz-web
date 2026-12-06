import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { API_BASE_URL, BASE_DOMAIN } from "@/lib/site-config";
import { fetchPublicSiteInitial } from "@/lib/public-site-data";
import { applyStockToContent } from "@/lib/stock";
import { buildProductJsonLd, findProduct, productImages, safeJsonLd, unitPrice, productSlug } from "@/lib/product-page";

const fmtIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Public origin of the site: https://<sub>.<base> or https://<custom-domain>. */
function originFor(hostOrSubdomain: string): string {
  return hostOrSubdomain.includes(".") ? `https://${hostOrSubdomain}` : `https://${hostOrSubdomain}.${BASE_DOMAIN}`;
}

async function loadStock(siteId: number | string): Promise<Record<string, number>> {
  try {
    const res = await fetch(`${API_BASE_URL}/public/sites/${siteId}/stock`, { next: { revalidate: 60 } });
    if (!res.ok) return {};
    const body = await res.json();
    return body?.data && typeof body.data === "object" ? body.data : {};
  } catch {
    return {};
  }
}

async function loadProduct(hostOrSubdomain: string, slug: string) {
  const initial = await fetchPublicSiteInitial(hostOrSubdomain);
  // Parked, locked, or missing sites must not expose product pages.
  if (initial.kind !== "ok") return null;
  const data = initial.data;
  const siteId = data?.site?.id;
  const stock = siteId ? await loadStock(siteId) : {};
  const content = applyStockToContent(data.content, stock);
  const ref = findProduct(content, slug);
  if (!ref) return null;
  const siteName: string = content?.header?.brand_name || data?.site?.name || "";
  return { data, content, ref, siteName, origin: originFor(hostOrSubdomain), stock };
}

export async function productMetadata(hostOrSubdomain: string, slug: string): Promise<Metadata> {
  const p = await loadProduct(hostOrSubdomain, slug);
  if (!p) return { robots: { index: false, follow: false } };
  const { ref, siteName, origin, content } = p;
  const item = ref.item;
  const canonicalPath = `/p/${productSlug(item)}`;
  const title = `${item.name} | ${siteName}`;
  const description = (item.description || content?.seo?.description || `${item.name} di ${siteName}`).slice(0, 300);
  const images = productImages(item).map((url) => ({ url }));
  return {
    title,
    description,
    alternates: { canonical: `${origin}${canonicalPath}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `${origin}${canonicalPath}`,
      siteName: content?.seo?.og_site_name || siteName,
      locale: content?.seo?.og_locale || "id_ID",
      ...(images.length ? { images } : {}),
    },
    twitter: { card: images.length ? "summary_large_image" : "summary", title, description },
  };
}

export async function ProductPageView({ hostOrSubdomain, slug }: { hostOrSubdomain: string; slug: string }) {
  const p = await loadProduct(hostOrSubdomain, slug);
  if (!p) notFound();
  const { ref, siteName, origin, content } = p;
  const item = ref.item;
  const canonicalSlug = productSlug(item)!;
  const url = `${origin}/p/${canonicalSlug}`;
  const soldOut = item.is_available === false;
  const price = unitPrice(item);
  const basePrice = typeof item.price_amount === "number" ? item.price_amount : null;
  const images = productImages(item);
  const phone = String(content?.contact?.phone ?? "").replace(/\D/g, "");
  const waHref = phone
    ? `https://wa.me/${phone.startsWith("0") ? `62${phone.slice(1)}` : phone}?text=${encodeURIComponent(`Halo, saya tertarik dengan ${item.name}`)}`
    : null;
  const jsonLd = buildProductJsonLd({ ref, url, siteName, soldOut });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <nav className="mb-6 text-sm opacity-70">
        <Link href="/" className="underline underline-offset-2">{siteName}</Link>
        {ref.categoryName && <span> / {ref.categoryName}</span>}
      </nav>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          {images.length > 0 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={images[0]} alt={item.name} className="w-full rounded-2xl object-cover" />
          ) : (
            <div className="aspect-square w-full rounded-2xl bg-gray-100" />
          )}
        </div>
        <div className="space-y-3">
          {item.badge && <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold">{item.badge}</span>}
          <h1 className="text-2xl font-bold">{item.name}</h1>
          {price !== null && (
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold">{fmtIDR(price)}</span>
              {basePrice !== null && price < basePrice && <span className="text-sm line-through opacity-50">{fmtIDR(basePrice)}</span>}
            </div>
          )}
          <p className={`text-sm font-semibold ${soldOut ? "text-red-600" : "text-emerald-600"}`}>{soldOut ? "Stok habis" : "Tersedia"}</p>
          {item.description && <p className="whitespace-pre-wrap text-sm leading-relaxed opacity-80">{item.description}</p>}
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/" className="rounded-lg border px-4 py-2 text-sm font-semibold">Lihat toko</Link>
            {waHref && !soldOut && (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
                Pesan via WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
