import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { AboutPage } from "@/components/sites/tabyldy/pages/about-page";

export const metadata = pageMetadata("/o-nas");

export default function Page() {
  return <AboutPage />;
}
