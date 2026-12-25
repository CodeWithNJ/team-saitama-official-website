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

## Acceptance criteria

- [ ] Matches the three team screenshots at both sizes
- [ ] Chair names stay on their chairs during camera moves and pointer movement
- [ ] The desk clock and header clock always agree
- [ ] Text next to each person stays readable (WCAG AA)

## Reference

`app.readable.js`: `s1`, `r0`, `h0`, `_e` and the clock texture inside `a0`, and the `.chairs` buttons. Screenshots `2-team*`.
