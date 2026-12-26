import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { layoutFor } from "@/engine/layout";
import { PAGE_MATRICES, PENCIL_REST } from "@/engine/notebook";
import { SCENES } from "@/engine/scenes";
import { desk, deskCamera } from "@/engine/scenes/desk";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Layout, Uniforms } from "@/engine/types";

const UNIFORMS = ["cam", "tip", "pageL", "pageR", "tall"];
const uniforms: Uniforms = Object.fromEntries(
  UNIFORMS.map((name) => [name, { name } as WebGLUniformLocation]),
);
const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);

const stroke = vi.fn();

beforeEach(() => {
  stroke.mockReset();
  const context = {
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    kind: string,
  ) => (kind === "2d" ? context : null)) as HTMLCanvasElement["getContext"]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Creates the scene with a context that records uniforms and uploads. */
function setup(still = false) {
  const calls: { call: string; name: string; value: unknown[] }[] = [];
  const record =
    (call: string) =>
    (location: { name: string }, ...value: unknown[]) => {
      calls.push({ call, name: location.name, value });
    };
  const gl = {
    uniform1f: record("uniform1f"),
    uniform3f: record("uniform3f"),
    uniformMatrix3fv: record("uniformMatrix3fv"),
  } as unknown as WebGL2RenderingContext;
  const setTexture =
    vi.fn<(name: string, source: TexImageSource, mipmap: boolean) => void>();
  const instance = desk.create({
    gl,
    still,
    fontFamily: "Arial",
    setTexture,
    invalidate: vi.fn(),
  });
  const draw = (time: number, layout: Layout = WIDE) => {
    calls.length = 0;
    instance.draw(uniforms, {
      slot: 4,
      time,
      elapsed: 0,
      still,
      s: 4,
      q: [0, 0, 0, 0, 0, 0],
      layout,
      lamp: [0, 0, 0, 0, 0],
      face: "9:00",
    });
    return Object.fromEntries(calls.map((c) => [c.name, c]));
  };
  return { draw, setTexture, instance };
}

describe("desk", () => {
  it("is registered with the shared header, crisp, and its textures", () => {
    expect(SCENES.desk).toBe(desk);
    expect(desk.name).toBe("desk");
    expect(desk.fragment.startsWith(SHADER_HEADER + CRISP)).toBe(true);
    // `ink` is uploaded inside `draw`, so it must be the last unit bound.
    expect(desk.textures).toEqual(["desk", "pencil", "ink"]);
    for (const name of [...UNIFORMS, ...desk.textures.map((t) => `t_${t}`)])
      expect(desk.fragment).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it.each([
    ["wide", WIDE, 0],
    ["tall", TALL, 1],
  ] as const)("sets every uniform in the %s layout", (_, layout, tall) => {
    const { x, y, z } = deskCamera(layout);
    const sent = setup().draw(1, layout);
    expect(Object.keys(sent).sort()).toEqual([...UNIFORMS].sort());
    expect(sent.cam).toMatchObject({ call: "uniform3f", value: [x, y, z] });
    expect(sent.tip).toMatchObject({
      call: "uniform3f",
      value: [...PENCIL_REST, 0],
    });
    // Stored by columns already, so not transposed.
    for (const [i, name] of ["pageL", "pageR"].entries())
      expect(sent[name]).toMatchObject({
        call: "uniformMatrix3fv",
        value: [false, PAGE_MATRICES[i]],
      });
    expect(sent.tall).toMatchObject({ call: "uniform1f", value: [tall] });
  });

  it("uploads blank pages when created, without mipmaps", () => {
    const { draw, setTexture } = setup();
    expect(setTexture.mock.calls).toEqual([
      ["ink", expect.any(HTMLCanvasElement), false],
    ]);
    draw(0);
    draw(1);
    expect(setTexture).toHaveBeenCalledTimes(1);
  });

  it("uploads the ink only when it changed", () => {
    const { draw, setTexture, instance } = setup();
    // Asked for before the first frame, when the clock is still at 0.
    instance.sketch?.(0, 0);
    expect(setTexture).toHaveBeenCalledTimes(1);
    draw(0.016); // The cleared pages.
    expect(setTexture).toHaveBeenCalledTimes(2);
    draw(0.2); // Before the first line.
    expect(setTexture).toHaveBeenCalledTimes(2);
    expect(stroke).not.toHaveBeenCalled();
    draw(1);
    draw(2);
    expect(setTexture).toHaveBeenCalledTimes(4);
    expect(stroke).toHaveBeenCalled();
    draw(5); // The last of it, due by 4.85.
    expect(setTexture).toHaveBeenCalledTimes(5);
    draw(6);
    draw(7);
    expect(setTexture).toHaveBeenCalledTimes(5);
    for (const call of setTexture.mock.calls) {
      expect(call[0]).toBe("ink");
      expect(call[2]).toBe(false);
    }
  });

  it("moves the pencil off its rest while drawing, and back after", () => {
    const { draw, instance } = setup();
    instance.sketch?.(0, 0);
    let sent = draw(0);
    for (let time = 0.05; time < 2; time += 0.05) sent = draw(time);
    const drawing = sent.tip.value as number[];
    expect(drawing[2]).toBeGreaterThan(0.9);
    expect(drawing.slice(0, 2)).not.toEqual([...PENCIL_REST]);
    for (let time = 2; time < 9; time += 0.05) sent = draw(time);
    const rest = sent.tip.value as number[];
    expect(rest[0]).toBeCloseTo(PENCIL_REST[0], 2);
    expect(rest[1]).toBeCloseTo(PENCIL_REST[1], 2);
    expect(rest[2]).toBeCloseTo(0, 2);
  });

  it("sends the pencil to the line in the frame that draws it", () => {
    const { draw, instance } = setup();
    instance.sketch?.(0, 0);
    expect(draw(0.2).tip.value).toEqual([...PENCIL_REST, 0]);
    expect((draw(1).tip.value as number[])[2]).toBeGreaterThan(0.9);
  });

  it("shows the finished sketch in the first still frame", () => {
    const { draw, setTexture, instance } = setup(true);
    instance.sketch?.(2, 0);
    expect(stroke).toHaveBeenCalled();
    const sent = draw(40);
    expect(setTexture).toHaveBeenCalledTimes(2);
    expect(sent.tip.value).toEqual([...PENCIL_REST, 0]);
    draw(40);
    expect(setTexture).toHaveBeenCalledTimes(2);
  });
});

describe("deskCamera", () => {
  it("has the design's numbers at 1440x900", () => {
    const { x, y, z } = deskCamera(WIDE);
    expect(z).toBeCloseTo(800, 10); // 1240 / 1.6 is 775, under the least.
    expect(x).toBe(627);
    expect(y).toBeCloseTo(190, 10);
  });

  it("has the design's numbers at 390x844", () => {
    const { x, y, z } = deskCamera(TALL);
    expect(z).toBeCloseTo((860 * 844) / 390, 8);
    expect(x).toBe(650);
    expect(y).toBeCloseTo(590 - (430 * 844) / 390, 8);
  });

  it("fits the painting's width when wide but not very wide", () => {
    const { y, z } = deskCamera(layoutFor(1000, 1000));
    expect(z).toBeCloseTo(1240, 10);
    expect(y).toBeCloseTo(-30, 10);
  });
});
