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
          <div className="hold">
            Scene {index} <button type="button">Button {index}</button>
          </div>
        </section>
      ))}
    </main>
  );
}

const hold = (index: number) =>
  screen.getByTestId(`scene-${index}`).firstElementChild as HTMLElement;

const button = (index: number) =>
  screen.getByRole("button", { name: `Button ${index}` });

/** The scroll position where a scene starts, and becomes pinned. */
const topOf = (index: number) =>
  LENGTHS.slice(0, index).reduce((sum, length) => sum + length * VH, 0);

/** The last scroll position where a scene is still pinned. */
const endOf = (index: number) => topOf(index + 1) - VH;

/** Focus is answered in the next frame, after the browser's own scroll. */
const nextFrame = () =>
  act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));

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
    LENGTHS.forEach((_, index) =>
      expect(hold(index)).not.toHaveAttribute("data-gone"),
    );
    expect(storyStore.get().s).toBe(0);
  });

  it("shows the right state at once when opened mid-page", () => {
    scrollY = 2.7 * VH;
    renderPage();
    expect(storyStore.get().s).toBeCloseTo(1);
    expect(hold(0).style.opacity).toBe("0");
    expect(hold(0)).toHaveAttribute("data-gone");
    expect(
      screen.getByRole("link", { name: `${site.name}, back to the top` }),
    ).toHaveAttribute("data-shown");
  });

  it("fades the hero text as it scrolls away, and marks it once it's gone", () => {
    renderPage();
    scrollTo(VH * 0.21);
    expect(Number(hold(0).style.opacity)).toBeCloseTo(0.5);
    expect(hold(0)).not.toHaveAttribute("data-gone");
    scrollTo(VH);
    expect(hold(0).style.opacity).toBe("0");
    expect(hold(0)).toHaveAttribute("data-gone");
    scrollTo(0);
    expect(hold(0).style.opacity).toBe("1");
    expect(hold(0)).not.toHaveAttribute("data-gone");
  });

  it("keeps a passed scene for screen readers and the keyboard", () => {
    renderPage();
    scrollTo(topOf(5));
    expect(hold(4)).toHaveAttribute("data-gone");
    // By role, so anything hidden from assistive technology would fail.
    LENGTHS.forEach((_, index) => expect(button(index)).toBeInTheDocument());
    button(4).focus();
    expect(button(4)).toHaveFocus();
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

  describe("when something takes focus", () => {
    const pageScroll = vi.fn();

    beforeEach(() => {
      pageScroll.mockClear();
      vi.stubGlobal("scrollTo", pageScroll);
      vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrollY);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("scrolls to where a passed scene is still pinned", async () => {
      renderPage();
      scrollTo(topOf(5));
      button(4).focus();
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledOnce();
      const [{ top, behavior }] = pageScroll.mock.calls[0];
      expect(top).toBeCloseTo(endOf(4));
      expect(behavior).toBe("instant");
      scrollTo(top);
      expect(hold(4).style.opacity).toBe("1");
    });

    it("scrolls to the top for the hero, which fades from the start", async () => {
      renderPage();
      scrollTo(topOf(1));
      button(0).focus();
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledOnce();
      expect(pageScroll.mock.calls[0][0].top).toBeCloseTo(0);
    });

    it("finishes a scroll by the browser that stops in the fade", async () => {
      renderPage();
      scrollTo(topOf(5));
      button(4).focus();
      scrollTo(endOf(4) + VH * 0.3);
      expect(hold(4)).not.toHaveAttribute("data-gone");
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledOnce();
      expect(pageScroll.mock.calls[0][0].top).toBeCloseTo(endOf(4));
    });

    it("reads the page again when no scroll event has come yet", async () => {
      renderPage();
      scrollTo(topOf(4));
      scrollY = topOf(5);
      button(4).focus();
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledOnce();
      expect(pageScroll.mock.calls[0][0].top).toBeCloseTo(endOf(4));
    });

    it("stays put when the scene is on show", async () => {
      renderPage();
      scrollTo(topOf(4));
      button(4).focus();
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();
    });

    it("stays put for a click in a scene that is fading", async () => {
      renderPage();
      scrollTo(endOf(4) + VH * 0.2);
      const target = button(4);
      vi.spyOn(target, "matches").mockReturnValue(false);
      target.focus();
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();
    });

    it("doesn't pull back a visitor who scrolls away from the focus", async () => {
      renderPage();
      scrollTo(topOf(4));
      button(4).focus();
      await nextFrame();
      scrollTo(topOf(5));
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();

      // Leaving the window and coming back focuses the same button again.
      window.dispatchEvent(new Event("blur"));
      button(4).dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();
    });

    it("ignores focus outside the scenes", async () => {
      renderPage();
      scrollTo(topOf(5));
      screen.getByRole("link", { name: "Team" }).focus();
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();
    });

    it("stops answering focus when it unmounts", async () => {
      const page = (story: boolean) => (
        <>
          <SiteHeader />
          <Scenes />
          {story && <StoryScroll />}
        </>
      );
      const { rerender } = render(page(true));
      scrollTo(topOf(5));
      // One focus is still waiting for its frame, and one comes after.
      button(4).focus();
      rerender(page(false));
      await nextFrame();
      button(3).focus();
      await nextFrame();
      expect(pageScroll).not.toHaveBeenCalled();
    });

    it("removes every listener it added", () => {
      const live = new Set<string>();
      for (const target of [window, document]) {
        const name = target === window ? "window" : "document";
        vi.spyOn(target, "addEventListener").mockImplementation((type) => {
          live.add(`${name} ${type}`);
        });
        vi.spyOn(target, "removeEventListener").mockImplementation((type) => {
          live.delete(`${name} ${type}`);
        });
      }
      const { rerender } = render(<Scenes />);
      live.clear();
      rerender(
        <>
          <Scenes />
          <StoryScroll />
        </>,
      );
      expect(live).toContain("document focusin");
      rerender(<Scenes />);
      expect([...live]).toEqual([]);
    });
  });

  it("does nothing without exactly six scenes", () => {
    renderPage(5);
    scrollTo(VH);
    expect(storyStore.get()).toBe(INITIAL_STORY);
    expect(hold(0).style.opacity).toBe("");
    expect(clock()).toHaveTextContent("");
  });
});
