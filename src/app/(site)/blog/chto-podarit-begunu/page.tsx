import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RunnerGiftsArticle } from "@/components/sites/tabyldy/pages/runner-gifts-article";

export const metadata = pageMetadata("/blog/chto-podarit-begunu");

export default function Page() {
  return <RunnerGiftsArticle />;
}
