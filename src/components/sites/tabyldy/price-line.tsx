"use client";

import { cn } from "@/lib/utils";
import { formatLeadTime, formatPrice, type Product } from "./data/products";
import { formatDay, readyDate } from "./lib/dates";
import { useToday } from "./lib/use-today";

interface PriceLineProps {
  product: Pick<Product, "price" | "priceFrom" | "unit" | "leadDays" | "when">;
  /** Exact price of the chosen variant, in place of the "от" price. */
  price?: number;
  when?: string;
  className?: string;
}

/** "готово к 21 января" if ordered today. */
export function useReadyText(leadDays: number) {
  const today = useToday();
  if (leadDays === 0) return "приходит сразу";
  return today
    ? `готово к ${formatDay(readyDate(leadDays, today))}`
    : `изготовление ${formatLeadTime(leadDays)}`;
}

export function PriceLine({ product, price, when, className }: PriceLineProps) {
  const ready = useReadyText(product.leadDays);
  return (
    <span className={cn("price-line", className)}>
      <span>{formatPrice(price === undefined ? product : { price })}</span>
      <span className="when">
        <span className="route-dot" aria-hidden />
        <span>{when ?? product.when ?? ready}</span>
      </span>
    </span>
  );
}
