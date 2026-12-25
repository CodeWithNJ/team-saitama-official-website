import { describe, expect, it } from "vitest";

import {
  approach,
  blendFor,
  FOG,
  GOVERNOR_START,
  LIGHTNING_START,
  lightning,
  nextScale,
  smoothStory,
  WET,
  type StoryState,
} from "@/engine/frame";
import type { Slot } from "@/engine/types";

const allReady = (): boolean => true;
const zeros = [0, 0, 0, 0, 0, 0] as const;

describe("approach", () => {
  it("moves by 1 - exp(-dt * rate)", () => {
    expect(approach(0, 1, 6.5, 0.016)).toBeCloseTo(
      1 - Math.exp(-0.016 * 6.5),
      12,
    );
    expect(approach(2, 4, 3, 0.1)).toBeCloseTo(
      2 + 2 * (1 - Math.exp(-0.3)),
      12,
    );
  });

  it("stays put with no time and stays at the target", () => {
    expect(approach(0.3, 1, 9, 0)).toBe(0.3);
    expect(approach(1, 1, 9, 0.05)).toBe(1);
  });
});

describe("smoothStory", () => {
  const target: StoryState = { s: 1, q: [1, 0.5, 0, 0, 0, 0] };
  const start: StoryState = { s: 0, q: zeros };

  it("smooths s and q at rate 6.5", () => {
    const v = 1 - Math.exp(-0.016 * 6.5);
    const { story, moved } = smoothStory(start, target, 0.016, false);
    expect(story.s).toBeCloseTo(v, 12);
    expect(story.q[0]).toBeCloseTo(v, 12);
    expect(story.q[1]).toBeCloseTo(0.5 * v, 12);
    expect(moved).toBeCloseTo((1 - v) * 2.5, 12);
  });

  it("jumps to the target in still mode, leaving nothing to move", () => {
    const { story, moved } = smoothStory(start, target, 0.016, true);
    expect(story).toEqual(target);
    expect(moved).toBe(0);
  });

  it("reports under 1e-4 once settled", () => {
    expect(smoothStory(target, target, 0.016, false).moved).toBeLessThan(1e-4);
  });
});

describe("blendFor", () => {
  it("shows one slot with no transition at a whole number", () => {
    const blend = blendFor(2, allReady);
    expect(blend).toMatchObject({
      s: 2,
      a: 2,
      transition: false,
      k: 0,
      enter: 0,
      again: false,
    });
    expect(blend.fog).toEqual([0.36, 0]);
    expect(blend.wet).toEqual([1, 0]);
    expect(blend.dawn).toBe(0);
  });

  it("blends two slots during a transition", () => {
    const blend = blendFor(1.25, allReady);
    expect(blend).toMatchObject({
      a: 1,
      b: 2,
      transition: true,
      k: 0.25,
      enter: 0,
    });
    expect(blend.fog).toEqual([FOG[1], FOG[2]]);
    expect(blend.wet).toEqual([WET[1], WET[2]]);
  });

  it("sets enter while leaving slot 0", () => {
    expect(blendFor(0.5, allReady)).toMatchObject({
      a: 0,
      b: 1,
      k: 0.5,
      enter: 1,
    });
    expect(blendFor(0, allReady).enter).toBe(0);
  });

  it("treats the last and first 0.004 as no transition", () => {
    expect(blendFor(1.003, allReady)).toMatchObject({
      a: 1,
      transition: false,
      k: 0,
    });
    const end = blendFor(1.997, allReady);
    expect(end).toMatchObject({ a: 2, transition: false, k: 0 });
    expect(end.fog).toEqual([FOG[2], FOG[3]]);
  });

  it("clamps s to 0 to 5 and holds slot 5", () => {
    expect(blendFor(-1, allReady)).toMatchObject({ s: 0, a: 0 });
    const top = blendFor(7, allReady);
    expect(top).toMatchObject({ s: 5, a: 5, b: 5, transition: false, dawn: 1 });
    expect(top.fog).toEqual([FOG[5], FOG[5]]);
  });

  it("raises dawn past 4", () => {
    expect(blendFor(4, allReady).dawn).toBe(0);
    expect(blendFor(4.5, allReady)).toMatchObject({
      a: 4,
      b: 5,
      dawn: 0.5,
      enter: 0,
    });
  });

  it("falls back to round(s) when a neighbour isn't ready, and asks for another frame", () => {
    const notTwo = (slot: Slot): boolean => slot !== 2;
    const blend = blendFor(1.4, notTwo);
    expect(blend).toMatchObject({
      s: 1,
      a: 1,
      transition: false,
      k: 0,
      again: true,
    });
    expect(blendFor(1.6, notTwo)).toMatchObject({ s: 2, a: 2, again: true });
  });

  it("uses the fallback the engine checked before smoothing", () => {
    const notOne = (slot: Slot): boolean => slot !== 1;
    expect(blendFor(0.6, notOne, 0)).toMatchObject({
      s: 0,
      a: 0,
      transition: false,
      again: true,
    });
  });

  it("falls back at 5 to slot 5 alone", () => {
    expect(blendFor(4.7, (slot) => slot !== 5)).toMatchObject({
      s: 5,
      a: 5,
      transition: false,
    });
  });
});

