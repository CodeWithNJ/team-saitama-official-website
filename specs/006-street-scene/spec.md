# 006: The dark street

Ticket: NJ-12 · Depends on: 003

## Why

Shows the problem behind Bolo Shikayat: a broken streetlight.

## What must be true

- A blurred, rainy street seen through wet glass. The streetlight is out at first and comes on as the visitor scrolls.
- The glass is fogged. Moving the pointer or a finger wipes it clear, and the fog slowly returns.
- With reduced motion the light is on and the glass doesn't wipe.

## Acceptance criteria

- [x] Matches the `3-bolo` screenshots at both sizes
- [x] The light comes on with scroll, and goes out again when scrolling back
- [x] Wiping follows the pointer, and never blocks scrolling on touch screens
- [x] With reduced motion the light is simply on

## Evidence

Checked on the production build in Chromium with software rendering.

- **Screenshots:** with reduced motion on, both sizes match `3-bolo` in framing, lamps, skyline and drops. The mean difference is 2.4 of 255 per channel at 1440x900 and 3.0 at 390x844, and fewer than 1% of values differ by more than 20. The shader is byte-identical to the design's.
- **Light:** brightness at the near lamp's head, of 255, at 0.2, 0.8 and back at 0.2 of the scene: 61, 180, 60 on desktop and 80, 173, 76 on the phone. With reduced motion it is on.
- **Mouse wipe:** the cleared band is centred on the pointer's path.
- **Finger wipe:** a 200px swipe cleared the glass along the whole swipe while the page scrolled 175px. No touch event was prevented.
- **Fog:** fully back 7 seconds after the phone swipe. On desktop it took about a minute, because software rendering is slow and the fade counts at most 0.05 s per frame.
- **Reduced motion:** mouse and finger leave no mark.
- **Contrast,** as the average colour behind each 24px of text: the lowest small text seen over repeated runs is 8.3:1, and the lowest desktop heading 9.6:1. The numbers vary a little from run to run, because the scene moves. On the phone, with the light on, one block of the first heading line, behind "is", measures 2.7:1 where large text needs 3:1; the rest of the heading passes. The light's glow falls there in the design too. **Decided by Neeraj: keep it as designed.**

Not checked: a real phone, a phone's address bar in a browser (covered by a unit test), Safari, Firefox, speed on a real GPU, and contrast at the peak of a lightning flash.

## Reference

`app.readable.js`: `c1`, and the wipe canvas inside `a0`. Screenshots `3-bolo`.
