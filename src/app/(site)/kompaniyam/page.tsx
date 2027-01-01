import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { CompaniesPage } from "@/components/sites/tabyldy/pages/companies-page";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata = pageMetadata("/kompaniyam");

export default async function Page() {
  await loadPrices();
  return <CompaniesPage />;
}
