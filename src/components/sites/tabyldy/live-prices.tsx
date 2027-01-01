"use client";

import type { ReactNode } from "react";
import { applyPrices, type PriceKey, type Prices, priceText } from "./data/prices";

interface LivePricesProps {
  changed: Partial<Prices>;
  children: ReactNode;
}

/** Hands the owner's prices to the browser. It wraps the site, so they are in force before anything reads them. */
export function LivePrices({ changed, children }: LivePricesProps) {
  applyPrices(changed);
  return children;
}

/** A price inside a text that is written once, outside a component. */
export const PriceOf = ({ id }: { id: PriceKey }) => priceText(id);
