import { act, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stageLink } from "@/components/stage-link";
import { members } from "@/content/team";
import { chairPoint, layoutFor, roomCamera } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";
import { CHAIR_STAGE } from "@/lib/motion";
import { memberScrollTop } from "@/lib/story";
import { ChairNames } from "./chair-names";

/** Progress of the team scene with the camera resting on a person. */
const at = (person: number) => (person + 1.2) / 5.999;

function frameAt(
  s: number,
  {
    q1 = 0,
    width = 1440,
    height = 900,
    shownHeight = height,
    pointer = [0, 0],
  }: {
    q1?: number;
    width?: number;
    height?: number;
    shownHeight?: number;
    pointer?: EngineFrame["pointer"];
  } = {},
): EngineFrame {
  const layout = layoutFor(width, height);
  return {
    s,
    layout,
    cam: layout.night,
    room: roomCamera(layout, q1, false),
    clock: { label: "Friday 10:30 pm", face: "10:30" },
    view: { width, height, shownWidth: width, shownHeight },
    pointer,
  };
}

const name = (index: number) =>
  screen.getByText<HTMLButtonElement>(members[index].shortName);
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

describe("ChairNames", () => {
  it("has every name, for the pointer only", () => {
    render(<ChairNames />);
    // The list under the text is what keyboards and screen readers use.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    members.forEach((_, index) => {
      expect(name(index).tagName).toBe("BUTTON");
      expect(name(index).tabIndex).toBe(-1);
    });
  });

  it("tells the engine which name is under the pointer", () => {
    render(<ChairNames />);
    fireEvent.pointerEnter(name(3));
    expect(engine.hover).toHaveBeenLastCalledWith(3);
    fireEvent.pointerLeave(name(3));
    expect(engine.hover).toHaveBeenLastCalledWith(-1);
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
        <ChairNames />
        <section id="team" />
      </>,
    );
    vi.spyOn(
      document.getElementById("team")!,
      "getBoundingClientRect",
    ).mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 2330, width: 1440, height: 6840 }),
    );
    fireEvent.click(name(3));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      top: memberScrollTop(3, { top: 2430, height: 6840 }, 900),
      behavior,
    });
  });

  it.each([
    ["the whole desk", frameAt(1, { pointer: [0.5, -0.5] })],
    ["one person", frameAt(1, { q1: at(1), pointer: [1, 1] })],
    [
      "a phone with its address bar showing",
      frameAt(1, { width: 390, height: 744, shownHeight: 844 }),
    ],
  ])("puts each name on its chair: %s", (_, frame) => {
    render(<ChairNames />);
    publish(frame);
    members.forEach((_, index) => {
      const point = chairPoint(index, frame);
      const { style } = name(index);
      // The CSSOM writes two equal scales as one.
      const match = style.transform.match(
        /^translate\((.+)px, (.+)px\) translate\(-50%, -50%\) scale\(([^,]+)(?:, (.+))?\)$/,
      );
      expect(match).not.toBeNull();
      const [x, y, scaleX, scaleY = scaleX] = match!
        .slice(1)
        .filter((value) => value !== undefined)
        .map(Number);
      expect(x).toBeCloseTo(point.x, 2);
      expect(y).toBeCloseTo(point.y, 2);
      expect(scaleX).toBeCloseTo(point.scaleX, 4);
      expect(scaleY).toBeCloseTo(point.scaleY, 4);
      expect(Number(style.opacity)).toBeCloseTo(point.opacity, 4);
      expect(name(index)).toBeVisible();
    });
  });

  it("shows the names only while the desk is on stage", () => {
    render(<ChairNames />);
    for (const s of [0, CHAIR_STAGE.min, CHAIR_STAGE.max, 3]) {
      publish(frameAt(1));
      members.forEach((_, index) => expect(name(index)).toBeVisible());
      publish(frameAt(s));
      members.forEach((_, index) => expect(name(index)).not.toBeVisible());
    }
  });

  it("hides names that have faded out, so they can't be clicked", () => {
    render(<ChairNames />);
    // On a phone every name fades once the camera is on a person.
    publish(frameAt(1, { q1: at(2), width: 390, height: 844 }));
    members.forEach((_, index) => expect(name(index)).not.toBeVisible());
    // In range, but the names have already faded with the scene.
    publish(frameAt(1.55));
    members.forEach((_, index) => expect(name(index)).not.toBeVisible());
    publish(frameAt(1));
    members.forEach((_, index) => expect(name(index)).toBeVisible());
  });

  it("drops the glow when the name under the pointer hides", () => {
    render(<ChairNames />);
    publish(frameAt(1));
    fireEvent.pointerEnter(name(2));
    publish(frameAt(1.1));
    expect(engine.hover).toHaveBeenLastCalledWith(2);
    publish(frameAt(2));
    publish(frameAt(2.1));
    expect(engine.hover.mock.calls).toEqual([[2], [-1]]);
  });

  it("leaves another layer's glow alone while its names are hidden", () => {
    render(<ChairNames />);
    act(() => stageLink.hover(4));
    publish(frameAt(0));
    expect(engine.hover.mock.calls).toEqual([[4]]);
  });

  it("never re-renders for a frame", () => {
    const onRender = vi.fn();
    render(
      <Profiler id="chairs" onRender={onRender}>
        <ChairNames />
      </Profiler>,
    );
    const renders = onRender.mock.calls.length;
    publish(frameAt(0));
    publish(frameAt(1));
    publish(frameAt(1, { q1: at(3) }));
    expect(onRender).toHaveBeenCalledTimes(renders);
  });

  it("stops following frames after unmount", () => {
    const { unmount } = render(<ChairNames />);
    const first = name(0);
    unmount();
    publish(frameAt(1));
    expect(first.style.transform).toBe("");
  });
});
