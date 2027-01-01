import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RaceMapPage } from "@/components/sites/tabyldy/pages/race-map-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/beg");

export default async function Page() {
  await loadPrices();
  return <RaceMapPage />;
}
