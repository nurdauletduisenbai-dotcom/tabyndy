import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { LampsPage } from "@/components/sites/tabyldy/pages/lamps-page";

export const metadata = pageMetadata("/lampy");

export default function Page() {
  return <LampsPage />;
}
