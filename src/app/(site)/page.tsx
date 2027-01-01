import { HomePage } from "@/components/sites/tabyldy/home-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = { alternates: { canonical: "/" } };

export default async function Page() {
  await loadPrices();
  return <HomePage />;
}
