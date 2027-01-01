"use client";

import { useEffect, useRef, useState } from "react";
import { BottomBar } from "../bottom-bar";
import { formatPrice, puzzleProduct } from "../data/products";
import { plural } from "../lib/dates";
import { useOrder } from "../order/order-context";
import type { OrderPart } from "../order/order-context";
import { MAX_FILES } from "../order/order-limits";
import { PriceLine } from "../price-line";
import { PlaceGallery } from "./place-gallery";
import { type BoxKind, describe, FIRST_SETUP, type PuzzleSetup } from "./places";
import { priceOf } from "./prices";
import { type OrderItem, PuzzleOrder } from "./puzzle-order";
import type { Focus } from "./puzzle-scene";
import { PuzzleStage, type PuzzleStageHandle } from "./puzzle-stage";
import { SetupPanel } from "./setup-panel";

const BOX_NAMES: Record<BoxKind, string> = { karton: "картонная коробка", plastik: "пластиковая коробка" };

const scrollBehavior = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/** The puzzle as a line of the order: "128 деталей, 33 × 18 см, высота 15 мм, без коробки". */
function partOf(setup: PuzzleSetup): OrderPart {
  const { place, pieces, size, totalMm, boxText } = describe(setup);
  const box = setup.box ? `${BOX_NAMES[setup.box]} с надписью «${boxText}»` : "без коробки";
  return {
    name: `3D-пазл «${place.name}»`,
    text: `${pieces} ${plural(pieces, "деталь", "детали", "деталей")}, ${size}, высота ${totalMm} мм, ${box}`,
    price: priceOf(setup),
    picture: `/sites/tabyldy/puzzles/${place.id}-3d.webp`,
  };
}

/** The puzzle page: a live model with its settings and price, ready places and the order. */
export function PuzzleStudio() {
  const order = useOrder();
  const [{ setup, focus }, setState] = useState<{ setup: PuzzleSetup; focus: Focus }>({
    setup: FIRST_SETUP,
    focus: "place",
  });
  const [items, setItems] = useState<OrderItem[]>([]);
  const [ownPlace, setOwnPlace] = useState("");
  const studio = useRef<HTMLElement>(null);
  const stage = useRef<PuzzleStageHandle>(null);
  const nextId = useRef(1);
  const pictures = useRef<string[]>([]);
  useEffect(() => () => pictures.current.splice(0).forEach((url) => URL.revokeObjectURL(url)), []);

  const { place, pieces, size, totalMm } = describe(setup);
  const current = partOf(setup);
  const price = priceOf(setup);
  const isAdded = items.some((item) => item.setup === setup);
  const own: OrderPart[] = ownPlace.trim()
    ? [{ name: "3D-пазл, своё место", text: ownPlace.trim(), price: null }]
    : [];

  const change = (patch: Partial<PuzzleSetup>, next: Focus) =>
    setState((was) => ({ setup: { ...was.setup, ...patch }, focus: next }));

  const showOnStage = (next: Partial<PuzzleSetup>) => {
    change(next, "place");
    studio.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  /** The puzzle on the stage with a picture of exactly this model. */
  const takeCurrent = async (): Promise<OrderItem> => {
    const id = nextId.current++;
    const caption = `${place.name}, ${pieces} дет., ${size}`;
    const blob = await stage.current?.snapshot(setup, caption).catch(() => null);
    if (!blob) return { id, setup, part: current };
    const picture = URL.createObjectURL(blob);
    pictures.current.push(picture);
    const file = new File([blob], `pazl-${place.id}-${id}.jpg`, { type: "image/jpeg" });
    return { id, setup, part: { ...current, picture }, file };
  };

  const addAndGoOn = async () => {
    const item = await takeCurrent();
    setItems((was) => (was.some((other) => other.setup === setup) ? was : [...was, item]));
    document.getElementById("mesta")?.scrollIntoView({ behavior: scrollBehavior() });
  };

  const openOrder = (ordered: OrderItem[]) =>
    order.open({
      product: puzzleProduct.slug,
      when: puzzleProduct.when,
      parts: [...ordered.map(({ part }) => part), ...own],
      files: ordered.flatMap(({ file }) => file ?? []).slice(0, MAX_FILES),
    });

  /** From the model: what has been added, and the puzzle on the stage. */
  const orderThis = async () => openOrder(isAdded ? items : [...items, await takeCurrent()]);
  /** From the list: exactly what it shows. */
  const orderList = async () => openOrder(items.length || own.length ? items : [await takeCurrent()]);

  return (
    <>
      <section ref={studio} className="pz-studio" aria-labelledby="puzzle-h">
        <div className="wrap pz-grid">
          <div className="pz-head">
            <h1 id="puzzle-h" className="t-2 m-0">
              <span className="accent">{place.name}</span>
              <br />
              в 3D-пазле.
            </h1>
            <p className="m-0 text-ink-2">Выберите, каким он будет. Модель и цена меняются сразу.</p>
          </div>
          <PuzzleStage ref={stage} setup={setup} focus={focus} className="pz-view">
            <span className="pz-total num" aria-hidden>
              {formatPrice({ price })}
            </span>
          </PuzzleStage>
          <div className="pz-panel">
            <SetupPanel setup={setup} onChange={change} />
            <div className="grid gap-4 border-t border-line pt-5">
              <div className="grid gap-1" aria-live="polite">
                <PriceLine product={puzzleProduct} price={price} className="text-[1.5rem]" />
                <p className="num m-0 text-ink-2">
                  {pieces} дет. · {size} · {totalMm} мм
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <button
                  type="button"
                  className="btn hidden md:inline-flex"
                  onClick={orderThis}
                  aria-haspopup="dialog"
                >
                  Заказать с превью
                </button>
                {isAdded ? (
                  <a className="link" href="#zakaz">
                    Добавлено, к заказу
                  </a>
                ) : (
                  <button type="button" className="link min-h-11" onClick={addAndGoOn}>
                    Добавить и выбрать ещё
                  </button>
                )}
              </div>
              <p className="micro m-0">Сначала пришлём превью. Печатаем после вашего «да».</p>
            </div>
          </div>
        </div>
      </section>
      <PlaceGallery currentId={place.id} onChoose={(placeId) => showOnStage({ placeId })} />
      <PuzzleOrder
        items={items}
        current={current}
        ownPlace={ownPlace}
        onOwnPlace={setOwnPlace}
        onOpen={showOnStage}
        onRemove={(id) => setItems((was) => was.filter((item) => item.id !== id))}
        parts={[...(items.length || own.length ? items.map(({ part }) => part) : [current]), ...own]}
        onOrder={orderList}
      />
      <BottomBar
        product={{ ...puzzleProduct, price, priceFrom: false }}
        label="Заказать с превью"
        onAction={orderThis}
        hideOver="#zakaz"
      />
    </>
  );
}
