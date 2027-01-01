import { type CSSProperties, useId } from "react";
import type { RaceRoute, RouteMap } from "./data/race-routes";
import { formatPace } from "./lib/finish-time";
import { SAMPLE_NAME } from "./lib/stored-answers";

const ROUTE_RED = "#CD262C";
const ROUTE_LIGHT = "#F47A7E";
const FRAME = { width: 800, height: 1000, border: 34 };
const RELIEF = { x: 92, y: 92, w: 616, h: 528 };
const CENTER = FRAME.width / 2;
const STAT_Y = 880;
const MAT = {
  x: FRAME.border,
  y: FRAME.border,
  width: FRAME.width - 2 * FRAME.border,
  height: FRAME.height - 2 * FRAME.border,
};

/** Printed layers of the plain relief, from the lowest up. */
const LAYER_FILLS = ["#DADCDE", "#DDDFE1", "#E1E3E5", "#E4E6E8", "#E7E9EB", "#ECEEF0", "#ECEEF0", "#EFF1F3"];
const HILLS = [
  [180, 150, 300, 8],
  [560, 110, 260, 7],
  [880, 320, 280, 8],
  [420, 470, 210, 5],
  [150, 730, 200, 5],
  [770, 760, 240, 6],
];

function hillContour(cx: number, cy: number, radius: number, phase: number) {
  let path = "";
  for (let step = 0; step <= 64; step++) {
    const angle = (step / 64) * Math.PI * 2;
    const wave =
      1 +
      0.16 * Math.sin(3 * angle + phase) +
      0.09 * Math.sin(5 * angle + 1.7 * phase) +
      0.05 * Math.sin(9 * angle + 0.6 * phase);
    const x = cx + Math.cos(angle) * radius * wave * 1.15;
    const y = cy + Math.sin(angle) * radius * wave;
    path += `${step ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${path}Z`;
}

/** Contour lines for races whose city map is not drawn yet. The same on every render. */
const contours = (() => {
  let seed = 7;
  const random = () => (seed = (16807 * seed) % 0x7fffffff) / 0x7fffffff;
  return HILLS.flatMap(([cx, cy, radius, layers]) => {
    const phase = 6 * random();
    return Array.from({ length: layers }, (_, layer) => {
      const left = 1 - layer / layers;
      return {
        layer,
        path: hillContour(
          cx + 6 * layer * Math.cos(phase),
          cy + 5 * layer * Math.sin(phase),
          radius * left * left * 0.95 + 0.06 * radius,
          phase + 0.35 * layer,
        ),
        fill: LAYER_FILLS[Math.min(layer, 7)],
      };
    });
  }).sort((a, b) => a.layer - b.layer);
})();

function routeBounds(path: string) {
  const numbers = path.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(1, Math.max(...xs) - Math.min(...xs)),
    h: Math.max(1, Math.max(...ys) - Math.min(...ys)),
    start: { cx: xs[0], cy: ys[0] },
    end: { cx: xs[xs.length - 1], cy: ys[ys.length - 1] },
  };
}

interface DrawingProps {
  path: string;
  /** Address of an effect defined for this drawing. */
  effect: (part: string) => string;
  /** Classes that trace the line when it first appears. */
  drawn: { pathLength?: number; className?: string };
}

