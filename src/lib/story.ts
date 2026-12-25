import { clamp, lerp, smootherstep } from "@/lib/math";

/** One value per scene, in page order: hero, team, Bolo, OnCall, problems, contact. */
export type PerScene<T> = readonly [T, T, T, T, T, T];

export const SCENE_COUNT = 6;
export const MEMBER_COUNT = 5;

/** A `.scene` rectangle in viewport pixels, as getBoundingClientRect gives it. */
export type SceneRect = { top: number; bottom: number; height: number };

export type StoryState = {
  /** Stage progress, 0 to 5. Integer part: the scene; fraction: the move into the next. */
  s: number;
  /** Progress through each scene while it is pinned, 0 to 1. */
  q: PerScene<number>;
  /** Opacity of each scene's text, 0 to 1. */
  fade: PerScene<number>;
};

/** Who the desk scene is looking at. `who` is fractional while the camera moves. */
export type RoomFocus = { who: number; focus: number };

/** -1 for the team heading, 0 to 4 for a member. */
export type MemberIndex = -1 | 0 | 1 | 2 | 3 | 4;

const MEMBER_INDICES = [-1, 0, 1, 2, 3, 4] as const;

/** Members per step of the team scene's progress: the reference's 5.999. */
const TEAM_STEPS = 5.999;

export const INITIAL_STORY: StoryState = {
  s: 0,
  q: [0, 0, 0, 0, 0, 0],
  fade: [1, 1, 1, 1, 1, 1],
};

function mapScenes<T, U>(
  scenes: PerScene<T>,
  f: (scene: T, index: number) => U,
): PerScene<U> {
  return [
    f(scenes[0], 0),
    f(scenes[1], 1),
    f(scenes[2], 2),
    f(scenes[3], 3),
    f(scenes[4], 4),
    f(scenes[5], 5),
  ];
}

function sceneFade(rect: SceneRect, index: number, vh: number): number {
  if (index === 0) return clamp(1 + rect.top / (vh * 0.42));
  if (index === SCENE_COUNT - 1) return 1;
  return clamp(1.1 - 2.4 * (1 - rect.bottom / vh));
}

/** The story state for the scenes' current rectangles. */
export function readStory(
  rects: PerScene<SceneRect>,
  viewportHeight: number,
): StoryState {
  const vh = viewportHeight;
  let s = 0;
  rects.forEach((rect, i) => {
    if (rect.top <= 0) {
      s =
        i + clamp(i === 0 ? -rect.top / rect.height : (vh - rect.bottom) / vh);
    }
  });
  return {
    s: Math.min(SCENE_COUNT - 1, s),
    q: mapScenes(rects, (rect) =>
      clamp(-rect.top / Math.max(1, rect.height - vh)),
    ),
    fade: mapScenes(rects, (rect, i) => sceneFade(rect, i, vh)),
  };
}

/** The member the team scene is showing, or -1 for the team heading. */
export function memberIndex(state: StoryState): MemberIndex {
  if (state.s < 0.8) return -1;
  const step = Math.min(5, Math.floor(state.q[1] * TEAM_STEPS + 0.24));
  return MEMBER_INDICES[clamp(step, 0, 5)];
}

/** Which side of the screen a member's text sits on. */
export function memberSide(index: MemberIndex): "right" | "left" {
  return index < 2 ? "right" : "left";
}

/** The document scroll position that shows member `index`. */
export function memberScrollTop(
  index: number,
  team: { top: number; height: number },
  viewportHeight: number,
): number {
  return (
    team.top + ((index + 1.3) / TEAM_STEPS) * (team.height - viewportHeight)
  );
}

/** Who the desk scene looks at for the team scene's progress `q1`. */
export function roomFocus(q1: number): RoomFocus {
  const t = q1 * TEAM_STEPS;
  const n = Math.min(5, Math.floor(t));
  const r = smootherstep((t - n - 0.52) / 0.48);
  return {
    who: n === 0 ? 0 : lerp(n - 1, Math.min(4, n), r),
    focus: n === 0 ? r : 1,
  };
}