describe("FOG and WET", () => {
  it("copies the reference values", () => {
    expect(FOG).toEqual([0, 0, 0.36, 0, 0, 0]);
    expect(WET).toEqual([0.22, 0, 1, 0, 0, 0]);
  });
});

describe("lightning", () => {
  const random = (): number => 0.5;

  it("does not strike before time 9", () => {
    expect(lightning(LIGHTNING_START, 9, 0.016, random)).toEqual({
      flash: 0,
      next: 9,
    });
  });

  it("strikes after 9, decays and schedules the next 13 + random * 9 later", () => {
    const state = lightning(LIGHTNING_START, 9.01, 0.016, random);
    expect(state.flash).toBeCloseTo(Math.exp(-0.016 * 2.6), 12);
    expect(state.next).toBeCloseTo(9.01 + 13 + 4.5, 12);
  });

  it("schedules between 13 and 22 s later", () => {
    expect(lightning(LIGHTNING_START, 10, 0, () => 0).next).toBe(23);
    expect(lightning(LIGHTNING_START, 10, 0, () => 1).next).toBe(32);
  });

  it("decays by exp(-dt * 2.6) between strikes", () => {
    const state = lightning({ flash: 0.8, next: 30 }, 20, 0.05, random);
    expect(state).toEqual({ flash: 0.8 * Math.exp(-0.05 * 2.6), next: 30 });
  });
});

describe("nextScale", () => {
  it("does nothing in the first 2.5 s", () => {
    expect(nextScale({ count: 40, scale: 1 }, 0.05, 2500)).toEqual({
      count: 40,
      scale: 1,
      resize: false,
    });
  });

  it("adds 1 for a frame over 24 ms and takes 0.6 otherwise, never below 0", () => {
    expect(nextScale(GOVERNOR_START, 0.025, 3000).count).toBe(1);
    expect(nextScale({ count: 5, scale: 1 }, 0.024, 3000).count).toBeCloseTo(
      4.4,
      12,
    );
    expect(nextScale({ count: 0.3, scale: 1 }, 0.016, 3000).count).toBe(0);
  });

  it("drops the scale by 0.82 past 45 slow frames and resets the counter", () => {
    expect(nextScale({ count: 45, scale: 1 }, 0.03, 3000)).toEqual({
      count: 0,
      scale: 0.82,
      resize: true,
    });
    expect(nextScale({ count: 44, scale: 1 }, 0.03, 3000)).toEqual({
      count: 45,
      scale: 1,
      resize: false,
    });
  });

  it("stops dropping once the scale is 0.55 or less", () => {
    expect(nextScale({ count: 45, scale: 0.55 }, 0.03, 3000)).toEqual({
      count: 46,
      scale: 0.55,
      resize: false,
    });
  });

  it("drops four times from 1, to about 0.45", () => {
    let state = { ...GOVERNOR_START };
    let resizes = 0;
    for (let i = 0; i < 1000; i++) {
      const next = nextScale(state, 0.05, 3000 + i);
      if (next.resize) resizes++;
      state = { count: next.count, scale: next.scale };
    }
    expect(resizes).toBe(4);
    expect(state.scale).toBeCloseTo(0.82 ** 4, 12);
  });
});
