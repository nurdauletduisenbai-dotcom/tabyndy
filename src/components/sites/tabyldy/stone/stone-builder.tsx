"use client";

import Link from "next/link";
import { type ChangeEvent, type DragEvent, type ReactNode, useRef, useState } from "react";
import { BottomBar } from "../bottom-bar";
import { peaks } from "../data/peaks";
import { formatPrice, getProduct, getVariants, tierLabels } from "../data/products";
import { GoraStage, type GoraStageHandle } from "../gora/gora-stage";
import {
  engravingFor,
  FIRST_LINE_MAX,
  hasRoute,
  type Height,
  parseSetup,
  type Pick,
  pickKey,
  pickName,
  SECOND_LINE_MAX,
  setupSearch,
  type Stone,
  type StoneSetup,
} from "../gora/pick";
import type { Relief } from "../gora/relief";
import { GreetingBadge } from "../greeting/greeting-badge";
import { useSearch } from "../lib/search";
import { capitalize, keepPrepositions } from "../lib/typography";
import { useOrder } from "../order/order-context";
import type { OrderRow } from "../order/order-draft";
import { PriceLine } from "../price-line";
import { PeakSearch } from "./peak-search";
import { readRoute, ROUTE_FILES } from "./route-file";
import { ShareSetup } from "./share-setup";

const SLUG = "kamennaya-vershina";
const PATH = `/podarki/${SLUG}`;

type SizeId = Height | "s15";

const sizes: { id: SizeId; label: string; about: string }[] = [
  { id: "normal", label: "Малая", about: "Гора 12 × 12 см, высота 5 см. Плита 15 × 15 см." },
  { id: "tall", label: "Повыше", about: "Гора 12 × 12 см, высота 7 см. Плита 15 × 15 см." },
  {
    id: "s15",
    label: "Средняя",
    about: "Гора 15 × 15 см. На превью стоит малая, точный размер покажем до печати.",
  },
  { id: "big", label: "Большая", about: "Гора 18,5 × 18,5 см, высота 11 см. Плита 22 × 22 см." },
];

const stones: { id: Stone; label: string; inOrder: string }[] = [
  { id: "grey", label: "Серая", inOrder: "серая" },
  { id: "black", label: "Чёрная", inOrder: "чёрная, срок уточнить" },
];

/** Choices made here on top of what a shared link asks for; another link starts afresh. */
function useStoneSetup() {
  const search = useSearch().toString();
  const [seen, setSeen] = useState(search);
  const [changes, setChanges] = useState<Partial<StoneSetup>>({});
  if (search !== seen) {
    setSeen(search);
    setChanges({});
  }
  const change = (next: Partial<StoneSetup>) => setChanges((current) => ({ ...current, ...next }));
  return { setup: { ...parseSetup(search), ...(search === seen ? changes : {}) }, change };
}

function Choices({ legend, children, note }: { legend: string; children: ReactNode; note?: ReactNode }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="micro mb-3">{legend}</legend>
      <div className="chips">{children}</div>
      {note}
    </fieldset>
  );
}

function Chip({
  isChosen,
  onChoose,
  children,
}: {
  isChosen: boolean;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="chip" aria-pressed={isChosen} onClick={onChoose}>
      {children}
    </button>
  );
}

/** Six prepared peaks, plus the one found or uploaded by the visitor. */
function MountainChips({ pick, onPick }: { pick: Pick; onPick: (pick: Pick) => void }) {
  return (
    <div className="grid gap-3">
      <span className="micro" id="mountain-label">
        Гора
      </span>
      <div className="chips" role="group" aria-labelledby="mountain-label">
        {peaks.map((place) => (
          <Chip
            key={place.id}
            isChosen={pick.kind === "place" && pick.place.id === place.id}
            onChoose={() => onPick({ kind: "place", place })}
          >
            {place.chip ?? place.short}
          </Chip>
        ))}
        {pick.kind !== "place" && (
          <button type="button" className="chip max-w-full" aria-pressed>
            <span className="truncate">{pick.kind === "track" ? pick.file.name : pick.name}</span>
          </button>
        )}
      </div>
    </div>
  );
}

