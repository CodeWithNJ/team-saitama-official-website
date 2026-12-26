# 005: The desk

Ticket: NJ-11 · Depends on: 003

## Why

This is where visitors meet the team.

## What must be true

- The five people sit at one desk with the rainy city behind them and a metro train passing.
- The camera starts wide, then visits each person as the page scrolls. The others fall into shadow.
- Names appear on the chair backs and follow the chairs. Choosing one scrolls to that person.
- The orange desk clock shows the same time as the header.
- On phones the camera pans along the desk, with text below the person.
- With reduced motion the camera cuts from person to person, at the moment the text changes.

## Acceptance criteria

- [x] Matches the three team screenshots at both sizes
- [x] Chair names stay on their chairs during camera moves and pointer movement
- [x] The desk clock and header clock always agree
- [x] Text next to each person stays readable (WCAG AA)

## Evidence

Checked on the production build in Chromium with software rendering.

- **Screenshots:** the wide, Keshav and Neeraj views match all six references in camera, light, metro and clock. What differs is edge noise and text rendering. The shader the browser compiles is byte-identical to the design's.
- **Chair names:** within 1 px of the drawn chairs, sideways and up or down, wherever the chair could be matched clearly, at 1440x900 and 390x844: at rest, part way between people, and with the pointer in the corners. Checked with the camera held at each point.
- **Clocks:** header and desk clock compared on 146 desktop frames and 369 phone-size frames while scrolling through the team and back. No disagreement. The phone layout hides the header clock, so there the comparison is with hidden text.
- **Contrast:** 4.5:1 or more for all small text beside the five people, and 3:1 or more for large text, at both sizes and with the metro at several positions. This is the average colour behind each 24px of text. It also holds just as a person's text appears, while the camera is still moving in and the picture is not fully dimmed.
- **Lightning:** at the peak of a flash, a third of the pixels behind the desktop team heading drop below 3:1, with a low of about 1.6:1. The flash fades within about a second and comes every 13 to 22 seconds. The design does the same. **Decided by Neeraj: keep it as it is.** Text beside the people still passes at the peak.
- **Clicks:** the name list goes to the right person from every other person, and the LinkedIn links take the pointer.
- **No WebGL2, no JavaScript:** no chair names, no change to clicks, all five people readable without JavaScript, and the name list and header time work without WebGL2.

Not checked: Safari, Firefox, and speed on a real phone or GPU.

## Reference

`app.readable.js`: `s1`, `r0`, `h0`, `_e` and the clock texture inside `a0`, and the `.chairs` buttons. Screenshots `2-team*`.
