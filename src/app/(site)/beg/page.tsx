import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { RaceMapPage } from "@/components/sites/tabyldy/pages/race-map-page";

export const metadata = pageMetadata("/beg");

export default function Page() {
  return <RaceMapPage />;
}
