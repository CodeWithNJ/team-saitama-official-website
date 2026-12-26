// The rooftop sign: the name as white letters on a transparent canvas (`y` and
// `S` of the reference). The facade shader lights it and casts its shadow.

/** The team's name, the same as `site.name`. */
export const SIGN_TEXT = "SaiTama";

const WIDTH = 2048;
const HEIGHT = 512;
const BASELINE = 440;
/** From the baseline to the bottom of the canvas. */
const DESCENT = 72;

export type Sign = {
  canvas: HTMLCanvasElement;
  /** Right edge of each letter, then 1. 8 values, 0 to 1. */
  edges: Float32Array;
  /** Text width and baseline offset, as fractions of the canvas. */
  box: readonly [number, number];
};

/** An empty sign with evenly spaced letters, to show until the font is in. */
export function blankSign(document: Document): Sign {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const letters = SIGN_TEXT.length;
  return {
    canvas,
    edges: Float32Array.from(
      { length: letters + 1 },
      (_, i) => (i + 1) / (letters + 1),
    ),
    box: [1, DESCENT / HEIGHT],
  };
}

/** Sets weight 800 at the wide setting, in `size` pixels. */
function setFont(
  context: CanvasRenderingContext2D,
  size: number,
  family: string,
): void {
  // The width goes in the shorthand for browsers without `fontStretch`, and is
  // set again after it because assigning `font` can reset it.
  context.font = `800 expanded ${size}px ${family}`;
  if ("fontStretch" in context) context.fontStretch = "expanded";
  if ("letterSpacing" in context) context.letterSpacing = "4px";
}

/**
 * Draws the name on a sign's canvas, as large as fits, and measures it.
 * `family` is a CSS family list.
 */
export function drawSign(canvas: HTMLCanvasElement, family: string): Sign {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#fff";
  context.textBaseline = "alphabetic";
  setFont(context, 400, family);
  const size = Math.min(500, 784e3 / context.measureText(SIGN_TEXT).width);
  setFont(context, size, family);
  const { width } = context.measureText(SIGN_TEXT);
  const left = (WIDTH - width) / 2;
  context.fillText(SIGN_TEXT, left, BASELINE);
  const edges = new Float32Array(SIGN_TEXT.length + 1);
  for (let i = 0; i < SIGN_TEXT.length; i++) {
    const end = context.measureText(SIGN_TEXT.slice(0, i + 1)).width;
    edges[i] = (left + end) / WIDTH;
  }
  edges[SIGN_TEXT.length] = 1;
  return { canvas, edges, box: [width / WIDTH, DESCENT / HEIGHT] };
}
