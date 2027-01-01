import { getProduct } from "../data/products";
import { productData } from "../data/structured-data";
import { GreetingBlock } from "../greeting/greeting-block";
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
const CERTIFICATE = "sertifikat";

function StoneProduct() {
  return (
    <>
      <StoneBuilder />
      <StoneDetails />
      <GreetingBlock
        title="К горе прилагается интерактивное видеопоздравление."
        lead="Личная страница по QR. Тот, кому дарите, касается экрана, и из облаков поднимается гора: с музыкой, рассказом о ней и вашим видео."
        summary="Гору ставят на полку. Поздравление смотрят в ту минуту, когда вручают. Это и есть вручение."
        storage="Через месяц после дня подарка мы их стираем."
      />
    </>
  );
}

function CertificateProduct() {
  return (
    <>
      <ProductView slug={CERTIFICATE} />
      <GreetingBlock
        title="Гору выбирает тот, кому дарите."
        lead="По ссылке или QR открывается интерактивное видеопоздравление: имя, ваше видео и записка. Там этот человек сам выбирает гору, а мы её делаем."
        summary="Поздравление смотрят в ту минуту, когда вручают. А гора потом остаётся на полке."
        storage="Храним их месяц после дня подарка. Если гору выбрали, то до трёх месяцев со дня выбора. Потом стираем."
      />
    </>
  );
}

function Product({ slug }: { slug: string }) {
  if (slug === STONE) return <StoneProduct />;
  if (slug === CERTIFICATE) return <CertificateProduct />;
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
