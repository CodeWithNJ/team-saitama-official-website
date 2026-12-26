# 004: Building at night and at sunrise

Ticket: NJ-10 · Depends on: 003

## Why

The first and last thing people see: the name as a rooftop sign, five lit windows, and the same building when the weekend is over.

## What must be true

- At night: the building in the rain, the name as a glowing rooftop sign that switches on letter by letter, and five lit windows with a person in each.
- Pointing at or focusing a lit window brightens it and shows the person's short name. Choosing it scrolls to that person.
- Scrolling flies the camera through the middle window into the room.
- At the end: sunrise, the sign unlit, and the window lights going out one by one. The header text turns navy.
- Phones use the tall window arrangement.

## Acceptance criteria

- [x] Matches the hero and end screenshots at both sizes
- [x] The five window buttons sit exactly over the drawn windows at any window size, and work by keyboard
- [x] The sign uses Archivo at its wide setting, not a fallback font
- [x] The `h1` stays in the page for screen readers while the sign replaces it visually
- [x] Header and contact text switch to navy at sunrise, and stay cream when there is no canvas

## Evidence

Checked on the production build in Chromium with software rendering.

- **Screenshots:** hero and end match all four references. In the headless build of Chromium, 0.10% to 0.43% of pixels differ visibly, all thin edge noise. Full Chromium renders page text slightly differently here, so some lines are a few pixels narrower.
- **Buttons:** the edges of every fully visible window are within 0.7 px of the drawn window at 1440x900, 390x844, 1024x768, 1920x1080, 2560x1080 and 900x900, with a visible scrollbar, with a phone address bar, and with the pointer in a corner. Tab, focus ring, label and Enter work.
- **Sign:** "SaiTama" at 400px measures 2196 on the canvas, the same as page text at 125% width. Normal width is 1773.
- **`h1`:** in the accessibility tree at level 1 and clipped to one pixel. It is visible without the canvas.
- **Colour:** header and quote are navy at the end. They are cream with WebGL2 blocked and with JavaScript off.

Not checked: Safari, Firefox, and speed on a real phone or GPU.

## Reference

`app.readable.js`: `o1`, `t0`, `n0`, `i0`, the sign texture inside `a0`, and the `.lit` buttons. Screenshots `1-hero`, `6-end`.
