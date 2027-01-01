/** One step of a damped spring: position and speed after `dt` seconds. */
export function springStep(
  position: number,
  speed: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): [position: number, speed: number] {
  const nextSpeed = speed + ((target - position) * stiffness - speed * damping) * dt;
  return [position + nextSpeed * dt, nextSpeed];
}

export function vibrate(milliseconds: number) {
  try {
    navigator.vibrate?.(milliseconds);
  } catch {
    // Not every browser allows it.
  }
}

interface KeyControls {
  click: (pitch?: number, volume?: number) => void;
  /** Asks for the next frame. */
  wake: () => void;
}

const TAP_SECONDS = 0.11;
const CLICK_DOWN = 0.6;
const CLICK_UP = 0.45;

export interface SpringKey {
  /** 0 at rest, 1 pressed. */
  readonly travel: number;
  press: () => void;
  release: () => void;
  /** Presses and releases by itself. */
  tap: (silent?: boolean) => void;
  /** Returns whether the key is still moving. */
  step: (dt: number) => boolean;
}

/** A key on a printed spring: it clicks on the way down and, more quietly, on the way up. */
export function createKey({ click, wake }: KeyControls, pitch: number): SpringKey {
  let travel = 0;
  let speed = 0;
  let isHeld = false;
  let isSilent = false;
  let tapLeft = 0;

  return {
    get travel() {
      return travel;
    },
    press: () => {
      isHeld = true;
      isSilent = false;
      wake();
    },
    release: () => {
      isHeld = false;
      wake();
    },
    tap: (silent = false) => {
      tapLeft = TAP_SECONDS;
      isSilent = silent;
      wake();
    },
    step: (dt) => {
      tapLeft = Math.max(0, tapLeft - dt);
      const isDown = isHeld || tapLeft > 0;
      const before = travel;
      [travel, speed] = springStep(travel, speed, isDown ? 1 : 0, isDown ? 5200 : 2600, isDown ? 110 : 62, dt);
      if (travel > 1.02) {
        travel = 1.02;
        speed = 0;
      }
      if (!isSilent && before < CLICK_DOWN && travel >= CLICK_DOWN) {
        click(pitch);
        vibrate(12);
      }
      if (!isSilent && before > CLICK_UP && travel <= CLICK_UP) click(1.28 * pitch, 0.45);
      const isMoving = isDown || Math.abs(travel) > 0.002 || Math.abs(speed) > 0.02;
      if (!isMoving) travel = speed = 0;
      return isMoving;
    },
  };
}
