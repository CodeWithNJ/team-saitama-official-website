import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  PAGE_MATRICES,
  PENCIL_REST,
  createNotebook,
  pagePoint,
  type Notebook,
} from "@/engine/notebook";
import { planSketch } from "@/engine/sketches";

const REST = [...PENCIL_REST, 0];

type Segment = {
  from: [number, number];
  to: [number, number];
  width: unknown;
  cap: unknown;
  color: unknown;
};

/** What was drawn, in order: a page fill or a piece of line. */
let fills: { rect: number[]; color: unknown }[];
let segments: Segment[];

beforeEach(() => {
  fills = [];
  segments = [];
  let from: [number, number] = [0, 0];
  let to: [number, number] = [0, 0];
  const context: Record<string, unknown> = {
    fillRect(...rect: number[]) {
      fills.push({ rect, color: context.fillStyle });
      segments = [];
    },
    beginPath() {},
    moveTo(x: number, y: number) {
      from = [x, y];
    },
    lineTo(x: number, y: number) {
      to = [x, y];
    },
    stroke() {
      segments.push({
        from,
        to,
        width: context.lineWidth,
        cap: context.lineCap,
        color: context.strokeStyle,
      });
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => context) as unknown as HTMLCanvasElement["getContext"],
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Length of the ink on the canvas, in sketch units. */
const inkLength = () =>
  segments.reduce(
    (sum, { from, to }) =>
      sum + Math.hypot((to[0] - from[0]) / 1.536, (to[1] - from[1]) / 1.6),
    0,
  );

const planLength = (index: number) =>
  planSketch(index).list.reduce((sum, { len }) => sum + len, 0);

/** Where the last piece of line ends, in pixels of the painting. */
function lineEnd(): { page: 0 | 1; point: [number, number] } {
  const [x, y] = segments[segments.length - 1].to;
  const page = x < 768 ? 0 : 1;
  return { page, point: pagePoint(page, (x - page * 768) / 1.536, y / 1.6) };
}

/** Lets the pencil catch up, without drawing any more. */
function settledTip(notebook: Notebook, time: number): number[] {
  for (let i = 1; i <= 100; i++) notebook.tip(time + i / 10);
  return [...notebook.tip(time + 10)];
}

describe("the pages", () => {
  // In pixels of the painting: top left, top right, bottom right, bottom left.
  const corners = [
    [
      [172, 292],
      [468, 252],
      [666, 498],
      [306, 552],
    ],
    [
      [534, 268],
      [866, 222],
      [1064, 364],
      [694, 452],
    ],
  ];

  it.each([0, 1] as const)("puts page %i on the painted page", (page) => {
    const mapped = [
      pagePoint(page, 0, 0),
      pagePoint(page, 500, 0),
      pagePoint(page, 500, 480),
      pagePoint(page, 0, 480),
    ];
    mapped.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(corners[page][i][0], 8);
      expect(y).toBeCloseTo(corners[page][i][1], 8);
    });
  });

  it.each([0, 1] as const)("undoes the mapping of page %i", (page) => {
    // By columns, as the shader multiplies it.
    const m = PAGE_MATRICES[page];
    expect(m).toHaveLength(9);
    for (const u of [0, 0.3, 1]) {
      for (const v of [0, 0.7, 1]) {
        const [x, y] = pagePoint(page, u * 500, v * 480);
        const w = m[2] * x + m[5] * y + m[8];
        expect((m[0] * x + m[3] * y + m[6]) / w).toBeCloseTo(u, 4);
        expect((m[1] * x + m[4] * y + m[7]) / w).toBeCloseTo(v, 4);
      }
    }
  });
});

describe("createNotebook", () => {
  it("makes a black 1536x768 canvas that needs no upload", () => {
    const notebook = createNotebook(document, false);
    expect([notebook.canvas.width, notebook.canvas.height]).toEqual([
      1536, 768,
    ]);
    expect(fills).toEqual([{ rect: [0, 0, 1536, 768], color: "#000" }]);
    expect(notebook.step(1)).toBe(false);
    expect(segments).toEqual([]);
    expect([...notebook.tip(1)]).toEqual(REST);
  });

  it("throws without a 2D canvas", () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(() => createNotebook(document, false)).toThrow("2D canvas");
  });

  it.each([true, false])("ignores an unknown sketch (still: %s)", (still) => {
    const notebook = createNotebook(document, still);
    for (const index of [-1, 5, 1.5, NaN]) notebook.start(index, 0);
    expect(fills).toHaveLength(1);
    expect(notebook.step(3)).toBe(false);
    expect(segments).toEqual([]);
  });

  it("keeps drawing when an unknown sketch is asked for", () => {
    const notebook = createNotebook(document, false);
    notebook.start(0, 0);
    notebook.step(2);
    notebook.start(5, 2);
    expect(notebook.step(10)).toBe(true);
    expect(inkLength()).toBeCloseTo(planLength(0), 5);
  });
});

