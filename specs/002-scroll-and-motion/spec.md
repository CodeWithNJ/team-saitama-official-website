# 002: Scroll story and page motion

Ticket: NJ-6 · Depends on: 001

## Why

Scrolling becomes the story: one hackathon weekend, one person at a time. It also produces the numbers the canvas needs.

## What must be true

- Sections are pinned while their scene plays. Lengths: hero 270vh, team 760vh, builds and problems 210vh, contact 250vh.
- Section text fades in and out at the same scroll positions as the design.
- The team section shows its heading first, then each member in turn: on the right for the first two, on the left for the rest.
- A list of five short names shows who is on screen, and choosing one scrolls there.
- The header is fixed. The wordmark appears after the hero. The clock shows the story's time, in quarter hours, from Friday 9:00 pm to Sunday 6:00 am, and is hidden on phones.
- Headings rise line by line. The underline slides between items in both lists.
- While the problem section is on screen, problems rotate every 7.6 seconds, until the visitor picks one.
- With reduced motion, nothing slides or rotates by itself, and jumps are instant.
- Resizing or opening the page in the middle shows the right state at once.

## Acceptance criteria

- [ ] Section lengths, fades and member switching match the design
- [ ] The clock runs from Friday 9:00 pm to Sunday 6:00 am
- [ ] Choosing a member scrolls to them, and the list marks who is showing
- [ ] Problems rotate every 7.6 seconds until the visitor picks one
- [ ] With reduced motion nothing slides or auto-rotates
- [ ] All five members are still in the server HTML and readable without JavaScript
- [ ] Stage progress, member index and clock are pure functions with unit tests

## Out of scope

The canvas. The header's sunrise colour, which needs the sunrise behind it (004).

## Reference

`app.readable.js`: `u0`, `f0`, `m0`, `g0`, and the last function, especially the function that reads `.scene` rectangles. `styles.readable.css`: `.scene`, `.hold`, `.people`, `.five`, `.mask`, `header`.
