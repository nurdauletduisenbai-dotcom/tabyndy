import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { MotherGiftsArticle } from "@/components/sites/tabyldy/pages/mother-gifts-article";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/blog/chto-podarit-mame-na-den-rozhdeniya");

export default async function Page() {
  await loadPrices();
  return <MotherGiftsArticle />;
}
