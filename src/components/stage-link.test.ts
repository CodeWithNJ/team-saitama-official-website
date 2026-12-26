import { afterEach, describe, expect, it, vi } from "vitest";

import { stageLink } from "@/components/stage-link";
import { layoutFor, roomCamera } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";

const layout = layoutFor(1440, 900);
const frame: EngineFrame = {
  s: 0,
  layout,
  cam: layout.night,
  room: roomCamera(layout, 0, false),
  clock: { label: "Friday 9:00 pm", face: "9:00" },
  view: { width: 1440, height: 900, shownWidth: 1440, shownHeight: 900 },
  pointer: [0, 0],
};

afterEach(() => {
  stageLink.hover(-1);
  stageLink.sketch(0);
  stageLink.connect(null);
});

describe("stageLink", () => {
  it("sends each frame to every subscriber until it unsubscribes", () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = stageLink.subscribe(first);
    const stopSecond = stageLink.subscribe(second);
    stageLink.publish(frame);
    expect(first).toHaveBeenCalledExactlyOnceWith(frame);
    expect(second).toHaveBeenCalledExactlyOnceWith(frame);

    stopFirst();
    stageLink.publish(frame);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
    stopSecond();
  });

  it("forwards hover to the connected engine", () => {
    const old = { hover: vi.fn(), sketch: vi.fn() };
    const current = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(old);
    stageLink.connect(current);
    stageLink.hover(3);
    stageLink.hover(-1);
    expect(current.hover.mock.calls).toEqual([[3], [-1]]);
    expect(old.hover).not.toHaveBeenCalled();
  });

  it("sends nothing to an engine that was disconnected", () => {
    const engine = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(engine);
    stageLink.connect(null);
    stageLink.hover(1);
    expect(engine.hover).not.toHaveBeenCalled();
  });

  it("is drawing from an engine's first frame until it disconnects", () => {
    expect(stageLink.drawing()).toBe(false);
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    expect(stageLink.drawing()).toBe(false);

    // Already true for whoever receives that first frame.
    const seen: boolean[] = [];
    const stop = stageLink.subscribe(() => seen.push(stageLink.drawing()));
    stageLink.publish(frame);
    stop();
    expect(seen).toEqual([true]);
    expect(stageLink.drawing()).toBe(true);

    stageLink.connect(null);
    expect(stageLink.drawing()).toBe(false);
  });

  it("waits for a new engine's own first frame", () => {
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    stageLink.publish(frame);
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    expect(stageLink.drawing()).toBe(false);
    stageLink.publish(frame);
    expect(stageLink.drawing()).toBe(true);
  });

  it("lights the same window again when an engine restarts", () => {
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    stageLink.hover(2);
    stageLink.connect(null);
    const restarted = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(restarted);
    expect(restarted.hover).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("asks a new engine for the first sketch by default", () => {
    const engine = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(engine);
    expect(engine.sketch).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("forwards every sketch to the connected engine, repeats included", () => {
    const old = { hover: vi.fn(), sketch: vi.fn() };
    const current = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(old);
    stageLink.connect(current);
    old.sketch.mockClear();
    current.sketch.mockClear();
    stageLink.sketch(3);
    stageLink.sketch(3);
    expect(current.sketch.mock.calls).toEqual([[3], [3]]);
    expect(old.sketch).not.toHaveBeenCalled();
  });

  it("sends no sketch to an engine that was disconnected", () => {
    const engine = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(engine);
    engine.sketch.mockClear();
    stageLink.connect(null);
    stageLink.sketch(1);
    expect(engine.sketch).not.toHaveBeenCalled();
  });

  it("draws the last sketch asked for when an engine restarts", () => {
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    stageLink.sketch(2);
    stageLink.connect(null);
    // Asked for while nothing was connected.
    stageLink.sketch(4);
    const restarted = { hover: vi.fn(), sketch: vi.fn() };
    stageLink.connect(restarted);
    expect(restarted.sketch).toHaveBeenCalledExactlyOnceWith(4);
  });
});
