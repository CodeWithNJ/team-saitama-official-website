# 006: The dark street

Ticket: NJ-12 · Depends on: 003

## Why

Shows the problem behind Bolo Shikayat: a broken streetlight.

## What must be true

- A blurred, rainy street seen through wet glass. The streetlight is out at first and comes on as the visitor scrolls.
- The glass is fogged. Moving the pointer or a finger wipes it clear, and the fog slowly returns.

## Acceptance criteria

- [ ] Matches the `3-bolo` screenshots at both sizes
- [ ] The light comes on with scroll, and goes out again when scrolling back
- [ ] Wiping follows the pointer, and never blocks scrolling on touch screens
- [ ] With reduced motion the light is simply on

## Reference

`app.readable.js`: `c1`, and the wipe canvas inside `a0`. Screenshots `3-bolo`.
