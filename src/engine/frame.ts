// Pure per-frame maths from the frame loop `Se` of the reference engine `a0`.
// No DOM and no WebGL here, so all of it runs in unit tests.
import type { Slot } from "@/engine/types";
import type { PerScene } from "@/lib/story";
import { clamp } from "@/lib/math";

/** Fog strength of each slot, read by the glass pass. */
export const FOG: PerScene<number> = [0, 0, 0.36, 0, 0, 0];
/** Wetness of each slot, read by the glass pass. */
export const WET: PerScene<number> = [0.22, 0, 1, 0, 0, 0];

/** One smoothing step: moves `current` towards `target` by `1 - exp(-dt * rate)`. */
export function approach(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  return current + (target - current) * (1 - Math.exp(-dt * rate));
}

/** Stage progress and local progress per scene. */
export type StoryState = { s: number; q: PerScene<number> };

/**
 * Smooths the story towards `target` as `Se` does: rate 6.5, or straight to the
 * target in still mode. `moved` is the distance left after the step (`y`); the
 * engine skips a still frame when it is under 1e-4.
 */
export function smoothStory(
  current: StoryState,
  target: StoryState,
  dt: number,
  still: boolean,
): { story: StoryState; moved: number } {
  const v = still ? 1 : 1 - Math.exp(-dt * 6.5);
  let moved = 0;
  const s = current.s + (target.s - current.s) * v;
  moved += Math.abs(target.s - s);
  const step = (i: number): number => {
    const next = current.q[i] + (target.q[i] - current.q[i]) * v;
    moved += Math.abs(target.q[i] - next);
    return next;
  };
  const q: PerScene<number> = [
    step(0),
    step(1),
    step(2),
    step(3),
    step(4),
    step(5),
  ];
  return { story: { s, q }, moved };
}

/** What the glass pass needs for one frame. */
export type Blend = {
  /** Stage progress used for this frame (`b`), after any fallback. */
  s: number;
  /** Slot drawn into the first scene texture (`w`). */
  a: Slot;
  /** Slot drawn into the second scene texture during a transition (`x + 1`). */
  b: Slot;
  /** True while between two slots (`C`): both textures are drawn. */
  transition: boolean;
  /** Glass uniform `k`: progress of the transition, 0 when not in one. */
  k: number;
  /** Glass uniform `enter`: 1 when leaving the first slot during a transition. */
  enter: number;
  /** Glass uniform `fog`: FOG of `a` and of the slot after it. */
  fog: readonly [number, number];
  /** Glass uniform `wet`: WET of `a` and of the slot after it. */
  wet: readonly [number, number];
  /** Glass uniform `dawn`: progress past slot 4. */
  dawn: number;
  /** A neighbour's program wasn't ready, so the engine should draw another frame. */
  again: boolean;
};

const asSlot = (n: number): Slot => clamp(n, 0, 5) as Slot;

/**
 * Ports the blend choice of `Se`. `ready(slot)` says whether that slot's program
 * has linked. When either neighbour isn't ready, the frame shows `fallback`
 * alone; the reference uses `round(s)` clamped to 0 to 5, taken before smoothing.
 */
export function blendFor(
  s: number,
  ready: (slot: Slot) => boolean,
  fallback: number = clamp(Math.round(s), 0, 5),
): Blend {
  let b = clamp(s, 0, 5);
  let x = Math.min(4, Math.floor(b));
  let again = false;
  if (!(ready(asSlot(x)) && ready(asSlot(x + 1)))) {
    b = fallback;
    x = Math.min(4, fallback);
    again = true;
  }
  const t = b - x;
  const transition = t > 0.004 && t < 0.996;
  const w = t >= 0.996 ? x + 1 : x;
  const next = Math.min(5, w + 1);
  return {
    s: b,
    a: asSlot(w),
    b: asSlot(x + 1),
    transition,
    k: transition ? t : 0,
    enter: transition && x === 0 ? 1 : 0,
    fog: [FOG[w], FOG[next]],
    wet: [WET[w], WET[next]],
    dawn: b > 4 ? b - 4 : 0,
    again,
  };
}

/** Lightning: current flash strength and the time of the next strike. */
export type LightningState = { flash: number; next: number };

/** No flash yet; the first strike comes after time 9. */
export const LIGHTNING_START: LightningState = { flash: 0, next: 9 };

/**
 * One lightning step at shader time `time` (already advanced by `dt`). A strike
 * sets the flash to 1 and schedules the next 13 to 22 s later; the flash then
 * decays by `exp(-dt * 2.6)`. `random` returns 0 to 1, like Math.random.
 */
export function lightning(
  state: LightningState,
  time: number,
  dt: number,
  random: () => number,
): LightningState {
  let { flash, next } = state;
  if (time > next) {
    flash = 1;
    next = time + 13 + random() * 9;
  }
  flash *= Math.exp(-dt * 2.6);
  return { flash, next };
}

/** Resolution governor `Ce`/`ae`: slow-frame counter and drawing scale. */
export type Governor = { count: number; scale: number };

export const GOVERNOR_START: Governor = { count: 0, scale: 1 };

/**
 * One governor step, outside still mode. `frameDt` is the clamped frame time in
 * seconds (`o`), `sinceStart` the milliseconds since the first frame. Nothing
 * changes in the first 2.5 s. Each slow frame (over 0.024 s) adds 1, each other
 * frame takes 0.6, never below 0. Past 45, while the scale is over 0.55, the
 * scale drops by 0.82 and the counter resets; `resize` is then true.
 */
export function nextScale(
  state: Governor,
  frameDt: number,
  sinceStart: number,
): Governor & { resize: boolean } {
  if (!(sinceStart > 2500)) return { ...state, resize: false };
  const count = Math.max(0, state.count + (frameDt > 0.024 ? 1 : -0.6));
  if (count > 45 && state.scale > 0.55) {
    return { count: 0, scale: state.scale * 0.82, resize: true };
  }
  return { count, scale: state.scale, resize: false };
}
