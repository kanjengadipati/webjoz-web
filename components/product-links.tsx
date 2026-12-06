"use client";

import { usePathname } from "next/navigation";
import { collectProducts } from "@/lib/product-page";

/**
 * Plain, server-rendered anchors to every product page, so crawlers can reach
 * them from the storefront (the catalog cards open a modal and are not links).
 * Collapsed by default to stay out of the tenant's design.
 */
export function ProductLinks({ content, isEN }: { content: any; isEN: boolean }) {
  const pathname = usePathname() ?? "";
  const dev = pathname.match(/^\/s\/[^/]+/); // local path-based preview: /s/<subdomain>
  const prefix = dev ? dev[0] : "";
  const products = collectProducts(content);
  if (products.length === 0) return null;

  return (
    <nav aria-label={isEN ? "Products" : "Produk"} className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-xs opacity-70">
      <details>
        <summary className="cursor-pointer select-none font-semibold">
          {isEN ? `All products (${products.length})` : `Semua produk (${products.length})`}
        </summary>
        <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <li key={p.id}>
              <a href={`${prefix}/p/${p.slug}`} className="underline-offset-2 hover:underline">
                {p.item.name}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
