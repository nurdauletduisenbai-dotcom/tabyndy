"use client";

import { useSearchParams } from "next/navigation";
import { createContext, type ReactNode, Suspense, use, useMemo } from "react";

const Search = createContext(new URLSearchParams());

/** What the address asks for after `?`. Empty in the prerendered page. */
export const useSearch = () => use(Search);

function FromAddress({ children }: { children: ReactNode }) {
  const search = useSearchParams().toString();
  return <Search value={useMemo(() => new URLSearchParams(search), [search])}>{children}</Search>;
}

/**
 * Prerendered pages do not know the address, and `useSearchParams` alone would leave a hole in them.
 * Here the same content is prerendered as if nothing was asked for.
 */
export function WithSearch({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <FromAddress>{children}</FromAddress>
    </Suspense>
  );
}
