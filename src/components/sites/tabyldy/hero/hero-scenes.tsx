import Image from "next/image";
import { cn } from "@/lib/utils";
import { cityRun } from "../data/city-run";
import { FramedRelief } from "../framed-relief";
import { SAMPLE_NAME } from "../lib/stored-answers";
import type { SceneKey } from "./scenes";

/** Invisible point on the object where the route line ends. */
function Anchor({ className }: { className: string }) {
  return <span data-anchor aria-hidden className={cn("absolute size-px", className)} />;
}

function NameCard({ name, sub, className }: { name: string; sub: string; className: string }) {
  return (
    <span className={cn("hero-card", className)}>
      <span key={name} className="hero-card-name anim-name-in">
        {name}
      </span>
      <span className="hero-card-sub">{sub}</span>
    </span>
  );
}

function WallScene({ name }: { name: string }) {
  return (
    <div className="hero-obj">
      <FramedRelief {...cityRun} name={name} className="hero-frame" />
      <Anchor className="top-[77%] left-0" />
    </div>
  );
}

function ShelfScene({ name }: { name: string }) {
  return (
    <div className="hero-photo">
      <Image
        src="/sites/tabyldy/img/gen/shelf_statuette.jpg"
        alt="Статуэтка Большого Алматинского пика с красным треком и подписью на торце, на полке"
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover"
      />
      <NameCard
        name={name.toUpperCase()}
        sub="Большой Алматинский · 3680 м · 7,4 км"
        className="top-[75.5%] left-[15%] -rotate-4"
      />
      <Anchor className="top-[78.5%] left-[15%]" />
    </div>
  );
}

function FrameScene({ name }: { name: string }) {
  return (
    <div className="hero-photo">
      <Image
        src="/sites/tabyldy/img/gen/place_relief.jpg"
        alt="Рельеф района Алматы с отметкой места на комоде"
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover"
      />
      <NameCard name={name.toUpperCase()} sub="Здесь мы встретились" className="top-[80%] left-[26%] -rotate-2" />
      <Anchor className="top-[83%] left-[26%]" />
    </div>
  );
}

function TableScene({ name }: { name: string }) {
  const engraved = name.toUpperCase();
  return (
    <div className="hero-obj hero-obj-table">
      <div className="hero-fig">
        <Image
          src="/sites/tabyldy/img/figure_shadow.webp"
          alt=""
          width={240}
          height={450}
          unoptimized
          className="hero-fig-cast"
        />
        <span className="hero-fig-contact" aria-hidden />
        <Image
          src="/sites/tabyldy/img/figure_cut.png"
          alt="Фигурка мужчины по фото: очки, камера и кофе, 10 см"
          width={480}
          height={900}
          sizes="300px"
          className="relative h-full w-full"
        />
      </div>
      <span className="hero-plate">
        <span key={engraved} className="anim-name-in inline-block">
          {engraved}
        </span>
      </span>
      <Anchor className="top-[93%] left-[8%]" />
    </div>
  );
}

function PocketScene({ name }: { name: string }) {
  const engraved = (name || SAMPLE_NAME).toUpperCase();
  const size = Math.min(9, 19 / (0.74 * engraved.length));
  const halfWidth = (engraved.length * size * 0.74) / 2;
  return (
    <div className="hero-obj">
      <Image
        src="/sites/tabyldy/brelki/koza_karman.webp"
        alt=""
        width={1040}
        height={1300}
        sizes="(min-width: 960px) 520px, 90vw"
        className="hero-goat"
      />
      {/* The matrix lays the name flat on the tag in the photo. */}
      <svg viewBox="0 0 800 1000" className="hero-goat" role="img" aria-label="Брелок-коза, на бирке имя">
        <g transform="matrix(7.0 2.53 -2.22 5.99 584 261)">
          <text
            key={engraved}
            className="anim-name-in display-type"
            x="0"
            y={(0.35 * size).toFixed(2)}
            textAnchor="middle"
            fontSize={size.toFixed(2)}
            fontWeight="800"
            fill="#e5600f"
          >
            {engraved}
          </text>
          <rect data-anchor x={(-halfWidth - 0.6).toFixed(2)} y="0" width="0.1" height="0.1" fill="none" />
        </g>
      </svg>
    </div>
  );
}

const sceneViews = {
  wall: WallScene,
  shelf: ShelfScene,
  frame: FrameScene,
  table: TableScene,
  pocket: PocketScene,
} satisfies Record<SceneKey, unknown>;

export function SceneView({ scene, name }: { scene: SceneKey; name: string }) {
  const View = sceneViews[scene];
  return <View name={name} />;
}
