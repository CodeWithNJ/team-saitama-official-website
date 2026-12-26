import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { facadeCamera, layoutFor } from "@/engine/layout";
import { SCENES } from "@/engine/scenes";
import { facade } from "@/engine/scenes/facade";
import { SHADER_HEADER } from "@/engine/shaders/common";
import type { SceneFrame, Uniforms } from "@/engine/types";
import { smootherstep } from "@/lib/math";

const FAMILY = 'archivo, "archivo Fallback", Arial, sans-serif';
const UNIFORMS = [
  "cam",
  "day",
  "cells",
  "signW",
  "signBox",
  "edges",
  "on",
  "lamp",
];
const uniforms: Uniforms = Object.fromEntries(
  UNIFORMS.map((name) => [name, { name } as WebGLUniformLocation]),
);

let fillText: ReturnType<typeof vi.fn>;
let load: ReturnType<typeof vi.fn>;
/** Settles the font request made by the scene. */
let font: { resolve: () => void; reject: (error: Error) => void };

/** Creates the scene with a context that records uniforms and uploads. */
function setup(still = false) {
  let values: Record<string, unknown> = {};
  const record = (location: { name: string }, ...args: unknown[]) => {
    values[location.name] = args.map((value) =>
      value instanceof Float32Array ? Array.from(value) : value,
    );
  };
  const gl = {
    uniform1f: record,
    uniform2f: record,
    uniform3f: record,
    uniform1fv: record,
    uniform2fv: record,
  } as unknown as WebGL2RenderingContext;
  /** Each upload, with how many times the name had been drawn by then. */
  const uploads: { name: string; mipmap: boolean; drawn: number }[] = [];
  const invalidate = vi.fn();
  const instance = facade.create({
    gl,
    still,
    fontFamily: FAMILY,
    setTexture: (name, _source, mipmap) =>
      uploads.push({ name, mipmap, drawn: fillText.mock.calls.length }),
    invalidate,
  });
  const draw = (frame: Partial<SceneFrame> = {}) => {
    values = {};
    instance.draw(uniforms, {
      slot: 0,
      time: 0,
      elapsed: 0,
      still,
      s: 0,
      q: [0, 0, 0, 0, 0, 0],
      layout: layoutFor(1440, 900),
      lamp: [0, 0, 0, 0, 0],
      face: "9:00",
      ...frame,
    });
    return values as Record<string, unknown[]>;
  };
  return { instance, draw, uploads, invalidate };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const atSunrise = (q5: number): Partial<SceneFrame> => ({
  slot: 5,
  s: 5,
  q: [1, 1, 1, 1, 1, q5],
});

beforeEach(() => {
  fillText = vi.fn();
  const context = {
    clearRect: vi.fn(),
    fillText,
    measureText: (text: string) => ({ width: text.length * 300 }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => context) as unknown as HTMLCanvasElement["getContext"],
  );
  load = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        font = { resolve, reject };
      }),
  );
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "fonts");
});

