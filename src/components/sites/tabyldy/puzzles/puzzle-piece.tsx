import { useId } from "react";

/** A 240 × 240 piece: tabs on the top and right, sockets at the bottom and left. */
const OUTLINE =
  "M10 0H96A40 40 0 1 1 144 0H230Q240 0 240 10V96A40 40 0 1 1 240 144V230Q240 240 230 240H144A40 40 0 1 0 96 240H10Q0 240 0 230V144A40 40 0 1 0 0 96V10Q0 0 10 0Z";

/** Printed layers under the picture, from the lowest. */
const LAYERS = [
  { y: 24, fill: "#122f33" },
  { y: 18, fill: "#25565a" },
  { y: 12, fill: "#122f33" },
  { y: 6, fill: "#25565a" },
];

/** The piece from the logo: mountains with a snowy peak and the sun in the top tab. */
export function PuzzlePiece({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 -72 312 336" className={className} aria-hidden>
      <clipPath id={clip}>
        <path d={OUTLINE} />
      </clipPath>
      {LAYERS.map(({ y, fill }) => (
        <path key={y} d={OUTLINE} fill={fill} transform={`translate(0 ${y})`} />
      ))}
      <g clipPath={`url(#${clip})`}>
        <path fill="#fdf1d3" d="M-10-80H330V250H-10Z" />
        <circle cx="120" cy="-32" r="41" fill="#f6c54b" />
        <path fill="#98c7b7" d="M-10 130 50 62 100 112 188 46 250 100 290 80 330 92V250H-10Z" />
        <path fill="#53a26b" d="M30 190 120 18 150 150 130 250H-10Z" />
        <path fill="#3a7a52" d="M120 18 210 150 190 250H124L136 134Z" />
        <path fill="#fff" d="M120 18 70 96 88 90 110 112 122 92Z" />
        <path fill="#d2e2ea" d="M120 18 172 96 153 92 137 114 122 92Z" />
        <path fill="#285a45" d="M-10 192 50 164 132 200 202 142 270 112 330 98V250H-10Z" />
      </g>
    </svg>
  );
}
