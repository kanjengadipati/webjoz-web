import type { Metadata } from "next";
import { ProductPageView, productMetadata } from "@/lib/product-route";

type Props = { params: Promise<{ host: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { host, slug } = await params;
  return productMetadata(decodeURIComponent(host), slug);
}

export default async function ProductPage({ params }: Props) {
  const { host, slug } = await params;
  return <ProductPageView hostOrSubdomain={decodeURIComponent(host)} slug={slug} />;
}
