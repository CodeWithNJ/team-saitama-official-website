import { act, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StoryScroll } from "@/components/story-scroll";
import { storyStore } from "@/components/story-store";
import { site } from "@/content/site";
import { members } from "@/content/team";
import {
  INITIAL_STORY,
  memberIndex,
  memberScrollTop,
  type MemberIndex,
  type StoryState,
} from "@/lib/story";

import { Team } from "./team";

/** A story state the team scene reads as showing `index`. */
function storyAt(index: MemberIndex): StoryState {
  if (index === -1) return INITIAL_STORY;
  const state: StoryState = {
    ...INITIAL_STORY,
    s: 1,
    q: [1, (index + 1.3) / 5.999, 0, 0, 0, 0],
  };
  expect(memberIndex(state)).toBe(index);
  return state;
}

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query.includes("prefers-reduced-motion: reduce"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  );
}

function articles(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("article")];
}

function intro(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>(".intro");
  if (!element) throw new Error("no intro");
  return element;
}

function hold(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>(".hold");
  if (!element) throw new Error("no hold");
  return element;
}

/** Renders the team. The stage applies its first state with no waiting. */
async function renderTeam() {
  return render(<Team />);
}

beforeEach(() => {
  storyStore.set(INITIAL_STORY);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Team in the server HTML", () => {
  it("has every member's name, role, line, story and link, none hidden", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Team />);

    expect(container.querySelectorAll("[hidden]")).toHaveLength(0);
    expect(container.querySelectorAll("[data-on]")).toHaveLength(0);
    expect(container.querySelectorAll("[data-off]")).toHaveLength(0);
    expect(container.querySelectorAll("[aria-current]")).toHaveLength(0);

    const shown = articles(container);
    expect(shown).toHaveLength(members.length);
    members.forEach((member, i) => {
      const article = within(shown[i]);
      expect(
        article.getByRole("heading", { level: 3 }).textContent?.trim(),
      ).toBe(member.name);
      expect(shown[i]).toHaveTextContent(member.job);
      expect(shown[i]).toHaveTextContent(member.headline);
      expect(shown[i]).toHaveTextContent(member.detail);
      expect(
        article.getByRole("link", { name: /on LinkedIn$/ }),
      ).toHaveAttribute("href", member.linkedin);
    });
    expect(container).toHaveTextContent(site.team.lines.join(" "));
  });
});

describe("TeamStage", () => {
  it("shows the intro and no member before the team", async () => {
    const { container } = await renderTeam();

    expect(intro(container)).not.toHaveAttribute("data-off");
    articles(container).forEach((article) =>
      expect(article).not.toHaveAttribute("data-on"),
    );
    expect(hold(container)).toHaveAttribute("data-side", "right");
  });

  it("shows the member the page opens on at once", async () => {
    storyStore.set(storyAt(3));
    const { container } = await renderTeam();

    expect(articles(container)[3]).toHaveAttribute("data-on");
    expect(intro(container)).toHaveAttribute("data-off");
    expect(hold(container)).toHaveAttribute("data-side", "left");
  });

  it("applies the first published state at once, with no motion", async () => {
    const { container } = await renderTeam();
    expect(intro(container)).not.toHaveAttribute("data-off");

    act(() => storyStore.set(storyAt(3)));

    expect(articles(container)[3]).toHaveAttribute("data-on");
    expect(articles(container)[3].style.opacity).toBe("");
    expect(intro(container)).toHaveAttribute("data-off");
    expect(hold(container)).toHaveAttribute("data-side", "left");
  });

  it("shows one member at a time, on the right for the first two", async () => {
    const { container } = await renderTeam();
    const sides = ["right", "right", "left", "left", "left"];

    for (const index of [0, 1, 2, 3, 4] as const) {
      act(() => storyStore.set(storyAt(index)));
      expect(hold(container)).toHaveAttribute("data-side", sides[index]);
      await waitFor(() =>
        expect(articles(container)[index]).toHaveAttribute("data-on"),
      );
      expect(container.querySelectorAll("[data-on]")).toHaveLength(1);
      expect(intro(container)).toHaveAttribute("data-off");
    }

    act(() => storyStore.set(storyAt(-1)));
    await waitFor(() =>
      expect(intro(container)).not.toHaveAttribute("data-off"),
    );
    expect(container.querySelectorAll("[data-on]")).toHaveLength(0);
  });

  it("ends on the latest member after rapid changes", async () => {
    const { container } = await renderTeam();

    act(() => storyStore.set(storyAt(0)));
    act(() => storyStore.set(storyAt(2)));
    act(() => storyStore.set(storyAt(4)));

    await waitFor(() =>
      expect(articles(container)[4]).toHaveAttribute("data-on"),
    );
    expect(container.querySelectorAll("[data-on]")).toHaveLength(1);
  });
});

