import { DEFAULT_RACE } from "./races";

export interface RouteMap {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Width of the route line and size of the finish dot on this map. */
  stroke: number;
  ball: number;
}

export interface RaceRoute {
  title: string;
  km: number;
  kmLabel: string;
  /** The city under the route. Races without one get a plain relief. */
  map?: RouteMap;
  /** The course in a 1000 × 858 box, drawn from the race scheme or approximately. */
  path: string;
}

const routes: Record<string, RaceRoute | undefined> = {
  "almaty-marathon-2026": {
    title: "Almaty Marathon 2026",
    km: 42.195,
    kmLabel: "42,2",
    map: { src: "/sites/tabyldy/img/route/map_almaty_marathon.webp", x: 0, y: 194.5, w: 1000, h: 469.1, stroke: 10, ball: 10 },
    path: "M950.0 346.5 L657.7 373.9 L623.4 375.6 L399.6 397.2 L367.3 402.5 L352.1 406.3 L339.0 411.2 L321.0 420.7 L308.2 429.6 L294.3 442.0 L187.2 551.4 L171.2 566.2 L130.9 593.1 L117.5 601.0 L37.4 628.3 L106.8 605.1 L118.4 600.5 L130.5 593.4 L169.5 567.4 L176.9 561.6 L184.7 554.0 L276.2 460.1 L301.9 434.9 L312.8 426.1 L326.0 417.7 L339.9 410.8 L351.6 406.4 L377.5 400.6 L411.5 395.8 L622.9 375.6 L663.4 373.3 L958.8 345.7 L962.9 344.8 L963.3 339.5 L953.6 233.7 L952.5 229.9 L948.4 229.6 L749.0 248.6 L947.6 229.7 L950.7 229.5 L952.8 230.4 L956.2 262.5 L955.7 264.9 L954.6 265.5 L752.6 286.2 L954.3 265.8 L956.3 266.8 L957.1 271.1 L959.9 299.0 L959.2 301.3 L958.2 301.8 L673.2 329.2 L955.2 302.3 L959.4 302.5 L960.4 304.7 L961.6 318.5 L961.3 319.7 L959.3 320.9 L674.7 347.3 L809.9 335.3 L811.0 335.7 L811.9 338.1 L813.5 356.6 L814.7 358.6 L837.6 357.2 L840.0 357.8 L840.6 358.8 L844.7 397.1 L845.5 397.8 L848.1 398.0 L871.4 395.4",
  },
  "almaty-half-2026": {
    title: "Almaty Half Marathon 2026",
    km: 21.0975,
    kmLabel: "21,1",
    path: "M455 655 C410 640 352 612 318 560 C286 512 300 470 276 420 C250 366 262 300 318 262 C370 228 430 246 470 226 C520 200 560 168 622 186 C684 204 700 262 742 300 C786 340 806 398 780 452 C756 502 700 508 676 552 C650 600 640 650 590 672 C548 690 500 668 470 690",
  },
  "tengri-ultra-2026": {
    title: "Tengri Ultra 2026",
    km: 50,
    kmLabel: "50",
    path: "M110 770 L158 716 L150 668 L204 640 L222 588 L196 548 L248 520 L286 470 L262 426 L320 404 L352 352 L330 306 L392 290 L420 238 L466 262 L500 214 L548 236 L574 186 L622 206 L650 150 L700 176 L736 128 L780 150 L812 104 L864 118 L890 84",
  },
  "ironman-astana-2026": {
    title: "IRONMAN 70.3 Astana",
    km: 21.1,
    kmLabel: "21,1",
    path: "M150 640 C220 600 300 610 360 570 C420 530 430 470 500 450 C570 430 640 470 700 440 C770 405 790 330 850 300 C900 276 930 300 920 340 C905 400 830 420 800 470 C770 520 800 580 760 620 C710 670 620 650 560 680 C490 715 420 720 350 700 C280 680 210 690 150 640",
  },
  "turkistan-marathon-2026": {
    title: "Turkistan Marathon 2026",
    km: 42.195,
    kmLabel: "42,2",
    path: "M300 720 L300 520 C300 480 320 460 360 460 L520 460 C560 460 580 440 580 400 L580 240 C580 200 600 180 640 180 L760 180 C800 180 820 200 820 240 L820 420 C820 460 800 480 760 480 L660 480 C620 480 600 500 600 540 L600 660 C600 700 580 720 540 720 L420 720",
  },
  "city-run-2026": {
    title: "City Run Almaty 2026",
    km: 10,
    kmLabel: "10",
    map: { src: "/sites/tabyldy/img/route/map_city_run.webp", x: 98.7, y: 0, w: 802.7, h: 858, stroke: 12, ball: 11 },
    path: "M541.4 180.4 L486.4 186.2 L480.5 187.7 L478.7 190.0 L478.4 193.5 L481.1 222.0 L478.0 192.6 L476.1 188.8 L473.1 187.8 L309.7 204.2 L304.6 205.1 L302.1 206.8 L301.2 209.9 L301.3 213.8 L307.7 275.6 L308.9 280.3 L312.2 282.5 L658.7 250.5 L319.9 282.3 L311.3 284.0 L309.5 286.3 L309.3 292.6 L322.4 431.6 L323.9 439.0 L327.1 441.2 L333.5 441.1 L673.5 405.5 L335.3 440.9 L326.5 442.6 L324.5 444.8 L324.2 450.9 L335.5 585.9 L336.7 593.6 L337.8 595.2 L339.6 596.1 L345.9 596.2 L688.2 563.2 L341.0 597.0 L337.7 599.4 L337.2 604.0 L345.0 673.5 L347.9 676.2 L354.2 676.3 L696.4 644.2 L354.1 676.3 L347.9 676.1 L345.1 673.4 L343.7 664.4 L301.7 218.3 L301.5 208.0 L303.3 205.7 L309.2 204.2 L540.3 180.5",
  },
};

export const raceRoute = (slug: string): RaceRoute => routes[slug] ?? routes[DEFAULT_RACE]!;
