import { LivePrices } from "@/components/sites/tabyldy/live-prices";
import { SiteShell } from "@/components/sites/tabyldy/site-shell";
import { loadPrices } from "@/lib/prices/load-prices";

/** In seconds. A new price shows at once; this is for prices changed from another copy of the site. */
export const revalidate = 600;

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LivePrices changed={await loadPrices()}>
      <SiteShell>{children}</SiteShell>
    </LivePrices>
  );
}
