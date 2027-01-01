import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { CompaniesPage } from "@/components/sites/tabyldy/pages/companies-page";

export const metadata = pageMetadata("/kompaniyam");

export default function Page() {
  return <CompaniesPage />;
}
