"use client";

import { useMemo, useSyncExternalStore } from "react";
import { type Filters, filtersToHash, parseFilters } from "./filters";

const listeners = new Set<() => void>();
/** Next.js changes the address a moment after a click on a link to the same page. */
const LINK_DELAY_MS = 150;

function subscribe(notify: () => void) {
  const onClick = (event: MouseEvent) => {
    const link = event.target instanceof Element && event.target.closest("a");
    if (link && new URL(link.href, window.location.href).pathname === window.location.pathname) {
      window.setTimeout(notify, LINK_DELAY_MS);
    }
  };
  listeners.add(notify);
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  document.addEventListener("click", onClick);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
    document.removeEventListener("click", onClick);
  };
}

/** `#mom+do12`, or `?who=mom` in links from outside. */
const readAddress = () =>
  window.location.hash.slice(1) || (new URLSearchParams(window.location.search).get("who") ?? "");

/** The filters live in the address, so a filtered catalogue can be shared as a link. */
export function useFilters(): [Filters, (next: Filters) => void] {
  const address = useSyncExternalStore(subscribe, readAddress, () => "");
  const filters = useMemo(() => parseFilters(address), [address]);
  const setFilters = (next: Filters) => {
    const hash = filtersToHash(next);
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${hash ? `#${hash}` : ""}`,
    );
    listeners.forEach((notify) => notify());
  };
  return [filters, setFilters];
}
