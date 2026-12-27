# 013: Member profiles

Ticket: NJ-17 · Depends on: 011

## Why

Aarjav's and Neeraj's profiles say too little about their work. The new text is longer, so it needs more room on a phone held sideways.

## What must be true

- Aarjav Jain and Neeraj Jain have new text. Neeraj approved the longer text on 27 December 2026. The other three members keep theirs.
- On screens at most 640px high and at least 761px wide, each member shows in two columns across the full width: name, job and headline on the left, detail and the LinkedIn link on the right. Neeraj approved this change to the design on the same day.
- There the detail may go down to 15px, and a shade lies behind the text, because it crosses the people in the scene.
- Every other size keeps its CSS.

Neeraj approved this scope directly, so there is no `plan.md` or `tasks.md`.

## Acceptance criteria

- [x] The text in `src/content/team.ts` is exactly what Neeraj approved, and the README has Aarjav's new job
- [x] Nothing is cut off, sits under the header or overlaps the member names: Aarjav and Neeraj at 1440x900, 1280x720, 1024x768, 390x844 and 360x740, and all five at 844x390 and 932x430
- [x] In the two columns, text contrast is at least 4.5:1 for all five members
- [x] There the LinkedIn link and its focus ring stay clear of the member names
- [x] The reading order and the keyboard order are the same as before
- [x] It works with motion on, with reduced motion and with the canvas unavailable
- [x] Both texts are in the HTML without JavaScript, and Aarjav's new job is in the structured data

## Known limits

- On phones held sideways that are 760px wide or less, such as 667x375 and 740x360, and in windows just over 640px high, the longer text runs under the header. Those sizes keep their CSS here, so this waits for Neeraj's decision.
- At 1280x720 and 1024x768 Aarjav's link crosses the faint name on the chair behind it.
- At 360x740 the lowest contrast is about 4.1:1, on Aarjav's text.

## Out of scope

Other members' text, the markup, and every other screen size.

## Reference

None. The design has shorter text and no two-column member.
