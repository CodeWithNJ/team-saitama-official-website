import { describe, expect, it } from "vitest";

import { RAIN_FADE_SAMPLES, fillRainNoise, rainTarget } from "@/lib/rain";

const F = RAIN_FADE_SAMPLES;
const SAMPLE_RATE = 8000;

/** A small seeded generator (mulberry32), so every run fills the same rain. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hands out `values` in order, then `rest` for ever. */
function scripted(values: number[], rest: number): () => number {
  let n = 0;
  return () => (n < values.length ? values[n++] : rest);
}

describe("rainTarget", () => {
  it("is bright and moderate outside the facade", () => {
    expect(rainTarget(0, true)).toEqual({ frequency: 3600, gain: 0.13 });
  });

  it("is dull and louder in the room", () => {
    expect(rainTarget(1, true)).toEqual({ frequency: 620, gain: 0.2 });
  });

  it("counts the street as outdoors", () => {
    expect(rainTarget(2, true)).toEqual({ frequency: 3600, gain: 0.13 });
  });

  it("is dull on the call and at the desk", () => {
    expect(rainTarget(3, true)).toEqual({ frequency: 620, gain: 0.2 });
    expect(rainTarget(4, true)).toEqual({ frequency: 620, gain: 0.2 });
  });

  it("is almost silent at sunrise", () => {
    expect(rainTarget(5, true)).toEqual({ frequency: 3600, gain: 0.02 });
  });

  it("goes quiet only once s is past 4.4", () => {
    expect(rainTarget(4.4, true)).toEqual({ frequency: 620, gain: 0.2 });
    expect(rainTarget(4.41, true)).toEqual({ frequency: 620, gain: 0.02 });
  });

  it("picks the scene by rounding s", () => {
    expect(rainTarget(0.49, true).frequency).toBe(3600);
    expect(rainTarget(0.5, true).frequency).toBe(620);
  });

  it("keeps the scene's filter but no gain when off", () => {
    expect(rainTarget(0, false)).toEqual({ frequency: 3600, gain: 0 });
    expect(rainTarget(1, false)).toEqual({ frequency: 620, gain: 0 });
    expect(rainTarget(4.8, false)).toEqual({ frequency: 3600, gain: 0 });
  });

  it("holds the end scenes outside the story's range", () => {
    expect(rainTarget(-1, true)).toEqual(rainTarget(0, true));
    expect(rainTarget(7, true)).toEqual(rainTarget(5, true));
  });
});

describe("fillRainNoise", () => {
  const LENGTH = SAMPLE_RATE * 4;

  function rain(seed: number, length = LENGTH): Float32Array {
    const channel = new Float32Array(length).fill(Number.NaN);
    fillRainNoise(channel, SAMPLE_RATE, seeded(seed));
    return channel;
  }

  it("fills every sample with a finite, bounded value", () => {
    const channel = rain(1);
    // White 0.16, low-passed noise at most 1.6, a drop at most 0.45.
    const limit = 0.16 + 1.6 + 0.45;
    for (const value of channel) {
      expect(Number.isFinite(value)).toBe(true);
      expect(Math.abs(value)).toBeLessThanOrEqual(limit);
    }
  });

  it("is not silent", () => {
    const channel = rain(2);
    const rms = Math.sqrt(channel.reduce((sum, v) => sum + v * v, 0) / LENGTH);
    expect(rms).toBeGreaterThan(0.05);
  });

  it("is the same for the same random sequence", () => {
    expect(rain(3)).toEqual(rain(3));
    expect(rain(3)).not.toEqual(rain(4));
  });

  it("starts exactly where a loop ending F samples early would continue", () => {
    const channel = rain(5);
    // The loop plays 0 .. LENGTH - F - 1, then jumps to 0. The sample that
    // would have come next is LENGTH - F, which the fade leaves untouched.
    expect(channel[0]).toBe(channel[LENGTH - F]);
  });

  it("makes no bigger step at the loop seam than the rain makes anyway", () => {
    const channel = rain(6);
    let largest = 0;
    for (let n = F + 1; n < LENGTH; n++) {
      largest = Math.max(largest, Math.abs(channel[n] - channel[n - 1]));
    }
    const seam = Math.abs(channel[0] - channel[LENGTH - F - 1]);
    const fadeEnd = Math.abs(channel[F] - channel[F - 1]);
    expect(seam).toBeLessThanOrEqual(largest);
    expect(fadeEnd).toBeLessThanOrEqual(largest);
  });

  it("blends from the tail into the start across the fade", () => {
    // With random() fixed at 0.75 the raw signal is a smooth rise, so the
    // start (low) and the tail (settled) differ and the blend shows.
    const length = 3 * F;
    const channel = new Float32Array(length);
    fillRainNoise(channel, SAMPLE_RATE, () => 0.75);
    const raw = new Float32Array(length);
    let rumble = 0;
    for (let n = 0; n < length; n++) {
      rumble = rumble * 0.97 + 0.5 * 0.03;
      raw[n] = 0.5 * 0.16 + rumble * 1.6;
    }
    for (const n of [0, F / 4, F / 2, F - 1]) {
      const expected = raw[n] * (n / F) + raw[length - F + n] * (1 - n / F);
      expect(channel[n]).toBeCloseTo(expected, 5);
    }
    expect(channel[F]).toBeCloseTo(raw[F], 6);
  });

  it("adds a rare drop, using a third random() only when one falls", () => {
    // Every sample before the drop takes two calls: noise, then the chance.
    const before = F + 10;
    const calls = Array<number>(before * 2).fill(0.5);
    // Noise 0, the chance passes, then the drop's size: (1 - 0.5) * 0.9.
    calls.push(0.5, 0.9995, 1);
    const channel = new Float32Array(3 * F);
    fillRainNoise(channel, SAMPLE_RATE, scripted(calls, 0.5));
    expect(channel[before]).toBeCloseTo(0.45, 6);
    expect(channel[before - 1]).toBe(0);
    expect(channel[before + 1]).toBe(0);
  });
});
