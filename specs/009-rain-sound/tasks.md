# Tasks: Rain sound

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (ui-engineer) Pure rain maths: `rainTarget`, `fillRainNoise` and the constants, ported from the reference with the same numbers, plus tests. Files: `src/lib/rain.ts`, `src/lib/rain.test.ts`
- [x] **T2** (ui-engineer) Web Audio graph `createRain()` with the agreed `RainSound` type. It uses only `setTargetAtTime` and an idempotent `stop()` that closes the context, with tests against a fake `AudioContext`. Imports T1's agreed signatures. Files: `src/components/rain-sound.ts`, `src/components/rain-sound.test.ts`

## Group 2

- [x] **T3** (ui-engineer) The `RainButton` client component: lazy creation on first press, `aria-pressed` and "on"/"off", following `storyStore` without React state, stopping on unmount and `pagehide`. Add it to the header nav, add the `nav button` CSS for desktop and `width <= 760px`, and update the tests. Files: `src/components/rain-button.tsx`, `src/components/rain-button.test.tsx`, `src/components/site-header.tsx`, `src/components/site-header.test.tsx`, `src/app/globals.css`

## Group 3

- [x] **T4** (ui-engineer) Run lint, typecheck, test and build. Compare the header at 1440x900 and 390x844 with `design/reference/screenshots/desktop-1-hero.jpg` and `mobile-1-hero.jpg`. Record the evidence for each acceptance criterion. Files: none
- [x] **T5** (spec-reviewer) Check against `spec.md`.
