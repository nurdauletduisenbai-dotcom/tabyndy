import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { siteData } from "@/components/sites/tabyldy/data/structured-data";
import { JsonLd } from "@/components/sites/tabyldy/json-ld";
import { NightGreetingPage } from "@/components/sites/tabyldy/pages/night-greeting-page";

export const metadata = pageMetadata("/iskra");

export default function Page() {
  return (
    <>
      <JsonLd data={siteData} />
      <NightGreetingPage />
    </>
  );
}
