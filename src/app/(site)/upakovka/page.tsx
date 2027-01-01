import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { PackagingPage } from "@/components/sites/tabyldy/pages/packaging-page";

export const metadata = pageMetadata("/upakovka");

export default function Page() {
  return <PackagingPage />;
}
