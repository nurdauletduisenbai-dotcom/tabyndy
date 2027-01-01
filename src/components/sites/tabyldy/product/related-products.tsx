import Link from "next/link";
import { getProduct } from "../data/products";
import { relatedProducts } from "../data/related-products";
import { ProductTile } from "../product-tile";

export function RelatedProducts({ slug }: { slug: string }) {
  const isCertificate = getProduct(slug).group === "cert";
  const forCompanies = getProduct(slug).group === "b2b";
  return (
    <section className="section pb-0">
      <div className="mb-8 flex items-baseline justify-between gap-6">
        <h2 className="t-3">Похожие</h2>
        <Link href="/podarki" className="link text-[0.9375rem]">
          Все подарки
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {relatedProducts[slug]?.map((related) => (
          <ProductTile key={related} slug={related} sizes="(min-width: 768px) 25vw, 50vw" />
        ))}
      </div>
      {!isCertificate && !forCompanies && (
        <p className="mt-10 text-ink-2">
          Не уверены в выборе?{" "}
          <Link href="/podbor" className="link text-ink">
            Подберём за пару вопросов
          </Link>{" "}
          или подарите{" "}
          <Link href="/podarki/sertifikat" className="link text-ink">
            сертификат
          </Link>
          .
        </p>
      )}
    </section>
  );
}
