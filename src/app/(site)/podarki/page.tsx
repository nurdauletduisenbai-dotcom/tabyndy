import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { GiftsPage } from "@/components/sites/tabyldy/pages/gifts-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/podarki");

export default async function Page() {
  await loadPrices();
  return <GiftsPage />;
}
