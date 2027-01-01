import type { MetadataRoute } from "next";
import pages from "@/components/sites/tabyldy/data/page-metadata.json";
import { SITE } from "@/components/sites/tabyldy/data/site-address";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...Object.keys(pages)].map((path) => ({ url: `${SITE}${path}` }));
}
