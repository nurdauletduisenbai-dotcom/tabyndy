import Image from "next/image";
import Link from "next/link";
import { formatPrice, getProduct, products } from "../data/products";

const keyrings = [
  { image: "/sites/tabyldy/img/brelki/yurta.jpg", alt: "Юрта-кликер" },
  { image: "/sites/tabyldy/img/brelki/shanyraq.jpg", alt: "Шаңырақ-гироскоп" },
  { image: "/sites/tabyldy/img/brelki/kpp.jpg", alt: "Мини-КПП с госномером" },
];

const { when } = getProduct("brelok-shanyraq");

const lowestPrice = () =>
  Math.min(...products.filter(({ group }) => group === "keychains").map(({ price }) => price));

export function Keyrings() {
  return (
    <section className="bg-plaster py-10 md:py-14" aria-labelledby="keyrings-title">
      <div className="wrap">
        <Link href="/brelki"
          className="group grid gap-6 md:grid-cols-[5fr_7fr] md:items-center md:gap-10"
        >
          <div className="grid justify-items-start gap-1.5">
            <h2 id="keyrings-title" className="t-2">
              Брелоки. Щёлкают и крутятся.
            </h2>
            <p className="small">Юрта, гора, шаңырақ, мини-КПП с вашим номером. Потрогайте их прямо на сайте.</p>
            <span className="price-line text-[0.9375rem]">
              <span>{formatPrice({ price: lowestPrice(), priceFrom: true })}</span>
              <span className="when">
                <span className="route-dot" aria-hidden />
                <span>{when}</span>
              </span>
            </span>
            <span className="link mt-2 w-fit">Попробовать в 3D</span>
          </div>
          <ul className="grid grid-cols-3 gap-2.5 md:gap-4">
            {keyrings.map(({ image, alt }) => (
              <li key={image} className="relative aspect-[4/5] overflow-hidden rounded-tile bg-paper">
                <Image
                  src={image}
                  alt={alt}
                  fill
                  sizes="(min-width: 768px) 220px, 30vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </li>
            ))}
          </ul>
        </Link>
      </div>
    </section>
  );
}
