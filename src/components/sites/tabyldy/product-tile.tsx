import Image from "next/image";
import Link from "next/link";
import { getProduct } from "./data/products";
import { ForName } from "./for-name";
import { GreetingBadge } from "./greeting/greeting-badge";
import { keepPrepositions } from "./lib/typography";
import { PriceLine } from "./price-line";

/** The one gift whose video greeting is worth a mark on its tile. */
const WITH_BADGE = "kamennaya-vershina";

interface ProductTileProps {
  slug: string;
  sizes: string;
  priority?: boolean;
}

/** A product as a photo with its name and price. The second photo shows on hover. */
export function ProductTile({ slug, sizes, priority = false }: ProductTileProps) {
  const product = getProduct(slug);
  const tile = (
    <Link href={`/podarki/${slug}`} className="tile group">
      <div className="tile-ph">
        {product.soon && <span className="tile-no">Образец в работе</span>}
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        {product.image2 && !product.soon && (
          <Image
            src={product.image2}
            alt=""
            aria-hidden
            fill
            sizes={sizes}
            className="object-cover opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
          />
        )}
      </div>
      <div className="grid gap-1">
        <h3 className="tile-name">{keepPrepositions(product.name)}</h3>
        <PriceLine product={product} className="text-[0.9375rem]" />
        <ForName />
      </div>
    </Link>
  );
  if (slug !== WITH_BADGE) return tile;
  return (
    <div className="relative">
      {tile}
      <GreetingBadge short className="iskra-on-tile" />
    </div>
  );
}
