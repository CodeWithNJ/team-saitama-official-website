import { describe, expect, it, vi } from "vitest";

import { layoutFor } from "@/engine/layout";
import { SCENES } from "@/engine/scenes";
import { street } from "@/engine/scenes/street";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Layout, Uniforms } from "@/engine/types";

const UNIFORMS = ["fix", "tall"];
const uniforms: Uniforms = Object.fromEntries(
  UNIFORMS.map((name) => [name, { name } as WebGLUniformLocation]),
);
const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);

/** Creates the scene with a context that records uniforms. */
function setup(still = false) {
  let values: Record<string, number> = {};
  const gl = {
    uniform1f: (location: { name: string }, value: number) => {
      values[location.name] = value;
    },
  } as unknown as WebGL2RenderingContext;
  const instance = street.create({
    gl,
    still,
    fontFamily: "Arial",
    setTexture: vi.fn(),
    invalidate: vi.fn(),
  });
  return (q2: number, layout: Layout = WIDE) => {
    values = {};
    instance.draw(uniforms, {
      slot: 2,
      time: 0,
      elapsed: 0,
      still,
      s: 2,
      // The other scenes' progress differs, so a wrong index shows.
      q: [0.91, 0.92, q2, 0.93, 0.94, 0.95],
      layout,
      lamp: [0, 0, 0, 0, 0],
      face: "9:00",
    });
    return values;
  };
}

describe("street", () => {
  it("is registered with the shared header, crisp, and its texture", () => {
    expect(SCENES.street).toBe(street);
    expect(street.name).toBe("street");
    expect(street.fragment.startsWith(SHADER_HEADER + CRISP)).toBe(true);
    expect(street.textures).toEqual(["call"]);
    for (const name of [...UNIFORMS, ...street.textures.map((t) => `t_${t}`)])
      expect(street.fragment).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it("follows the scroll up, and back down again", () => {
    const draw = setup();
    const path = [0, 0.3, 0.42, 0.5, 1, 0.5, 0.42, 0.3, 0];
    expect(path.map((q2) => draw(q2).fix)).toEqual(path);
  });

  it.each([0, 0.3, 0.5, 1])(
    "has the light on in still mode at progress %f",
    (q2) => {
      expect(setup(true)(q2).fix).toBe(1);
    },
  );

  it.each([
    ["wide", WIDE, 0],
    ["tall", TALL, 1],
  ] as const)("sets every uniform in the %s layout", (_, layout, tall) => {
    expect(setup()(0.25, layout)).toEqual({ fix: 0.25, tall });
  });
});
