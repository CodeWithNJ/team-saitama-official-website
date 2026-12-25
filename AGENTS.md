# SaiTama website: rules for agents

The public website of the SaiTama hackathon team. The design is approved; the job is to build it faithfully.

## Read first

- The spec you are working on: `specs/<nnn>-<name>/spec.md` (index: `specs/README.md`)
- `docs/workflow.md` for how work moves, `docs/architecture.md` for structure, `docs/design-system.md` for look, `docs/product.md` for content
- `design/reference/README.md` before porting anything from the design

## Rules

1. **No code without a spec and a Linear ticket.** If the spec is wrong or silent on something that matters, stop and ask.
2. **The design is fixed.** Match the reference. Don't restyle, reword or "improve" it.
3. **Never invent facts** about people, projects, numbers or results. Copy lives in `src/content`.
4. **The page works without the canvas**, without JavaScript for reading, and with reduced motion.
5. **Never add AI attribution** to commits, pull requests, tickets or code: no AI author, `Co-Authored-By` or "Generated with" line.
6. **Never push, merge or deploy.** Neeraj does that.
7. No new dependency without asking. No `any`, no `@ts-ignore`, no skipped or weakened tests.
8. Stay inside the ticket. Note other problems in your report instead of fixing them.
9. Never edit or import from `design/reference`.

## Commands

`npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run format`

A ticket is done when all of these pass, the page matches the reference at 1440x900 and 390x844, and every acceptance criterion has evidence. Report honestly: say what you could not check.

## Conventions

- Named exports, except where Next.js needs a default export.
- Imports use `@/`. Tests sit next to the code as `*.test.ts(x)`.
- npm only.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
