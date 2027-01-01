import { getProduct } from "../data/products";
import { productData } from "../data/structured-data";
import { JsonLd } from "../json-ld";
import { KeyringDetails } from "../keyrings/keyring-details";
import { KeyringPlayer } from "../keyrings/keyring-player";
import { keyringBySlug } from "../keyrings/keyrings";
import { WithSearch } from "../lib/search";
import { ProductView } from "../product/product-view";
import { RelatedProducts } from "../product/related-products";
import { StoneBuilder } from "../stone/stone-builder";
import { StoneDetails } from "../stone/stone-details";

const STONE = "kamennaya-vershina";

function StoneProduct() {
  return (
    <>
      <StoneBuilder />
      <StoneDetails />
    </>
  );
}

function Product({ slug }: { slug: string }) {
  if (slug === STONE) return <StoneProduct />;
  const keyring = keyringBySlug(slug);
  if (!keyring) return <ProductView slug={slug} />;
  return (
    <>
      <KeyringPlayer only={keyring.id}>
        <h1 className="t-2 m-0">{getProduct(slug).name}</h1>
      </KeyringPlayer>
      <KeyringDetails slug={slug} />
    </>
  );
}

export function ProductPage({ slug }: { slug: string }) {
  return (
    <main className="flex-1 pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="wrap">
        <JsonLd data={productData(getProduct(slug))} />
        <WithSearch>
          <Product slug={slug} />
        </WithSearch>
        <RelatedProducts slug={slug} />
      </div>
    </main>
  );
}
