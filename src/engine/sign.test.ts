import { afterEach, describe, expect, it, vi } from "vitest";

import { site } from "@/content/site";
import { SIGN_TEXT, blankSign, drawSign } from "@/engine/sign";

const FAMILY = 'archivo, "archivo Fallback", Arial, sans-serif';

/**
 * A 2D context where a letter is 0.8 of the font size wide, or 0.6 when the
 * width isn't expanded. As in Chromium, assigning `font` resets `fontStretch`
 * to what the shorthand says.
 */
function fake2D(options: { modern: boolean }) {
  const texts: {
    text: string;
    x: number;
    y: number;
    font: string;
    stretch: unknown;
    spacing: unknown;
    fill: unknown;
    baseline: unknown;
  }[] = [];
  const cleared: number[][] = [];
  let font = "10px sans-serif";
  const context: Record<string, unknown> = {
    fillStyle: "#000",
    textBaseline: "top",
    clearRect: (...args: number[]) => cleared.push(args),
    measureText(text: string) {
      const size = Number(/([\d.]+)px/.exec(font)?.[1]);
      const expanded = options.modern
        ? context.fontStretch === "expanded"
        : / expanded /.test(font);
      const spacing = parseFloat(String(context.letterSpacing ?? 0));
      const letter = size * (expanded ? 0.8 : 0.6) + spacing;
      return { width: text.length * letter };
    },
    fillText(text: string, x: number, y: number) {
      texts.push({
        text,
        x,
        y,
        font,
        stretch: context.fontStretch,
        spacing: context.letterSpacing,
        fill: context.fillStyle,
        baseline: context.textBaseline,
      });
    },
  };
  Object.defineProperty(context, "font", {
    get: () => font,
    set(value: string) {
      font = value;
      if (options.modern)
        context.fontStretch = / expanded /.test(value) ? "expanded" : "normal";
    },
  });
  if (options.modern) {
    context.fontStretch = "normal";
    context.letterSpacing = "0px";
  }
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => context) as unknown as HTMLCanvasElement["getContext"],
  );
  return { context, texts, cleared };
}

const increasing = (edges: Float32Array) =>
  edges.every((edge, i) => i === 0 || edge > edges[i - 1]);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SIGN_TEXT", () => {
  it("is the site's name", () => {
    expect(SIGN_TEXT).toBe(site.name);
  });
});

describe("blankSign", () => {
  it("makes an untouched 2048x512 canvas with usable measurements", () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext");
    const { canvas, edges, box } = blankSign(document);
    expect([canvas.width, canvas.height]).toEqual([2048, 512]);
    expect(getContext).not.toHaveBeenCalled();
    expect(edges).toHaveLength(8);
    expect(edges[0]).toBeGreaterThan(0);
    expect(increasing(edges)).toBe(true);
    expect(edges[7]).toBe(1);
    expect(box).toEqual([1, 72 / 512]);
  });
});

describe("drawSign", () => {
  it("draws the name once, white, expanded, centred on the baseline", () => {
    const { texts, cleared } = fake2D({ modern: true });
    const { canvas } = blankSign(document);
    const sign = drawSign(canvas, FAMILY);
    // 7 letters of 400 * 0.8 + 4 are 2268 wide at 400px.
    const size = 784000 / 2268;
    const width = 7 * (size * 0.8 + 4);
    expect(sign.canvas).toBe(canvas);
    expect(cleared).toEqual([[0, 0, 2048, 512]]);
    expect(texts).toHaveLength(1);
    expect(texts[0]).toMatchObject({
      text: "SaiTama",
      y: 440,
      font: `800 expanded ${size}px ${FAMILY}`,
      stretch: "expanded",
      spacing: "4px",
      fill: "#fff",
      baseline: "alphabetic",
    });
    expect(texts[0].x).toBeCloseTo((2048 - width) / 2, 6);
    expect(sign.box[0]).toBeCloseTo(width / 2048, 6);
    expect(sign.box[1]).toBe(72 / 512);
  });

  it("gives the right edge of each letter, then 1", () => {
    const { texts } = fake2D({ modern: true });
    const { edges, box } = drawSign(blankSign(document).canvas, FAMILY);
    const left = texts[0].x / 2048;
    expect(edges).toHaveLength(8);
    expect(increasing(edges)).toBe(true);
    expect(edges[0]).toBeCloseTo(left + box[0] / 7, 6);
    expect(edges[6]).toBeCloseTo(left + box[0], 6);
    expect(edges[7]).toBe(1);
  });

  it("never goes over 500px", () => {
    const { context, texts } = fake2D({ modern: true });
    context.measureText = (text: string) => ({ width: text.length * 100 });
    drawSign(blankSign(document).canvas, FAMILY);
    expect(texts[0].font).toBe(`800 expanded 500px ${FAMILY}`);
  });

  it("asks for the width in the shorthand alone in browsers without fontStretch", () => {
    const { context, texts } = fake2D({ modern: false });
    drawSign(blankSign(document).canvas, FAMILY);
    expect(texts[0].font).toMatch(/^800 expanded /);
    expect(context).not.toHaveProperty("fontStretch");
    expect(context).not.toHaveProperty("letterSpacing");
  });
});
