import { describe, expect, it } from "vitest";

import { CELL, layoutFor, WINDOW_CELLS } from "@/engine/layout";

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
