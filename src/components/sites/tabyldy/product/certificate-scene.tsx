import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { getVariants, type Variant } from "../data/products";

/** Percent of the photo: left, top, width, height. */
type Box = [left: number, top: number, width: number, height: number];

interface MountainPicture {
  id: string;
  box: Box;
  flag: Box;
  /** Size of the mountain itself inside its picture, to grow one size into another. */
  width: number;
  height: number;
}

const mountains: MountainPicture[] = [
  { id: "35", box: [40.36, 58.11, 58.07, 18.64], flag: [61.57, 52.38, 7.5, 7.23], width: 33.29, height: 10.41 },
  { id: "45", box: [40.36, 56.08, 59.64, 20.94], flag: [61.57, 49.97, 7.57, 7.12], width: 33.29, height: 12.45 },
  { id: "110", box: [31.93, 50.51, 68.07, 46.49], flag: [64.21, 43.17, 8.86, 8.62], width: 49.07, height: 18.02 },
];
const PHONE: Box = [77.43, 53.83, 22.57, 46.17];
const CARD: Box = [26.79, 64.7, 65.36, 24.58];
/** Where every mountain stands on the shelf. */
const BASE = { x: 57.75, y: 68.69 };

const place = ([left, top, width, height]: Box): CSSProperties => ({
  left: `${left}%`,
  top: `${top}%`,
  width: `${width}%`,
  height: `${height}%`,
});

interface CertificateSceneProps {
  variant: Variant;
  /** Shows a flag on top, as an example of an extra detail. */
  withFlag: boolean;
  /** The large scene in place of the product photo; otherwise it sits above the options on phones. */
  wide?: boolean;
}

/** A mountain of the chosen size in a room, next to a mug and a phone with the greeting. */
export function CertificateScene({ variant, withFlag, wide = false }: CertificateSceneProps) {
  const base = getVariants("sertifikat").find(({ gora, card }) => gora === variant.gora && !card);
  const shown = mountains.find(({ id }) => id === base?.id) ?? mountains[0];
  const size = (variant.gora ?? "").replaceAll(" ", "\u00a0").replace(",\u00a0", ", ");
  const sizesOf = ([, , width]: Box) =>
    wide
      ? `(min-width: 1024px) ${Math.ceil(0.56 * width)}vw, ${Math.ceil(0.5 * width)}vw`
      : `${Math.ceil(width)}vw`;

  return (
    <figure className={cn("cs", wide ? "cs-wide" : "cs-slim")}>
      <div data-route-start={wide || undefined} className="cs-win" aria-hidden>
        <div className="cs-photo">
          <Image
            src="/sites/tabyldy/img/cert/komnata.webp"
            alt=""
            fill
            sizes={wide ? "(min-width: 1024px) 56vw, 50vw" : "100vw"}
            draggable={false}
          />
          {mountains.map(({ id, box, flag, width, height }) => {
            const [left, top, boxWidth, boxHeight] = box;
            const [flagLeft, flagTop, flagWidth, flagHeight] = flag;
            return (
              <div
                key={id}
                className="cs-gora"
                data-on={id === shown.id || undefined}
                style={{
                  ...place(box),
                  transformOrigin: `${((BASE.x - left) / boxWidth) * 100}% ${((BASE.y - top) / boxHeight) * 100}%`,
                  transform: `scale(${(shown.width / width).toFixed(4)}, ${(shown.height / height).toFixed(4)})`,
                }}
              >
                <Image
                  src={`/sites/tabyldy/img/cert/gora-${id}.webp`}
                  alt=""
                  fill
                  sizes={sizesOf(box)}
                  draggable={false}
                />
                <div
                  className="cs-flag"
                  data-on={withFlag || undefined}
                  style={place([
                    ((flagLeft - left) / boxWidth) * 100,
                    ((flagTop - top) / boxHeight) * 100,
                    (flagWidth / boxWidth) * 100,
                    (flagHeight / boxHeight) * 100,
                  ])}
                >
                  <Image
                    src={`/sites/tabyldy/img/cert/flag-${id}.webp`}
                    alt=""
                    fill
                    sizes="120px"
                    draggable={false}
                  />
                </div>
              </div>
            );
          })}
          <div className="cs-kh" data-on={variant.card || undefined} style={place(CARD)}>
            <Image
              src="/sites/tabyldy/img/cert/kh.webp"
              alt=""
              fill
              sizes={sizesOf(CARD)}
              draggable={false}
            />
          </div>
          <div className="cs-tel" style={place(PHONE)}>
            <Image
              src="/sites/tabyldy/img/cert/tel.webp"
              alt=""
              fill
              sizes={sizesOf(PHONE)}
              draggable={false}
            />
          </div>
          <span
            className="cs-tag cs-own"
            data-on={withFlag || undefined}
            style={{ right: `${100 - shown.flag[0] + 1.5}%`, top: `${shown.flag[1] - 0.4}%` }}
          >
            Например, флажок
          </span>
        </div>
        <span className="cs-tag cs-size num">{size}</span>
      </div>
      <figcaption className="micro">Так это выглядит, картинка. Кружка 9,5 см.</figcaption>
      <p className="sr-only" aria-live="polite">
        На картинке гора {size} рядом с кружкой и телефон с открыткой
        {variant.card && ", картхолдер"}
        {withFlag && ", на вершине для примера человечек с флажком"}.
      </p>
    </figure>
  );
}
