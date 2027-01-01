import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { KitsPage } from "@/components/sites/tabyldy/pages/kits-page";

export const metadata = pageMetadata("/nabory");

export default function Page() {
  return <KitsPage />;
}
