import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RunnerGiftPage } from "@/components/sites/tabyldy/pages/runner-gift-page";

export const metadata = pageMetadata("/podarok-begunu");

export default function Page() {
  return <RunnerGiftPage />;
}
