import { describe, expect, it, vi } from "vitest";

import { layoutFor } from "@/engine/layout";
import { SCENES } from "@/engine/scenes";
import { call, callCamera } from "@/engine/scenes/call";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Layout, Uniforms } from "@/engine/types";

const PAINTING = 1254;
const UNIFORMS = ["cam", "q", "tall"];
const uniforms: Uniforms = Object.fromEntries(
  UNIFORMS.map((name) => [name, { name } as WebGLUniformLocation]),
);
const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);

/** Creates the scene with a context that records uniforms. */
function setup(still = false) {
  let values: Record<string, number | number[]> = {};
  const gl = {
    uniform1f: (location: { name: string }, value: number) => {
      values[location.name] = value;
    },
    uniform3f: (location: { name: string }, ...value: number[]) => {
      values[location.name] = value;
    },
  } as unknown as WebGL2RenderingContext;
  const instance = call.create({
    gl,
    still,
    fontFamily: "Arial",
    setTexture: vi.fn(),
    invalidate: vi.fn(),
  });
  return (q3: number, layout: Layout = WIDE) => {
    values = {};
    instance.draw(uniforms, {
      slot: 3,
      time: 0,
      elapsed: 0,
      still,
      s: 3,
      // The other scenes' progress differs, so a wrong index shows.
      q: [0.91, 0.92, 0.93, q3, 0.94, 0.95],
      layout,
      lamp: [0, 0, 0, 0, 0],
      face: "9:00",
    });
    return values;
  };
}

describe("call", () => {
  it("is registered with the shared header, crisp, and its texture", () => {
    expect(SCENES.call).toBe(call);
    expect(call.name).toBe("call");
    expect(call.fragment.startsWith(SHADER_HEADER + CRISP)).toBe(true);
    expect(call.textures).toEqual(["call"]);
    for (const name of [...UNIFORMS, ...call.textures.map((t) => `t_${t}`)])
      expect(call.fragment).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it("follows the scroll up, and back down again", () => {
    const draw = setup();
    const path = [0, 0.3, 0.5, 0.62, 1, 0.62, 0.5, 0.3, 0];
    expect(path.map((q3) => draw(q3).q)).toEqual(path);
  });

  it.each([0, 0.3, 0.55, 1])(
    "has recovered in still mode at progress %f",
    (q3) => {
      expect(setup(true)(q3).q).toBe(1);
    },
  );

  it.each([
    ["wide", WIDE, 0],
    ["tall", TALL, 1],
  ] as const)("sets every uniform in the %s layout", (_, layout, tall) => {
    const { x, y, z } = callCamera(layout);
    expect(setup()(0.25, layout)).toEqual({ cam: [x, y, z], q: 0.25, tall });
  });
});

describe("callCamera", () => {
  /** The camera as parts of the painting, the way the design writes it. */
  function parts(a: number) {
    const { x, y, z } = callCamera(layoutFor(a * 1000, 1000));
    return { x: x / PAINTING, y: y / PAINTING, z: z / PAINTING };
  }

  it("has the design's numbers at 1440x900", () => {
    const { x, y, z } = callCamera(WIDE);
    expect(x).toBeCloseTo(372.438, 6); // 0.985 - 0.43 * 1.6 = 0.297
    expect(y).toBeCloseTo(589.38, 6); // 0.47
    expect(z).toBeCloseTo(1078.44, 6); // 0.86
  });

  it("has the design's numbers at 390x844", () => {
    const { x, y, z } = callCamera(TALL);
    expect(x).toBeCloseTo(677.16, 6); // 0.54
    expect(y).toBeCloseTo(927.96, 6); // 1.62 / 2 - 0.07 = 0.74
    expect(z).toBeCloseTo(2031.48, 6); // 1.62
  });

  it("changes framing above aspect 1.2", () => {
    // At 1.2 the design's 0.55 would pass the edge, so the limit decides.
    expect(parts(1.2).x).toBeCloseTo(1 - 0.4386 * 1.2, 10);
    expect(parts(1.21).x).toBeCloseTo(0.985 - 0.43 * 1.21, 10);
    // Below about 1.026 the design's own number holds.
    expect(parts(1).x).toBeCloseTo(0.55, 10);
  });

  it("limits the height and keeps the sides inside the painting when tall", () => {
    // Narrow: the height stops at 1.62.
    expect(parts(0.3).z).toBeCloseTo(1.62, 10);
    expect(parts(0.3).x).toBeCloseTo(0.54, 10);
    // Wider: the width stops at 0.97, and x moves in from 0.54 to fit.
    const { x, y, z } = parts(0.8);
    expect(z).toBeCloseTo(0.97 / 0.8, 10);
    expect(x).toBeCloseTo(0.99 - 0.97 / 2, 10);
    expect(y).toBeCloseTo(z / 2 - (z / 1.62) * 0.07, 10);
  });

  it("never looks past the painting's right edge", () => {
    for (let step = 30; step <= 360; step++) {
      const layout = layoutFor(step * 10, 1000);
      const { x, z } = callCamera(layout);
      // 1.02 is the shader's widest zoom, at the start of the scene.
      const right = x + (z * 1.02 * layout.a) / 2;
      expect(right, `aspect ${layout.a}`).toBeLessThanOrEqual(PAINTING + 1e-6);
    }
  });
});
