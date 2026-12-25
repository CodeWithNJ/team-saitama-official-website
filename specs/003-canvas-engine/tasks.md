# Tasks: canvas engine and glass

Tasks in the same group can run in parallel, because they share no files. Types are in `plan.md`; nobody changes them without stopping first.

## Group 1

- [x] **T1** (scene-engineer) Shared types, viewport layout and the pure frame maths: `Layout` and the rest of `types.ts`; `layoutFor` (`i0`), `WINDOW_CELLS`, `CELL`; `approach`, `smoothStory`, `blendFor`, `lightning`, `nextScale`, `FOG`, `WET`. Unit tests for every function. Files: `src/engine/types.ts`, `src/engine/layout.ts`, `src/engine/layout.test.ts`, `src/engine/frame.ts`, `src/engine/frame.test.ts`

## Group 2

- [x] **T2** (scene-engineer) Engine core: shader header and glass shader copied exactly, program compile with `KHR_parallel_shader_compile` and `onFail`, textures and the three load waves, framebuffer pair and resize, the wipe canvas, pointer, hover lamps, lightning, still mode, hidden tab, resolution governor, `dataset.on`, the empty scene registry, the night placeholder, and a `stop()` that releases everything. Test against a recording fake WebGL2 context. Read the Next.js docs on static image imports first. Files: `src/engine/shaders/common.ts`, `src/engine/shaders/glass.ts`, `src/engine/gl.ts`, `src/engine/assets.ts`, `src/engine/wipe.ts`, `src/engine/scenes/index.ts`, `src/engine/scenes/placeholder.ts`, `src/engine/engine.ts`, `src/engine/engine.test.ts`
- [x] **T3** (ui-engineer) Page side: `CanvasStage` (start, snap, subscribe to `storyStore`, restart on reduced-motion change, `.plain` and one `console.warn` on failure, stop on unmount), mounted after `.poster`; canvas, fade-in, fixed poster and `.plain` CSS. Tests with the engine module mocked, written against the `Engine` type in `plan.md`. Files: `src/components/canvas-stage.tsx`, `src/components/canvas-stage.test.tsx`, `src/app/page.tsx`, `src/app/page.test.tsx`, `src/app/globals.css`

## Group 3

- [x] **T4** (main session) Lint, typecheck, test, build, format check. Browser checks in `plan.md` at 1440x900 and 390x844: fade-in, glass transitions, dawn, governor under CPU throttling, hidden tab, reduced motion, WebGL2 blocked, development double mount with no console error. Tick the boxes in `spec.md`.
- [x] **T5** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
