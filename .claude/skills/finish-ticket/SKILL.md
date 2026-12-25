---
name: finish-ticket
description: Verify the current ticket against its spec and prepare it for Neeraj to commit and push.
disable-model-invocation: true
---

Finish the ticket for the current branch.

1. Run lint, typecheck, test and build. Fix causes, never weaken a test.
2. Compare the page with the reference screenshots at 1440x900 and 390x844. Say what you could not check.
3. Run the `spec-reviewer` subagent on the spec folder. Fix everything it marks "must fix".
4. Tick off `tasks.md`, and set the spec's status in `specs/README.md` to "In review".
5. Give Neeraj a commit message (Conventional Commits, ticket ID, no AI attribution) and a pull request description based on `.github/pull_request_template.md`.
6. Don't push. When Neeraj says the pull request is open, move the ticket to In Review and add the link.
