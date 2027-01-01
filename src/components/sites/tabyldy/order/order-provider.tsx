"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { hasProduct } from "../data/products";
import { RACE_MAP } from "../data/races";
import { OrderContext, type OrderRequest } from "./order-context";
import { OrderDialog } from "./order-dialog";

const LINK_DELAY_MS = 400;

const sameRequest = (a: OrderRequest, b: OrderRequest) =>
  !a.files?.length && !b.files?.length && JSON.stringify(a) === JSON.stringify(b);

interface DialogState {
  open: boolean;
  request: OrderRequest;
  /** A new number starts an empty dialog. */
  draft: number;
  /** The page the dialog was opened on: it closes when the visitor leaves. */
  page: string;
}

/** Holds the one order dialog of the site. `?order=<slug>` in the address opens it straight away. */
export function OrderProvider({ children }: { children: ReactNode }) {
  const page = usePathname();
  const [state, setState] = useState<DialogState>({
    open: false,
    request: { product: RACE_MAP },
    draft: 0,
    page,
  });
  const isOpen = state.open && state.page === page;

  // Reopening the very same order keeps what was typed.
  const open = useCallback(
    (request: OrderRequest) => {
      setState((was) => ({
        open: true,
        request,
        draft: was.draft && sameRequest(was.request, request) ? was.draft : was.draft + 1,
        page,
      }));
    },
    [page],
  );
  const close = useCallback(() => setState((was) => ({ ...was, open: false })), []);
  const finish = useCallback(() => setState((was) => ({ ...was, open: false, draft: was.draft + 1 })), []);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("order");
    if (!requested) return;
    const product = hasProduct(requested) ? requested : RACE_MAP;
    const timer = window.setTimeout(() => open({ product }), LINK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  const controls = useMemo(() => ({ open, isOpen }), [open, isOpen]);
  return (
    <OrderContext value={controls}>
      {children}
      <OrderDialog
        key={state.draft}
        open={isOpen}
        request={state.request}
        onClose={close}
        onFinish={finish}
      />
    </OrderContext>
  );
}
