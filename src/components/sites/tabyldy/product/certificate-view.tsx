"use client";

import { useState } from "react";
import {
  cheapest,
  formatPrice,
  getProduct,
  getVariants,
  isMountainCertificate,
  productNumber,
  type Variant,
} from "../data/products";
import { useSearch } from "../lib/search";
import { useToday } from "../lib/use-today";
import { CertificateOptions } from "../order/certificate-options";
import { WakeMountainLink } from "../wake-mountain-link";
import { CertificateScene } from "./certificate-scene";
import { NameField } from "./name-field";
import { PhotoCarousel, type Slide } from "./photo-carousel";
import { ProductLayout } from "./product-layout";
import { VariantChips } from "./variant-chips";

const FIRST_MOUNTAIN = "35";
const variants = getVariants("sertifikat");

const generalSlides: Slide[] = [
  { src: "/sites/tabyldy/img/ads/ny_stone_home_4x5.jpg", text: "Гора дома под Новый год, картинка" },
  { src: "/sites/tabyldy/img/gen/sertifikat-otkrytka.jpg", text: "Сертификат на гору, 3D-модель" },
];
const sizeSlides: Slide[] = [
  { id: "35", file: "gora_35000" },
  { id: "45", file: "gora_45000" },
  { id: "110", file: "gora_110000" },
].map(({ id, file }) => ({
  src: `/sites/tabyldy/img/sertifikat/${file}.jpg`,
  text: "3D-модель. Кружка рядом, чтобы сравнить размер",
  alt: `Гора ${variants.find((variant) => variant.id === id)?.gora}, рядом кружка`,
}));
const finishedSlide: Slide = {
  src: "/sites/tabyldy/img/sertifikat/foto_gotovaya_7sm.jpg",
  text: "Фото готовой горы, высота 7 см",
  focusX: 37,
};

const isBeforeNewYear = (today: Date) => today.getMonth() === 11 && today.getDate() >= 15;

function deliveryNote({ card, gora }: Variant) {
  if (card) return "Картхолдер можно забрать в Астане или получить курьером и почтой.";
  if (gora) return "Сертификат на гору пришлём в чат после оплаты, в часы работы: пн–сб 10:00–19:00.";
  return "Сертификат на сумму пришлём в чат сразу после оплаты, пн–сб 10:00–19:00.";
}

/** A certificate for a sum or for a mountain. The chosen variant stays in the address. */
export function CertificateView() {
  const product = getProduct("sertifikat");
  const requested = useSearch().get("variant");
  const today = useToday();
  const variant = variants.find(({ id }) => id === requested) ?? (cheapest(variants) as Variant);
  const forMountain = isMountainCertificate(variant.id);
  const [chosenDetail, setCustomDetail] = useState<string | null>(null);
  const customDetail = forMountain ? chosenDetail : null;

  const setVariant = (id: string | undefined) => {
    if (!id) return;
    const params = new URLSearchParams(window.location.search);
    params.set("variant", id);
    window.history.replaceState(null, "", `?${params}`);
  };

  return (
    <ProductLayout
      product={product}
      variant={variant}
      customDetail={customDetail}
      eyebrow={today && isBeforeNewYear(today) ? "Подарок на Новый год" : undefined}
      orderLabel="Заказать сертификат"
      guarantee={forMountain}
      note={deliveryNote(variant)}
      photo={
        <>
          {forMountain && (
            <div className="mb-8 hidden md:block">
              <CertificateScene wide variant={variant} withFlag={customDetail !== null} />
            </div>
          )}
          <PhotoCarousel
            key={forMountain ? "mountain" : "sum"}
            slides={
              forMountain ? [...generalSlides, finishedSlide] : [...generalSlides, ...sizeSlides, finishedSlide]
            }
            corner={productNumber(product)}
            routeStart={!forMountain}
          />
        </>
      }
      request={{
        ...(customDetail !== null && { customDetail }),
        onCertificate: (id, detail) => {
          setVariant(id);
          setCustomDetail(detail);
        },
      }}
    >
      <div className="grid gap-2">
        <span className="micro">На что подарить</span>
        <div className="chips mb-3" role="group" aria-label="На что подарить">
          <button
            type="button"
            className="chip"
            aria-pressed={!forMountain}
            onClick={() => forMountain && setVariant(cheapest(variants)?.id)}
          >
            На сумму
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={forMountain}
            onClick={() => !forMountain && setVariant(FIRST_MOUNTAIN)}
          >
            На гору
          </button>
        </div>
        {forMountain ? (
          <div>
            <CertificateScene variant={variant} withFlag={customDetail !== null} />
            <CertificateOptions
              variants={variants}
              variant={variant}
              customDetail={customDetail}
              onVariant={setVariant}
              onCustomDetail={setCustomDetail}
            />
          </div>
        ) : (
          <VariantChips
            label="Сумма"
            variants={variants.filter(({ id }) => !isMountainCertificate(id))}
            selected={variant.id}
            priceOnly
            onSelect={setVariant}
          />
        )}
        <p className="small max-w-[46ch]">
          {forMountain ? (
            <>
              Присылаем в WhatsApp сертификат и ссылку на страницу, где человек сам выбирает себе гору и пишет
              нам, а мы её делаем. Это входит в цену. Есть месяц от дня подарка, чтобы выбрать гору, потом до двух месяцев, чтобы её
              напечатать. Можно
            </>
          ) : (
            <>
              Вы платите {formatPrice({ price: variant.price })}, мы присылаем сертификат на эту сумму в
              WhatsApp или на e-mail. Человек сам выбирает любую вещь с сайта. На фото сертификат на гору.
              Действует 12 месяцев, можно
            </>
          )}{" "}
          доплатить до вещи дороже. Деньгами не возвращается.
        </p>
        {forMountain && <WakeMountainLink />}
      </div>
      <NameField label="Для кого сертификат?" />
    </ProductLayout>
  );
}
