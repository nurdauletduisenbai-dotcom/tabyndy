import { pageMetadata } from "@/components/sites/tabyldy/data/page-metadata";
import { BlogPage } from "@/components/sites/tabyldy/pages/blog-page";

export const metadata = pageMetadata("/blog");

export default function Page() {
  return <BlogPage />;
}