describe("Members not on show", () => {
  const VH = 900;
  /** The team's rectangle in the page. The other scenes are one screen each. */
  const TEAM = { top: 2430, height: 6840 };
  const pageScroll = vi.fn();
  let scrollY = 0;

  /** All six scenes, with the team second, as on the page. */
  function renderPage() {
    vi.stubGlobal("innerHeight", VH);
    vi.stubGlobal("scrollTo", pageScroll);
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrollY);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const index = [...document.querySelectorAll(".scene")].indexOf(this);
        const [y, height] =
          index === 0
            ? [0, TEAM.top]
            : index === 1
              ? [TEAM.top, TEAM.height]
              : [TEAM.top + TEAM.height + (index - 2) * VH, VH];
        return DOMRect.fromRect({ y: y - scrollY, width: 1440, height });
      },
    );
    return render(
      <main>
        <section className="scene" />
        <Team />
        {[2, 3, 4, 5].map((index) => (
          <section className="scene" key={index} />
        ))}
        <StoryScroll />
      </main>,
    );
  }

  const link = (index: number) =>
    screen.getAllByRole("link", { name: /on LinkedIn$/ })[index];
  const nextFrame = () =>
    act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
  const topFor = (index: number) => memberScrollTop(index, TEAM, VH);

  beforeEach(() => {
    scrollY = 0;
    pageScroll.mockClear();
  });

  it("leaves all five and the heading to screen readers, in order", async () => {
    // With the real styles, so hiding them in the CSS fails here too.
    const style = document.createElement("style");
    style.textContent = readFileSync("src/app/globals.css", "utf8");
    document.head.append(style);
    document.documentElement.classList.add("js");
    try {
      scrollY = topFor(2);
      const { container } = renderPage();
      expect(articles(container)[2]).toHaveAttribute("data-on");
      expect(getComputedStyle(articles(container)[1]).opacity).toBe("0");
      expect(getComputedStyle(articles(container)[2]).opacity).not.toBe("0");
      // Nor may what can't be seen take a click.
      expect(getComputedStyle(link(1)).pointerEvents).toBe("none");
      expect(getComputedStyle(link(2)).pointerEvents).not.toBe("none");

      expect(
        screen
          .getAllByRole("heading", { level: 3 })
          .map((heading) => heading.textContent?.trim()),
      ).toEqual(members.map((member) => member.name));
      expect(screen.getAllByRole("link")).toHaveLength(members.length);
      expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
        site.team.lines.join(" "),
      );
    } finally {
      style.remove();
      document.documentElement.classList.remove("js");
    }
  });

  it.each([
    [false, "smooth"],
    [true, "instant"],
  ])(
    "scrolls to a member whose link takes focus (reduced motion: %s)",
    async (reduce, behavior) => {
      mockReducedMotion(reduce);
      scrollY = topFor(0);
      renderPage();
      link(3).focus();
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledExactlyOnceWith({
        top: topFor(3),
        behavior,
      });
    },
  );

  it("scrolls to the last member from beyond the team", async () => {
    scrollY = TEAM.top + TEAM.height;
    renderPage();
    link(4).focus();
    await nextFrame();
    expect(pageScroll).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ top: topFor(4) }),
    );
  });

  it("stays put for the member on show", async () => {
    scrollY = topFor(2);
    renderPage();
    link(2).focus();
    await nextFrame();
    expect(pageScroll).not.toHaveBeenCalled();
  });

  it("turns back when focus returns before the page has left", async () => {
    scrollY = topFor(1);
    renderPage();
    link(2).focus();
    await nextFrame();
    // Still at member 1, but on the way to member 2.
    link(1).focus();
    await nextFrame();
    expect(pageScroll).toHaveBeenLastCalledWith(
      expect.objectContaining({ top: topFor(1) }),
    );

    // Once the page has come to rest, focus on what is showing moves nothing.
    document.dispatchEvent(new Event("scrollend"));
    pageScroll.mockClear();
    link(1).blur();
    link(1).focus();
    await nextFrame();
    expect(pageScroll).not.toHaveBeenCalled();
  });

  describe("on the way to another member", () => {
    const wait = (ms: number) =>
      act(() => new Promise((done) => setTimeout(done, ms)));
    const scrollEvent = () =>
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });

    /** Sets off from member 0 to member 1, with member 0 still on show. */
    async function setOff() {
      scrollY = topFor(0);
      renderPage();
      link(1).focus();
      await nextFrame();
      pageScroll.mockClear();
    }

    /** Focus on the member on show moves the page only while it is travelling. */
    async function expectTravelling(travelling: boolean) {
      link(0).focus();
      await nextFrame();
      expect(pageScroll).toHaveBeenCalledTimes(travelling ? 1 : 0);
    }

    /** Takes `onscrollend` away, as in older Safari. Returns the undo. */
    function withoutScrollEnd() {
      const owners = [window, Object.getPrototypeOf(window)].flatMap(
        (owner: object) => {
          const property = Object.getOwnPropertyDescriptor(
            owner,
            "onscrollend",
          );
          return property ? [{ owner, property }] : [];
        },
      );
      owners.forEach(({ owner }) =>
        Reflect.deleteProperty(owner, "onscrollend"),
      );
      expect("onscrollend" in window).toBe(false);
      return () =>
        owners.forEach(({ owner, property }) =>
          Object.defineProperty(owner, "onscrollend", property),
        );
    }

    it("waits for scrollend, however long a slow page stalls", async () => {
      await setOff();
      await wait(500);
      await expectTravelling(true);
    });

    it("comes to rest without scrollend once scrolling stops", async () => {
      const restore = withoutScrollEnd();
      try {
        await setOff();
        await wait(500);
        await expectTravelling(false);
      } finally {
        restore();
      }
    });

    it("keeps going without scrollend while scrolling goes on", async () => {
      const restore = withoutScrollEnd();
      try {
        await setOff();
        await wait(250);
        scrollEvent();
        await wait(250);
        await expectTravelling(true);
      } finally {
        restore();
      }
    });
  });
});

