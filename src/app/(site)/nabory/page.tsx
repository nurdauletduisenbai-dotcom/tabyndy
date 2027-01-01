import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { KitsPage } from "@/components/sites/tabyldy/pages/kits-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/nabory");

export default async function Page() {
  await loadPrices();
  return <KitsPage />;
}
