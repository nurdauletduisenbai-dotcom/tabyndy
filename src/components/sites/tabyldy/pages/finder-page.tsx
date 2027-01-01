import { Suspense } from "react";
import { FinderSkeleton } from "../finder/finder-skeleton";
import { GiftFinder } from "../finder/gift-finder";

export function FinderPage() {
  return (
    <main className="flex-1">
      <section className="wrap pt-8 pb-5 md:pt-14 md:pb-8" aria-label="Подбор подарка">
        <h1 className="t-1">
          Подберём <span className="accent">подарок.</span>
        </h1>
      </section>
      <Suspense fallback={<FinderSkeleton />}>
        <GiftFinder />
      </Suspense>
    </main>
  );
}
