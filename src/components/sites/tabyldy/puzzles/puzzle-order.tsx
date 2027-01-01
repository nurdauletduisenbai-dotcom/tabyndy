import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { formatPrice } from "../data/products";
import type { OrderPart } from "../order/order-context";
import { formatTotal } from "../order/order-draft";
import type { PuzzleSetup } from "./places";

const PLACE_MAX = 60;
const STEPS = [
  "Оставляете заявку и номер WhatsApp.",
  "Присылаем превью. Это бесплатно.",
  "Если нравится, вносите 50 % через Kaspi, и мы печатаем.",
];

export interface OrderItem {
  id: number;
  setup: PuzzleSetup;
  part: OrderPart;
  /** The preview that goes with the order. */
  file?: File;
}

interface PuzzleOrderProps {
  items: OrderItem[];
  /** Stands in for the list while nothing has been added. */
  current: OrderPart;
  ownPlace: string;
  onOwnPlace: (place: string) => void;
  onOpen: (setup: PuzzleSetup) => void;
  onRemove: (id: number) => void;
  /** Everything the order would hold, for the total. */
  parts: OrderPart[];
  onOrder: () => void;
}

function Part({ part }: { part: OrderPart }) {
  return (
    <>
      <span className="relative block aspect-[5/4] overflow-hidden rounded-[10px] bg-plaster">
        {part.picture && <Image src={part.picture} alt="" fill sizes="120px" className="object-contain" />}
      </span>
      <span className="grid gap-0.5">
        <span className="t-4">{part.name}</span>
        <span className="small">{part.text}</span>
        {part.price !== null && <span className="num font-semibold">{formatPrice({ price: part.price })}</span>}
      </span>
    </>
  );
}

const ROW = "grid grid-cols-[96px_1fr] items-center gap-4 py-4 sm:grid-cols-[120px_1fr]";

/** What the visitor has put together, what it costs and the way to the order form. */
export function PuzzleOrder({
  items,
  current,
  ownPlace,
  onOwnPlace,
  onOpen,
  onRemove,
  parts,
  onOrder,
}: PuzzleOrderProps) {
  return (
    <section id="zakaz" className="section border-t border-line" aria-labelledby="order-h">
      <div className="wrap grid gap-8">
        <h2 id="order-h" className="t-1 m-0">
          <span className="accent">Ваш</span> заказ.
        </h2>
        <div className="grid items-start gap-10 md:grid-cols-[7fr_5fr] md:gap-[clamp(2rem,5vw,5rem)]">
          <div className="grid min-w-0 gap-6">
            {items.length ? (
              <ul className="m-0 grid list-none p-0">
                <AnimatePresence initial={false}>
                  {items.map(({ id, setup, part }) => (
                    <motion.li
                      key={id}
                      className="overflow-hidden border-b border-line"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className={`${ROW} pb-1`}>
                        <Part part={part} />
                      </div>
                      <div className="flex gap-5 pb-3">
                        <button
                          type="button"
                          className="link min-h-9 text-[0.9375rem]"
                          aria-label={`Открыть в 3D: ${part.name}`}
                          onClick={() => onOpen(setup)}
                        >
                          Открыть в 3D
                        </button>
                        <button
                          type="button"
                          className="link min-h-9 text-[0.9375rem]"
                          aria-label={`Убрать из заказа: ${part.name}`}
                          onClick={() => onRemove(id)}
                        >
                          Убрать
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              !ownPlace.trim() && (
                <div className={`${ROW} border-b border-line`}>
                  <Part part={current} />
                </div>
              )
            )}
            <div className="field">
              <label htmlFor="puzzle-own-place">Нет вашего места? Напишите любое</label>
              <input
                id="puzzle-own-place"
                value={ownPlace}
                maxLength={PLACE_MAX}
                placeholder="Бурабай"
                autoComplete="off"
                onChange={(event) => onOwnPlace(event.target.value)}
              />
              <span className="field-hint">Город, аул, озеро, вершина или область. Цену скажем в чате.</span>
            </div>
          </div>
          <div className="grid gap-5 rounded-tile bg-plaster p-6 md:p-8">
            <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-4" aria-live="polite">
              <span>Итого</span>
              <span className="num text-[1.75rem] font-bold">{formatTotal(parts)}</span>
            </p>
            <button type="button" className="btn btn-block" onClick={onOrder} aria-haspopup="dialog">
              Заказать с превью
            </button>
            <ol className="m-0 grid list-none gap-2 p-0">
              {STEPS.map((step, index) => (
                <li key={step} className="small grid grid-cols-[1.25rem_1fr]">
                  <span className="num font-semibold text-ink">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
