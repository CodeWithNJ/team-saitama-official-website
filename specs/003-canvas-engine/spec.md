# 003: Canvas engine and glass

Ticket: NJ-7 · Depends on: 002

## Why

Every scene needs the same base: loading, blending, the wet glass look, and a safe way out when WebGL isn't available.

## What must be true

- A full-screen canvas behind the page draws the current scene from the scroll values of spec 002, and blends two scenes during a transition through the glass pass.
- Movement is smoothed, follows the pointer slightly, and has occasional lightning, as in the design.
- The city painting is fixed behind the page again while the canvas is in use. It shows until the first frame is ready, then the canvas fades in.
- Drawing resolution drops by itself on slow devices.
- Nothing is drawn while the tab is hidden. With reduced motion, frames are drawn only when something changes.
- Without WebGL2, or if a shader fails, the page keeps the look of spec 001 and shows no error to the visitor.
- Until 004 to 008 are done, a scene without a shader shows a plain night gradient, so each scene can be added alone.

## Acceptance criteria

- [x] The glass pass is ported exactly: blending, drops, fog, wiping, sunrise
- [x] A scene can be added by writing one file and registering it
- [x] The engine has no React, and the page never re-renders per frame
- [x] `stop()` releases every texture, program, framebuffer and listener, and mounting twice in development causes no error
- [x] With WebGL2 blocked, the page shows the spec 001 look and works fully
- [x] Viewport layout and easing functions are unit tested

## Out of scope

The scenes themselves.

## Reference

`app.readable.js`: `i1`, `d1`, `T1`, `E1`, `e0`, `i0`, `a0`. `styles.readable.css`: `canvas`, `.poster`.
