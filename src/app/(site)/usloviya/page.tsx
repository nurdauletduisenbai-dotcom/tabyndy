import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { TermsPage } from "@/components/sites/tabyldy/pages/terms-page";

export const metadata = pageMetadata("/usloviya");

export default function Page() {
  return <TermsPage />;
}