describe("in motion", () => {
  it("draws nothing for 0.25s, and uploads the cleared page once", () => {
    const notebook = createNotebook(document, false);
    notebook.start(0, 10);
    expect(notebook.step(10)).toBe(true);
    expect(notebook.step(10.1)).toBe(false);
    expect(notebook.step(10.25)).toBe(false);
    expect(segments).toEqual([]);
    expect(notebook.step(10.27)).toBe(true);
    expect(segments.length).toBeGreaterThan(0);
  });

  it.each([0, 1, 2, 3, 4])("draws all of sketch %i in 4.6s", (index) => {
    const notebook = createNotebook(document, false);
    notebook.start(index, 10);
    // 4.84s is just before the end, 4.86s just after it.
    for (let t = 0.26; t < 4.85; t += 0.02)
      expect(notebook.step(10 + t)).toBe(true);
    expect(notebook.step(14.86)).toBe(true);
    // In pieces, but every part of the line once.
    expect(inkLength()).toBeCloseTo(planLength(index), 5);
    const count = segments.length;
    expect(notebook.step(14.88)).toBe(false);
    expect(notebook.step(20)).toBe(false);
    expect(segments).toHaveLength(count);
  });

  it("draws at an even speed", () => {
    const { list, total } = planSketch(1);
    const notebook = createNotebook(document, false);
    notebook.start(1, 0);
    notebook.step(0.25 + 2.3);
    const due = list.reduce(
      (sum, { at, len }) => sum + Math.min(len, Math.max(0, total / 2 - at)),
      0,
    );
    expect(inkLength()).toBeCloseTo(due, 5);
  });

  it("draws each page in its half, in round white strokes", () => {
    const notebook = createNotebook(document, false);
    notebook.start(0, 0);
    notebook.step(10);
    const { list } = planSketch(0);
    const expected = list.flatMap(({ page, pts, w, at }) =>
      pts.slice(1).map(([x, y], i) => ({
        from: [page * 768 + pts[i][0] * 1.536, pts[i][1] * 1.6],
        to: [page * 768 + x * 1.536, y * 1.6],
        width: w * (0.85 + 0.3 * Math.abs(Math.sin((i + 1) * 1.7 + at))),
        cap: "round",
        color: "rgb(255 255 255 / .82)",
      })),
    );
    expect(segments).toHaveLength(expected.length);
    segments.forEach((segment, i) => {
      const want = expected[i];
      expect(segment.from[0]).toBeCloseTo(want.from[0], 8);
      expect(segment.from[1]).toBeCloseTo(want.from[1], 8);
      expect(segment.to[0]).toBeCloseTo(want.to[0], 8);
      expect(segment.to[1]).toBeCloseTo(want.to[1], 8);
      expect(segment.width).toBe(want.width);
      expect(segment.cap).toBe(want.cap);
      expect(segment.color).toBe(want.color);
    });
  });

  it("clears the page and draws again on a new start", () => {
    const notebook = createNotebook(document, false);
    notebook.start(0, 0);
    notebook.step(3);
    notebook.start(3, 3);
    expect(fills).toHaveLength(3);
    expect(segments).toEqual([]);
    expect(notebook.step(3.1)).toBe(true);
    expect(segments).toEqual([]);
    notebook.step(8);
    expect(inkLength()).toBeCloseTo(planLength(3), 5);
    // The same sketch again.
    notebook.start(3, 9);
    expect(segments).toEqual([]);
    notebook.step(14);
    expect(inkLength()).toBeCloseTo(planLength(3), 5);
  });
});

describe("the pencil", () => {
  it.each([
    [1, 0],
    [4.5, 1],
  ])("goes to the end of the line at %ds, on page %i", (time, page) => {
    const notebook = createNotebook(document, false);
    notebook.start(0, 0);
    notebook.step(time);
    const end = lineEnd();
    expect(end.page).toBe(page);
    const [x, y, down] = settledTip(notebook, time);
    expect(x).toBeCloseTo(end.point[0], 6);
    expect(y).toBeCloseTo(end.point[1], 6);
    expect(down).toBeCloseTo(1, 6);
  });

  it("eases to the line at a rate of 26, and to rest at 5", () => {
    const notebook = createNotebook(document, false);
    notebook.tip(1);
    notebook.start(0, 0);
    notebook.step(1);
    const { point } = lineEnd();
    const near = 1 - Math.exp(-0.02 * 26);
    const [x, y, down] = notebook.tip(1.02);
    expect(x).toBeCloseTo(731 + (point[0] - 731) * near, 6);
    expect(y).toBeCloseTo(492 + (point[1] - 492) * near, 6);
    expect(down).toBeCloseTo(near, 6);

    notebook.step(5);
    const back = 1 - Math.exp(-0.02 * 5);
    // The time since the last frame counts for 0.1s at most.
    const capped = 1 - Math.exp(-0.1 * 5);
    const first = notebook.tip(5)[0];
    expect(first).toBeCloseTo(x + (731 - x) * capped, 6);
    expect(notebook.tip(5.02)[0]).toBeCloseTo(first + (731 - first) * back, 6);
  });

  it("goes back to rest when the sketch is done", () => {
    const notebook = createNotebook(document, false);
    notebook.start(2, 0);
    notebook.step(4);
    settledTip(notebook, 4);
    notebook.step(5);
    settledTip(notebook, 14).forEach((value, i) =>
      expect(value).toBeCloseTo(REST[i], 6),
    );
  });
});

describe("with reduced motion", () => {
  it("draws the whole sketch at once, to upload once", () => {
    const notebook = createNotebook(document, true);
    expect(notebook.step(0)).toBe(false);
    notebook.start(4, 0);
    expect(inkLength()).toBeCloseTo(planLength(4), 5);
    expect(notebook.step(0)).toBe(true);
    expect(notebook.step(0)).toBe(false);
    notebook.start(1, 0);
    expect(fills).toHaveLength(3);
    expect(inkLength()).toBeCloseTo(planLength(1), 5);
    expect(notebook.step(0)).toBe(true);
    expect(notebook.step(0)).toBe(false);
  });

  it("leaves the pencil at rest", () => {
    const notebook = createNotebook(document, true);
    notebook.start(0, 0);
    expect([...notebook.tip(0)]).toEqual(REST);
    notebook.step(0);
    expect([...notebook.tip(0)]).toEqual(REST);
  });
});
