import Image from "next/image";
import Link from "next/link";
import { formatPrice, puzzleProduct } from "../data/products";

export function Puzzles() {
  return (
    <section className="py-10 md:py-14" aria-labelledby="puzzles-title">
      <div className="wrap">
        <Link
          href="/pazly"
          className="group grid gap-4 overflow-hidden rounded-tile bg-plaster p-6 md:grid-cols-[5fr_7fr] md:items-center md:gap-10 md:p-10"
        >
          <div className="grid justify-items-start gap-1.5">
            <h2 id="puzzles-title" className="t-2">
              3D-пазлы. Казахстан и весь мир.
            </h2>
            <p className="small">Выберите размер, высоту и число деталей и сразу посмотрите в 3D.</p>
            <p className="num m-0 mt-1 font-semibold">{formatPrice(puzzleProduct)}</p>
            <span className="link mt-2 w-fit">Собрать свой пазл</span>
          </div>
          <Image
            src="/sites/tabyldy/puzzles/kazakhstan-3d-large.webp"
            alt="3D-пазл в форме Казахстана с рельефом"
            width={1400}
            height={900}
            sizes="(min-width: 768px) 640px, 90vw"
            className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </Link>
      </div>
    </section>
  );
}
