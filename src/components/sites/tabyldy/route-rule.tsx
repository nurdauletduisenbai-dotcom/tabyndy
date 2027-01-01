"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { RouteLine } from "./route-line";

/** A straight route line across the full width of its container. */
export function RouteRule({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className={cn("h-4", className)} aria-hidden>
      {width > 0 && (
        <RouteLine width={width} height={16} points={[[6, 8], [width - 6, 8]]} draw="view" />
      )}
    </div>
  );
}
