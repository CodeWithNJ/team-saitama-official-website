# Workflow

Spec-driven: we agree what must be true, then write code until it is.

```
spec.md  ->  plan.md  ->  tasks.md  ->  code + tests  ->  review against spec  ->  pull request
 what          how        small steps
```

## One ticket, start to finish

1. **Pick** the next unblocked ticket in [specs/README.md](../specs/README.md). Move it to In Progress in Linear.
2. **Branch** from `main`: `feature/NJ-<n>-<short-name>`.
3. **Plan.** Read `spec.md`. Write `plan.md` (approach, files, risks) and `tasks.md` (steps, each with an owner and the files it touches). Neeraj approves the plan before code is written.
4. **Build.** Hand tasks to subagents. Tick them off in `tasks.md`.
5. **Verify.** Run lint, typecheck, test and build. Compare with the reference screenshots at 1440x900 and 390x844.
6. **Review.** The `spec-reviewer` subagent checks every acceptance criterion. Fix what it finds.
7. **Hand over.** Neeraj commits, pushes and opens the pull request. Move the ticket to In Review.

In Claude Code: `/start-ticket NJ-<n>` covers steps 1 to 3, and `/finish-ticket` covers 5 to 7.

## Subagents

| Agent            | Does                                               | Writes to                                             |
| ---------------- | -------------------------------------------------- | ----------------------------------------------------- |
| `ui-engineer`    | Page, components, content, DOM motion, their tests | `src/app`, `src/components`, `src/content`, `src/lib` |
| `scene-engineer` | WebGL2 engine and scenes                           | `src/engine`                                          |
| `spec-reviewer`  | Checks finished work against the spec              | nothing                                               |

- Two agents never edit the same file at the same time. `tasks.md` gives each task its files.
- Shared types are agreed in `plan.md` before parallel work starts.
- Once the engine core (spec 003) is in, the scenes in 004 to 008 can run in parallel, one agent each.

## Commits and pull requests

- Conventional Commits with the ticket: `feat(team): show all five members [NJ-12]`.
- **Commits and pull requests carry Neeraj's name only.** No AI author, no `Co-Authored-By` for an AI, no "Generated with" line. `.claude/settings.json` switches these off.
- Neeraj pushes. Agents never do.

## Changing a spec

If the work shows the spec is wrong, stop and update the spec first, with Neeraj's agreement. Code and spec never disagree on `main`.
