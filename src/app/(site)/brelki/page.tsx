import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { KeyringsPage } from "@/components/sites/tabyldy/pages/keyrings-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/brelki");

export default async function Page() {
  await loadPrices();
  return <KeyringsPage />;
}
