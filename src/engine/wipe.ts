// The wipe canvas of `a0` (`D`, `O`, `ne`, `ee`): where the pointer has wiped
// the fogged pane clean. The glass pass reads it as `t_wipe`.

export const WIPE_WIDTH = 256;
export const WIPE_HEIGHT = 160;
/** Seconds the wipe keeps fading after the last stroke. */
const FADE_SECONDS = 6;

export type Wipe = {
  readonly canvas: HTMLCanvasElement;
  /** Wipes from the last point to `x`, `y`, both 0 to 1 of the viewport. */
  paint(x: number, y: number): void;
  /** Fades the wipe for `dt` seconds. True when the canvas changed and needs uploading. */
  fade(dt: number): boolean;
  /** Ends the current stroke, so the next one starts fresh. */
  reset(): void;
};

/** Throws when the 2D canvas isn't available. */
export function createWipe(doc: Document): Wipe {
  const canvas = doc.createElement("canvas");
  canvas.width = WIPE_WIDTH;
  canvas.height = WIPE_HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas for the wipe");
  context.fillStyle = "#000";
  context.fillRect(0, 0, 256, 160);

  let last: readonly [number, number] | null = null;
  let left = 0;

  return {
    canvas,
    paint(x, y) {
      const px = x * 256;
      const py = y * 160;
      context.strokeStyle = "rgba(255,255,255,.5)";
      context.lineCap = "round";
      for (const width of [34, 24, 15]) {
        context.lineWidth = width;
        context.beginPath();
        context.moveTo(last?.[0] ?? px, last?.[1] ?? py);
        context.lineTo(px + 0.01, py);
        context.stroke();
      }
      last = [px, py];
      left = FADE_SECONDS;
    },
    fade(dt) {
      if (!(left > 0)) return false;
      left -= dt;
      context.fillStyle = `rgba(0,0,0,${dt * 0.5})`;
      context.fillRect(0, 0, 256, 160);
      return true;
    },
    reset() {
      last = null;
    },
  };
}
