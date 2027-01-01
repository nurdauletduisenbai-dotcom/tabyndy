import Image from "next/image";
import { formatPrice } from "../data/products";
import { PuzzlePiece } from "../puzzles/puzzle-piece";
import type { OrderPart } from "./order-context";

const priceText = ({ price }: OrderPart) => (price === null ? "Цену скажем в чате" : formatPrice({ price }));

interface PartListProps {
  parts: OrderPart[];
  total: string;
  when?: string;
}

/** The things put together on the page: one with a large preview, several as a list. */
export function PartList({ parts, total, when }: PartListProps) {
  const [first] = parts;
  const isSingle = parts.length === 1;
  return (
    <>
      {isSingle && first.picture && (
        <div className="relative aspect-[3/2] overflow-hidden rounded-[var(--r)] bg-plaster">
          <Image
            src={first.picture}
            alt={`Превью: ${first.name}`}
            fill
            sizes="(min-width: 768px) 544px, 92vw"
            className="object-cover"
          />
        </div>
      )}
      <ul className="m-0 grid list-none gap-4 p-0">
        {parts.map((part, index) => (
          <li key={index} className={isSingle ? "" : "grid grid-cols-[96px_1fr] items-center gap-4"}>
            {!isSingle && (
              <span className="relative block aspect-[5/4] overflow-hidden rounded-[var(--r-s)] bg-plaster">
                {part.picture ? (
                  <Image src={part.picture} alt="" fill sizes="96px" className="object-contain" />
                ) : (
                  <PuzzlePiece className="absolute inset-0 m-auto h-3/5" />
                )}
              </span>
            )}
            <span className="grid gap-0.5">
              <span className="leading-snug font-semibold">{part.name}</span>
              <span className="small">{part.text}</span>
              {!isSingle && <span className="num text-[0.9375rem]">{priceText(part)}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line pt-4">
        <span className="num text-[1.5rem] font-semibold">{total}</span>
        {when && <span className="small">{when}</span>}
      </p>
      <p className="small m-0">Сначала пришлём превью. Печатаем после вашего «да».</p>
    </>
  );
}
