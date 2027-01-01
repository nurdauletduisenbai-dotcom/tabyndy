import type { MetadataRoute } from "next";
import { SITE } from "@/components/sites/tabyldy/data/site-address";

/** Made on request: the address is known on the server, not always while building. */
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/zayavki", "/api/"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
