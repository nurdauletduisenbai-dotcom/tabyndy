import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { KeyringsPage } from "@/components/sites/tabyldy/pages/keyrings-page";

export const metadata = pageMetadata("/brelki");

export default function Page() {
  return <KeyringsPage />;
}
