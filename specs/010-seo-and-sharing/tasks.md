# Tasks: Search and link previews

Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [x] **T1** (ui-engineer) Site URL, metadata, robots, sitemap and structured data, with tests, and `SITE_URL` in the architecture doc. Files: `src/lib/site-url.ts`, `src/lib/site-url.test.ts`, `src/app/structured-data.ts`, `src/app/structured-data.test.ts`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/metadata.test.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `docs/architecture.md`
- [x] **T2** (ui-engineer) The styled "not found" page, its copy and its CSS, with a test. Files: `src/app/not-found.tsx`, `src/app/not-found.test.tsx`, `src/content/site.ts`, `src/app/globals.css`

## Group 2

- [x] **T3** (ui-engineer) Capture the preview image from the running hero, and draw the icons from the sign's font. The scripts stay in the scratchpad. Files: `src/app/opengraph-image.jpg`, `src/app/opengraph-image.alt.txt`, `src/app/favicon.ico`, `src/app/icon.png`, `src/app/apple-icon.png`

## Group 3

- [x] **T4** (ui-engineer) Run format check, lint, typecheck, test and build. Do the production build and by-eye checks in `plan.md`, and record evidence for each acceptance criterion. Files: none
- [x] **T5** (spec-reviewer) Check against `spec.md`.
