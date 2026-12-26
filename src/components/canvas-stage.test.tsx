import { act, render } from "@testing-library/react";
import { Profiler, StrictMode } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";

import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { startEngine } from "@/engine/engine";
import { layoutFor, roomCamera } from "@/engine/layout";
import type { Engine, EngineFrame, EngineOptions } from "@/engine/types";
import { INITIAL_STORY, type StoryState } from "@/lib/story";
import { CanvasStage } from "./canvas-stage";

vi.mock("@/engine/engine", () => ({ startEngine: vi.fn() }));

const start = vi.mocked(startEngine);

type FakeEngine = Engine & {
  go: Mock<Engine["go"]>;
  snap: Mock<Engine["snap"]>;
  hover: Mock<Engine["hover"]>;
  sketch: Mock<Engine["sketch"]>;
  stop: Mock<Engine["stop"]>;
};

let engines: FakeEngine[] = [];
let options: EngineOptions[] = [];

function fakeEngine(): FakeEngine {
  return {
    first: Promise.resolve(),
    go: vi.fn<Engine["go"]>(),
    snap: vi.fn<Engine["snap"]>(),
    hover: vi.fn<Engine["hover"]>(),
    sketch: vi.fn<Engine["sketch"]>(),
    stop: vi.fn<Engine["stop"]>(),
  };
}

let reducedMotion = false;
let motionListeners: Array<() => void> = [];

function setReducedMotion(value: boolean) {
  reducedMotion = value;
  act(() => {
    motionListeners.forEach((listener) => listener());
  });
}

const MID: StoryState = {
  s: 1.4,
  q: [1, 0.3, 0, 0, 0, 0],
  fade: [0, 1, 1, 1, 1, 1],
};
const LATER: StoryState = {
  s: 2.6,
  q: [1, 1, 0.5, 0, 0, 0],
  fade: [0, 0, 1, 1, 1, 1],
};

const LAYOUT = layoutFor(1440, 900);
const FRAME: EngineFrame = {
  s: 0,
  layout: LAYOUT,
  cam: LAYOUT.night,
  room: roomCamera(LAYOUT, 0, false),
  clock: { label: "Friday 9:00 pm", face: "9:00" },
  view: { width: 1440, height: 900, shownWidth: 1440, shownHeight: 900 },
  pointer: [0, 0],
};

const canvas = () => document.querySelector("canvas")!;

beforeEach(() => {
  engines = [];
  options = [];
  reducedMotion = false;
  motionListeners = [];
  start.mockReset();
  start.mockImplementation((_canvas, engineOptions) => {
    const engine = fakeEngine();
    engines.push(engine);
    options.push(engineOptions);
    return engine;
  });
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      get matches() {
        return query === "(prefers-reduced-motion: reduce)" && reducedMotion;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => {
        motionListeners.push(listener);
      },
      removeEventListener: (_: string, listener: () => void) => {
        motionListeners = motionListeners.filter((other) => other !== listener);
      },
    })),
  );
  storyStore.set(INITIAL_STORY);
});

afterEach(() => {
  stageLink.hover(-1);
  stageLink.sketch(0);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  storyStore.set(INITIAL_STORY);
});

