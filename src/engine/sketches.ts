// The five pencil sketches in the notebook, one for each problem, and the
// strokes that draw them (`U` to `_1`, and `c` of the ink canvas in `a0`, of
// the reference). Sketch units: a page is 500 wide and 480 high.

export type Point = readonly [number, number];
export type Path = readonly Point[];

export type Sketch = {
  /** Paths on the left page. */
  L: readonly Path[];
  /** Paths on the right page. */
  R: readonly Path[];
};

export type Stroke = {
  /** 0 is the left page, 1 the right. */
  page: 0 | 1;
  pts: Path;
  /** Line width, in ink canvas pixels. */
  w: number;
  /** Length of line drawn before this stroke starts, gaps included. */
  at: number;
  len: number;
};

export type SketchPlan = {
  list: readonly Stroke[];
  /** Length of the whole sketch, gaps included. */
  total: number;
};

/** The pencil's travel between two strokes. */
const STROKE_GAP = 26;

/** A path from a flat list of x, y pairs. */
const path = (...values: number[]): Path => {
  const points: Point[] = [];
  for (let i = 0; i < values.length; i += 2)
    points.push([values[i], values[i + 1]]);
  return points;
};

/** A rectangle whose last side runs 2 past the corner, as a hand would. */
const rect = (x: number, y: number, w: number, h: number): Path =>
  path(x, y, x + w, y, x + w, y + h, x, y + h, x, y - 2);

/** Part of an ellipse, by default a little more than all of it. */
const arc = (
  x: number,
  y: number,
  rx: number,
  ry = rx,
  from = 0,
  to = 6.4,
): Path =>
  Array.from({ length: 33 }, (_, i): Point => {
    const angle = from + ((to - from) * i) / 32;
    return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
  });

/** Diagonal shading that fills a rectangle. */
const hatch = (
  x: number,
  y: number,
  w: number,
  h: number,
  gap = 12,
): Path[] => {
  const lines: Path[] = [];
  for (let d = gap; d < w + h; d += gap)
    lines.push(
      path(
        x + Math.min(d, w),
        y + Math.max(0, d - w),
        x + Math.max(0, d - h),
        y + Math.min(d, h),
      ),
    );
  return lines;
};

/** Lines of writing, of uneven length. */
const writing = (
  x: number,
  y: number,
  w: number,
  count: number,
  gap = 18,
): Path[] =>
  Array.from({ length: count }, (_, i) =>
    path(x, y + i * gap, x + w * [1, 0.8, 0.93, 0.6][i % 4], y + i * gap),
  );

const tick = (x: number, y: number, size = 14): Path =>
  path(x, y, x + size * 0.4, y + size * 0.5, x + size * 1.2, y - size * 0.7);

/** A box seen from a corner: two sides, then the top. */
const box = (
  x: number,
  y: number,
  right: number,
  left: number,
  height: number,
): Path[] => {
  const near: Point = [x, y];
  const rightCorner: Point = [x + right * 0.87, y - right * 0.5];
  const leftCorner: Point = [x - left * 0.87, y - left * 0.5];
  const far: Point = [x + (right - left) * 0.87, y - (right + left) * 0.5];
  const up = ([px, py]: Point): Point => [px, py - height];
  return [
    [near, rightCorner, up(rightCorner), up(near), near],
    [near, leftCorner, up(leftCorner), up(near)],
    [up(leftCorner), up(far), up(rightCorner)],
  ];
};

