import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { AboutPage } from "@/components/sites/tabyldy/pages/about-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/o-nas");

export default async function Page() {
  await loadPrices();
  return <AboutPage />;
}
