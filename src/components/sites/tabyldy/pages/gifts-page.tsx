import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { Catalogue } from "../catalogue/catalogue";
import { products } from "../data/products";
import { ProductTile } from "../product-tile";

const SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";
const FIRST_ROW = 4;

const tiles = Object.fromEntries(
  products.map(({ slug }, index) => [
    slug,
    <ProductTile key={slug} slug={slug} sizes={SIZES} priority={index < FIRST_ROW} />,
  ]),
);

export function GiftsPage() {
  return (
    <main className="flex-1 pb-16 md:pb-24">
      <div className="wrap grid gap-4 pt-10 pb-6 md:pt-16 md:pb-8">
        <h1 className="t-1">Все подарки.</h1>
        <p className="lead">Каждую вещь делаем для одного человека.</p>
        <p className="small flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/podbor" className="link hidden md:inline">
            Подобрать подарок
          </Link>
          <Link href="/brelki" className="link">
            Все брелоки
          </Link>
          <Link href="/na-zakaz" className="link">
            Сделать по вашей идее
          </Link>
        </p>
      </div>
      <Catalogue tiles={tiles} />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
