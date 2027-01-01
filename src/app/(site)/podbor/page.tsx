import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { FinderPage } from "@/components/sites/tabyldy/pages/finder-page";

export const metadata = pageMetadata("/podbor");

export default function Page() {
  return <FinderPage />;
}