/** In the order of `problems`: cricket, medicine, hiring, factory, security. */
export const SKETCHES: readonly Sketch[] = [
  {
    L: [
      path(150, 410, 150, 190),
      path(180, 410, 180, 190),
      path(210, 410, 210, 190),
      path(146, 186, 178, 186),
      path(182, 186, 214, 186),
      path(60, 412, 440, 412),
      ...hatch(70, 416, 340, 22, 26),
      arc(355, 150, 30),
      arc(355, 150, 30, 9, 0.4, 2.8),
      arc(355, 150, 30, 9, 3.6, 5.9),
      path(330, 170, 300, 205, 268, 262, 246, 330, 236, 404),
      path(236, 404, 226, 330, 216, 262),
      path(290, 90, 250, 60),
      path(310, 78, 285, 40),
    ],
    R: [
      arc(250, 240, 205, 175),
      arc(250, 240, 105, 92),
      rect(232, 190, 36, 100),
      path(232, 204, 268, 204),
      path(232, 276, 268, 276),
      arc(250, 120, 6),
      arc(150, 180, 6),
      arc(355, 170, 6),
      arc(120, 290, 6),
      arc(385, 285, 6),
      arc(200, 365, 6),
      arc(320, 360, 6),
      path(250, 205, 300, 150, 365, 110, 420, 92),
      path(404, 86, 422, 91, 412, 106),
      ...writing(60, 440, 140, 2),
      ...writing(300, 440, 140, 2),
    ],
  },
  {
    L: [
      rect(150, 60, 120, 50),
      ...[166, 182, 198, 214, 230, 246].map((e) => path(e, 66, e, 104)),
      path(
        160,
        112,
        160,
        130,
        128,
        158,
        128,
        420,
        292,
        420,
        292,
        158,
        260,
        130,
        260,
        112,
      ),
      rect(128, 220, 164, 120),
      path(210, 240, 210, 300),
      path(180, 270, 240, 270),
      ...writing(150, 318, 120, 1),
      rect(330, 270, 100, 150),
      ...[0, 1, 2].flatMap((e) =>
        [0, 1].map((t) => arc(356 + t * 46, 298 + e * 46, 15, 12)),
      ),
    ],
    R: [
      path(40, 130, 210, 100, 460, 140),
      path(60, 330, 250, 300, 450, 350),
      path(140, 40, 170, 250, 130, 450),
      path(340, 50, 320, 240, 360, 460),
      rect(60, 360, 56, 44),
      rect(210, 150, 74, 60),
      rect(380, 180, 60, 70),
      rect(200, 350, 80, 60),
      path(88, 340, 150, 318),
      path(166, 312, 200, 306),
      path(216, 302, 250, 300),
      path(268, 300, 326, 312),
      path(330, 296, 326, 262),
      path(322, 244, 326, 214),
      path(330, 196, 334, 150),
      arc(336, 84, 26, 26, 2.4, 7),
      path(317, 101, 336, 136, 354, 102),
      arc(336, 82, 9),
      path(54, 362, 88, 334, 122, 362),
      arc(88, 382, 4),
    ],
  },
  {
    L: [
      path(110, 90, 330, 60, 372, 380, 150, 410, 110, 88),
      path(130, 86, 126, 70, 346, 42, 388, 360, 372, 364),
      path(146, 68, 143, 54, 362, 26, 402, 340, 389, 344),
      rect(140, 112, 58, 66),
      arc(169, 136, 12),
      arc(169, 176, 22, 18, 3.3, 6.1),
      ...writing(216, 116, 110, 3, 20),
      ...writing(150, 214, 180, 4, 24),
      ...writing(162, 322, 170, 3, 22),
      path(410, 230, 480, 230),
      path(464, 216, 482, 230, 464, 246),
    ],
    R: [
      rect(70, 60, 350, 380),
      arc(136, 128, 34),
      arc(136, 118, 11),
      arc(136, 156, 21, 17, 3.3, 6.1),
      ...writing(194, 108, 180, 2, 26),
      ...[210, 262, 314, 366].flatMap((e, t) => [
        rect(100, e, 24, 24),
        tick(105, e + 12, 17),
        path(146, e + 12, 146 + [210, 170, 230, 140][t], e + 12),
      ]),
      path(70, 184, 420, 184),
    ],
  },
  {
    L: [
      path(
        50,
        400,
        50,
        230,
        130,
        170,
        130,
        230,
        210,
        170,
        210,
        230,
        290,
        170,
        290,
        400,
        48,
        400,
      ),
      path(290, 270, 440, 270, 440, 400, 290, 400),
      path(330, 268, 338, 80, 374, 80, 382, 268),
      path(336, 110, 376, 110),
      arc(376, 56, 16, 12),
      arc(402, 38, 22, 15),
      arc(436, 22, 26, 15),
      rect(76, 270, 40, 36),
      rect(150, 270, 40, 36),
      rect(222, 270, 40, 36),
      rect(140, 340, 60, 60),
      rect(320, 300, 90, 40),
      ...hatch(320, 300, 90, 40, 13),
      path(30, 402, 470, 402),
    ],
    R: [
      ...box(250, 420, 190, 190, 70),
      ...box(300, 330, 80, 80, 90),
      ...box(190, 340, 70, 60, 44),
      ...[0.25, 0.5, 0.75].flatMap((e) => [
        path(250 + 165 * e, 420 - 95 * e, 85 + 165 * e, 325 - 95 * e),
        path(250 - 165 * e, 420 - 95 * e, 415 - 165 * e, 325 - 95 * e),
      ]),
      path(300, 150, 300, 90, 360, 70),
      arc(372, 66, 11),
      path(160, 250, 130, 180, 90, 170),
      arc(78, 168, 11),
      ...writing(396, 60, 70, 2, 16),
      ...writing(40, 200, 70, 2, 16),
    ],
  },
  {
    L: [
      rect(50, 90, 400, 320),
      ...[154, 218, 282, 346].map((e) => path(50, e, 450, e)),
      ...[
        [130, 90],
        [250, 90],
        [370, 90],
        [90, 154],
        [190, 154],
        [310, 154],
        [410, 154],
        [130, 218],
        [370, 218],
        [90, 282],
        [410, 282],
        [130, 346],
        [250, 346],
        [370, 346],
      ].map(([e, t]) => path(e, t, e, t + 64)),
      path(
        196,
        236,
        230,
        208,
        268,
        220,
        306,
        206,
        322,
        250,
        300,
        292,
        312,
        322,
        262,
        334,
        222,
        318,
        190,
        326,
        182,
        280,
        196,
        234,
      ),
      ...hatch(200, 226, 104, 92, 10),
    ],
    R: [
      arc(110, 120, 28),
      arc(270, 80, 28),
      arc(400, 170, 28),
      arc(150, 290, 28),
      arc(300, 250, 28),
      arc(390, 370, 28),
      path(136, 110, 243, 86),
      path(292, 98, 378, 152),
      path(120, 146, 142, 263),
      path(178, 284, 272, 256),
      path(282, 107, 296, 222),
      path(320, 270, 372, 348),
      arc(300, 250, 62),
      arc(300, 250, 68),
      path(258, 304, 204, 372),
      path(248, 296, 194, 364, 204, 374),
      path(286, 236, 314, 264),
      path(314, 236, 286, 264),
      ...writing(60, 420, 150, 2),
    ],
  },
];

