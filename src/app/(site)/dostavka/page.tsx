import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { DeliveryPage } from "@/components/sites/tabyldy/pages/delivery-page";
import { loadPrices } from "@/lib/prices/load-prices";

export async function generateMetadata() {
  await loadPrices();
  return pageMetadata("/dostavka");
}

export default async function Page() {
  await loadPrices();
  return <DeliveryPage />;
}
