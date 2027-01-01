import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { PuzzlesPage } from "@/components/sites/tabyldy/pages/puzzles-page";

export const metadata = pageMetadata("/pazly");

export default function Page() {
  return <PuzzlesPage />;
}
