import { LETTERS, WORD_END } from "./data/logo-glyphs";

/**
 * Motion of the header wordmark. Scrolling down pulls the six letters into the "Т", which is
 * hit, tilts and settles as "Т."; scrolling back up springs them out one after another.
 * All distances are in font units, times in milliseconds unless noted.
 */

const COUNT = LETTERS.length;
const NODES_PER_LETTER = 8;
const NODES = COUNT * NODES_PER_LETTER;
const STEP_MS = 0.5;
const WIND_UP_MS = 100;
const FRICTION = 0.25;

/** Left edge of every letter, then the right edge of the word. */
const STOPS = [...LETTERS.map((letter) => letter.x), WORD_END];
const START = STOPS[0];

const TEE_CENTER = 502.75;
const DOT_REST_X = 1317.6;
const DOT_IMPACT_X = 1197.85;
const COLLAPSED_ZOOM = 1.38;
const EXPAND_STAGGER = 34;
const EXPAND_MS = 620 + EXPAND_STAGGER * COUNT;
const SETTLE_MS = 900;

/** The "б" is taller than the rest, so it squashes to the common letter height. */
const SQUASHED_HEIGHT = LETTERS.map((_, index) => (index === 1 ? 1020 / 1470 : 1));

export interface LogoPose {
  scales: number[];
  speeds: number[];
  tilt: number;
  squash: number;
  shift: number;
  dotX: number;
  dotHop: number;
  dotSquash: number;
  fade: number;
  zoom: number;
}

const zeros: number[] = Array(COUNT).fill(0);

export const EXPANDED: LogoPose = {
  scales: Array(COUNT).fill(1),
  speeds: zeros,
  tilt: 0,
  squash: 0,
  shift: 0,
  dotX: DOT_REST_X,
  dotHop: 0,
  dotSquash: 0,
  fade: 1,
  zoom: 1,
};

export const COLLAPSED: LogoPose = { ...EXPANDED, scales: zeros, zoom: COLLAPSED_ZOOM };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const clamp01 = (value: number) => clamp(value, 0, 1);
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Step response of a damped spring, `t` in seconds. */
function spring(t: number, frequency: number, damping: number) {
  if (t <= 0) return 0;
  const damped = frequency * Math.sqrt(1 - damping * damping);
  return (
    1 -
    Math.exp(-damping * frequency * t) *
      (Math.cos(damped * t) + ((damping * frequency) / damped) * Math.sin(damped * t))
  );
}

/** Where a point of the full-width word lands once each letter is scaled. */
function mapX(x: number, scales: number[]) {
  let at = START;
  for (let i = 0; i < COUNT; i++) {
    if (x <= STOPS[i]) break;
    at += (Math.min(x, STOPS[i + 1]) - STOPS[i]) * scales[i];
  }
  return at;
}

/** A chain of masses and springs, one end fixed to the "Т", that is wound up and let go. */
class LetterCrush {
  private time = 0;
  private simulated = 0;
  private x: number[] = [START];
  private v: number[] = Array(NODES + 1).fill(0);
  private mass: number[];
  private natural: number[] = [];
  private initial: number[] = [];
  private rest: number[] = [];
  private minimum: number[] = [];
  private stuck: boolean[] = Array(NODES).fill(false);
  private endStart: number;
  private windDistance: number;
  private pileWidth: number;
  private lastEndSpeed = 0;

  impactAt: number | null = null;
  impactSpeed = 0;
  impactScales = zeros;
  impactSpeeds = zeros;

  constructor(scales: number[]) {
    for (let node = 0; node < NODES; node++) {
      const letter = Math.floor(node / NODES_PER_LETTER);
      const natural = (STOPS[letter + 1] - STOPS[letter]) / NODES_PER_LETTER;
      const length = Math.max(0, scales[letter]) * natural;
      this.natural.push(natural);
      this.initial.push(length);
      this.rest.push(Math.min(0.04 * natural, length));
      this.minimum.push(Math.min(0.022 * natural, length));
      this.x.push(this.x[node] + length);
    }
    this.mass = this.x.map((_, node) => {
      if (node === 0) return Infinity;
      if (node === NODES) return this.natural[node - 1] / 2 + 450;
      return (this.natural[node - 1] + this.natural[node]) / 2;
    });
    this.endStart = this.x[NODES];
    const width = this.endStart - START;
    const restWidth = this.rest.reduce((sum, length) => sum + length, 0);
    this.pileWidth = this.minimum.reduce((sum, length) => sum + length, 0);
    this.windDistance = 0.035 * width;
    if (width <= 1.15 * restWidth + 1) this.hit(0);
  }

