---
name: start-ticket
description: Start a Linear ticket - read its spec, create the branch, and write plan.md and tasks.md for approval.
argument-hint: "NJ-<n>"
disable-model-invocation: true
---

Start $ARGUMENTS.

1. Find its folder in `specs/README.md`. Read `spec.md` and the Linear ticket. If they disagree, or a ticket it depends on isn't finished, stop and say so.
2. Check that the working tree is clean. If not, stop and report.
3. Create `feature/<ID>-<short-name>` from an up-to-date `main`.
4. Read the parts of `design/reference` and `docs/` the spec points to.
5. Write `plan.md` and `tasks.md` in the spec folder from `specs/_template`. Every task names its agent and its files, and tasks marked parallel share no files.
6. Move the ticket to In Progress.
7. Show Neeraj the plan and wait for approval before writing code. After approval, hand the tasks to the subagents.
