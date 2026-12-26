import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { storyStore } from "@/components/story-store";
import { rainTarget } from "@/lib/rain";
import { INITIAL_STORY } from "@/lib/story";
import { RainButton } from "./rain-button";

class FakeParam {
  value = 0;
  targets: number[] = [];
  setTargetAtTime(value: number) {
    this.targets.push(value);
    return this;
  }
}

class FakeNode {
  connect<T>(next: T) {
    return next;
  }
  disconnect() {}
}

class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  sampleRate = 8000;
  currentTime = 0;
  destination = new FakeNode();
  closed = 0;
  gain = new FakeParam();
  constructor() {
    FakeAudioContext.made.push(this);
  }
  createBuffer(channels: number, length: number) {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return { getChannelData: (c: number) => data[c] };
  }
  createBufferSource() {
    return Object.assign(new FakeNode(), {
      buffer: null,
      loop: false,
      loopEnd: 0,
      start() {},
      stop() {},
    });
  }
  createBiquadFilter() {
    return Object.assign(new FakeNode(), {
      type: "",
      frequency: new FakeParam(),
    });
  }
  createGain() {
    return Object.assign(new FakeNode(), { gain: this.gain });
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    this.closed++;
    return Promise.resolve();
  }
}

const button = () => screen.getByRole("button", { name: /^Rain (on|off)$/ });
const press = () => fireEvent.click(button());
const atStage = (s: number) => {
  act(() => {
    storyStore.set({ ...INITIAL_STORY, s });
  });
};

beforeEach(() => {
  FakeAudioContext.made = [];
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  vi.unstubAllGlobals();
  storyStore.set(INITIAL_STORY);
});

describe("RainButton", () => {
  it("starts off, with no audio context, even as the story moves", () => {
    render(<RainButton />);
    expect(screen.getByRole("button", { name: "Rain off" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    atStage(1);
    atStage(3.5);
    expect(FakeAudioContext.made).toHaveLength(0);
  });

  it("names itself apart from its content, and shows the same words", () => {
    render(<RainButton />);
    expect(button()).toHaveAttribute("aria-label", "Rain off");
    expect(button()).toHaveTextContent(/^Rain off$/);
    press();
    expect(button()).toHaveAttribute("aria-label", "Rain on");
    expect(button()).toHaveTextContent(/^Rain on$/);
  });

  it("builds the sound on the first press and reuses it after", () => {
    render(<RainButton />);

    press();
    expect(FakeAudioContext.made).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Rain on" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    press();
    expect(FakeAudioContext.made).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Rain off" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("starts at the scene the story is on", () => {
    atStage(1);
    render(<RainButton />);
    press();
    expect(FakeAudioContext.made[0].gain.targets.at(-1)).toBe(
      rainTarget(1, true).gain,
    );
  });

  it("follows the story once it is playing", () => {
    render(<RainButton />);
    press();
    const { gain } = FakeAudioContext.made[0];
    expect(gain.targets.at(-1)).toBe(rainTarget(0, true).gain);

    atStage(1);
    expect(gain.targets.at(-1)).toBe(rainTarget(1, true).gain);
    atStage(4.5);
    expect(gain.targets.at(-1)).toBe(rainTarget(4.5, true).gain);
  });

  it("closes the context when it unmounts", () => {
    const { unmount } = render(<RainButton />);
    press();
    unmount();
    expect(FakeAudioContext.made[0].closed).toBe(1);
  });

  it("lets go of the page and the story when it unmounts", () => {
    const added = vi.spyOn(window, "addEventListener");
    const removed = vi.spyOn(window, "removeEventListener");
    const release = vi.fn();
    const subscribe = vi
      .spyOn(storyStore, "subscribe")
      .mockReturnValue(release);
    try {
      const { unmount } = render(<RainButton />);
      const handler = added.mock.calls.find(([type]) => type === "pagehide");
      expect(handler).toBeDefined();
      expect(subscribe).toHaveBeenCalledTimes(1);
      expect(release).not.toHaveBeenCalled();

      unmount();
      expect(removed).toHaveBeenCalledWith("pagehide", handler?.[1]);
      expect(release).toHaveBeenCalledTimes(1);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("stops and turns off when the page is left, then starts afresh", () => {
    render(<RainButton />);
    press();

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(FakeAudioContext.made[0].closed).toBe(1);
    expect(screen.getByRole("button", { name: "Rain off" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    press();
    expect(FakeAudioContext.made).toHaveLength(2);
    expect(FakeAudioContext.made[1].closed).toBe(0);
    expect(button()).toHaveAccessibleName("Rain on");
  });

  it("stays off without Web Audio", () => {
    vi.stubGlobal("AudioContext", undefined);
    render(<RainButton />);
    expect(press).not.toThrow();
    expect(screen.getByRole("button", { name: "Rain off" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
