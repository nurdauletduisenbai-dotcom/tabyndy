import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { PackagingPage } from "@/components/sites/tabyldy/pages/packaging-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/upakovka");

export default async function Page() {
  await loadPrices();
  return <PackagingPage />;
}
