"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type Point = [x: number, y: number];

const DRAW_EASE = [0.65, 0, 0.35, 1] as const;
const POP_EASE = [0.34, 1.56, 0.64, 1] as const;
const CORNER = 32;
const MOVE = "700ms var(--ease-out)";

/** A polyline with rounded corners, as an SVG path. */
function roundedPath(points: Point[]) {
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let path = `M${at(...points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x0, y0] = points[i - 1];
    const [x, y] = points[i];
    const [x1, y1] = points[i + 1];
    const before = Math.hypot(x - x0, y - y0) || 1;
    const after = Math.hypot(x1 - x, y1 - y) || 1;
    const radius = Math.min(CORNER, before / 2, after / 2);
    path += ` L${at(x - ((x - x0) / before) * radius, y - ((y - y0) / before) * radius)}`;
    path += ` Q${at(x, y)} ${at(x + ((x1 - x) / after) * radius, y + ((y1 - y) / after) * radius)}`;
  }
  return `${path} L${at(...points[points.length - 1])}`;
}

interface RouteLineProps {
  width: number;
  height: number;
  points: Point[];
  weight?: number;
  /** Draw straight away, or once the line scrolls into view. */
  draw: "mount" | "view";
  delay?: number;
  /** A ring at the start; without it the line comes in from the edge. */
  ring?: boolean;
  className?: string;
}

/** The orange route that runs through the page: a ring at the start, a dot at the finish. */
export function RouteLine({ width, height, points, weight = 2, draw, delay = 0, ring = true, className }: RouteLineProps) {
  const still = useReducedMotion();
  const [startX, startY] = points[0];
  const [endX, endY] = points[points.length - 1];
  const trigger =
    draw === "view" && !still
      ? { whileInView: "on", viewport: { once: true, amount: 0.6 } }
      : { animate: "on" };

  return (
    <motion.svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden
      className={cn("pointer-events-none overflow-visible", className)}
      initial={still ? false : "off"}
      {...trigger}
    >
      <motion.path
        d={roundedPath(points)}
        stroke="var(--route)"
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: `d ${MOVE}` }}
        variants={{
          off: { pathLength: 0 },
          on: { pathLength: 1, transition: { duration: 1.1, ease: DRAW_EASE, delay } },
        }}
      />
      {ring && (
        <g style={{ transform: `translate(${startX}px, ${startY}px)`, transition: `transform ${MOVE}` }}>
          <circle r={5.5 - weight / 2} stroke="var(--route)" strokeWidth={weight} fill="var(--paper)" />
        </g>
      )}
      <g style={{ transform: `translate(${endX}px, ${endY}px)`, transition: `transform ${MOVE}` }}>
        <motion.circle
          r={6}
          fill="var(--route)"
          variants={{
            off: { scale: 0 },
            on: { scale: 1, transition: { duration: 0.24, ease: POP_EASE, delay: delay + 1.05 } },
          }}
        />
      </g>
    </motion.svg>
  );
}
