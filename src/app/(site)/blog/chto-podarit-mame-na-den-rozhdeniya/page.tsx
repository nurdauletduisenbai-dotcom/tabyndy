import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { MotherGiftsArticle } from "@/components/sites/tabyldy/pages/mother-gifts-article";

export const metadata = pageMetadata("/blog/chto-podarit-mame-na-den-rozhdeniya");

export default function Page() {
  return <MotherGiftsArticle />;
}
