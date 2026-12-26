import { act, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stageLink } from "@/components/stage-link";
import { members } from "@/content/team";
import { layoutFor, roomCamera, windowRect } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";
import { LIT_STAGE } from "@/lib/motion";
import { memberScrollTop } from "@/lib/story";
import { LitWindows } from "./lit-windows";

function frameAt(
  s: number,
  width = 1440,
  height = 900,
  pointer: EngineFrame["pointer"] = [0, 0],
): EngineFrame {
  const layout = layoutFor(width, height);
  return {
    s,
    layout,
    cam: layout.night,
    room: roomCamera(layout, 0, false),
    clock: { label: "Friday 9:00 pm", face: "9:00" },
    view: { width, height, shownWidth: width, shownHeight: height },
    pointer,
  };
}

// Found by text of the name even while a button is hidden.
const button = (index: number) =>
  screen.getByLabelText<HTMLButtonElement>(`Meet ${members[index].name}`);
const publish = (frame: EngineFrame) => act(() => stageLink.publish(frame));

const engine = { hover: vi.fn(), sketch: vi.fn() };

beforeEach(() => {
  engine.hover.mockReset();
  stageLink.connect(engine);
});

afterEach(() => {
  stageLink.hover(-1);
  stageLink.connect(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("LitWindows", () => {
  it("has a named button for every member, in order", () => {
    render(<LitWindows />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(members.length);
    members.forEach((member, index) => {
      expect(buttons[index]).toHaveAccessibleName(`Meet ${member.name}`);
      expect(buttons[index]).toHaveTextContent(member.shortName);
      expect(buttons[index]).toHaveAttribute("type", "button");
    });
  });

  it("lights the window under the pointer", () => {
    render(<LitWindows />);
    fireEvent.pointerEnter(button(3));
    expect(engine.hover).toHaveBeenLastCalledWith(3);
    fireEvent.pointerLeave(button(3));
    expect(engine.hover).toHaveBeenLastCalledWith(-1);
  });

  it("lights the focused window", () => {
    render(<LitWindows />);
    act(() => button(1).focus());
    expect(engine.hover).toHaveBeenLastCalledWith(1);
    act(() => button(1).blur());
    expect(engine.hover).toHaveBeenLastCalledWith(-1);
  });

  it("keeps the focused window lit after the pointer passes over", () => {
    render(<LitWindows />);
    act(() => button(1).focus());
    fireEvent.pointerEnter(button(3));
    expect(engine.hover).toHaveBeenLastCalledWith(3);
    fireEvent.pointerLeave(button(3));
    expect(engine.hover).toHaveBeenLastCalledWith(1);
  });

  it("keeps the window under the pointer lit when focus leaves", () => {
    render(<LitWindows />);
    act(() => button(1).focus());
    fireEvent.pointerEnter(button(3));
    act(() => button(1).blur());
    expect(engine.hover).toHaveBeenLastCalledWith(3);
  });

  it.each([
    { reduce: false, behavior: "smooth" },
    { reduce: true, behavior: "instant" },
  ])("scrolls to the person chosen ($behavior)", ({ reduce, behavior }) => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    vi.stubGlobal("innerHeight", 900);
    vi.stubGlobal("scrollY", 100);
    vi.stubGlobal("matchMedia", () => ({ matches: reduce }));
    render(
      <>
        <LitWindows />
        <section id="team" />
      </>,
    );
    vi.spyOn(
      document.getElementById("team")!,
      "getBoundingClientRect",
    ).mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 2330, width: 1440, height: 6840 }),
    );
    fireEvent.click(button(3));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      top: memberScrollTop(3, { top: 2430, height: 6840 }, 900),
      behavior,
    });
  });

  it.each([
    [1440, 900],
    [390, 844],
  ])("lays each button over its window at %ix%i", (width, height) => {
    render(<LitWindows />);
    const frame = frameAt(0, width, height, [0.5, -0.5]);
    publish(frame);
    members.forEach((_, index) => {
      const rect = windowRect(frame.layout.cells[index], frame);
      const { style } = button(index);
      expect(parseFloat(style.width)).toBeCloseTo(rect.width, 2);
      expect(parseFloat(style.height)).toBeCloseTo(rect.height, 2);
      const [x, y] = style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number);
      expect(x).toBeCloseTo(rect.x, 2);
      expect(y).toBeCloseTo(rect.y, 2);
      expect(button(index)).toBeVisible();
    });
  });

  it("hides the buttons once the camera has left, and brings them back", () => {
    render(<LitWindows />);
    publish(frameAt(0));
    publish(frameAt(LIT_STAGE));
    members.forEach((_, index) => expect(button(index)).not.toBeVisible());
    publish(frameAt(LIT_STAGE - 0.01));
    members.forEach((_, index) => expect(button(index)).toBeVisible());
  });

  it("hides only the windows that are fully off screen", () => {
    render(<LitWindows />);
    // Just past the tall arrangement, the outer windows are outside the view.
    const frame = frameAt(0, 800, 900);
    publish(frame);
    const shown = members.map((_, index) => {
      const { x, width } = windowRect(frame.layout.cells[index], frame);
      return x + width > 0 && x < 800;
    });
    expect(shown).toEqual([false, true, true, true, false]);
    members.forEach((_, index) => {
      if (shown[index]) expect(button(index)).toBeVisible();
      else expect(button(index)).not.toBeVisible();
    });
  });

  it("never re-renders for a frame", () => {
    const onRender = vi.fn();
    render(
      <Profiler id="lit" onRender={onRender}>
        <LitWindows />
      </Profiler>,
    );
    const renders = onRender.mock.calls.length;
    publish(frameAt(0));
    publish(frameAt(0.1));
    publish(frameAt(1));
    expect(onRender).toHaveBeenCalledTimes(renders);
  });

  it("stops following frames after unmount", () => {
    const { unmount } = render(<LitWindows />);
    const first = button(0);
    unmount();
    publish(frameAt(0));
    expect(first.style.transform).toBe("");
  });
});
