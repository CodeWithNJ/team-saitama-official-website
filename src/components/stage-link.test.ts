import { afterEach, describe, expect, it, vi } from "vitest";

import { stageLink } from "@/components/stage-link";
import { layoutFor } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";

const layout = layoutFor(1440, 900);
const frame: EngineFrame = {
  s: 0,
  layout,
  cam: layout.night,
  view: { width: 1440, height: 900, shownWidth: 1440, shownHeight: 900 },
  pointer: [0, 0],
};

afterEach(() => {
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
    const old = { hover: vi.fn() };
    const current = { hover: vi.fn() };
    stageLink.connect(old);
    stageLink.connect(current);
    stageLink.hover(3);
    stageLink.hover(-1);
    expect(current.hover.mock.calls).toEqual([[3], [-1]]);
    expect(old.hover).not.toHaveBeenCalled();
  });

  it("ignores hover while no engine is connected", () => {
    const engine = { hover: vi.fn() };
    stageLink.hover(0);
    stageLink.connect(engine);
    stageLink.connect(null);
    stageLink.hover(1);
    expect(engine.hover).not.toHaveBeenCalled();
  });
});