  get sinceStart() {
    return this.time;
  }

  get done() {
    return this.impactAt !== null && this.time - this.impactAt >= SETTLE_MS;
  }

  advance(elapsed: number) {
    this.time += clamp(elapsed, 0, 100);
    while (this.impactAt === null && this.simulated + STEP_MS <= this.time) this.step();
  }

  scales() {
    return STOPS.slice(1).map((stop, i) =>
      Math.max(0, (this.x[(i + 1) * NODES_PER_LETTER] - this.x[i * NODES_PER_LETTER]) / (stop - STOPS[i])),
    );
  }

  speeds() {
    return zeros.map((_, letter) => {
      let sum = 0;
      for (let node = 0; node <= NODES_PER_LETTER; node++) sum += this.v[letter * NODES_PER_LETTER + node];
      return sum / (NODES_PER_LETTER + 1);
    });
  }

  private hit(speed: number) {
    this.impactAt = this.simulated;
    this.impactSpeed = speed;
    this.impactScales = this.scales();
    this.impactSpeeds = this.speeds();
  }

  private step() {
    const { x, v, mass, natural, stuck } = this;
    const winding = this.simulated < WIND_UP_MS;
    const pull = winding ? 0 : clamp01((this.simulated - WIND_UP_MS) / 300) ** 3;
    const stiffness = 12e3 * (0.025 + 0.975 * pull);
    const damping = 0.005 * Math.sqrt(stiffness) * 8;
    const drag = winding ? 0.975 : 1;

    const force: number[] = Array(NODES + 1).fill(0);
    for (let i = 0; i < NODES; i++) {
      const target = winding ? this.initial[i] : this.rest[i];
      const tension =
        (stiffness / natural[i]) * (x[i + 1] - x[i] - target) + damping * (v[i + 1] - v[i]);
      force[i + 1] -= tension;
      force[i] += tension;
    }

    for (let i = 1; i <= NODES; i++) {
      if (i === NODES && winding) continue;
      let acceleration = force[i] / mass[i];
      if (stuck[i - 1] || (i < NODES && stuck[i])) {
        v[i] = v[i] * drag + STEP_MS * acceleration;
      } else {
        if (v[i] === 0 && Math.abs(acceleration) < FRICTION) continue;
        acceleration -= FRICTION * Math.sign(v[i] || acceleration);
        const next = v[i] * drag + STEP_MS * acceleration;
        v[i] = v[i] !== 0 && Math.sign(next) !== Math.sign(v[i]) ? 0 : next;
      }
      x[i] += STEP_MS * v[i];
    }

    if (winding) {
      const t = Math.min(1, (this.simulated + STEP_MS) / WIND_UP_MS);
      x[NODES] = this.endStart + this.windDistance * Math.sin((Math.PI / 2) * t);
      v[NODES] = t < 1 ? ((this.windDistance * Math.PI) / 200) * Math.cos((Math.PI / 2) * t) : 0;
    }

    const endSpeed = v[NODES];
    this.resolveContacts(winding);
    this.simulated += STEP_MS;
    const piled = x[NODES] - START <= 1.05 * this.pileWidth + 2;
    if (!winding && (piled || this.simulated > 1e3)) this.hit(Math.max(-endSpeed, -this.lastEndSpeed, 0));
    else this.lastEndSpeed = endSpeed;
  }