/** The route over a relief of the city. The map keeps its proportions and is centred in the frame. */
function CityMap({ map, path, effect, drawn }: DrawingProps & { map: RouteMap }) {
  const scale = Math.min(RELIEF.w / map.w, RELIEF.h / map.h);
  const box = {
    x: RELIEF.x + (RELIEF.w - map.w * scale) / 2,
    y: RELIEF.y + (RELIEF.h - map.h * scale) / 2,
    width: map.w * scale,
    height: map.h * scale,
  };
  const { stroke, ball } = map;
  const { start } = routeBounds(path);
  return (
    <>
      <rect {...box} fill="#EAECEE" filter={effect("tile")} />
      <svg {...box} viewBox={`${map.x} ${map.y} ${map.w} ${map.h}`}>
        <image href={map.src} x={map.x} y={map.y} width={map.w} height={map.h} preserveAspectRatio="none" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path {...drawn} d={path} stroke={ROUTE_RED} strokeWidth={stroke} filter={effect("rib")} />
          <path
            {...drawn}
            d={path}
            stroke={ROUTE_LIGHT}
            strokeWidth={0.28 * stroke}
            opacity=".45"
            transform={`translate(${-0.14 * stroke} ${-0.18 * stroke})`}
          />
        </g>
        <circle {...start} r={ball} fill={ROUTE_RED} filter={effect("rib")} />
        <circle
          cx={start.cx - 0.3 * ball}
          cy={start.cy - 0.35 * ball}
          r={0.35 * ball}
          fill="#fff"
          opacity=".28"
        />
      </svg>
    </>
  );
}

const PLAIN = { w: 1000, h: 858 };

const plainScale = (path: string) => {
  const bounds = routeBounds(path);
  return Math.min((0.72 * PLAIN.w) / bounds.w, (0.72 * PLAIN.h) / bounds.h);
};

/** The route over a made-up relief, scaled to fill the frame. */
function PlainRelief({ path, effect, drawn }: DrawingProps) {
  const bounds = routeBounds(path);
  const scale = plainScale(path);
  const left = PLAIN.w / 2 - (bounds.x + bounds.w / 2) * scale;
  const top = PLAIN.h / 2 - (bounds.y + bounds.h / 2) * scale;
  const area = { x: RELIEF.x, y: RELIEF.y, width: RELIEF.w, height: RELIEF.h };
  return (
    <>
      <svg {...area} viewBox={`0 0 ${PLAIN.w} ${PLAIN.h}`} preserveAspectRatio="xMidYMid slice">
        <rect width={PLAIN.w} height={PLAIN.h} fill="#E2E4E6" />
        <g filter={effect("step")}>
          {contours.map(({ path: contour, fill }) => (
            <path key={contour} d={contour} fill={fill} />
          ))}
        </g>
        <rect width={PLAIN.w} height={PLAIN.h} fill={effect("light")} />
        <g transform={`translate(${left.toFixed(1)} ${top.toFixed(1)}) scale(${scale.toFixed(4)})`}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path {...drawn} d={path} stroke={ROUTE_RED} strokeWidth={13 / scale} filter={effect("lift")} />
            <path
              {...drawn}
              d={path}
              stroke={ROUTE_LIGHT}
              strokeWidth={2.5 / scale}
              opacity=".5"
              transform={`translate(${-1 / scale} ${-1.5 / scale})`}
            />
          </g>
          <circle {...bounds.start} r={11 / scale} fill="#F6F7F8" stroke={ROUTE_RED} strokeWidth={5 / scale} />
          <circle
            {...bounds.end}
            className={drawn.className && "route-pop"}
            r={14 / scale}
            fill="#14171a"
            stroke="#F6F7F8"
            strokeWidth={4 / scale}
          />
        </g>
      </svg>
      <rect {...area} fill="none" stroke="#000" strokeOpacity=".08" />
    </>
  );
}

const columnX = (index: number) => RELIEF.x + (RELIEF.w / 6) * (1 + 2 * index);

