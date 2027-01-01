import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { CustomOrderPage } from "@/components/sites/tabyldy/pages/custom-order-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/na-zakaz");

export default async function Page() {
  await loadPrices();
  return <CustomOrderPage />;
}
