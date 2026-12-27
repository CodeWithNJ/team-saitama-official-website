# Tasks: Accessibility, speed and devices

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (ui-engineer) Contrast: the shade and title rows for the notebook on short screens, and the poster's top strip. Measure at 844x390, 720x450, 667x375 and around the 640px limit. Files: `src/app/globals.css`
- [x] **T2** (ui-engineer) Preload the city painting with high priority, fetched once. With a test. Files: `src/app/page.tsx`, `src/app/page.test.tsx`

## Group 2

- [x] **T3** (ui-engineer) Passed sections and members not on show stay available to screen readers and the keyboard, and focus scrolls to them. With tests. Files: `src/components/story-scroll.tsx`, `src/components/story-scroll.test.tsx`, `src/components/team-stage.tsx`, `src/components/team.test.tsx`, `src/app/globals.css`
- [x] **T3b** (main session) After T3: a lighter copy of the city painting for the poster, preloaded in place of the original. Files: `src/assets/art/city-poster.webp`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/page.test.tsx`, `src/engine/assets.ts`, `docs/architecture.md`
- [x] **T3c** (main session) After T3b: the header strip over the opening scene, and the darker closing shade on phones. Files: `src/app/globals.css`

## Group 3

- [x] **T4** (main session) Format check, lint, typecheck, test and build, then every measurement in `plan.md`. A failure goes back to the task that owns the file; a larger one becomes its own ticket. Write the device checklist, and record evidence for each criterion in `spec.md`. Files: `specs/011-quality-pass/*`, `specs/README.md`

## Group 4

- [x] **T5** (spec-reviewer) Check against `spec.md` and this plan. Files: none
- [ ] **T6** (Neeraj) Go through the device checklist, and connect the preview if decision 3 is approved. Files: none
