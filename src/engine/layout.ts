import type { Cell, Layout } from "@/engine/types";
import { clamp } from "@/lib/math";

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
