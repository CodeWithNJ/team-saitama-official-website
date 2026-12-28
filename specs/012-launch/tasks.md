# Tasks: Launch on the VPS

Tasks in the same group can run in parallel, because they share no files.

## Group 1: done under the earlier plan, and kept

- [x] **T1** (ui-engineer) Static build, with tests. Files: `next.config.ts`, `package.json`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/lib/site-url.ts`, `src/lib/site-url.test.ts`
- [x] **T2** (main session) Publish workflow. Files: `.github/workflows/ci.yml`, `.github/workflows/publish.yml`

## Group 2: repository

- [x] **T3** (main session) Caddy rules, fetch script, timers and server setup, tried on a local machine. Files: `deploy/*`
- [x] **T4** (main session) Remove `.htaccess`. Files: `public/.htaccess`, `.github/workflows/publish.yml`
- [x] **T5** (main session) Documents. Files: `docs/architecture.md`, `docs/decisions.md`, `README.md`

## Group 3

- [x] **T6** (spec-reviewer) Check everything against `spec.md` and `plan.md`. Files: none
- [ ] **T7** (Neeraj) Set the two GitHub variables, then commit, push and merge. This doesn't make the site public: see Releasing in `plan.md`

## Group 4: server and preview

- [ ] **T8** (main session, after Neeraj says yes) Snapshot, DNS for `preview`, then the server setup. Check hPanel's browser terminal before turning off `root`
- [ ] **T9** (Neeraj) Run Publish by hand in GitHub Actions
- [ ] **T10** (main session) Run every check under Tests in `plan.md`, and practise undoing a release with Neeraj, who pushes
- [ ] **T11** (Neeraj) The device checklist from 011, on real phones, and every member's approval

## Group 5: production

- [ ] **T12** (Neeraj) Say yes to the release. Later merges to `main` release by themselves
- [ ] **T13** (main session) Point the domain at the VPS and switch on production. This makes the site public
- [ ] **T14** (main session) Repeat the checks on the domain
- [ ] **T15** (Neeraj) Check the link preview on LinkedIn and WhatsApp, then share it
