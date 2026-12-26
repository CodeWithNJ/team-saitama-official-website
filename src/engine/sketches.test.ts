import { describe, expect, it } from "vitest";

import { problems } from "@/content/problems";
import { SKETCHES, planSketch, type Point } from "@/engine/sketches";

const INDEXES = [0, 1, 2, 3, 4];

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

describe("SKETCHES", () => {
  it("has one sketch for each problem, in the same order", () => {
    // The first path of each: a stump, a bottle cap, a sheet of paper, a
    // factory roof and a wall.
    const firsts: Record<string, Point[]> = {
      cricket: [
        [150, 410],
        [150, 190],
      ],
      medicine: [
        [150, 60],
        [270, 60],
        [270, 110],
        [150, 110],
        [150, 58],
      ],
      hiring: [
        [110, 90],
        [330, 60],
        [372, 380],
        [150, 410],
        [110, 88],
      ],
      factory: [
        [50, 400],
        [50, 230],
        [130, 170],
        [130, 230],
        [210, 170],
        [210, 230],
        [290, 170],
        [290, 400],
        [48, 400],
      ],
      security: [
        [50, 90],
        [450, 90],
        [450, 410],
        [50, 410],
        [50, 88],
      ],
    };
    expect(SKETCHES.map((sketch) => sketch.L[0])).toEqual(
      problems.map(({ id }) => firsts[id]),
    );
  });

  it("has every path of the design on each page", () => {
    expect(SKETCHES.map(({ L, R }) => [L.length, R.length])).toEqual([
      [26, 18],
      [19, 20],
      [18, 19],
      [22, 23],
      [39, 20],
    ]);
  });

  it("has the design's points", () => {
    // Sums taken once the data had been compared with the design in full. A
    // point's weight depends on its place, so a moved point shows.
    const sums = SKETCHES.map(({ L, R }, index) => {
      const points = [...L, ...R].flat();
      const sum = (axis: 0 | 1) =>
        points.reduce((all, point, i) => all + point[axis] * ((i % 7) + 1), 0);
      return [sum(0), sum(1), planSketch(index).total];
    });
    const expected = [
      [520129.455, 449199.232, 6729.72],
      [489164.263, 430895.139, 7604.479],
      [175097.155, 182656.602, 8854.764],
      [354348.24, 183447.275, 9679.77],
      [411324.014, 356002.134, 10394.708],
    ];
    sums.forEach((values, index) => {
      values.forEach((value, i) => {
        expect(value).toBeCloseTo(expected[index][i], 2);
      });
    });
  });

  it.each(INDEXES)("keeps every point of sketch %i on its page", (index) => {
    const { L, R } = SKETCHES[index];
    for (const line of [...L, ...R]) {
      expect(line.length).toBeGreaterThan(1);
      for (const [x, y] of line) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(500);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(480);
      }
    }
  });
});

describe("planSketch", () => {
  it.each(INDEXES)("plans sketch %i the same way each time", (index) => {
    expect(planSketch(index)).toEqual(planSketch(index));
  });

  it("wobbles each sketch from its own seed, x then y, then the width", () => {
    // The first path of sketch 0 is 220 long: 16 steps, so 17 points.
    let seed = 5;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    };
    const [stroke] = planSketch(0).list;
    expect(stroke.pts).toHaveLength(17);
    stroke.pts.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(150 + random() * 1.7, 10);
      expect(y).toBeCloseTo(410 - (220 * i) / 16 + random() * 1.7, 10);
    });
    expect(stroke.w).toBeCloseTo(3.7 + random() * 1.2, 10);
  });

  it.each(INDEXES)("draws sketch %i left page first, path by path", (index) => {
    const { L, R } = SKETCHES[index];
    const { list } = planSketch(index);
    expect(list.map(({ page }) => page)).toEqual([
      ...L.map(() => 0),
      ...R.map(() => 1),
    ]);
    [...L, ...R].forEach((line, i) => {
      const { pts, w } = list[i];
      expect(distance(pts[0], line[0])).toBeLessThan(1.3);
      expect(distance(pts[pts.length - 1], line[line.length - 1])).toBeLessThan(
        1.3,
      );
      expect(w).toBeGreaterThanOrEqual(3.1);
      expect(w).toBeLessThanOrEqual(4.3);
    });
  });

  it.each(INDEXES)("leaves a gap of 26 after each stroke of %i", (index) => {
    const { list, total } = planSketch(index);
    let at = 0;
    for (const stroke of list) {
      expect(stroke.at).toBeCloseTo(at, 8);
      const length = stroke.pts.reduce(
        (sum, point, i) =>
          i === 0 ? 0 : sum + distance(stroke.pts[i - 1], point),
        0,
      );
      expect(stroke.len).toBeCloseTo(length, 8);
      at += length + 26;
    }
    expect(total).toBeCloseTo(at, 8);
  });
});