describe("facade", () => {
  it("is registered with the shared header and its textures in order", () => {
    expect(SCENES.facade).toBe(facade);
    expect(facade.name).toBe("facade");
    expect(facade.fragment.startsWith(SHADER_HEADER)).toBe(true);
    expect(facade.textures).toEqual(["city", "people", "sign"]);
    for (const name of UNIFORMS)
      expect(facade.fragment).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it("sets the night uniforms", () => {
    const layout = layoutFor(1440, 900);
    const values = setup().draw({
      elapsed: 1.5,
      s: 0.4,
      layout,
      lamp: [0, 1, 0.5, 0, 0],
    });
    const cam = facadeCamera(0, { s: 0.4, q5: 0, still: false }, layout);
    expect(Object.keys(values).sort()).toEqual([...UNIFORMS].sort());
    expect(values.cam).toEqual([cam.x, cam.y, cam.z]);
    expect(values.day).toEqual([0]);
    expect(values.cells).toEqual([[-3, 0, -1, 0, 0, 1, 2, 0, 3, 1]]);
    expect(values.signW).toEqual([1.36]);
    expect(values.on).toEqual([1.5]);
    const lamp = values.lamp[0] as number[];
    [1, 1.45, 1.225, 1, 1].forEach((value, i) =>
      expect(lamp[i]).toBeCloseTo(value, 6),
    );
  });

  it("sets the sunrise uniforms", () => {
    const layout = layoutFor(1440, 900);
    const values = setup().draw({ ...atSunrise(0.3), elapsed: 90, layout });
    const cam = facadeCamera(5, { s: 5, q5: 0.3, still: false }, layout);
    expect(values.cam).toEqual([cam.x, cam.y, cam.z]);
    expect(values.day).toEqual([smootherstep(0.76)]);
    expect(values.on).toEqual([0]);
  });

  it("switches the sign fully on in still mode, and doesn't settle the camera", () => {
    const { draw } = setup(true);
    const layout = layoutFor(1440, 900);
    expect(draw({ elapsed: 0 }).on).toEqual([9]);
    const values = draw({ ...atSunrise(0), layout });
    expect(values.on).toEqual([0]);
    expect(values.cam).toEqual([layout.dawn.x, layout.dawn.y, layout.dawn.z]);
  });

  it("follows the layout when it changes to the tall arrangement", () => {
    const { draw } = setup();
    draw();
    const values = draw({ layout: layoutFor(390, 844) });
    expect(values.cells).toEqual([[-1, 0, 1, 0, 0, 1, -1, 2, 1, 2]]);
    expect(values.signW).toEqual([0.7]);
  });

  it("puts the window lights out one by one at sunrise", () => {
    const { draw } = setup();
    const lamps = (q5: number) => draw(atSunrise(q5)).lamp[0] as number[];
    expect(lamps(0)).toEqual([1, 1, 1, 1, 1]);
    expect(lamps(1)).toEqual([0, 0, 0, 0, 0]);
    for (let i = 0; i < 5; i++) {
      // Light i fades over q5 = i * 0.95 / 6.2 to (i * 0.95 + 1) / 6.2.
      const middle = lamps((i * 0.95 + 0.5) / 6.2);
      expect(middle[i]).toBeCloseTo(0.5, 5);
      middle.forEach((value, j) => {
        if (j < i) expect(value).toBe(0);
        if (j > i) expect(value).toBe(1);
      });
    }
  });
});

describe("the sign's font", () => {
  it("uploads a blank sign at once and the letters when the font is in", async () => {
    const { draw, uploads, invalidate } = setup();
    expect(uploads).toEqual([{ name: "sign", mipmap: true, drawn: 0 }]);
    expect(draw().signBox).toEqual([1, 72 / 512]);
    await settle();
    expect(uploads).toHaveLength(1);
    expect(invalidate).not.toHaveBeenCalled();

    font.resolve();
    await settle();
    expect(uploads.slice(1)).toEqual([
      { name: "sign", mipmap: true, drawn: 1 },
    ]);
    expect(invalidate).toHaveBeenCalledTimes(1);
    const values = draw();
    expect(values.signBox).toEqual([2100 / 2048, 72 / 512]);
    expect((values.edges[0] as number[])[7]).toBe(1);
  });

  it("waits for the page's font alone, not its local stand-in", () => {
    setup();
    expect(load.mock.calls).toEqual([["800 100px archivo", "SaiTama"]]);
  });

  it("draws with the rest of the family list when the font fails", async () => {
    const { uploads, invalidate } = setup();
    font.reject(new Error("network"));
    await settle();
    expect(uploads).toHaveLength(2);
    expect(uploads[1].drawn).toBe(1);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it.each(["resolve", "reject"] as const)(
    "does nothing after dispose when the font request settles (%s)",
    async (how) => {
      const { instance, uploads, invalidate } = setup();
      instance.dispose();
      font[how](new Error("late"));
      await settle();
      expect(uploads).toHaveLength(1);
      expect(fillText).not.toHaveBeenCalled();
      expect(invalidate).not.toHaveBeenCalled();
    },
  );
});
