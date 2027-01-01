import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getProduct } from "../data/products";
import { PriceLine } from "../price-line";

const SIZES = "(min-width: 768px) 33vw, 50vw";

/** In page order. The second and fifth tiles sit lower on wide screens. */
const tiles: { slug: string; hoverImage?: string }[] = [
  { slug: "relief-trassy-s-medalyu", hoverImage: "/sites/tabyldy/img/route/real_hong_kong_closeup.jpg" },
  { slug: "figurka-po-foto", hoverImage: "/sites/tabyldy/img/figure.png" },
  { slug: "relief-znachimogo-mesta" },
  { slug: "medalnica-imennaya" },
  { slug: "relief-vershiny" },
  { slug: "brelok-koza", hoverImage: "/sites/tabyldy/img/brelki/koza_2.jpg" },
];

export function GiftWall() {
  return (
    <section className="section border-t border-line" aria-labelledby="wall-title">
      <div className="wrap grid gap-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="wall-title" className="t-2">
            Так это выглядит.
          </h2>
          <Link href="/podarki" className="link">
            Все подарки
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 md:gap-y-12">
          {tiles.map(({ slug, hoverImage }, index) => {
            const product = getProduct(slug);
            return (
              <li key={slug} className={cn(index % 3 === 1 && "md:translate-y-10")}>
                <Link href={`/podarki/${slug}`} className="tile group">
                  <div className="tile-ph">
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      sizes={SIZES}
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    {hoverImage && (
                      <Image
                        src={hoverImage}
                        alt=""
                        fill
                        sizes={SIZES}
                        className="object-cover opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
                      />
                    )}
                  </div>
                  <div className="grid gap-1">
                    <h3 className="tile-name">{product.name}</h3>
                    <PriceLine product={product} className="text-[0.9375rem]" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
