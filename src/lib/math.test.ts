import { describe, expect, it } from "vitest";

import { clamp, lerp, smootherstep } from "@/lib/math";

describe("clamp", () => {
  it("defaults to 0 to 1", () => {
    expect(clamp(-0.5)).toBe(0);
    expect(clamp(0.25)).toBe(0.25);
    expect(clamp(3)).toBe(1);
  });

  it("takes its own limits", () => {
    expect(clamp(-10, -2, 2)).toBe(-2);
    expect(clamp(10, -2, 2)).toBe(2);
    expect(clamp(1.5, -2, 2)).toBe(1.5);
  });
});

describe("lerp", () => {
  it("goes from a to b", () => {
    expect(lerp(2, 6, 0)).toBe(2);
    expect(lerp(2, 6, 0.5)).toBe(4);
    expect(lerp(2, 6, 1)).toBe(6);
  });

  it("does not clamp t", () => {
    expect(lerp(0, 10, 1.5)).toBe(15);
  });
});

describe("smootherstep", () => {
  it("is 0, a half and 1 at the ends and the middle", () => {
    expect(smootherstep(0)).toBe(0);
    expect(smootherstep(0.5)).toBe(0.5);
    expect(smootherstep(1)).toBe(1);
  });

  it("clamps its input", () => {
    expect(smootherstep(-1)).toBe(0);
    expect(smootherstep(2)).toBe(1);
  });

  it("eases in and out", () => {
    expect(smootherstep(0.1)).toBeLessThan(0.1);
    expect(smootherstep(0.9)).toBeGreaterThan(0.9);
  });
});
