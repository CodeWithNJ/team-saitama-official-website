# Tasks: the dark street

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (scene-engineer) The street scene: shader `c1` copied exactly, its uniforms, and its entry in `SCENES`. With tests. Files: `src/engine/scenes/street.ts`, `src/engine/scenes/street.test.ts`, `src/engine/scenes/index.ts`
- [x] **T2** (scene-engineer) Wiping: passive touch listeners, a new stroke for each touch, position from the shown size, nothing in still mode, all released by `stop()`. With tests. Files: `src/engine/engine.ts`, `src/engine/engine.test.ts`

## Group 2

- [x] **T3** (main session) Lint, typecheck, test, build and format check, then the browser and contrast checks in `plan.md`. Record evidence for each acceptance criterion in `spec.md`. Files: `specs/006-street-scene/*`, `specs/README.md`

## Group 3

- [x] **T4** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
