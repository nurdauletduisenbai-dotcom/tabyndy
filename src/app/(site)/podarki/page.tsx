import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { GiftsPage } from "@/components/sites/tabyldy/pages/gifts-page";

export const metadata = pageMetadata("/podarki");

export default function Page() {
  return <GiftsPage />;
}
