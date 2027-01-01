import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { LampsPage } from "@/components/sites/tabyldy/pages/lamps-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/lampy");

export default async function Page() {
  await loadPrices();
  return <LampsPage />;
}
