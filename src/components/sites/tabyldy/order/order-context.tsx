"use client";

import { createContext, useContext } from "react";
import type { OrderRow } from "./order-draft";

/** What a page already knows about the order when it opens the dialog. */
export interface OrderRequest {
  product: string;
  variant?: string;
  /** A race limits the map styles on offer. */
  race?: string;
  /** Replaces the usual term, for example "через две недели после финиша". */
  when?: string;
  /** Choices made on the page: listed in the summary and in the message. */
  details?: OrderRow[];
  /** Wishes in one text; "Подпись: value" lines become rows of their own. */
  note?: string;
  /** Text already set on the page; the dialog shows it instead of asking for a name. */
  inscription?: string;
  /** Extra detail on a certificate's mountain. */
  customDetail?: string;
  files?: File[];
  /** Tells the page that a certificate's options were changed in the dialog. */
  onCertificate?: (variant: string, customDetail: string | null) => void;
}

export interface OrderControls {
  isOpen: boolean;
  /** Opens the order dialog. */
  open: (request: OrderRequest) => void;
}

export const OrderContext = createContext<OrderControls | null>(null);

export function useOrder(): OrderControls {
  const controls = useContext(OrderContext);
  if (!controls) throw new Error("useOrder needs an <OrderProvider> above it");
  return controls;
}
