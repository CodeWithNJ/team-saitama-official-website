import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/site-header";
import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { site } from "@/content/site";
import { layoutFor, roomCamera } from "@/engine/layout";
import { INITIAL_STORY } from "@/lib/story";
import { StoryScroll } from "./story-scroll";

const VH = 900;
/** Scene heights in viewport heights, as the reference sets them. */
const LENGTHS = [2.7, 7.6, 2.1, 2.1, 2.1, 2.5];

let scrollY = 0;

/** The scenes' rectangles in the viewport when the page is scrolled to `scrollY`. */
function rectFor(index: number): DOMRect {
  const top =
    LENGTHS.slice(0, index).reduce((sum, length) => sum + length * VH, 0) -
    scrollY;
  const height = LENGTHS[index] * VH;
  return {
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 1440,
    width: 1440,
    x: 0,
    y: top,
    toJSON: () => ({}),
  };
}

function Scenes({ count = 6 }: { count?: number }) {
  return (
    <main>
      {LENGTHS.slice(0, count).map((_, index) => (
        <section
          key={index}
          className="scene"
          data-testid={`scene-${index}`}
          ref={(element) => {
            if (element) element.getBoundingClientRect = () => rectFor(index);
          }}
        >
          <div className="hold">Scene {index}</div>
        </section>
      ))}
    </main>
  );
}

const hold = (index: number) =>
  screen.getByTestId(`scene-${index}`).firstElementChild as HTMLElement;

const clock = () => document.querySelector("header .time");

function scrollTo(y: number) {
  scrollY = y;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

/** The canvas draws a frame showing `label`. */
function drawFrame(label: string) {
  const layout = layoutFor(1440, VH);
  act(() =>
    stageLink.publish({
      s: 1,
      layout,
      cam: layout.night,
      room: roomCamera(layout, 0, false),
      clock: { label, face: label.split(" ")[1] },
      view: { width: 1440, height: VH, shownWidth: 1440, shownHeight: VH },
      pointer: [0, 0],
    }),
  );
}

let reducedMotion = false;
let motionListeners: Array<() => void> = [];

beforeEach(() => {
  scrollY = 0;
  reducedMotion = false;
  motionListeners = [];
  vi.stubGlobal("innerHeight", VH);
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
  stageLink.connect(null);
  vi.unstubAllGlobals();
  storyStore.set(INITIAL_STORY);
});

function renderPage(count = 6) {
  return render(
    <>
      <SiteHeader />
      <Scenes count={count} />
      <StoryScroll />
    </>,
  );
}

describe("StoryScroll", () => {
  it("shows Friday 9:00 pm and every scene's text at the top", () => {
    renderPage();
    expect(clock()).toHaveTextContent("Friday 9:00 pm");
    expect(hold(0).style.opacity).toBe("1");
    expect(hold(0).style.visibility).toBe("");
    expect(storyStore.get().s).toBe(0);
  });

  it("shows the right state at once when opened mid-page", () => {
    scrollY = 2.7 * VH;
    renderPage();
    expect(storyStore.get().s).toBeCloseTo(1);
    expect(hold(0).style.visibility).toBe("hidden");
    expect(
      screen.getByRole("link", { name: `${site.name}, back to the top` }),
    ).toHaveAttribute("data-shown");
  });

  it("fades and hides the hero text as it scrolls away", () => {
    renderPage();
    scrollTo(VH * 0.21);
    expect(Number(hold(0).style.opacity)).toBeCloseTo(0.5);
    expect(hold(0).style.visibility).toBe("");
    scrollTo(VH);
    expect(hold(0).style.opacity).toBe("0");
    expect(hold(0).style.visibility).toBe("hidden");
  });

  it("publishes the story and the clock on scroll and resize", () => {
    renderPage();
    scrollTo(VH);
    expect(storyStore.get().s).toBeCloseTo(1 / 2.7);
    expect(clock()).toHaveTextContent("Friday 9:30 pm");

    scrollY = 0;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(storyStore.get().s).toBe(0);
    expect(clock()).toHaveTextContent("Friday 9:00 pm");
  });

  it("reaches Sunday 6:00 am at the end", () => {
    renderPage();
    scrollTo(LENGTHS.reduce((sum, length) => sum + length * VH, 0) - VH);
    expect(storyStore.get().s).toBe(5);
    expect(clock()).toHaveTextContent("Sunday 6:00 am");
  });

  it("rounds the stage for the clock under reduced motion", () => {
    reducedMotion = true;
    renderPage();
    scrollTo(VH);
    expect(clock()).toHaveTextContent("Friday 9:00 pm");
    expect(storyStore.get().s).toBeCloseTo(1 / 2.7);
  });

  it("follows a change of the reduced-motion setting", () => {
    renderPage();
    scrollTo(VH);
    expect(clock()).toHaveTextContent("Friday 9:30 pm");
    reducedMotion = true;
    act(() => {
      motionListeners.forEach((listener) => listener());
    });
    expect(clock()).toHaveTextContent("Friday 9:00 pm");
  });

  it("shows the canvas's time while it draws, not its own", () => {
    renderPage();
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    // Connected, but nothing is drawn yet.
    scrollTo(VH);
    expect(clock()).toHaveTextContent("Friday 9:30 pm");

    drawFrame("Friday 9:15 pm");
    expect(clock()).toHaveTextContent("Friday 9:15 pm");
    // The smoothed picture is behind the page, and the header waits for it.
    scrollTo(2.7 * VH);
    expect(storyStore.get().s).toBeCloseTo(1);
    expect(clock()).toHaveTextContent("Friday 9:15 pm");
    drawFrame("Friday 10:30 pm");
    expect(clock()).toHaveTextContent("Friday 10:30 pm");
  });

  it("goes back to its own time once the canvas stops", () => {
    renderPage();
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    drawFrame("Saturday 2:15 am");
    stageLink.connect(null);
    scrollTo(VH);
    expect(clock()).toHaveTextContent("Friday 9:30 pm");
  });

  it("writes the clock only when the time changes", async () => {
    renderPage();
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    drawFrame("Friday 10:30 pm");
    const observer = new MutationObserver(() => {});
    observer.observe(clock()!, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    drawFrame("Friday 10:30 pm");
    expect(observer.takeRecords()).toHaveLength(0);
    drawFrame("Friday 10:45 pm");
    expect(observer.takeRecords()).not.toHaveLength(0);
    observer.disconnect();
  });

  it("stops following the canvas when it unmounts", () => {
    const { rerender } = renderPage();
    stageLink.connect({ hover: vi.fn(), sketch: vi.fn() });
    rerender(
      <>
        <SiteHeader />
        <Scenes />
      </>,
    );
    drawFrame("Saturday 2:15 am");
    expect(clock()).toHaveTextContent("Friday 9:00 pm");
  });

  it("stops listening when it unmounts", () => {
    const { unmount } = renderPage();
    unmount();
    expect(motionListeners).toHaveLength(0);
    const before = storyStore.get();
    scrollTo(VH);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(storyStore.get()).toBe(before);
  });

  it("does nothing without exactly six scenes", () => {
    renderPage(5);
    scrollTo(VH);
    expect(storyStore.get()).toBe(INITIAL_STORY);
    expect(hold(0).style.opacity).toBe("");
    expect(clock()).toHaveTextContent("");
  });
});
