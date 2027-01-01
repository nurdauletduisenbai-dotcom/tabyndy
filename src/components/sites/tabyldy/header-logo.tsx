"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LETTERS, TEE } from "./data/logo-glyphs";
import { animateLogo, COLLAPSED, drawLogo, EXPANDED, type LogoPose, type LogoShapes } from "./logo-motion";

const COLLAPSE_BELOW = 90;
const EXPAND_ABOVE = 30;

function Wordmark({ collapsed, className }: { collapsed: boolean; className: string }) {
  const tee = useRef<SVGGElement>(null);
  const letters = useRef<SVGGElement>(null);
  const underline = useRef<SVGPathElement>(null);
  const dot = useRef<SVGEllipseElement>(null);
  const pose = useRef<LogoPose>(EXPANDED);
  const drawn = useRef(false);

  useEffect(() => {
    if (!tee.current || !letters.current || !underline.current || !dot.current) return;
    const shapes: LogoShapes = {
      tee: tee.current,
      letters: Array.from(letters.current.children) as SVGPathElement[],
      underline: underline.current,
      dot: dot.current,
    };
    const draw = (next: LogoPose) => {
      pose.current = next;
      drawLogo(shapes, next);
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!drawn.current || still) {
      drawn.current = true;
      draw(collapsed ? COLLAPSED : EXPANDED);
      return;
    }
    return animateLogo(pose.current, collapsed, draw);
  }, [collapsed]);

  return (
    <svg viewBox="0 0 9935 1964" role="img" aria-label="табылды" className={className} overflow="visible">
      <g transform="translate(0 1470)">
        <g fill="#14171a">
          <g ref={tee}>
            <path transform="scale(1 -1)" d={TEE} />
          </g>
          <g ref={letters}>
            {LETTERS.map(({ x, d }) => (
              <path key={x} transform={`translate(${x} 0) scale(1 -1)`} d={d} />
            ))}
          </g>
        </g>
        <path ref={underline} fill="#E5600F" d="M 7482.2 379 L 7766.1 229 H 9595 V 379 Z" />
        <ellipse ref={dot} fill="#E5600F" cx={9745} cy={304} rx={190} ry={190} />
      </g>
    </svg>
  );
}

export function HeaderLogo() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const onScroll = () =>
      setScrolled((was) => window.scrollY > (was ? EXPAND_ABOVE : COLLAPSE_BELOW));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Link
      href="/"
      aria-label="табылды, на главную"
      className="-m-2 block p-2 md:flex-none"
      onPointerEnter={(event) => event.pointerType === "mouse" && setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <Wordmark
        collapsed={scrolled && !active}
        className="block h-[22px] w-[111.3px] sm:h-[25px] sm:w-[126.5px]"
      />
    </Link>
  );
}
