# 008: The notebook

Ticket: NJ-14 · Depends on: 003

## Why

Shows that the team takes on any kind of problem.

## What must be true

- An open notebook on the desk. A pencil draws a sketch for the chosen problem across both pages in about 4.6 seconds, then rests.
- Choosing another problem starts a new page. Choosing the same one draws it again.
- The sketch starts when the scene comes into view.

## Acceptance criteria

- [x] All five sketches match the design
- [x] The pencil tip follows the line being drawn, on both pages
- [x] Matches the `5-problems` screenshots at both sizes
- [x] With reduced motion the finished sketch appears at once
- [x] Sketch paths and page mapping are unit tested

## Evidence

Checked on the production build in Chromium with software rendering.

- **Sketches:** all five sketches, their stroke plans and the page mapping equal the design's, number for number, and the shader is byte-identical. All five were looked at with reduced motion on. Only the cricket sketch has a reference picture.
- **Pencil:** run beside the design's own code through 25 simulated seconds with repeated starts, every pencil position and canvas call is identical. In the browser the tip was on the line in the frames caught on each page, and it then went to rest.
- **Screenshots:** with reduced motion on, both sizes match `5-problems`. Below the text, the mean difference is 2.5 of 255 per channel at 1440x900 and 2.7 at 390x844; 0.2% and 0.4% of values differ by more than 20.
- **Starting:** choosing another problem, choosing the same one, and arriving from above and from below each start a new page. Choosing another was seen at 1440x900, the others at 720x450, and all of them at 390x844.
- **Reduced motion:** 0.9 seconds after choosing, the finished sketch is there with the pencil at rest, and a capture 2.5 seconds later is identical, at both sizes.
- **Contrast,** as the average colour behind each 24px of text: the lowest is 8.8:1 at 1440x900, 390x844, 1024x768, 768x1024, 1280x720 and 1920x1080. Measured on still frames with reduced motion on, with the security sketch at the first two sizes and the cricket one at the others.
- **Tests:** `sketches.test.ts`, `notebook.test.ts` and `desk.test.ts`.

**Open: text on short landscape screens.** At 844x390 (a phone on its side) and 720x450 the text lies over the bright page and contrast falls to about 1.2:1, where 4.5:1 is needed. The camera, shader and styles there are the design's, so nothing was changed. Moved to NJ-15 (spec 011).

Not checked: a real phone, Safari, Firefox, speed on a real GPU, and the 4.6 seconds in real time, because software rendering is too slow. The timing is unit tested.

## Reference

`app.readable.js`: `u1`, `U` to `_1`, `x1`, `S1`, `C1`, `w1`, and the sketch object inside `a0`. Screenshots `5-problems`.
