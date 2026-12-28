# Specs

Each folder is one Linear ticket in the project "SaiTama Official Website". How it works: [docs/workflow.md](../docs/workflow.md).

`plan.md` and `tasks.md` are written when a ticket starts, so they reflect the code as it is then.

| Spec                                                        | Ticket | Needs      | Status    |
| ----------------------------------------------------------- | ------ | ---------- | --------- |
| [001 Static page](001-static-page/spec.md)                  | NJ-5   | -          | Done      |
| [002 Scroll and motion](002-scroll-and-motion/spec.md)      | NJ-6   | 001        | Done      |
| [003 Canvas engine](003-canvas-engine/spec.md)              | NJ-7   | 002        | Done      |
| [004 Building scene](004-facade-scene/spec.md)              | NJ-10  | 003        | Done      |
| [005 Desk scene](005-room-scene/spec.md)                    | NJ-11  | 003        | Done      |
| [006 Street scene](006-street-scene/spec.md)                | NJ-12  | 003        | Done      |
| [007 Call scene](007-call-scene/spec.md)                    | NJ-13  | 003        | Done      |
| [008 Notebook scene](008-notebook-scene/spec.md)            | NJ-14  | 003        | Done      |
| [009 Rain sound](009-rain-sound/spec.md)                    | NJ-8   | 002        | Done      |
| [010 Search and link previews](010-seo-and-sharing/spec.md) | NJ-9   | 001        | Done      |
| [011 Quality pass](011-quality-pass/spec.md)                | NJ-15  | 004 to 010 | In review |
| [012 Launch](012-launch/spec.md)                            | NJ-16  | 011        | In review |
| [013 Member profiles](013-member-profiles/spec.md)          | NJ-17  | 011        | In review |

**Can run in parallel:** 004 to 008 after 003, and 009 and 010 alongside them.
