import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RunnerGiftsArticle } from "@/components/sites/tabyldy/pages/runner-gifts-article";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/blog/chto-podarit-begunu");

export default async function Page() {
  await loadPrices();
  return <RunnerGiftsArticle />;
}
