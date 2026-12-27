# Specs

Each folder is one Linear ticket in the project "SaiTama Official Website". How it works: [docs/workflow.md](../docs/workflow.md).

`plan.md` and `tasks.md` are written when a ticket starts, so they reflect the code as it is then.

| Spec                                                        | Ticket | Needs      | Status      |
| ----------------------------------------------------------- | ------ | ---------- | ----------- |
| [001 Static page](001-static-page/spec.md)                  | NJ-5   | -          | Done        |
| [002 Scroll and motion](002-scroll-and-motion/spec.md)      | NJ-6   | 001        | In review   |
| [003 Canvas engine](003-canvas-engine/spec.md)              | NJ-7   | 002        | In review   |
| [004 Building scene](004-facade-scene/spec.md)              | NJ-10  | 003        | In review   |
| [005 Desk scene](005-room-scene/spec.md)                    | NJ-11  | 003        | In review   |
| [006 Street scene](006-street-scene/spec.md)                | NJ-12  | 003        | In review   |
| [007 Call scene](007-call-scene/spec.md)                    | NJ-13  | 003        | In review   |
| [008 Notebook scene](008-notebook-scene/spec.md)            | NJ-14  | 003        | In review   |
| [009 Rain sound](009-rain-sound/spec.md)                    | NJ-8   | 002        | In review   |
| [010 Search and link previews](010-seo-and-sharing/spec.md) | NJ-9   | 001        | In review   |
| [011 Quality pass](011-quality-pass/spec.md)                | NJ-15  | 004 to 010 | In progress |
| [012 Launch](012-launch/spec.md)                            | NJ-16  | 011        | To do       |

**Can run in parallel:** 004 to 008 after 003, and 009 and 010 alongside them.
