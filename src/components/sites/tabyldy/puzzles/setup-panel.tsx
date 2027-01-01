import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  type BoxKind,
  type CutIndex,
  describe,
  getPlace,
  largestCut,
  type Level,
  type PuzzleSetup,
  shapeOf,
  smallestSize,
} from "./places";
import { formatPrice } from "../data/products";
import { BOX_EXTRA, CUT_EXTRA, HEIGHT_EXTRA, sizePrices } from "./prices";
import type { Focus } from "./puzzle-scene";

const LEVELS: Level[] = [0, 1, 2];
const CUTS: CutIndex[] = [0, 1, 2, 3];
const HEIGHTS = ["Низкая", "Средняя", "Высокая"];
const BOXES: { id: BoxKind; title: string; text: string }[] = [
  { id: "karton", title: "Картонная", text: "Карта напечатана на крышке" },
  { id: "plastik", title: "Пластиковая", text: "Печатаем на 3D-принтере, карта рельефом" },
];
const BOX_TEXT_MAX = 24;

const extra = (price: number) => `+${formatPrice({ price })}`;

interface OptionsProps<T extends string | number> {
  name: string;
  title: string;
  value: T;
  options: { value: T; label: string; note?: string; price?: string; picture?: ReactNode }[];
  onChange: (value: T) => void;
  hint?: string;
}

function Options<T extends string | number>({ name, title, value, options, onChange, hint }: OptionsProps<T>) {
  return (
    <fieldset className="pz-set">
      <legend>{title}</legend>
      <div className="pz-options">
        {options.map((option) => (
          <label key={option.value} className="pz-option">
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.picture}
            <span className="pz-option-label">{option.label}</span>
            {option.note && <span className="micro">{option.note}</span>}
            {option.price && <span className="pz-price num">{option.price}</span>}
          </label>
        ))}
      </div>
      {hint && (
        <p className="micro m-0" role="status">
          {hint}
        </p>
      )}
    </fieldset>
  );
}

function Hills({ level }: { level: Level }) {
  const top = [17, 10, 2][level];
  const middle = (top + 24) / 2 + 2;
  return (
    <svg viewBox="0 0 60 26" className="h-6 w-auto" aria-hidden>
      <path fill="#8dbd74" d={`M0 26V22L16 ${middle} 27 23 34 ${top} 47 22 60 24V26Z`} />
      <path fill="#7b5748" d={`M25 ${middle + 3} 34 ${top} 42 ${middle + 3} 34 ${middle + 1}Z`} />
    </svg>
  );
}

function Towers({ level }: { level: Level }) {
  const top = [16, 9, 1][level];
  const beside = (top + 26) / 2;
  return (
    <svg viewBox="0 0 60 26" className="h-6 w-auto" aria-hidden>
      <path fill="#edc878" d={`M8 26V${beside + 1}H19V26ZM41 26V${beside - 2}H52V26Z`} />
      <path fill="#d98d52" d={`M24 26V${top}H36V26Z`} />
    </svg>
  );
}

interface SetupPanelProps {
  setup: PuzzleSetup;
  onChange: (patch: Partial<PuzzleSetup>, focus: Focus) => void;
}

/** Pieces, size, height of the relief and the box. */
export function SetupPanel({ setup, onChange }: SetupPanelProps) {
  const place = getPlace(setup.placeId);
  const { widths, cuts, aspect } = shapeOf(place);
  const isCity = place.kind === "city";
  const HeightPicture = isCity ? Towers : Hills;
  const centimetres = (mm: number) => Math.round(mm / 10);

  return (
    <div className="grid gap-5">
      <Options
        name="puzzle-cut"
        title="Сколько деталей"
        value={setup.cut}
        options={CUTS.map((cut) => ({ value: cut, label: String(cuts[cut].pieces), price: extra(CUT_EXTRA[cut]) }))}
        onChange={(cut) => onChange({ cut, size: Math.max(setup.size, smallestSize(cut)) as Level }, "cut")}
      />
      <Options
        name="puzzle-size"
        title="Размер, см"
        value={setup.size}
        options={LEVELS.map((size) => ({
          value: size,
          label: `${centimetres(widths[size])} × ${centimetres(widths[size] / aspect)}`,
          price: formatPrice({ price: sizePrices(place)[size] }),
        }))}
        onChange={(size) => onChange({ size, cut: Math.min(setup.cut, largestCut(size)) as CutIndex }, "size")}
        hint={
          setup.cut > largestCut(0) && setup.cut === largestCut(setup.size)
            ? "В меньшем размере деталей будет меньше, иначе они слишком мелкие."
            : undefined
        }
      />
      <Options
        name="puzzle-height"
        title={isCity ? "Высота домов" : "Высота гор"}
        value={setup.height}
        options={LEVELS.map((height) => ({
          value: height,
          label: HEIGHTS[height],
          note: `${describe({ ...setup, height }).totalMm} мм`,
          price: extra(HEIGHT_EXTRA[height]),
          picture: <HeightPicture level={height} />,
        }))}
        onChange={(height) => onChange({ height }, "height")}
      />
      <div className="grid gap-3">
        <label className="pz-check">
          <input
            type="checkbox"
            checked={!!setup.box}
            onChange={(event) => onChange({ box: event.target.checked ? "karton" : null }, "box")}
          />
          <span aria-hidden className="pz-check-mark" />
          Добавить коробку
        </label>
        <div className={cn("pz-fold", setup.box && "is-open")} inert={!setup.box}>
          <div className="grid gap-3 overflow-hidden">
            <div className="pz-options pz-options-box" role="radiogroup" aria-label="Какая коробка">
              {BOXES.map(({ id, title, text }) => (
                <label key={id} className="pz-option">
                  <input
                    type="radio"
                    name="puzzle-box"
                    checked={setup.box === id}
                    onChange={() => onChange({ box: id }, "box")}
                    className="sr-only"
                  />
                  <span className="pz-option-label">{title}</span>
                  <span className="micro">{text}</span>
                  <span className="pz-price num">{extra(BOX_EXTRA[id])}</span>
                </label>
              ))}
            </div>
            <div className="field">
              <label htmlFor="puzzle-box-text">Надпись на коробке</label>
              <input
                id="puzzle-box-text"
                value={setup.boxText}
                maxLength={BOX_TEXT_MAX}
                placeholder={place.name}
                autoComplete="off"
                onChange={(event) => onChange({ boxText: event.target.value }, "box")}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
