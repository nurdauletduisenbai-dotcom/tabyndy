"use client";

import Link from "next/link";
import { useState } from "react";
import { peaks } from "../data/peaks";
import { getProduct } from "../data/products";
import { GoraStage } from "../gora/gora-stage";
import { engravingFor, type Pick } from "../gora/pick";
import { PriceLine } from "../price-line";

const product = getProduct("kamennaya-vershina");

export function GoraBand() {
  const [peak, setPeak] = useState(peaks[0]);
  const pick: Pick = { kind: "place", place: peak };
  const [line1, line2] = engravingFor(pick, null);
  return (
    <section className="section border-t border-line" aria-labelledby="gora-title">
      <div className="wrap grid gap-8 md:gap-10">
        <div className="grid gap-4 md:grid-cols-[7fr_5fr] md:items-end md:gap-6">
          <h2 id="gora-title" className="t-2 max-w-[16ch]">
            Ваша гора. Уже на столе.
          </h2>
          <div className="grid justify-items-start gap-2">
            <p className="text-ink-2">
              Это 3D-превью, покрутите его. Потом загрузите свой маршрут или найдите вершину по имени.
            </p>
            <PriceLine product={product} className="text-[0.9375rem]" />
          </div>
        </div>
        <GoraStage
          pick={pick}
          line1={line1}
          line2={line2}
          sizes="(min-width: 1240px) 1240px, (min-width: 768px) 100vw, 180vw"
          className="-mx-[var(--margin)] h-[min(125vw,560px)] md:mx-0 md:aspect-[16/9] md:h-auto md:rounded-tile"
        />
        <div className="grid gap-6 md:flex md:items-center md:justify-between">
          <div className="chips" role="group" aria-label="Гора">
            {peaks.map((option) => (
              <button
                key={option.id}
                type="button"
                className="chip"
                aria-pressed={option.id === peak.id}
                onClick={() => setPeak(option)}
              >
                {option.chip ?? option.short}
              </button>
            ))}
          </div>
          <Link href={`/podarki/${product.slug}?g=${peak.id}`} className="btn w-full flex-none md:w-auto">
            Собрать свою
          </Link>
        </div>
      </div>
    </section>
  );
}
