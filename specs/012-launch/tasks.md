# Tasks: Launch on Hostinger

Draft. Starts when `plan.md` is approved. Tasks in the same group can run in parallel, because they share no files.

## Group 1

- [ ] **T1** (ui-engineer) Static build, with tests. Files: `next.config.ts`, `package.json`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/lib/site-url.ts`, `src/lib/site-url.test.ts`, `public/.htaccess`
- [ ] **T2** (main session) Publish workflow. Files: `.github/workflows/ci.yml`, `.github/workflows/publish.yml`
- [ ] **T3** (main session) Spec change and documents, with the undo steps. Files: `specs/012-launch/spec.md`, `docs/architecture.md`, `docs/decisions.md`, `README.md`
- [ ] **T4** (Neeraj) Buy the hosting and the domain, connect GitHub in hPanel, and get every member's approval

## Group 2

- [ ] **T5** (spec-reviewer) Check T1 to T3 against `spec.md` and `plan.md`. Files: none
- [ ] **T6** (Neeraj) Commit, push, and set the two GitHub variables

## Group 3: preview

- [ ] **T7** (main session, after Neeraj says yes) Create the preview website and connect `hosting-preview`
- [ ] **T8** (main session) Run every check under Tests in `plan.md`, and practise undoing a release
- [ ] **T9** (Neeraj) The device checklist from 011, on real phones

## Group 4: production

- [ ] **T10** (main session, after Neeraj says yes) Create the production website, connect `hosting-live`, and set up SSL
- [ ] **T11** (Neeraj) Merge to `main` to release
- [ ] **T12** (main session) Repeat the checks on the domain
- [ ] **T13** (Neeraj) Check the link preview on LinkedIn and WhatsApp, then share it