interface FramedReliefProps {
  route: RaceRoute;
  name: string;
  time: string;
  /** Trace the route line when the picture appears. */
  draw?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The race relief in its black frame, with the visitor's name and result set below the map. */
export function FramedRelief({ route, name, time, draw = false, className, style }: FramedReliefProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (part: string) => `${part}-${uid}`;
  const ref = (part: string) => `url(#${id(part)})`;

  const engraved = (name || SAMPLE_NAME).toUpperCase();
  const nameSize = Math.min(58, RELIEF.w / (0.86 * engraved.length + 1));
  const { map, path } = route;
  const drawing = { path, effect: ref, drawn: draw ? { pathLength: 1, className: "route-draw" } : {} };
  const stats = [
    { value: time, label: "время" },
    { value: formatPace(time, route.km) || "—", label: "темп / км" },
    { value: String(Math.round(10 * route.km) / 10).replace(".", ","), label: "км" },
  ];

  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="img"
      aria-label={`Рельеф трассы ${route.title} с именем, время ${time}`}
      className={className}
      style={style}
    >
      <defs>
        <linearGradient id={id("frame")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A2A29" />
          <stop offset=".5" stopColor="#171717" />
          <stop offset="1" stopColor="#0E0E0E" />
        </linearGradient>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".32" stopColor="#fff" stopOpacity="0" />
          <stop offset=".7" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".06" />
        </linearGradient>
        <linearGradient id={id("mat-shade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".16" />
          <stop offset=".04" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        {map ? (
          <>
            <filter id={id("tile")} x="-10%" y="-10%" width="125%" height="125%">
              <feDropShadow dx="5" dy="8" stdDeviation="7" floodColor="#4d4840" floodOpacity=".32" />
            </filter>
            <filter id={id("rib")} x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow
                dx={0.22 * map.stroke}
                dy={0.3 * map.stroke}
                stdDeviation={0.18 * map.stroke}
                floodColor="#3a1010"
                floodOpacity=".45"
              />
            </filter>
          </>
        ) : (
          <>
            <linearGradient id={id("light")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".38" />
              <stop offset=".55" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#3b372f" stopOpacity=".14" />
            </linearGradient>
            <filter id={id("step")} x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="2.5" dy="3.5" stdDeviation="2.6" floodColor="#5a554c" floodOpacity=".26" />
            </filter>
            <filter id={id("lift")} x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow
                dx={3 / plainScale(path)}
                dy={5 / plainScale(path)}
                stdDeviation={3 / plainScale(path)}
                floodColor="#4a2a10"
                floodOpacity=".42"
              />
            </filter>
          </>
        )}
      </defs>

      <rect width={FRAME.width} height={FRAME.height} rx="3" fill={ref("frame")} />
      <rect
        x="1.5"
        y="1.5"
        width={FRAME.width - 3}
        height={FRAME.height - 3}
        rx="2"
        fill="none"
        stroke="#fff"
        strokeOpacity=".08"
        strokeWidth="2"
      />
      <rect {...MAT} fill="#F6F7F8" />
      <rect {...MAT} fill={ref("mat-shade")} />

      {map ? <CityMap {...drawing} map={map} /> : <PlainRelief {...drawing} />}

      <g textAnchor="middle" fill="#14171a">
        <text x={CENTER} y={700} fontSize="17" letterSpacing="5" fill="#565B61">
          {route.title.toUpperCase()}
        </text>
        <text
          key={engraved}
          className="anim-name-in display-type"
          x={CENTER}
          y={776}
          fontSize={nameSize.toFixed(1)}
          fontWeight="700"
          letterSpacing={(0.18 * nameSize).toFixed(1)}
        >
          {engraved}
        </text>
        {stats.map(({ value, label }, index) => (
          <g key={label}>
            <text x={columnX(index)} y={STAT_Y} fontSize="40" fontWeight="500" className="tabular-nums">
              {value}
            </text>
            <text x={columnX(index)} y={STAT_Y + 32} fontSize="14" letterSpacing="3.5" fill="#565B61">
              {label.toUpperCase()}
            </text>
          </g>
        ))}
      </g>
      {[0.5, 1.5].map((column) => (
        <line
          key={column}
          x1={columnX(column)}
          x2={columnX(column)}
          y1={STAT_Y - 34}
          y2={STAT_Y + 36}
          stroke="#D5D7D9"
          strokeWidth="1.5"
        />
      ))}

      <rect {...MAT} fill={ref("glass")} pointerEvents="none" />
    </svg>
  );
}
