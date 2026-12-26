# Plan: the dark street

## Approach

Port the street shader `c1` and its two uniforms from `xe` into one scene for slot 2. The fog, the wet glass and the wipe canvas were built in 003, so what is left of the wipe is making it work for a finger.

**Scene.** `scenes/street.ts` holds the shader, copied exactly after `SHADER_HEADER` and `CRISP`, and `draw`. One texture, `call`: the skyline comes from the phone call painting. `fix` is the smoothed `q[2]`, or 1 in still mode. `tall` is 1 or 0. The shader flickers the lamp on just after `fix` passes 0.42, and the light depends only on `fix`, so scrolling back puts it out again.

**Wiping with a finger.** The reference wipes on `pointermove` only. Measured in Chromium with touch emulation: the browser cancels the pointer after one or two moves, as soon as it takes over the scroll, so a finger wipes almost nothing. `touchmove` keeps arriving while the page scrolls. So the engine paints from a passive `touchmove` listener for touch, and from `pointermove` for mouse and pen. Passive listeners can't block scrolling, and no `touch-action` is set.

**No page changes.** The text, the header clock and the scroll story are already in place.

## Differences from the reference

1. **A finger wipes for the whole swipe,** as above. The spec asks for it.
2. **Each touch starts its own stroke.** The reference joins a new touch to the end of the last one with a straight line.
3. **The wipe is placed by the canvas's shown size,** as the window buttons are since 004, so a phone's address bar doesn't put it above or below the finger.
4. **Reduced motion: the glass doesn't wipe.** Agreed with Neeraj, see below.

## Reduced motion

The spec says the light is simply on. It doesn't mention wiping. In the reference the pointer still wipes the glass with reduced motion on, but frames are only drawn when something changes, so the fog doesn't return until the next movement or scroll and the marks stay on the pane.

**Decided by Neeraj:** no wiping with reduced motion. The view stays as in the screenshots, and it fits "no movement" in `docs/design-system.md`.

## Files

| File                                          | Change                                                         |
| --------------------------------------------- | -------------------------------------------------------------- |
| `src/engine/scenes/street.ts`                 | New. Shader and uniforms                                       |
| `src/engine/scenes/street.test.ts`            | New                                                            |
| `src/engine/scenes/index.ts`                  | Register `street`                                              |
| `src/engine/engine.ts`, `engine.test.ts`      | Touch wiping, stroke starts, shown size, no wipe in still mode |
| `specs/006-street-scene/*`, `specs/README.md` | Evidence and status                                            |

## Shared types

None change. `Scene`, `SceneFrame` and `Wipe` already have what is needed.

## Tests

- **Scene,** with a fake context: registered, header and `CRISP` first, `call` its only texture, `fix` follows `q[2]` both ways, `fix` is 1 in still mode, `tall` in both layouts.
- **Engine:** mouse moves and touch moves paint near the street and nowhere else; a touch `pointermove` doesn't paint twice; a new touch starts a new stroke; position with the shown height different from `innerHeight`; no painting in still mode; the touch listeners are passive and removed by `stop()`.
- **Browser,** Chromium at 1440x900 and 390x844: both `3-bolo` screenshots with reduced motion on. Light off, on, and off again while scrolling down and back. A mouse wipe and a touch swipe compared with where the glass clears, with the page still scrolling by the swipe, and the fog back afterwards.
- **Contrast:** measured from the drawn pixels behind the text at both sizes, with the light off and on, and with the glass wiped behind the text.

## Risks

- **Contrast may fail in places,** most likely on phones, where the light falls behind the heading. The design is fixed, so I'll report the numbers and ask.
- **The next scene is still the placeholder.** Until 007 lands, leaving the street goes to the plain night gradient.
- **Only Chromium is installed here, and there is no GPU.** Touch on a real iPhone and Android phone, Safari, Firefox and speed need a check by hand.
