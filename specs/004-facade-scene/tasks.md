# Tasks: building at night and at sunrise

Tasks in the same group can run in parallel, because they share no files. Types are in `plan.md`; nobody changes them without stopping first.

## Group 1

- [x] **T1** (scene-engineer) Shared types, `facadeCamera` and `windowRect`, and the engine changes: send `cam` and `view` with each frame, pass `fontFamily` to scenes, redraw on hover in still mode. With tests. Files: `src/engine/types.ts`, `src/engine/layout.ts`, `src/engine/layout.test.ts`, `src/engine/engine.ts`, `src/engine/engine.test.ts`

## Group 2

- [x] **T2** (scene-engineer) The facade scene: shader `o1` copied exactly, its uniforms for slots 0 and 5, the sign canvas, and its entry in `SCENES`. With tests. Files: `src/engine/sign.ts`, `src/engine/sign.test.ts`, `src/engine/scenes/facade.ts`, `src/engine/scenes/facade.test.ts`, `src/engine/scenes/index.ts`
- [x] **T3** (ui-engineer) Page side: `stageLink`, the five window buttons, the shared scroll helper, `data-day` on the header, and the CSS for `.lit`, the hidden `h1` and navy text. With tests. Files: `src/components/stage-link.ts`, `src/components/stage-link.test.ts`, `src/components/canvas-stage.tsx`, `src/components/canvas-stage.test.tsx`, `src/components/lit-windows.tsx`, `src/components/lit-windows.test.tsx`, `src/components/scroll-to-member.ts`, `src/components/member-list.tsx`, `src/components/site-header.tsx`, `src/components/site-header.test.tsx`, `src/lib/motion.ts`, `src/app/page.tsx`, `src/app/page.test.tsx`, `src/app/globals.css`

## Group 3

- [x] **T4** (main session) Lint, typecheck, test, build and format check, then the browser checks in `plan.md`. Record evidence for each acceptance criterion in `spec.md`. Files: `specs/004-facade-scene/*`
- [x] **T5** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