  /** Segments cannot pass through each other; once crushed they stay together. */
  private resolveContacts(winding: boolean) {
    const { x, v, mass, stuck, natural, minimum } = this;
    for (let pass = 0; pass < 12; pass++) {
      let settled = true;
      for (let n = 0; n < NODES; n++) {
        const i = pass % 2 ? NODES - 1 - n : n;
        const length = x[i + 1] - x[i];
        if (!winding && !stuck[i] && length < 0.2 * natural[i]) stuck[i] = true;
        const gap = length - minimum[i];
        if (gap >= -1e-6 && !(stuck[i] && gap > 1e-6)) continue;
        settled = false;
        if (i === 0) {
          x[1] = START + minimum[0];
          v[1] = stuck[0] ? 0 : Math.max(v[1], 0);
          continue;
        }
        const total = mass[i] + mass[i + 1];
        x[i] += (gap * mass[i + 1]) / total;
        x[i + 1] -= (gap * mass[i]) / total;
        if (stuck[i] || v[i + 1] < v[i]) {
          v[i] = v[i + 1] = (mass[i] * v[i] + mass[i + 1] * v[i + 1]) / total;
        }
      }
      if (settled) break;
    }
    for (let i = 1; i <= NODES; i++) if (x[i] < x[i - 1]) x[i] = x[i - 1];
  }
}

/** Height of the dot's three shrinking bounces, `t` in seconds. */
function bounce(t: number, power: number) {
  let start = 0;
  let length = 0.12;
  let height = 165 * power;
  for (let i = 0; i < 3; i++) {
    if (t < start + length) {
      const phase = (t - start) / length;
      return 4 * height * phase * (1 - phase);
    }
    start += length;
    length *= 0.45;
    height *= 0.2025;
  }
  return 0;
}

const ZOOM_DAMPING = 0.5;
const ZOOM_FREQUENCY = Math.PI / (Math.atan(21 / 5.2) / 21) / Math.sqrt(1 - ZOOM_DAMPING ** 2);

function crushPose(crush: LetterCrush, from: LogoPose): LogoPose {
  const elapsed = crush.sinceStart;
  const fadeOut = Math.exp(-elapsed / 60);

  if (crush.impactAt === null) {
    return {
      scales: crush.scales(),
      speeds: crush.speeds(),
      tilt: from.tilt * fadeOut,
      squash: from.squash * fadeOut,
      shift: from.shift * fadeOut,
      dotX: lerp(DOT_IMPACT_X, from.dotX, fadeOut),
      dotHop: from.dotHop * fadeOut,
      dotSquash: from.dotSquash * fadeOut,
      fade: 1 - (1 - from.fade) * fadeOut,
      zoom: lerp(1, from.zoom, fadeOut),
    };
  }

  const t = (elapsed - crush.impactAt) / 1e3;
  const power = clamp(crush.impactSpeed / 68.6, 0, 1.15);
  const onset = 1 - Math.exp(-250 * t);
  const absorbed = smooth(clamp01((1e3 * t) / 45));
  return {
    scales: crush.impactScales.map((scale) => scale * (1 - absorbed)),
    speeds: crush.impactSpeeds.map((speed) => speed * (1 - absorbed) ** 2),
    tilt: -19 * power * Math.exp(-5.2 * t) * Math.sin(21 * t),
    squash: 0.13 * power * onset * Math.exp(-16 * t) * Math.cos(30 * t),
    shift: -12 * power * Math.E * 35 * t * Math.exp(-35 * t),
    dotX: lerp(lerp(DOT_REST_X, DOT_IMPACT_X, power), DOT_REST_X, spring(t, 26, 0.42)),
    dotHop: bounce(t, power),
    dotSquash: 0.3 * power * onset * Math.exp(-20 * t) * Math.cos(34 * t),
    fade: 1 - absorbed,
    zoom: 1 + (COLLAPSED_ZOOM - 1) * spring(t, ZOOM_FREQUENCY, ZOOM_DAMPING),
  };
}

