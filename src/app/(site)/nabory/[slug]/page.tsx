import type { Metadata } from "next";
import { kits } from "@/components/sites/tabyldy/data/kits";
import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { KitPage } from "@/components/sites/tabyldy/pages/kit-page";
import { loadPrices } from "@/lib/prices/load-prices";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => kits.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return pageMetadata(`/nabory/${(await params).slug}`);
}

export default async function Page({ params }: PageProps) {
  await loadPrices();
  return <KitPage slug={(await params).slug} />;
}
