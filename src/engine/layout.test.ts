import { describe, expect, it } from "vitest";

import {
  CELL,
  facadeCamera,
  layoutFor,
  WINDOW_CELLS,
  windowRect,
} from "@/engine/layout";
import type { Camera, StageView } from "@/engine/types";

describe("layoutFor", () => {
  it("uses the wide arrangement at 1440x900", () => {
    const layout = layoutFor(1440, 900);
    expect(layout.a).toBe(1.6);
    expect(layout.tall).toBe(false);
    expect(layout.sign).toBe(1.36);
    expect(layout.cells).toBe(WINDOW_CELLS.wide);
    expect(layout.night).toEqual({ x: 0, y: -0.075, z: 1 });
    expect(layout.dawn).toEqual({ x: 0, y: 0.17, z: 1 });
  });

  it("uses the tall arrangement at 390x844", () => {
    const layout = layoutFor(390, 844);
    const a = 390 / 844;
    expect(layout.tall).toBe(true);
    expect(layout.sign).toBe(0.7);
    expect(layout.cells).toBe(WINDOW_CELLS.tall);
    expect(layout.night).toEqual({ x: 0, y: -0.27, z: 0.62 * (a / 0.49) });
    expect(layout.dawn).toEqual({ x: 0, y: 0, z: 0.62 * (a / 0.49) });
  });

  it("switches to tall below aspect 0.85", () => {
    expect(layoutFor(85, 100).tall).toBe(false);
    expect(layoutFor(84.9, 100).tall).toBe(true);
  });

  it("stops zooming out at aspect 0.49", () => {
    expect(layoutFor(49, 100).night.z).toBe(0.62);
    expect(layoutFor(70, 100).night.z).toBe(0.62);
    expect(layoutFor(24.5, 100).night.z).toBeCloseTo(0.31, 12);
  });

  it("caps the sign width at 1.36", () => {
    expect(layoutFor(300, 100).sign).toBe(1.36);
    expect(layoutFor(100, 100).sign).toBe(0.86);
  });

  it("lowers the night camera from aspect 1.67, by at most 0.085", () => {
    expect(layoutFor(167, 100).night.y).toBe(-0.075);
    expect(layoutFor(200, 100).night.y).toBeCloseTo(-0.075 - 0.33 * 0.17, 12);
    expect(layoutFor(400, 100).night.y).toBeCloseTo(-0.16, 12);
  });

  it("aims into the middle lit window in both arrangements", () => {
    // The middle window is cell [0, 1] in both arrangements.
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      const { into } = layoutFor(w, h);
      expect(into.x).toBe(0 * CELL[0]);
      expect(into.y).toBeCloseTo(-0.045 - 1.5 * 0.2 - 0.004, 12);
      expect(into.z).toBe(9);
    }
  });
});

describe("constants", () => {
  it("copies the cell size and window cells", () => {
    expect(CELL).toEqual([0.215, 0.2]);
    expect(WINDOW_CELLS.wide).toEqual([
      [-3, 0],
      [-1, 0],
      [0, 1],
      [2, 0],
      [3, 1],
    ]);
    expect(WINDOW_CELLS.tall).toEqual([
      [-1, 0],
      [1, 0],
      [0, 1],
      [-1, 2],
      [1, 2],
    ]);
  });
});

const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);

function expectCamera(actual: Camera, expected: Camera) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
  expect(actual.z).toBeCloseTo(expected.z, 6);
}