function expandPose(elapsed: number, from: LogoPose): LogoPose {
  const fadeOut = Math.exp(-elapsed / 70);
  return {
    scales: from.scales.map((scale, i) => lerp(scale, 1, spring((elapsed - EXPAND_STAGGER * i) / 1e3, 24, 0.62))),
    speeds: from.speeds.map((speed) => speed * fadeOut),
    tilt: from.tilt * fadeOut,
    squash: from.squash * fadeOut,
    shift: from.shift * fadeOut,
    dotX: lerp(from.dotX, DOT_REST_X, 1 - fadeOut),
    dotHop: from.dotHop * fadeOut,
    dotSquash: from.dotSquash * fadeOut,
    fade: 1 - (1 - from.fade) * fadeOut,
    zoom: lerp(1, from.zoom, Math.exp(-elapsed / 90)),
  };
}

/** Runs one transition from the current pose; returns a function that stops it. */
export function animateLogo(from: LogoPose, collapse: boolean, draw: (pose: LogoPose) => void) {
  const startedAt = performance.now();
  const crush = collapse ? new LetterCrush(from.scales) : null;
  let previous = startedAt;
  let frame = 0;

  const tick = (now: number) => {
    if (crush) {
      crush.advance(now - previous);
      previous = now;
      if (crush.done) return draw(COLLAPSED);
      draw(crushPose(crush, from));
    } else {
      const elapsed = now - startedAt;
      if (elapsed >= EXPAND_MS) return draw(EXPANDED);
      draw(expandPose(elapsed, from));
    }
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export interface LogoShapes {
  tee: SVGGElement;
  letters: SVGPathElement[];
  underline: SVGPathElement;
  dot: SVGEllipseElement;
}

/** Writes a pose to the SVG. The dot travels from the end of the underline to the foot of the "Т". */
export function drawLogo({ tee, letters, underline, dot }: LogoShapes, pose: LogoPose) {
  const { scales, zoom } = pose;
  const offset = 457.5 * (zoom - 1);

  letters.forEach((letter, i) => {
    const width = Math.max(scales[i], 1e-4);
    const stretched = clamp(width ** -0.3, 0.9, 1.18);
    const height = lerp(SQUASHED_HEIGHT[i], stretched, clamp01((width - 0.05) / 0.25));
    const skew = clamp(0.2 * pose.speeds[i], -10, 10);
    letter.setAttribute(
      "transform",
      `translate(${(mapX(STOPS[i], scales) + offset).toFixed(1)} 0) skewX(${skew.toFixed(2)}) scale(${width.toFixed(4)} ${(-height).toFixed(4)})`,
    );
    letter.style.opacity = String(pose.fade * clamp01(scales[i] / 0.01));
  });

  const last = scales[COUNT - 1];
  const left = mapX(7482.2, scales) + offset;
  const slope = mapX(7766.1, scales) + offset;
  const right = mapX(9595, scales) + offset;
  underline.setAttribute(
    "d",
    `M ${left.toFixed(1)} 379 L ${slope.toFixed(1)} 229 H ${right.toFixed(1)} V 379 Z`,
  );
  underline.style.opacity = String(clamp01((last - 0.03) / 0.27));

  const out = clamp01((last - 0.03) / 0.37);
  const outSmooth = smooth(out);
  const radius = lerp(237.6, 190, outSmooth);
  const nearTee = Math.max(pose.dotX, mapX(WORD_END, scales) + radius);
  const x = lerp(nearTee, mapX(9745, scales), out);
  const y = lerp(-237.6, 304, outSmooth) - pose.dotHop;
  const size = lerp(zoom, 1, outSmooth);
  dot.setAttribute("cx", lerp(TEE_CENTER + (x - TEE_CENTER) * zoom, x + offset, out).toFixed(1));
  dot.setAttribute("cy", (y * size).toFixed(1));
  dot.setAttribute("rx", (radius * size * (1 - pose.dotSquash)).toFixed(1));
  dot.setAttribute("ry", (radius * size * (1 + 0.7 * pose.dotSquash)).toFixed(1));

  const scaleX = zoom * (1 - pose.squash);
  const scaleY = zoom * (1 + 0.5 * pose.squash);
  tee.setAttribute(
    "transform",
    `translate(${(TEE_CENTER + pose.shift).toFixed(2)} 0) rotate(${pose.tilt.toFixed(3)}) scale(${scaleX.toFixed(4)} ${scaleY.toFixed(4)}) translate(${-TEE_CENTER} 0)`,
  );
}