describe("CanvasStage", () => {
  it("renders a canvas hidden from screen readers", () => {
    render(<CanvasStage />);
    expect(canvas()).toHaveAttribute("aria-hidden", "true");
    expect(canvas()).not.toHaveClass("plain");
  });

  it("starts the engine on its canvas and jumps to the current story", () => {
    storyStore.set(MID);
    render(<CanvasStage />);
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0]).toBe(canvas());
    expect(options[0].still).toBe(false);
    expect(engines[0].snap).toHaveBeenCalledWith(MID.s, MID.q);
    expect(engines[0].go).not.toHaveBeenCalled();
  });

  it("starts in still mode under reduced motion", () => {
    reducedMotion = true;
    render(<CanvasStage />);
    expect(options[0].still).toBe(true);
  });

  it("moves the engine when the story changes, without re-rendering", () => {
    const onRender = vi.fn();
    render(
      <Profiler id="stage" onRender={onRender}>
        <CanvasStage />
      </Profiler>,
    );
    const renders = onRender.mock.calls.length;
    act(() => storyStore.set(MID));
    act(() => storyStore.set(LATER));
    expect(engines[0].go).toHaveBeenNthCalledWith(1, MID.s, MID.q);
    expect(engines[0].go).toHaveBeenNthCalledWith(2, LATER.s, LATER.q);
    expect(onRender).toHaveBeenCalledTimes(renders);
  });

  it("falls back to the plain page and warns once when WebGL2 is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    start.mockImplementation(() => {
      throw new Error("WebGL2 is not available");
    });
    render(<CanvasStage />);
    expect(canvas()).toHaveClass("plain");
    expect(warn).toHaveBeenCalledTimes(1);

    // A later change of the setting doesn't try again or warn again.
    setReducedMotion(true);
    expect(start).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("stops the engine and falls back when a shader fails", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<CanvasStage />);
    act(() => options[0].onFail(new Error("link failed")));
    expect(engines[0].stop).toHaveBeenCalledTimes(1);
    expect(canvas()).toHaveClass("plain");
    expect(warn).toHaveBeenCalledTimes(1);

    // A second failure from the stopped engine is ignored, and it is no
    // longer fed the story.
    act(() => options[0].onFail(new Error("again")));
    act(() => storyStore.set(MID));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(engines[0].stop).toHaveBeenCalledTimes(1);
    expect(engines[0].go).not.toHaveBeenCalled();
  });

  it("stops an engine whose shader fails while it starts", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    start.mockImplementation((_canvas, engineOptions) => {
      const engine = fakeEngine();
      engines.push(engine);
      engineOptions.onFail(new Error("link failed"));
      return engine;
    });
    render(<CanvasStage />);
    expect(engines[0].stop).toHaveBeenCalledTimes(1);
    expect(engines[0].snap).not.toHaveBeenCalled();
    expect(canvas()).toHaveClass("plain");
  });

  it("restarts the engine when the reduced-motion setting changes", () => {
    render(<CanvasStage />);
    storyStore.set(MID);
    setReducedMotion(true);
    expect(engines).toHaveLength(2);
    expect(engines[0].stop).toHaveBeenCalledTimes(1);
    expect(options[1].still).toBe(true);
    expect(engines[1].snap).toHaveBeenCalledWith(MID.s, MID.q);

    act(() => storyStore.set(LATER));
    expect(engines[1].go).toHaveBeenCalledWith(LATER.s, LATER.q);
    expect(engines[0].go).toHaveBeenCalledTimes(1);

    setReducedMotion(false);
    expect(engines).toHaveLength(3);
    expect(options[2].still).toBe(false);
  });

  it("stops the engine and lets go of the story on unmount", () => {
    const { unmount } = render(<CanvasStage />);
    unmount();
    expect(engines[0].stop).toHaveBeenCalledTimes(1);
    expect(motionListeners).toHaveLength(0);
    act(() => storyStore.set(MID));
    expect(engines[0].go).not.toHaveBeenCalled();
  });

  it("leaves exactly one engine running under Strict Mode", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <StrictMode>
        <CanvasStage />
      </StrictMode>,
    );
    // Mounted, unmounted and mounted again.
    expect(engines).toHaveLength(2);
    const running = engines.filter((engine) => !engine.stop.mock.calls.length);
    expect(running).toHaveLength(1);
    expect(motionListeners).toHaveLength(1);
    act(() => storyStore.set(MID));
    for (const engine of engines) {
      if (engine === running[0]) {
        expect(engine.go).toHaveBeenCalledWith(MID.s, MID.q);
      } else {
        expect(engine.go).not.toHaveBeenCalled();
      }
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns once under Strict Mode when WebGL2 is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    start.mockImplementation(() => {
      throw new Error("WebGL2 is not available");
    });
    render(
      <StrictMode>
        <CanvasStage />
      </StrictMode>,
    );
    expect(canvas()).toHaveClass("plain");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("passes hover to the running engine only", () => {
    const { unmount } = render(<CanvasStage />);
    stageLink.hover(2);
    expect(engines[0].hover).toHaveBeenCalledExactlyOnceWith(2);

    setReducedMotion(true);
    stageLink.hover(3);
    expect(engines[0].hover).toHaveBeenCalledTimes(1);
    // The new engine first lights the window that was already lit.
    expect(engines[1].hover.mock.calls).toEqual([[2], [3]]);

    unmount();
    stageLink.hover(4);
    expect(engines[1].hover).toHaveBeenCalledTimes(2);
  });

  it("asks a restarted engine for the sketch the old one was drawing", () => {
    render(<CanvasStage />);
    stageLink.sketch(2);
    expect(engines[0].sketch.mock.calls).toEqual([[0], [2]]);

    setReducedMotion(true);
    expect(engines[1].sketch).toHaveBeenCalledExactlyOnceWith(2);
    expect(engines[0].sketch).toHaveBeenCalledTimes(2);
  });

  it("disconnects when a shader fails", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<CanvasStage />);
    act(() => options[0].onFail(new Error("link failed")));
    stageLink.hover(1);
    expect(engines[0].hover).not.toHaveBeenCalled();
  });

  it("publishes frames from the running engine only, without re-rendering", () => {
    const listener = vi.fn();
    const unsubscribe = stageLink.subscribe(listener);
    const onRender = vi.fn();
    const { unmount } = render(
      <Profiler id="stage" onRender={onRender}>
        <CanvasStage />
      </Profiler>,
    );
    const renders = onRender.mock.calls.length;
    act(() => options[0].onFrame?.(FRAME));
    expect(listener).toHaveBeenCalledExactlyOnceWith(FRAME);
    expect(onRender).toHaveBeenCalledTimes(renders);

    setReducedMotion(true);
    options[0].onFrame?.(FRAME);
    expect(listener).toHaveBeenCalledTimes(1);
    options[1].onFrame?.(FRAME);
    expect(listener).toHaveBeenCalledTimes(2);

    unmount();
    options[1].onFrame?.(FRAME);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});
