import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { PrivacyPage } from "@/components/sites/tabyldy/pages/privacy-page";

export const metadata = pageMetadata("/privacy");

export default function Page() {
  return <PrivacyPage />;
}
