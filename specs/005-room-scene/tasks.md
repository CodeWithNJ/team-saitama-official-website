# Tasks: the desk

Tasks in the same group can run in parallel, because they share no files. Types are in `plan.md`; nobody changes them without stopping first.

## Group 1

- [x] **T1** (scene-engineer) Shared types, `roomCamera`, `chairPoint`, and the engine changes: work out the room view and clock once per frame, send them with `onFrame`, pass `face` to scenes. Add the new fields to the frames in existing tests so the types hold. With tests. Files: `src/engine/types.ts`, `src/engine/layout.ts`, `src/engine/layout.test.ts`, `src/engine/engine.ts`, `src/engine/engine.test.ts`, `src/engine/scenes/facade.test.ts`, `src/components/lit-windows.test.tsx`, `src/components/canvas-stage.test.tsx`, `src/components/stage-link.test.ts`

## Group 2

- [x] **T2** (scene-engineer) The room scene: `CRISP` and shader `s1` copied exactly, its uniforms, the clock face, and its entry in `SCENES`. With tests. Files: `src/engine/shaders/common.ts`, `src/engine/clock-face.ts`, `src/engine/clock-face.test.ts`, `src/engine/scenes/room.ts`, `src/engine/scenes/room.test.ts`, `src/engine/scenes/index.ts`
- [x] **T3** (ui-engineer) Page side: the chair names, `stageLink.drawing`, the header time from the frame, and the CSS for `.chairs` and clicks through `main`. With tests. Files: `src/components/chair-names.tsx`, `src/components/chair-names.test.tsx`, `src/components/stage-link.ts`, `src/components/stage-link.test.ts`, `src/components/story-scroll.tsx`, `src/components/story-scroll.test.tsx`, `src/lib/motion.ts`, `src/app/page.tsx`, `src/app/page.test.tsx`, `src/app/globals.css`

## Group 3

- [x] **T4** (main session) Lint, typecheck, test, build and format check, then the browser and contrast checks in `plan.md`. Record evidence for each acceptance criterion in `spec.md`. Files: `specs/005-room-scene/*`
- [x] **T5** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
