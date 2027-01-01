import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { BlogPage } from "@/components/sites/tabyldy/pages/blog-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/blog");

export default async function Page() {
  await loadPrices();
  return <BlogPage />;
}
