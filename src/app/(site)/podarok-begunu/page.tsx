import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RunnerGiftPage } from "@/components/sites/tabyldy/pages/runner-gift-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/podarok-begunu");

export default async function Page() {
  await loadPrices();
  return <RunnerGiftPage />;
}
