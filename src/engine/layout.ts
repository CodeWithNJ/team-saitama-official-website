import type {
  Camera,
  Cell,
  EngineFrame,
  Layout,
  RoomView,
} from "@/engine/types";
import { clamp, lerp, smootherstep } from "@/lib/math";
import { roomFocus } from "@/lib/story";

type Cells = Layout["cells"];

/** `t0`: the five lit window cells, as column and row, for each arrangement. */
export const WINDOW_CELLS: { readonly wide: Cells; readonly tall: Cells } = {
  wide: [
    [-3, 0],
    [-1, 0],
    [0, 1],
    [2, 0],
    [3, 1],
  ],
  tall: [
    [-1, 0],
    [1, 0],
    [0, 1],
    [-1, 2],
    [1, 2],
  ],
};

/** `n0`: size of one window cell on the facade. */
export const CELL: Cell = [0.215, 0.2];

/** `i0`: the layout for a viewport of `width` by `height`. */
export function layoutFor(width: number, height: number): Layout {
  const a = width / height;
  const tall = a < 0.85;
  const sign = tall ? 0.7 : Math.min(1.36, a * 0.86);
  const cells = WINDOW_CELLS[tall ? "tall" : "wide"];
  const z = tall ? 0.62 * Math.min(1, a / 0.49) : 1;
  return {
    a,
    tall,
    sign,
    cells,
    night: {
      x: 0,
      y: tall ? -0.27 : -0.075 - clamp((a - 1.67) * 0.17, 0, 0.085),
      z,
    },
    dawn: { x: 0, y: tall ? 0 : 0.17, z },
    into: {
      x: cells[2][0] * CELL[0],
      y: -0.045 - (cells[2][1] + 0.5) * CELL[1] - 0.004,
      z: 9,
    },
  };
}

/**
 * The facade camera, from `xe`. Slot 0 flies from `night` to `into` with `s`;
 * slot 5 settles on `dawn` with `q5`.
 */
export function facadeCamera(
  slot: 0 | 5,
  frame: { s: number; q5: number; still: boolean },
  layout: Layout,
): Camera {
  const { into } = layout;
  const sunrise = slot === 5;
  const from = sunrise ? layout.dawn : layout.night;
  const flight = sunrise ? 0 : smootherstep(clamp(frame.s) * 1.12);
  const z = from.z * (into.z / from.z) ** flight;
  const c = (1 / z - 1 / from.z) / (1 / into.z - 1 / from.z);
  const settle =
    sunrise && !frame.still ? (1 - smootherstep(frame.q5)) * 0.05 : 0;
  return {
    x: lerp(from.x, into.x, c),
    y: lerp(from.y, into.y, c) + settle,
    z,
  };
}

/** A window and its sill in CSS pixels, from the top left of the canvas. */
export function windowRect(
  cell: Cell,
  { cam, pointer, view }: Pick<EngineFrame, "cam" | "pointer" | "view">,
): { x: number; y: number; width: number; height: number } {
  const { width, height, shownWidth, shownHeight } = view;
  /** Pixels per world unit. */
  const g = height * cam.z;
  // The shader samples the world at p + M * vec2(.004, -.003) / cam.z, so what
  // is drawn moves the other way: by M * vec2(-.004, .003) screen heights, with
  // y up. The zoom cancels out. Pixels count y down, so both offsets are negative.
  const driftX = -pointer[0] * 0.004 * height;
  const driftY = -pointer[1] * 0.003 * height;
  const left = width / 2 + (cell[0] * CELL[0] - 0.088 - cam.x) * g + driftX;
  const top =
    height / 2 -
    (-0.045 - (cell[1] + 0.5) * CELL[1] + 0.071 - cam.y) * g +
    driftY;
  // The picture is drawn for `width` by `height`, then stretched to the shown size.
  const stretchX = shownWidth / width;
  const stretchY = shownHeight / height;
  return {
    x: left * stretchX,
    y: top * stretchY,
    width: 0.176 * g * stretchX,
    height: 0.15 * g * stretchY,
  };
}

/** Views of the desk per unit of `q1`: the wide one, then five people. */
const ROOM_STEPS = 5.999;
/** Where `memberIndex` moves the page text on, as a lead over the camera's step. */
const TEXT_LEAD = 0.24;