/** Any mountain or the visitor's own route, engraved lines, size and stone, live on the table. */
export function StoneBuilder() {
  const product = getProduct(SLUG);
  const variants = getVariants(SLUG);
  const order = useOrder();
  const { setup, change } = useStoneSetup();
  const [built, setBuilt] = useState<{ key: string; relief: Relief } | null>(null);
  const [isFileWrong, setIsFileWrong] = useState(false);
  const [isDraggedOver, setIsDraggedOver] = useState(false);
  const stage = useRef<GoraStageHandle>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const { pick, height, isMiddle, stone, route } = setup;
  const relief = built?.key === pickKey(pick) ? built.relief : null;
  const suggested = engravingFor(pick, relief?.facts ?? null, route);
  const line1 = setup.line1 ?? suggested[0];
  const line2 = setup.line2 ?? suggested[1];
  const size: SizeId = isMiddle ? "s15" : height;
  const variant = variants.find(({ id }) => id === size) ?? variants[0];
  const when = variant.when ?? (stone === "black" ? "срок скажем в чате" : undefined);
  const name = pickName(pick);
  const canShowRoute = hasRoute(pick);
  const priced = { ...product, price: variant.price, priceFrom: false };
  const search = setupSearch(setup);
  const sharePath = search === null ? null : `${PATH}?${search}`;

  const choosePick = (next: Pick) => {
    setIsFileWrong(false);
    // New mountain, new suggested lines.
    change({ pick: next, line1: null, line2: null, ...(next.kind === "track" && { route: true }) });
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      choosePick(await readRoute(file));
    } catch {
      setIsFileWrong(true);
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDraggedOver(false);
    void openFile(event.dataTransfer.files[0]);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    void openFile(event.target.files?.[0]);
    // The same file can be chosen again.
    event.target.value = "";
  };

  const openOrder = async () => {
    const picture = await stage.current?.snapshot(name).catch(() => null);
    const details: OrderRow[] = [
      { label: "Гора", value: name },
      { label: "Линия маршрута", value: canShowRoute && route ? "да" : "нет" },
      { label: "Надпись", value: [line1, line2].filter(Boolean).join(" / ") },
      { label: "Плита", value: stones.find(({ id }) => id === stone)?.inOrder ?? "" },
    ];
    if (sharePath) details.push({ label: "Превью", value: new URL(sharePath, window.location.origin).href });
    const files = pick.kind === "track" ? [pick.file] : [];
    if (picture) files.push(new File([picture], "vershina-prevyu.jpg", { type: "image/jpeg" }));
    order.open({ product: SLUG, variant: variant.id, details, when, inscription: line1, files });
  };

  return (
    <div className="grid items-start gap-x-6 md:grid-cols-12">
      <div className="sticky top-(--header-h) z-20 -mx-[var(--margin)] bg-paper md:top-[calc(var(--header-h)+1.5rem)] md:col-span-6 md:mx-0 lg:col-span-7">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggedOver(true);
          }}
          onDragLeave={() => setIsDraggedOver(false)}
          onDrop={onDrop}
        >
          <GoraStage
            ref={stage}
            pick={pick}
            height={height}
            stone={stone}
            line1={line1}
            line2={line2}
            route={route}
            priority
            sizes="(min-width: 768px) 1600px, 300vw"
            className="h-[44svh] min-h-[280px] md:h-[min(86svh-var(--header-h),720px)] md:rounded-tile"
            onRelief={(key, next) => setBuilt({ key, relief: next })}
          >
            {isDraggedOver && <div className="gora-drop">Отпустите файл маршрута</div>}
          </GoraStage>
        </div>
      </div>

      <div className="grid gap-8 pt-8 md:col-span-6 md:pt-0 md:pl-10 lg:col-span-5 lg:pl-14">
        <div className="grid gap-4">
          <h1 className="t-2">{keepPrepositions(product.name)}</h1>
          <p className="lead">
            Выберите гору или загрузите свой маршрут. Увидите её у себя на столе.
          </p>
          <div className="mt-1 grid gap-1">
            <PriceLine product={product} price={variant.price} when={when} className="text-[1.25rem]" />
            <span className="micro">{capitalize(tierLabels[product.tier])}</span>
          </div>
          <GreetingBadge className="w-fit" />
        </div>

        <div className="grid gap-5">
          <MountainChips pick={pick} onPick={choosePick} />
          <PeakSearch onPick={choosePick} />
          <div className="grid justify-items-start gap-2">
            <button type="button" className="btn btn-2" onClick={() => fileInput.current?.click()}>
              Загрузить свой маршрут
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={ROUTE_FILES}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={onFile}
            />
            <p className="micro m-0">
              GPX, TCX или KML. Файл открывается у вас, на сайт он уйдёт только с заявкой.
            </p>
            <p className="small m-0">
              Готовите сюрприз и файла нет? Выберите вершину, куда этот человек ходит, или пришлите нам в
              чат ссылку на тренировку в Strava.
            </p>
          </div>
          {canShowRoute && (
            <Choices legend="Маршрут на горе">
              <Chip isChosen={route} onChoose={() => change({ route: true })}>
                Показать
              </Chip>
              <Chip isChosen={!route} onChoose={() => change({ route: false })}>
                Без маршрута
              </Chip>
            </Choices>
          )}
          <div aria-live="polite" className="empty:hidden">
            {isFileWrong && (
              <p className="field-error m-0">В файле нет точек маршрута. Подойдёт GPX, TCX или KML.</p>
            )}
            {!isFileWrong && relief?.isFlat && (
              <p className="small m-0">
                Здесь почти ровно, гора выйдет низкой. Для такого маршрута лучше{" "}
                <Link href="/beg" className="link text-ink">
                  карта забега
                </Link>
                .
              </p>
            )}
            {!isFileWrong && relief && !canShowRoute && (
              <p className="small m-0">
                Гора пока без тропы. Загрузите маршрут, и она появится красной линией.
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4">
          <div className="field">
            <label htmlFor="stone-line-1">Надпись на передней стенке</label>
            <input
              id="stone-line-1"
              value={line1}
              maxLength={FIRST_LINE_MAX}
              autoComplete="off"
              autoCapitalize="characters"
              enterKeyHint="done"
              onChange={(event) => change({ line1: event.target.value.toUpperCase() })}
            />
          </div>
          <div className="field">
            <label htmlFor="stone-line-2">Вторая строка</label>
            <input
              id="stone-line-2"
              value={line2}
              maxLength={SECOND_LINE_MAX}
              autoComplete="off"
              enterKeyHint="done"
              onChange={(event) => change({ line2: event.target.value })}
            />
            <span className="field-hint">Имя, дата или километры. Написание проверим до печати.</span>
          </div>
        </div>

        <div className="grid gap-6">
          <Choices
            legend="Размер"
            note={
              <p className="micro m-0" aria-live="polite">
                {sizes.find(({ id }) => id === size)?.about}
              </p>
            }
          >
            {sizes.map(({ id, label }) => (
              <Chip
                key={id}
                isChosen={id === size}
                onChoose={() =>
                  change(id === "s15" ? { height: "normal", isMiddle: true } : { height: id, isMiddle: false })
                }
              >
                {label} · {formatPrice({ price: variants.find((item) => item.id === id)?.price ?? 0 })}
              </Chip>
            ))}
          </Choices>
          <Choices
            legend="Каменная плита"
            note={
              stone === "black" && (
                <p className="micro m-0" role="status">
                  Чёрную плиту ждём от поставщика.
                </p>
              )
            }
          >
            {stones.map(({ id, label }) => (
              <Chip key={id} isChosen={id === stone} onChoose={() => change({ stone: id })}>
                {label}
              </Chip>
            ))}
          </Choices>
        </div>

        <div className="grid justify-items-start gap-4">
          <button
            type="button"
            className="btn hidden md:inline-flex"
            onClick={openOrder}
            aria-haspopup="dialog"
          >
            Заказать такую
          </button>
          <ShareSetup
            title={`${name}, каменная вершина`}
            text={`${name} на столе. Гору можно покрутить:`}
            path={sharePath}
          >
            Это превью: комната на картинке, гора в 3D. Живой оттенок камня отличается.
          </ShareSetup>
          <p className="micro m-0">
            Вершины и тропы: © участники OpenStreetMap. Рельеф: Terrain Tiles.
          </p>
        </div>
      </div>

      <BottomBar product={priced} when={when} label="Заказать такую" onAction={openOrder} />
    </div>
  );
}