describe("facadeCamera", () => {
  describe.each([
    // At s = 0.5: smootherstep(0.56) = 0.611425.
    { name: "wide", layout: WIDE, half: { x: 0, y: -0.302813, z: 3.8321933 } },
    { name: "tall", layout: TALL, half: { x: 0, y: -0.3386092, z: 3.110838 } },
  ])("$name", ({ layout, half }) => {
    it.each([true, false])("flies into the window, still %s", (still) => {
      const at = (s: number) => facadeCamera(0, { s, q5: 0, still }, layout);
      expectCamera(at(0), layout.night);
      expectCamera(at(0.5), half);
      expectCamera(at(1), layout.into);
      // Past the scene it stays there; before it, it stays outside.
      expectCamera(at(3), layout.into);
      expectCamera(at(-1), layout.night);
    });

    it("settles on the sunrise view with q5", () => {
      const at = (q5: number, still: boolean) =>
        facadeCamera(5, { s: 5, q5, still }, layout);
      const { dawn } = layout;
      expectCamera(at(0, false), { ...dawn, y: dawn.y + 0.05 });
      expectCamera(at(0.5, false), { ...dawn, y: dawn.y + 0.025 });
      expectCamera(at(1, false), dawn);
      expectCamera(at(0, true), dawn);
      expectCamera(at(1, true), dawn);
    });
  });

  it("ignores q5 at night", () => {
    const at = (q5: number) =>
      facadeCamera(0, { s: 0.3, q5, still: false }, WIDE);
    expect(at(1)).toEqual(at(0));
  });
});

describe("windowRect", () => {
  const wide: StageView = {
    width: 1440,
    height: 900,
    shownWidth: 1440,
    shownHeight: 900,
  };
  const tall: StageView = {
    width: 390,
    height: 844,
    shownWidth: 390,
    shownHeight: 844,
  };

  function expectRect(
    actual: ReturnType<typeof windowRect>,
    [x, y, width, height]: readonly [number, number, number, number],
  ) {
    expect(actual.x).toBeCloseTo(x, 4);
    expect(actual.y).toBeCloseTo(y, 4);
    expect(actual.width).toBeCloseTo(width, 4);
    expect(actual.height).toBeCloseTo(height, 4);
  }

  it("covers the windows at 1440x900", () => {
    const frame = { cam: WIDE.night, pointer: [0, 0], view: wide } as const;
    expectRect(windowRect([0, 1], frame), [640.8, 629.1, 158.4, 135]);
    expectRect(windowRect([-3, 0], frame), [60.3, 449.1, 158.4, 135]);
  });

  it("covers the windows at 390x844", () => {
    // 844 * 0.62 * (390 / 844 / 0.49) = 493.469388 pixels per unit.
    const frame = { cam: TALL.night, pointer: [0, 0], view: tall } as const;
    expectRect(
      windowRect([0, 1], frame),
      [151.574694, 423.973878, 86.850612, 74.020408],
    );
    expectRect(
      windowRect([1, 2], frame),
      [257.670612, 522.667755, 86.850612, 74.020408],
    );
  });

  it("moves against the pointer, by the same pixels at any zoom", () => {
    expectRect(
      windowRect([0, 1], { cam: WIDE.night, pointer: [1, 1], view: wide }),
      [637.2, 626.4, 158.4, 135],
    );
    expectRect(
      windowRect([0, 1], {
        cam: TALL.night,
        pointer: [-0.5, -0.5],
        view: tall,
      }),
      [153.262694, 425.239878, 86.850612, 74.020408],
    );
  });

  it("stretches only the vertical values to the shown height", () => {
    // Drift included: 1.2 * 626.4 and 1.2 * 135.
    expectRect(
      windowRect([0, 1], {
        cam: WIDE.night,
        pointer: [1, 1],
        view: { ...wide, shownHeight: 1080 },
      }),
      [637.2, 751.68, 158.4, 162],
    );
  });

  it("lands on the world point the shader samples there", () => {
    const cam = { x: 0.03, y: -0.2, z: 1.7 };
    const pointer = [0.6, -0.8] as const;
    const view = {
      width: 1000,
      height: 700,
      shownWidth: 985,
      shownHeight: 770,
    };
    const rect = windowRect([2, 1], { cam, pointer, view });
    // The start of main() in the facade shader, for the top left corner.
    const uv = [rect.x / view.shownWidth, 1 - rect.y / view.shownHeight];
    const aspect = view.width / view.height;
    const px =
      ((uv[0] - 0.5) * aspect) / cam.z + cam.x + (pointer[0] * 0.004) / cam.z;
    const py = (uv[1] - 0.5) / cam.z + cam.y + (pointer[1] * -0.003) / cam.z;
    expect(px).toBeCloseTo(2 * 0.215 - 0.088, 10);
    expect(py).toBeCloseTo(-0.045 - 1.5 * 0.2 + 0.071, 10);
  });
});