/** `r0`: camera x for each person, in pixels of the painting. */
const PERSON_X = [205, 512, 796, 1107, 1388] as const;

/** `h0`: x of each chair's name, in pixels of the painting. */
const CHAIR_X = [125, 442, 820, 1172, 1480] as const;
const CHAIR_Y = 716;

/** `i` in `_e`: the resting view `n`, 0 for the whole desk and 1 to 5 for a person. */
function roomRest({ a, tall }: Layout, n: number, t: number): Camera {
  if (n === 0) {
    const z = Math.min(941, 1672 / a) * (tall ? 0.97 : 0.985);
    const width = z * a;
    return {
      x: tall
        ? lerp(width / 2 + 20, 1640 - width / 2, smootherstep(t * 1.6))
        : 836,
      y: tall ? 470 : clamp(505, z / 2, 941 - z / 2),
      z,
    };
  }
  const z = tall ? Math.min(690, 330 / a) : Math.min(505, 1672 / a);
  const width = z * a;
  /** Where the person sits across the screen, 0 to 1. */
  const across = tall ? 0.5 : n < 3 ? 0.27 : 0.71;
  return {
    x: clamp(
      PERSON_X[n - 1] - (across - 0.5) * width,
      width / 2,
      1672 - width / 2,
    ),
    y: tall ? 480 + z * 0.2 : 545,
    z,
  };
}

/**
 * `_e`. `q1` is the smoothed progress of the team scene. In still mode the
 * camera cuts to the next person when the page text changes (`memberIndex`);
 * only the opening pan of the tall layout follows the scroll.
 */
export function roomCamera(
  layout: Layout,
  q1: number,
  still: boolean,
): RoomView {
  const t = q1 * ROOM_STEPS;
  if (still) {
    const n = Math.min(5, Math.floor(t + TEXT_LEAD));
    return {
      cam: roomRest(layout, n, t),
      who: Math.max(0, n - 1),
      focus: n === 0 ? 0 : 1,
    };
  }
  const n = Math.min(5, Math.floor(t));
  const r = smootherstep((t - n - 0.52) / 0.48);
  const from = roomRest(layout, n, t);
  const to = roomRest(layout, Math.min(5, n + 1), t);
  // The camera pulls back a little on its way between two people.
  const back = Math.sin(r * Math.PI) * (n > 0 ? 34 : 0);
  return {
    cam: {
      x: lerp(from.x, to.x, r),
      y: lerp(from.y, to.y, r),
      z: lerp(from.z, to.z, r) + back,
    },
    ...roomFocus(q1),
  };
}

/** Centre of a chair's name in CSS pixels from the top left of the canvas, its scale, and its opacity. */
export function chairPoint(
  index: number,
  {
    s,
    layout,
    room,
    pointer,
    view,
  }: Pick<EngineFrame, "s" | "layout" | "room" | "pointer" | "view">,
): { x: number; y: number; scaleX: number; scaleY: number; opacity: number } {
  const { cam, who, focus } = room;
  const { width, height, shownWidth, shownHeight } = view;
  /** Pixels per pixel of the painting. */
  const scale = height / cam.z;
  // The chairs drift with the camera and pointer, more as the camera closes in.
  const near = clamp((941 / cam.z - 1) / 0.4);
  const drift = 0.36 * (near * near * (3 - 2 * near));
  const chairX =
    CHAIR_X[index] - drift * ((cam.x - 836) * 0.045 + pointer[0] * 6);
  const chairY = CHAIR_Y - drift * ((cam.y - 470) * 0.03 + pointer[1] * 3);
  // The picture is drawn for `width` by `height`, then stretched to the shown size.
  const stretchX = shownWidth / width;
  const stretchY = shownHeight / height;
  const shadow = layout.tall ? 1 : 0.78 * clamp(Math.abs(who - index));
  return {
    x: (width / 2 + (chairX - cam.x) * scale) * stretchX,
    y: (height / 2 + (chairY - cam.y) * scale) * stretchY,
    scaleX: scale * stretchX,
    scaleY: scale * stretchY,
    opacity: clamp(
      clamp((s - 0.84) * 9) * clamp((1.5 - s) * 3) * (1 - focus * shadow),
    ),
  };
}
