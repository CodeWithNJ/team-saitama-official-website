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

- [ ] Matches the hero and end screenshots at both sizes
- [ ] The five window buttons sit exactly over the drawn windows at any window size, and work by keyboard
- [ ] The sign uses Archivo at its wide setting, not a fallback font
- [ ] The `h1` stays in the page for screen readers while the sign replaces it visually
- [ ] Header and contact text switch to navy at sunrise, and stay cream when there is no canvas

## Reference

`app.readable.js`: `o1`, `t0`, `n0`, `i0`, the sign texture inside `a0`, and the `.lit` buttons. Screenshots `1-hero`, `6-end`.
