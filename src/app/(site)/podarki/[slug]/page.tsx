import type { Metadata } from "next";
import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { formatPrice, getProduct, products } from "@/components/sites/tabyldy/data/products";
import { ProductPage } from "@/components/sites/tabyldy/pages/product-page";
import { loadPrices } from "@/lib/prices/load-prices";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => products.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  await loadPrices();
  return pageMetadata(`/podarki/${slug}`, formatPrice(getProduct(slug)));
}

export default async function Page({ params }: PageProps) {
  await loadPrices();
  return <ProductPage slug={(await params).slug} />;
}
