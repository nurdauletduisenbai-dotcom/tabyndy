import type { Shot } from "./night/night-scene";

export type Step = "hello" | "choose" | "find" | "hold" | "story" | "offer";

/** Space the panel takes: its width on the right of a wide screen, its height at the bottom of a phone. */
export interface Frame {
  isWide: boolean;
  panel: { width: number; height: number };
  stageHeight: number;
}

const WIDE_SCALE = 0.62;
/** On a phone the panel's rounded corners overlap the picture. */
const PANEL_OVERLAP = 20;

const GIANT = { distance: 300, elevation: 0.13, targetHeight: 28, atSummit: 0, turn: 0.55, anchor: 0.78 };
const PEAK = { distance: 170, elevation: 0.06, targetHeight: 40, atSummit: 1, turn: 0.75, anchor: 0.7 };

/** Where the camera stands on every step. The second slide of the story goes up to the summit. */
export function shotFor(step: Step, slide: number, { isWide, panel, stageHeight }: Frame): Shot {
  const isPeak = step === "story" && slide > 0;
  const shot = isPeak ? PEAK : GIANT;
  if (isWide) {
    const anchor = isPeak ? shot.anchor : 0.86;
    return { ...shot, anchor, scale: WIDE_SCALE, right: panel.width, bottom: 0 };
  }
  // Leaves room for the summit above the panel with the list of mountains.
  const free = stageHeight - panel.height;
  const lift = step === "choose" ? (free < 330 ? 100 : 56) : 0;
  return {
    ...shot,
    anchor: shot.anchor * (1 - lift / Math.max(free, 200)),
    scale: 1,
    right: 0,
    bottom: Math.max(panel.height - PANEL_OVERLAP, 0),
  };
}
