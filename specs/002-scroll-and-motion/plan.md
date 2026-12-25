# Plan: scroll story and page motion

## Approach

Port the page half of the reference's last function (scroll reading, section fades, member switching, clock, wordmark, quote) and its DOM motion (`g0`, the member article, both underlines, problem rotation). Nothing from the canvas: no `.lit`, no `.chairs`, no `sketch`, no `hover`.

**Two layers, so the page still reads without JavaScript.**

- An inline script in `<head>` adds `class="js"` to `<html>` before first paint. Every pinned or hidden rule is scoped to `.js`. Without JavaScript the page is exactly spec 001: natural-height sections, stacked members, header in flow, everything visible.
- With `.js`: section heights from the reference (hero 270vh, team 760vh, both builds and problems 210vh, contact 250vh), `.hold` sticky at 100svh, header fixed, the reference team layout.

**All five members stay in the server HTML.** The reference mounts one article at a time. Here all five articles and the intro are always rendered; the server marks none as shown, and after hydration the client sets `data-on` on the one that is showing. `.js .people article:not([data-on])` is `display: none`, so the hidden ones are also out of the accessibility tree. No hydration mismatch, because the server and the first client render agree.

**One scroll reader, no per-frame React state.** A client `StoryScroll` reads every `.scene` rectangle on scroll and resize (passive), runs `readStory`, writes each `.hold`'s opacity and visibility directly, writes the clock's `textContent` directly, and publishes the state to a small external store. Components subscribe with `useStory(select)`, built on `useSyncExternalStore`, with selectors that return a primitive (member index, a boolean), so they re-render only when that value changes. NJ-7's engine reads the same store and calls `engine.go(s, q)`.

**Reveals in CSS, other motion in Motion.** Server-rendered heading lines can't start at `y: 108%` from Motion, or they would stay hidden without JavaScript. So `g0` becomes CSS: `.js .mask > span { translate: 0 108% }`, and an IntersectionObserver (amount 0.2, like `whileInView`) sets `data-in` on the heading, which transitions each line to 0 over 1s with `cubic-bezier(0.16, 1, 0.3, 1)` and a delay of `delay + i * 90ms` (custom property per line). Leaving the view resets without a transition, like `whileInView` going back to its initial state off screen. The member article, both underlines (`layoutId`, 600ms) and the problem description use Motion inside `MotionConfig reducedMotion="user"`, as the reference does.