describe("MemberList", () => {
  function teamRect() {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const top = this.id === "team" ? -500 : 0;
        const height = this.id === "team" ? 6840 : 0;
        return DOMRect.fromRect({ x: 0, y: top, width: 1440, height });
      },
    );
    vi.spyOn(window, "scrollY", "get").mockReturnValue(3000);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(900);
  }

  it("marks who is showing", async () => {
    await renderTeam();
    const list = screen.getByRole("list");

    expect(within(list).getAllByRole("button")).toHaveLength(members.length);
    expect(
      within(list).queryByRole("button", { current: true }),
    ).not.toBeInTheDocument();

    act(() => storyStore.set(storyAt(2)));
    const current = within(list).getByRole("button", { current: true });
    expect(current).toHaveTextContent(members[2].shortName);
    expect(current).toHaveAttribute("aria-current", "true");
  });

  it("scrolls smoothly to the member chosen", async () => {
    mockReducedMotion(false);
    teamRect();
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    await renderTeam();

    screen.getByRole("button", { name: members[3].shortName }).click();

    expect(scrollTo).toHaveBeenCalledWith({
      top: memberScrollTop(3, { top: 2500, height: 6840 }, 900),
      behavior: "smooth",
    });
  });

  it("jumps instantly under reduced motion", async () => {
    mockReducedMotion(true);
    teamRect();
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    await renderTeam();

    screen.getByRole("button", { name: members[0].shortName }).click();

    expect(scrollTo).toHaveBeenCalledWith({
      top: memberScrollTop(0, { top: 2500, height: 6840 }, 900),
      behavior: "instant",
    });
  });
});
