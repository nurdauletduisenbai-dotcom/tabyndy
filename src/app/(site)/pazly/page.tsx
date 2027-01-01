import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { PuzzlesPage } from "@/components/sites/tabyldy/pages/puzzles-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/pazly");

export default async function Page() {
  await loadPrices();
  return <PuzzlesPage />;
}
