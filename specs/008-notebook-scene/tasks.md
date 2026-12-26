# Tasks: the notebook

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (scene-engineer) The five sketches, stroke planning, page mapping, ink canvas and pencil. With tests. Files: `src/engine/sketches.ts`, `src/engine/sketches.test.ts`, `src/engine/notebook.ts`, `src/engine/notebook.test.ts`
- [x] **T2** (scene-engineer) `sketch` on `Engine` and `SceneInstance`, passed to the desk's instance. With tests. Files: `src/engine/types.ts`, `src/engine/engine.ts`, `src/engine/engine.test.ts`

## Group 2

- [x] **T3** (scene-engineer) The desk scene: shader `u1` copied exactly, `deskCamera`, uniforms, its entry in `SCENES`. If approved, remove the placeholder. With tests. Files: `src/engine/scenes/desk.ts`, `src/engine/scenes/desk.test.ts`, `src/engine/scenes/index.ts`, `src/engine/scenes/placeholder.ts`, `src/engine/engine.ts`, `src/engine/engine.test.ts`
- [x] **T4** (ui-engineer) `stageLink.sketch` and the picker's three triggers. With tests, and `sketch` added to the fake engines. Files: `src/components/stage-link.ts`, `src/components/stage-link.test.ts`, `src/components/problem-picker.tsx`, `src/components/problem-picker.test.tsx`, `src/components/canvas-stage.test.tsx`, `src/components/lit-windows.test.tsx`, `src/components/chair-names.test.tsx`, `src/components/story-scroll.test.tsx`, `src/app/page.test.tsx`

## Group 3

- [x] **T5** (main session) Lint, typecheck, test, build and format check, then the reference, browser and contrast checks in `plan.md`. Record evidence for each acceptance criterion in `spec.md`. Files: `docs/architecture.md`, `specs/008-notebook-scene/*`, `specs/README.md`

## Group 4

- [x] **T6** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
