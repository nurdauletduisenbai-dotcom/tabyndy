import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { CustomOrderPage } from "@/components/sites/tabyldy/pages/custom-order-page";

export const metadata = pageMetadata("/na-zakaz");

export default function Page() {
  return <CustomOrderPage />;
}
