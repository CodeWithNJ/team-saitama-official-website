import { describe, expect, it } from "vitest";

import {
  INITIAL_STORY,
  MEMBER_COUNT,
  type MemberIndex,
  type PerScene,
  type SceneRect,
  memberIndex,
  memberScrollTop,
  memberSide,
  readStory,
  roomFocus,
} from "@/lib/story";

const VH = 900;
/** Section lengths from the reference, in viewport heights. */
const LENGTHS = [2.7, 7.6, 2.1, 2.1, 2.1, 2.5] as const;
const HEIGHTS = LENGTHS.map((l) => l * VH);
const TOPS = HEIGHTS.map((_, i) =>
  HEIGHTS.slice(0, i).reduce((a, b) => a + b, 0),
);
const PAGE_HEIGHT = HEIGHTS.reduce((a, b) => a + b, 0);
const MAX_SCROLL = PAGE_HEIGHT - VH;
const TEAM = { top: TOPS[1], height: HEIGHTS[1] };

function rect(i: number, scrollY: number): SceneRect {
  const top = TOPS[i] - scrollY;
  return { top, bottom: top + HEIGHTS[i], height: HEIGHTS[i] };
}

function rectsAt(scrollY: number): PerScene<SceneRect> {
  return [
    rect(0, scrollY),
    rect(1, scrollY),
    rect(2, scrollY),
    rect(3, scrollY),
    rect(4, scrollY),
    rect(5, scrollY),
  ];
}

const at = (scrollY: number) => readStory(rectsAt(scrollY), VH);

describe("INITIAL_STORY", () => {
  it("is the top of the page", () => {
    expect(INITIAL_STORY).toEqual(at(0));
  });
});

describe("readStory", () => {
  it("starts at stage 0 with nothing scrolled and every text shown", () => {
    const state = at(0);
    expect(state.s).toBe(0);
    expect(state.q).toEqual([0, 0, 0, 0, 0, 0]);
    expect(state.fade).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it("moves through the hero by how far its top has gone", () => {
    const state = at(HEIGHTS[0] / 2);
    expect(state.s).toBeCloseTo(0.5);
    expect(state.q[0]).toBeCloseTo(HEIGHTS[0] / 2 / (HEIGHTS[0] - VH));
    expect(state.q[1]).toBe(0);
  });

  it("fades the hero text out over the first 0.42 screens", () => {
    expect(at(0.21 * VH).fade[0]).toBeCloseTo(0.5);
    expect(at(0.42 * VH).fade[0]).toBe(0);
    expect(at(VH).fade[0]).toBe(0);
  });

  it("is exactly on each scene when that scene's top reaches the top", () => {
    for (let i = 1; i < 6; i++) {
      expect(at(TOPS[i]).s).toBeCloseTo(i);
    }
  });

  it("stays on a pinned scene until its bottom rises past the screen", () => {
    const pinnedEnd = TOPS[1] + HEIGHTS[1] - VH;
    expect(at(TOPS[1] + VH).s).toBe(1);
    expect(at(pinnedEnd).s).toBe(1);
    expect(at(pinnedEnd + VH / 4).s).toBeCloseTo(1.25);
  });

  it("reads team progress from 0 to 1 while it is pinned, clamped", () => {
    expect(at(TOPS[1]).q[1]).toBe(0);
    expect(at(TOPS[1] + (HEIGHTS[1] - VH) / 2).q[1]).toBeCloseTo(0.5);
    expect(at(TOPS[1] + HEIGHTS[1] - VH).q[1]).toBe(1);
    expect(at(TOPS[3]).q[1]).toBe(1);
  });

  it("fades a scene's text from its bottom at the screen bottom to 0.54 screens", () => {
    const fadeOf = (bottom: number) =>
      at(TOPS[2] + HEIGHTS[2] - bottom).fade[2];
    expect(fadeOf(VH)).toBe(1);
    expect(fadeOf(VH * (1 - 0.6 / 2.4))).toBeCloseTo(0.5);
    expect(fadeOf(VH * (1 - 1.1 / 2.4))).toBeCloseTo(0);
    expect(fadeOf(VH * 0.3)).toBe(0);
  });

  it("never fades the contact text", () => {
    expect(at(MAX_SCROLL).fade[5]).toBe(1);
    expect(at(MAX_SCROLL + 5000).fade[5]).toBe(1);
  });

  it("ends at stage 5 and stays there past the end", () => {
    expect(at(MAX_SCROLL).s).toBe(5);
    expect(at(MAX_SCROLL + 5000).s).toBe(5);
    expect(at(MAX_SCROLL + 5000).q.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});

describe("memberIndex", () => {
  it("is -1 before stage 0.8, whatever the team progress", () => {
    expect(memberIndex({ ...INITIAL_STORY, s: 0.79 })).toBe(-1);
    expect(
      memberIndex({ ...INITIAL_STORY, s: 0.5, q: [1, 1, 0, 0, 0, 0] }),
    ).toBe(-1);
  });

  it("is -1 at the start of the team scene, before the first member", () => {
    expect(memberIndex(at(TOPS[1]))).toBe(-1);
  });

  it("goes through every member in order across the team scene", () => {
    const seen: MemberIndex[] = [];
    for (let y = TOPS[1]; y <= TOPS[1] + HEIGHTS[1] - VH; y += 10) {
      const index = memberIndex(at(y));
      if (seen.at(-1) !== index) seen.push(index);
    }
    expect(seen).toEqual([-1, 0, 1, 2, 3, 4]);
  });

  it("stays on the last member after the team scene", () => {
    expect(memberIndex(at(TOPS[3]))).toBe(4);
    expect(memberIndex(at(MAX_SCROLL))).toBe(4);
  });
});

describe("memberSide", () => {
  it("puts the heading and the first two members on the right", () => {
    expect(memberSide(-1)).toBe("right");
    expect(memberSide(0)).toBe("right");
    expect(memberSide(1)).toBe("right");
  });

  it("puts the last three on the left", () => {
    expect(memberSide(2)).toBe("left");
    expect(memberSide(3)).toBe("left");
    expect(memberSide(4)).toBe("left");
  });
});

describe("memberScrollTop", () => {
  it("lands on member i for every i", () => {
    for (let i = 0; i < MEMBER_COUNT; i++) {
      const y = memberScrollTop(i, TEAM, VH);
      expect(memberIndex(at(y))).toBe(i);
    }
  });

  it("adds the team top in document pixels", () => {
    const moved = { top: TEAM.top + 500, height: TEAM.height };
    expect(memberScrollTop(2, moved, VH)).toBeCloseTo(
      memberScrollTop(2, TEAM, VH) + 500,
    );
  });
});

describe("roomFocus", () => {
  it("looks at the room, not a member, at the start", () => {
    expect(roomFocus(0)).toEqual({ who: 0, focus: 0 });
  });

  it("moves in to the first member during the first step", () => {
    const halfway = roomFocus((0.52 + 0.24) / 5.999);
    expect(halfway.who).toBe(0);
    expect(halfway.focus).toBeCloseTo(0.5);
    expect(roomFocus(0.999 / 5.999).focus).toBeCloseTo(1, 2);
  });

  it("holds on a member for the first half of each step", () => {
    expect(roomFocus(2.3 / 5.999)).toEqual({ who: 1, focus: 1 });
  });

  it("moves between members in the second half of each step", () => {
    const mid = roomFocus(2.76 / 5.999);
    expect(mid.who).toBeCloseTo(1.5);
    expect(mid.focus).toBe(1);
  });

  it("ends on the last member", () => {
    expect(roomFocus(1)).toEqual({ who: 4, focus: 1 });
  });
});