**Reduced motion.** No translate on any reveal, no layout animation on underlines (Motion's user mode), opacity changes stay, no problem rotation, member jumps use `behavior: "instant"`. The clock uses `Math.round(s)`, as the engine's still mode does.

### Values copied from the reference

| What                   | Value                                                                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stage `s`              | For each section with `top <= 0`: `s = i + clamp(i === 0 ? -top / height : (vh - bottom) / vh)`, then `min(5, s)`                                                                            |
| Local `q[i]`           | `clamp(-top / max(1, height - vh))`                                                                                                                                                          |
| Text fade              | hero `clamp(1 + top / (vh * 0.42))`, contact `1`, others `clamp(1.1 - 2.4 * (1 - bottom / vh))`. `visibility: hidden` at 0                                                                   |
| Member index           | `s < 0.8 ? -1 : min(5, floor(q[1] * 5.999 + 0.24)) - 1`. Side: right for -1, 0, 1, left for 2 to 4                                                                                           |
| Member scroll target   | `teamTop + ((i + 1.3) / 5.999) * (teamHeight - vh)`, where `teamTop = rect.top + scrollY`; smooth, instant with reduced motion                                                               |
| Room focus (from `a0`) | `t = q[1] * 5.999`, `n = min(5, floor(t))`, `r = smootherstep((t - n - 0.52) / 0.48)`, `who = n === 0 ? 0 : lerp(n - 1, min(4, n), r)`, `focus = n === 0 ? r : 1`                            |
| Clock hours (`f0`)     | Keys `[21, 22.5, 44, 51, 52.5, 54]`. `0.7 < s < 1.02`: `22.5 + (who + (focus > 0.5)) * 0.75`. `1.02 <= s < 1.9`: `26.25`. Else `f0[u] + (f0[u+1] - f0[u]) * (s - u)`, `u = min(4, floor(s))` |
| Clock format (`m0`)    | Floor to quarter hours (`floor(h * 4 + 0.01) / 4`), day from `floor(h / 24)` capped at Sunday, 12-hour with `am`/`pm`. `21` is `Friday 9:00 pm`, `54` is `Sunday 6:00 am`                    |
| Wordmark               | Shown while `0.3 < s < 4.6`, 0.5s opacity                                                                                                                                                    |
| Quote                  | Shown when `s > 4.72`, 0.45s opacity                                                                                                                                                         |
| Problem rotation       | While `3.6 < s < 4.4`, every 7600ms, until the visitor picks one. Never with reduced motion                                                                                                  |
| Easing                 | `[0.16, 1, 0.3, 1]`                                                                                                                                                                          |
| Heading lines          | Rise from 108%, 1s, 90ms between lines. Hero: 250ms extra delay (0 with reduced motion); hero text fades in 1.2s after 0.7s                                                                  |
| Member article         | Old one fades out 180ms (intro 200ms), then the new one: name words rise 0.9s, then role, line, story, link fade up from 18px, 0.8s, 70ms apart. No animation on first render                |
| Problem description    | Old fades out 120ms, new one fades up from 8px, 0.5s                                                                                                                                         |
| Underlines             | Slide between items, 600ms                                                                                                                                                                   |

## Files

| File                                                                          | Change                                                                                                    |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/lib/math.ts`                                                             | `clamp`, `lerp`, `smootherstep` (`T1`, `E1`, `e0`). The engine will use them too                          |
| `src/lib/story.ts`                                                            | `readStory`, `memberIndex`, `memberSide`, `memberScrollTop`, `roomFocus`, story constants                 |
| `src/lib/clock.ts`                                                            | `clockHours`, `formatClock`                                                                               |
| `src/lib/motion.ts`                                                           | `EASE` and the durations in the table above                                                               |
| `src/lib/*.test.ts`                                                           | Unit tests for all of the above                                                                           |
| `src/components/story-store.ts`                                               | External store and `useStory(select)`                                                                     |
| `src/components/story-scroll.tsx`                                             | Client. Scroll and resize reader, fades, clock text, publishes to the store. Renders nothing              |
| `src/components/reveal-heading.tsx`                                           | Client. Heading with masked lines and the in-view observer, replaces `HeadingLines` where it rises        |
| `src/components/motion-provider.tsx`                                          | Client. `MotionConfig reducedMotion="user"`                                                               |
| `src/components/site-header.tsx`                                              | Client. Wordmark `data-shown`, clock `<span class="time" aria-hidden>`                                    |
| `src/components/team.tsx`                                                     | Server shell: intro and all five articles                                                                 |
| `src/components/team-stage.tsx`                                               | Client. Shows the current member, side, article motion                                                    |
| `src/components/member-list.tsx`                                              | Client. The five short names, `aria-current`, scrolls on click, sliding underline                         |
| `src/components/problem-picker.tsx`                                           | Rotation, picked flag, description motion, sliding underline                                              |
| `src/components/hero.tsx`, `build-section.tsx`, `problems.tsx`, `contact.tsx` | Use `RevealHeading`. Contact: quote shown after 4.72                                                      |
| `src/components/quote.tsx`                                                    | Client. The blockquote's `data-on`                                                                        |
| `src/app/layout.tsx`                                                          | Inline `js` class script, `MotionProvider`                                                                |
| `src/app/page.tsx`                                                            | Mounts `StoryScroll`                                                                                      |
| `src/app/globals.css`                                                         | Pinned layout, fixed header, clock, team layout, `.five`, reveals, quote, reduced motion, all under `.js` |
| Tests next to each component                                                  | See Tests                                                                                                 |

`hero.tsx` keeps exporting `HeadingLines` for headings that don't rise (member names, which Motion animates).

## Shared types

Agreed before parallel work starts. NJ-7's engine imports these unchanged.

```ts
// src/lib/story.ts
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

export const INITIAL_STORY: StoryState; // s 0, q all 0, fade all 1

export function readStory(
  rects: PerScene<SceneRect>,
  viewportHeight: number,
): StoryState;
export function memberIndex(state: StoryState): MemberIndex;
export function memberSide(index: MemberIndex): "right" | "left";
export function memberScrollTop(
  index: number,
  team: { top: number; height: number }, // top in document pixels
  viewportHeight: number,
): number;
export function roomFocus(q1: number): RoomFocus;

// src/lib/clock.ts
/** Story time in hours from Friday 0:00. 21 is Friday 9 pm, 54 is Sunday 6 am. */
export function clockHours(s: number, room: RoomFocus): number;
/** `label`: "Friday 9:00 pm" for the header. `face`: "9:00" for the desk clock (the canvas, from NJ-7). */
export function formatClock(hours: number): { label: string; face: string };

// src/lib/motion.ts
export const EASE: readonly [number, number, number, number];

// src/components/story-store.ts
export const storyStore: {
  get(): StoryState;
  set(state: StoryState): void;
  subscribe(listener: () => void): () => void;
};
/** `select` must return a primitive, so a component re-renders only when it changes. */
export function useStory<T extends string | number | boolean>(
  select: (state: StoryState) => T,
): T;
```

The server snapshot is `INITIAL_STORY`: intro showing, wordmark hidden, quote hidden. All of these are hidden only under `.js`.

## Tests

- **Unit (`src/lib`)**: `readStory` with hand-built rectangles at the top, mid-hero, each hand-over, mid-team, the end and past the end; `q` clamped; fades at the edges. `memberIndex` is -1 before 0.8 and before the first member, then 0 to 4 across the team, and `memberScrollTop(i)` lands on member `i` for every `i`. `roomFocus` at the ends and mid-move. `clockHours` at `s = 0` gives 21 and at `s = 5` gives 54, the desk and street fixed values, and is never outside 21 to 54 for `s` in 0 to 5. `formatClock`: `Friday 9:00 pm`, `Saturday 2:15 am`, `Sunday 6:00 am`, noon and midnight, quarter-hour flooring.
- **Components**: the five-list marks `aria-current` and calls `scrollTo` with the right top, `instant` under reduced motion. The team stage shows the intro at -1 and one article after that, with the side attribute. Problems rotate after 7600ms only while on screen, stop after a pick, and never rotate under reduced motion (fake timers). Header shows the wordmark only inside 0.3 to 4.6 and writes the clock.
- **Server HTML**: render the page to a string and check all five names, roles and stories are there, no `hidden` on members, and every problem description is present.
- **Browser**: 1440x900 and 390x844 at each reference screenshot position, with reduced motion, compared with `design/reference/screenshots`. Open mid-page and resize mid-team to check the state is right at once. JavaScript off: the page reads like spec 001.

## Risks

- **No canvas yet.** The reference screenshots include the paintings, so the comparison is of text position, fades and timing only. The visible `h1`, the absolute poster and cream contact text stay as spec 001 left them until NJ-7.
- **Wordmark.** The reference hides it again after 4.6, when the sunrise header starts. I'll copy that rule. Say if you want it kept on until 004.
- **Inline script.** Needs checking against this Next.js version's docs (`node_modules/next/dist/docs`) for the right way to put a blocking script in `<head>`. Without it the pinned layout would only apply after hydration and a mid-page open would jump.
- **`100svh` vs `vh`.** The reference mixes them (holds are `svh`, lengths are `vh`, the reader uses `innerHeight`). Copied as is; mobile URL-bar resizes are checked in the browser.
- **Browser check tooling.** Playwright's Chromium is cached on this machine but the package isn't installed. I'll drive it with a small script in the scratchpad over the DevTools protocol, with no new project dependency.
