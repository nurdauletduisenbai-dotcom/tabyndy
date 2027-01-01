import type { Metadata } from "next";
import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { products } from "@/components/sites/tabyldy/data/products";
import { ProductPage } from "@/components/sites/tabyldy/pages/product-page";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => products.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return pageMetadata(`/podarki/${(await params).slug}`);
}

export default async function Page({ params }: PageProps) {
  return <ProductPage slug={(await params).slug} />;
}
