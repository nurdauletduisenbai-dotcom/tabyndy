import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { FinderPage } from "@/components/sites/tabyldy/pages/finder-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/podbor");

export default async function Page() {
  await loadPrices();
  return <FinderPage />;
}
