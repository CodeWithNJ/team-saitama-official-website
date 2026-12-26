# Tasks: the 3 am call

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (scene-engineer) The call scene: shader `l1` copied exactly, `callCamera`, its uniforms, and its entry in `SCENES`. With tests. Files: `src/engine/scenes/call.ts`, `src/engine/scenes/call.test.ts`, `src/engine/scenes/index.ts`

## Group 2

- [x] **T2** (main session) Lint, typecheck, test, build and format check, then the shader, browser, alignment and contrast checks in `plan.md`. Record evidence for each acceptance criterion in `spec.md`. Files: `specs/007-call-scene/*`, `specs/README.md`

## Group 3

- [x] **T3** (spec-reviewer) Check against `spec.md` and this plan. Fixes go back to the task that owns the file.
