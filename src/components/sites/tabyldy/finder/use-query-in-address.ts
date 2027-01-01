"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { type GiftQuery, giftSearch, parseGiftQuery } from "../data/gift-answers";

const PAGE = "/podbor";

/**
 * The answers, mirrored in the address so the page can be shared.
 * `visit` changes when the address was changed by a link and not by the finder itself.
 */
export function useQueryInAddress() {
  const pathname = usePathname();
  const search = giftSearch(parseGiftQuery(new URLSearchParams(useSearchParams())));
  const [seen, setSeen] = useState(search);
  /** Written to the address, but not yet reported back by the router. */
  const [written, setWritten] = useState<string[]>([]);
  const [visit, setVisit] = useState(0);
  const [query, setQueryState] = useState(() => parseGiftQuery(new URLSearchParams(search)));

  if (pathname === PAGE && search !== seen) {
    setSeen(search);
    const own = written.indexOf(search);
    if (own >= 0) {
      setWritten(written.slice(own + 1));
    } else {
      setWritten([]);
      setQueryState(parseGiftQuery(new URLSearchParams(search)));
      setVisit(visit + 1);
    }
  }

  const setQuery = (next: GiftQuery) => {
    setQueryState(next);
    const nextSearch = giftSearch(next);
    if (nextSearch === giftSearch(query)) return;
    setWritten((list) => [...list, nextSearch]);
    window.history.replaceState(null, "", nextSearch ? `?${nextSearch}` : window.location.pathname);
  };

  return { query, setQuery, visit };
}
