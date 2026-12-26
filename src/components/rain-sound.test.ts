import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRain } from "@/components/rain-sound";
import { RAIN_FADE_SAMPLES, RAIN_LOOP_SECONDS, rainTarget } from "@/lib/rain";

const SAMPLE_RATE = 8000;

type Target = { value: number; time: number; constant: number };

class FakeParam {
  #value: number;
  writes: number[] = [];
  targets: Target[] = [];
  constructor(value: number) {
    this.#value = value;
  }
  get value() {
    return this.#value;
  }
  set value(value: number) {
    this.writes.push(value);
    this.#value = value;
  }
  setTargetAtTime(value: number, time: number, constant: number) {
    this.targets.push({ value, time, constant });
    return this;
  }
  get last() {
    return this.targets.at(-1);
  }
}

class FakeNode {
  disconnected = 0;
  outputs: unknown[] = [];
  connect<T>(next: T) {
    this.outputs.push(next);
    return next;
  }
  disconnect() {
    this.disconnected++;
  }
}

class FakeSource extends FakeNode {
  buffer: {
    length: number;
    numberOfChannels: number;
    getChannelData(c: number): Float32Array;
  } | null = null;
  loop = false;
  loopEnd = 0;
  started = 0;
  stopped = 0;
  start() {
    this.started++;
  }
  stop() {
    this.stopped++;
  }
}

class FakeFilter extends FakeNode {
  type = "";
  frequency = new FakeParam(350);
}

class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}

class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  sampleRate = SAMPLE_RATE;
  currentTime = 0;
  destination = new FakeNode();
  resumed = 0;
  closed = 0;
  source = new FakeSource();
  filter = new FakeFilter();
  gainNode = new FakeGain();
  constructor() {
    FakeAudioContext.made.push(this);
  }
  createBuffer(channels: number, length: number) {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return {
      length,
      numberOfChannels: channels,
      getChannelData: (c: number) => data[c],
    };
  }
  createBufferSource() {
    return this.source;
  }
  createBiquadFilter() {
    return this.filter;
  }
  createGain() {
    return this.gainNode;
  }
  resume() {
    this.resumed++;
    return Promise.resolve();
  }
  close() {
    this.closed++;
    return Promise.resolve();
  }
}

const only = () => {
  expect(FakeAudioContext.made).toHaveLength(1);
  return FakeAudioContext.made[0];
};

beforeEach(() => {
  FakeAudioContext.made = [];
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createRain", () => {
  it("builds one audio context, playing a silent looping buffer", () => {
    createRain();
    const ctx = only();
    const { source, filter, gainNode } = ctx;

    expect(source.started).toBe(1);
    expect(source.loop).toBe(true);
    expect(source.loopEnd).toBeCloseTo(
      RAIN_LOOP_SECONDS - RAIN_FADE_SAMPLES / SAMPLE_RATE,
    );
    expect(source.buffer?.numberOfChannels).toBe(2);
    expect(source.buffer?.length).toBe(SAMPLE_RATE * RAIN_LOOP_SECONDS);
    expect(filter.type).toBe("lowpass");
    expect(filter.frequency.value).toBe(3000);
    expect(gainNode.gain.value).toBe(0);
  });

  it("sends the noise through the filter and gain to the speakers", () => {
    createRain();
    const { source, filter, gainNode, destination } = only();
    expect(source.outputs[0]).toBe(filter);
    expect(filter.outputs[0]).toBe(gainNode);
    expect(gainNode.outputs[0]).toBe(destination);
    for (const c of [0, 1]) {
      expect(source.buffer?.getChannelData(c).some((v) => v !== 0)).toBe(true);
    }
  });

  it("turns on by resuming the context and easing to the outdoor sound", () => {
    const rain = createRain();
    const ctx = only();
    ctx.currentTime = 1.5;

    rain.toggle(true);

    const on = rainTarget(0, true);
    expect(ctx.resumed).toBe(1);
    expect(ctx.gainNode.gain.last).toEqual({
      value: on.gain,
      time: 1.5,
      constant: 0.4,
    });
    expect(ctx.filter.frequency.last).toEqual({
      value: on.frequency,
      time: 1.5,
      constant: 0.5,
    });
    expect(on.gain).toBeGreaterThan(0);
  });

  it("eases back to silence when turned off", () => {
    const rain = createRain();
    rain.toggle(true);
    rain.toggle(false);
    expect(only().gainNode.gain.last?.value).toBe(0);
  });

  it("stays quiet if the context refuses to resume", async () => {
    const rain = createRain();
    const ctx = only();
    ctx.resume = () => Promise.reject(new Error("not allowed"));
    expect(() => rain.toggle(true)).not.toThrow();
    await Promise.resolve();
  });

  it("follows the scene, ignoring small moves", () => {
    const rain = createRain();
    rain.toggle(true);
    const { gainNode, filter } = only();
    const before = gainNode.gain.targets.length;

    rain.at(0.08);
    expect(gainNode.gain.targets).toHaveLength(before);

    rain.at(1);
    const room = rainTarget(1, true);
    expect(gainNode.gain.targets).toHaveLength(before + 1);
    expect(gainNode.gain.last?.value).toBe(room.gain);
    expect(filter.frequency.last?.value).toBe(room.frequency);

    rain.at(1.05);
    expect(gainNode.gain.targets).toHaveLength(before + 1);
  });

  it("re-targets once a move is just over 0.08", () => {
    const rain = createRain();
    rain.toggle(true);
    const { gain } = only().gainNode;
    const before = gain.targets.length;
    rain.at(0.081);
    expect(gain.targets).toHaveLength(before + 1);
  });

  it("never sets a value directly once it is playing", () => {
    const rain = createRain();
    const { gainNode, filter } = only();
    const gainWrites = gainNode.gain.writes.length;
    const filterWrites = filter.frequency.writes.length;

    rain.toggle(true);
    rain.at(2);
    rain.at(4.5);
    rain.toggle(false);
    rain.stop();

    expect(gainNode.gain.writes).toHaveLength(gainWrites);
    expect(filter.frequency.writes).toHaveLength(filterWrites);
  });

  it("stops and closes the context once, then ignores everything", () => {
    const rain = createRain();
    rain.toggle(true);
    const ctx = only();

    rain.stop();
    rain.stop();

    expect(ctx.closed).toBe(1);
    expect(ctx.source.stopped).toBe(1);
    expect(ctx.source.disconnected).toBe(1);
    expect(ctx.filter.disconnected).toBe(1);
    expect(ctx.gainNode.disconnected).toBe(1);
    expect(ctx.gainNode.gain.last?.value).toBe(0);

    const targets = ctx.gainNode.gain.targets.length;
    const filterTargets = ctx.filter.frequency.targets.length;
    const resumed = ctx.resumed;
    rain.toggle(true);
    rain.at(3);
    expect(ctx.gainNode.gain.targets).toHaveLength(targets);
    expect(ctx.filter.frequency.targets).toHaveLength(filterTargets);
    expect(ctx.resumed).toBe(resumed);
  });

  it("does not throw if closing fails", async () => {
    const rain = createRain();
    only().close = () => Promise.reject(new Error("already closed"));
    expect(() => rain.stop()).not.toThrow();
    await Promise.resolve();
  });

  it("falls back to webkitAudioContext", () => {
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", FakeAudioContext);
    createRain();
    expect(FakeAudioContext.made).toHaveLength(1);
  });

  it("says so when the browser has no Web Audio", () => {
    vi.stubGlobal("AudioContext", undefined);
    expect(() => createRain()).toThrow();
    expect(FakeAudioContext.made).toHaveLength(0);
  });
});
