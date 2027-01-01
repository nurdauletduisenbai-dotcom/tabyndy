import { HomePage } from "@/components/sites/tabyldy/home-page";
import { loadPrices } from "@/lib/prices/load-prices";

export default async function Page() {
  await loadPrices();
  return <HomePage />;
}
