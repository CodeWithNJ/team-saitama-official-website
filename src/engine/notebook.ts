// The notebook's pages, the ink on them and the pencil (`v1` to `w1`, and `E`
// in `a0`, of the reference). The desk shader maps the ink canvas onto the
// painted pages and draws the pencil at its tip.

import {
  SKETCHES,
  planSketch,
  type Point,
  type SketchPlan,
} from "@/engine/sketches";

const WIDTH = 1536;
const HEIGHT = 768;
const PAGE_WIDTH = 768;
/** Ink canvas pixels per sketch unit. */
const SCALE_X = 1.536;
const SCALE_Y = 1.6;

/** Seconds from `start` to the first line. */
const START_DELAY = 0.25;
const DRAW_SECONDS = 4.6;

type Matrix = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
type Corners = readonly [Point, Point, Point, Point];

/**
 * The matrix, by rows, that takes the unit square to four corners: top left,
 * top right, bottom right, bottom left.
 */
function squareToCorners([p0, p1, p2, p3]: Corners): Matrix {
  const dx1 = p1[0] - p2[0];
  const dx2 = p3[0] - p2[0];
  const dx3 = p0[0] - p1[0] + p2[0] - p3[0];
  const dy1 = p1[1] - p2[1];
  const dy2 = p3[1] - p2[1];
  const dy3 = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  return [
    p1[0] - p0[0] + g * p1[0],
    p3[0] - p0[0] + h * p3[0],
    p0[0],
    p1[1] - p0[1] + g * p1[1],
    p3[1] - p0[1] + h * p3[1],
    p0[1],
    g,
    h,
    1,
  ];
}

/** The inverse, up to a scale, which a projective mapping ignores. */
function invert([a, b, c, d, e, f, g, h, i]: Matrix): Matrix {
  return [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ];
}

/** From where the corners were measured to pixels of the painting. */
const toPainting = ([x, y]: Point): Point => [x + 60, y + 180];

const pageToPainting = (corners: Corners): Matrix =>
  squareToCorners([
    toPainting(corners[0]),
    toPainting(corners[1]),
    toPainting(corners[2]),
    toPainting(corners[3]),
  ]);

/** The left page, then the right. */
const PAGES: readonly [Matrix, Matrix] = [
  pageToPainting([
    [112, 112],
    [408, 72],
    [606, 318],
    [246, 372],
  ]),
  pageToPainting([
    [474, 88],
    [806, 42],
    [1004, 184],
    [634, 272],
  ]),
];

/** The inverse by columns, as `uniformMatrix3fv` takes it untransposed. */
function paintingToPage(page: Matrix): Float32Array {
  const m = invert(page);
  return new Float32Array([
    m[0],
    m[3],
    m[6],
    m[1],
    m[4],
    m[7],
    m[2],
    m[5],
    m[8],
  ]);
}

/** From pixels of the painting to each page, 0 to 1. Left, then right. */
export const PAGE_MATRICES: readonly [Float32Array, Float32Array] = [
  paintingToPage(PAGES[0]),
  paintingToPage(PAGES[1]),
];

/** From sketch units on a page to pixels of the painting. */
export function pagePoint(page: 0 | 1, x: number, y: number): [number, number] {
  const m = PAGES[page];
  const u = x / 500;
  const v = y / 480;
  const w = m[6] * u + m[7] * v + 1;
  return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w];
}

/** Where the pencil lies when it isn't drawing, in pixels of the painting. */
export const PENCIL_REST: readonly [number, number] = [731, 492];

/** x and y in pixels of the painting, then 1 while drawing and 0 at rest. */
type Tip = [number, number, number];

export type Notebook = {
  /** The ink, white on black. The left page is the left half. */
  readonly canvas: HTMLCanvasElement;
  /** Clears the pages and begins a sketch, 0 to 4. Ignores any other index. */
  start(index: number, time: number): void;
  /** Draws the ink due by `time`. True when the canvas needs uploading. */
  step(time: number): boolean;
  /**
   * Moves the pencil on to `time`. Call it once a frame, after `step`. The
   * same array comes back each time.
   */
  tip(time: number): readonly [number, number, number];
};

/**
 * With `still`, a sketch is finished as soon as it starts. Throws when the 2D
 * canvas isn't available.
 */
export function createNotebook(document: Document, still: boolean): Notebook {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");

  let plan: SketchPlan | null = null;
  let startTime = 0;
  /** Length of line drawn so far. */
  let drawn = 0;
  let done = true;
  /** Whether the pages were cleared since the last `step`. */
  let cleared = false;
  /** Where the line ends. */
  let lineEnd: Tip = [...PENCIL_REST, 0];
  const pencil: Tip = [...PENCIL_REST, 0];
  let tipTime = 0;

  const clear = (): void => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, WIDTH, HEIGHT);
  };

  /** Draws the line from `drawn` to `end`. */
  const drawTo = (list: SketchPlan["list"], end: number): void => {
    for (const stroke of list) {
      if (stroke.at > end) break;
      if (stroke.at + stroke.len < drawn) continue;
      let at = stroke.at;
      for (let i = 1; i < stroke.pts.length; i++) {
        const [x0, y0] = stroke.pts[i - 1];
        const [x1, y1] = stroke.pts[i];
        const length = Math.hypot(x1 - x0, y1 - y0);
        if (at + length > drawn && at < end) {
          context.strokeStyle = "rgb(255 255 255 / .82)";
          context.lineCap = "round";
          context.lineWidth =
            stroke.w * (0.85 + 0.3 * Math.abs(Math.sin(i * 1.7 + stroke.at)));
          const left = stroke.page * PAGE_WIDTH;
          const from = Math.max(0, (drawn - at) / length);
          const to = Math.min(1, (end - at) / length);
          const endX = x0 + (x1 - x0) * to;
          const endY = y0 + (y1 - y0) * to;
          context.beginPath();
          context.moveTo(
            left + (x0 + (x1 - x0) * from) * SCALE_X,
            (y0 + (y1 - y0) * from) * SCALE_Y,
          );
          context.lineTo(left + endX * SCALE_X, endY * SCALE_Y);
          context.stroke();
          lineEnd = [...pagePoint(stroke.page, endX, endY), 1];
        }
        at += length;
      }
    }
    drawn = end;
  };

  clear();

  return {
    canvas,
    start(index, time) {
      if (!SKETCHES[index]) return;
      plan = planSketch(index);
      startTime = time + START_DELAY;
      drawn = 0;
      done = false;
      clear();
      cleared = true;
      if (still) {
        drawTo(plan.list, plan.total);
        done = true;
        lineEnd = [...PENCIL_REST, 0];
      }
    },
    step(time) {
      const wasCleared = cleared;
      cleared = false;
      if (!plan || done) return wasCleared;
      const progress = Math.min(
        1,
        Math.max(0, (time - startTime) / DRAW_SECONDS),
      );
      // Before the first line, only the cleared pages need uploading.
      if (progress === 0) return wasCleared;
      drawTo(plan.list, plan.total * progress);
      if (progress >= 1) done = true;
      return true;
    },
    tip(time) {
      const target = done ? [...PENCIL_REST, 0] : lineEnd;
      const dt = Math.min(0.1, Math.max(0, time - tipTime));
      tipTime = time;
      const ease = still ? 1 : 1 - Math.exp(-dt * (done ? 5 : 26));
      for (let i = 0; i < 3; i++) pencil[i] += (target[i] - pencil[i]) * ease;
      return pencil;
    },
  };
}
