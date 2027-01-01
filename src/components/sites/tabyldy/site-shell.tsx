import type { ReactNode } from "react";
import { BottomBarSpacer } from "./bottom-bar";
import { siteData } from "./data/structured-data";
import { JsonLd } from "./json-ld";
import { NewYearBar } from "./new-year-bar";
import { OrderProvider } from "./order/order-provider";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** What every page of the shop shares: the New Year bar, header, footer and the order dialog. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <OrderProvider>
      <JsonLd data={siteData} />
      <NewYearBar />
      <SiteHeader />
      {children}
      <SiteFooter />
      <BottomBarSpacer />
    </OrderProvider>
  );
}
