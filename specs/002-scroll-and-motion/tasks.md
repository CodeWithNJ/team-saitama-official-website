# Tasks: scroll story and page motion

Tasks in the same group can run in parallel, because they share no files. Types and values are in `plan.md`; nobody changes them without stopping first.

## Group 1

- [x] **T1** (ui-engineer) Pure maths and the store: `clamp`, `lerp`, `smootherstep`; `readStory`, `memberIndex`, `memberSide`, `memberScrollTop`, `roomFocus`, `INITIAL_STORY`; `clockHours`, `formatClock`; `EASE` and durations; the external store and `useStory`. Unit tests for every function. Files: `src/lib/math.ts`, `src/lib/math.test.ts`, `src/lib/story.ts`, `src/lib/story.test.ts`, `src/lib/clock.ts`, `src/lib/clock.test.ts`, `src/lib/motion.ts`, `src/components/story-store.ts`, `src/components/story-store.test.ts`
- [x] **T2** (ui-engineer) Groundwork: the blocking `js` class script in `<head>` (check the Next.js docs first), `MotionProvider`, `RevealHeading` with its observer, and every CSS rule this ticket needs, scoped under `.js` (section lengths, sticky holds, fixed header and clock, team layout and sides, `.five`, underlines, reveals, quote, hero text fade, reduced motion). Files: `src/app/layout.tsx`, `src/app/globals.css`, `src/components/motion-provider.tsx`, `src/components/reveal-heading.tsx`, `src/components/reveal-heading.test.tsx`

## Group 2

- [x] **T3** (ui-engineer) Scroll reader and header: `StoryScroll` reads `.scene` rectangles on scroll and resize, writes `.hold` fades and the clock text directly, publishes to the store, and runs once on mount. Header gets the wordmark rule and the clock span. Mount it in the page. Server-HTML test for all five members and all problem descriptions. Files: `src/components/story-scroll.tsx`, `src/components/story-scroll.test.tsx`, `src/components/site-header.tsx`, `src/components/site-header.test.tsx`, `src/app/page.tsx`, `src/app/page.test.tsx`
- [x] **T4** (ui-engineer) Team: server shell with the intro and all five articles; client stage that sets `data-on` and `data-side` and runs the article motion; the five-name list with `aria-current`, scroll on click and the sliding underline. Files: `src/components/team.tsx`, `src/components/team-stage.tsx`, `src/components/member-list.tsx`, `src/components/team.test.tsx`
- [x] **T5** (ui-engineer) Problems: rotation every 7600ms while `3.6 < s < 4.4`, stopped by a pick and by reduced motion; description motion; sliding underline. Files: `src/components/problem-picker.tsx`, `src/components/problem-picker.test.tsx`
- [x] **T6** (ui-engineer) Rising headings in the other sections, hero delay and the quote's `data-on` after 4.72. Files: `src/components/hero.tsx`, `src/components/build-section.tsx`, `src/components/problems.tsx`, `src/components/contact.tsx`, `src/components/quote.tsx`

## Group 3

- [x] **T7** (main session) Lint, typecheck, test, build, format check. Browser comparison with the reference at 1440x900 and 390x844, with and without reduced motion and with JavaScript off. Mid-page open and resize. Tick the boxes in `spec.md`.
- [x] **T8** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
