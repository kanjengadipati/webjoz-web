import type { Metadata } from "next";
import { ProductPageView, productMetadata } from "@/lib/product-route";

type Props = { params: Promise<{ subdomain: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain, slug } = await params;
  return productMetadata(decodeURIComponent(subdomain), slug);
}

export default async function ProductPage({ params }: Props) {
  const { subdomain, slug } = await params;
  return <ProductPageView hostOrSubdomain={decodeURIComponent(subdomain)} slug={slug} />;
}
