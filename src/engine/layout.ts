import type { Camera, Cell, EngineFrame, Layout } from "@/engine/types";
import { clamp, lerp, smootherstep } from "@/lib/math";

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
