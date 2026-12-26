// The face of the orange desk clock: the time in white on black (`C`, `w` and
// `T` of the reference). The room shader reads its brightness and colours it.

const WIDTH = 256;
const HEIGHT = 128;

export type ClockFace = {
  canvas: HTMLCanvasElement;
  /** Draws `text`. True when the canvas changed. */
  draw(text: string): boolean;
  /** Draws the current text again, once the font is in. */
  redraw(): void;
};

/** `family` is a CSS family list. */
export function createClockFace(document: Document, family: string): ClockFace {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");
  let current = "";
  const redraw = (): void => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#fff";
    context.font = `600 92px ${family}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(current, 128, 68, 240);
  };
  return {
    canvas,
    draw(text) {
      if (text === current) return false;
      current = text;
      redraw();
      return true;
    },
    redraw,
  };
}
