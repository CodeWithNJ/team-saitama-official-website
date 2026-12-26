import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createClockFace } from "@/engine/clock-face";

const FAMILY = 'archivo, "archivo Fallback", Arial, sans-serif';

/** Every fill, with the context's settings at the time. */
let fills: Record<string, unknown>[];

beforeEach(() => {
  fills = [];
  const context: Record<string, unknown> = {
    fillRect: (...args: number[]) =>
      fills.push({ rect: args, fill: context.fillStyle }),
    fillText: (...args: unknown[]) =>
      fills.push({
        text: args,
        fill: context.fillStyle,
        font: context.font,
        align: context.textAlign,
        baseline: context.textBaseline,
      }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => context) as unknown as HTMLCanvasElement["getContext"],
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** The black fill and the time drawn over it. */
const drawn = (text: string) => [
  { rect: [0, 0, 256, 128], fill: "#000" },
  {
    text: [text, 128, 68, 240],
    fill: "#fff",
    font: `600 92px ${FAMILY}`,
    align: "center",
    baseline: "middle",
  },
];

describe("createClockFace", () => {
  it("draws the time in white on black, in the page's font", () => {
    const clock = createClockFace(document, FAMILY);
    expect([clock.canvas.width, clock.canvas.height]).toEqual([256, 128]);
    expect(clock.draw("9:00")).toBe(true);
    expect(fills).toEqual(drawn("9:00"));
  });

  it("draws only when the text changes", () => {
    const clock = createClockFace(document, FAMILY);
    clock.draw("9:00");
    expect(clock.draw("9:00")).toBe(false);
    expect(fills).toHaveLength(2);
    expect(clock.draw("10:30")).toBe(true);
    expect(fills.slice(2)).toEqual(drawn("10:30"));
  });

  it("draws the current text again on redraw", () => {
    const clock = createClockFace(document, FAMILY);
    clock.draw("10:30");
    clock.redraw();
    expect(fills.slice(2)).toEqual(drawn("10:30"));
    expect(clock.draw("10:30")).toBe(false);
  });

  it("throws without a 2D canvas", () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(() => createClockFace(document, FAMILY)).toThrow("2D canvas");
  });
});