const PAGES = [
  ["L", 0],
  ["R", 1],
] as const;

/**
 * The strokes of a sketch, with a hand's wobble. The wobble is seeded by
 * `index`, 0 to 4, so a sketch is the same every time.
 */
export function planSketch(index: number): SketchPlan {
  let seed = index * 97 + 5;
  const wobble = (): number =>
    (seed = (seed * 16807) % 0x7fffffff) / 0x7fffffff - 0.5;

  // The order of the `wobble` calls is part of the design: x then y for each
  // point, then the width.
  const list: Stroke[] = [];
  let at = 0;
  for (const [side, page] of PAGES) {
    for (const line of SKETCHES[index][side]) {
      const pts: Point[] = [];
      for (let i = 0; i < line.length - 1; i++) {
        const [x0, y0] = line[i];
        const [x1, y1] = line[i + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14));
        // Later segments start where the one before ended.
        for (let j = i === 0 ? 0 : 1; j <= steps; j++)
          pts.push([
            x0 + ((x1 - x0) * j) / steps + wobble() * 1.7,
            y0 + ((y1 - y0) * j) / steps + wobble() * 1.7,
          ]);
      }
      const w = 3.7 + wobble() * 1.2;
      let len = 0;
      for (let i = 1; i < pts.length; i++)
        len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      list.push({ page, pts, w, at, len });
      at += len + STROKE_GAP;
    }
  }
  return { list, total: at };
}
