import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { DeliveryPage } from "@/components/sites/tabyldy/pages/delivery-page";

export const metadata = pageMetadata("/dostavka");

export default function Page() {
  return <DeliveryPage />;
}
