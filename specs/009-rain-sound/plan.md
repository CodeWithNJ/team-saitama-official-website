# Plan: Rain sound

## Approach

Port the reference's rain sound (`app.readable.js`, the audio factory inside the page's last function, and the `button` in the header's `nav`) without changing what it sounds like.

- **Pure part, `src/lib/rain.ts`.** Two functions with the reference's numbers:
  - `fillRainNoise(channel, sampleRate, random)` writes 4 s of rain into one channel: white noise × 0.16, plus a one-pole low-passed copy (`i = i*0.97 + t*0.03`) × 1.6, plus rare drops (`random() > 0.9994`, amplitude `(random()-0.5)*0.9`). The first 4000 samples cross-fade with the last 4000 so the loop has no click.
  - `rainTarget(s, on)` returns `{ frequency, gain }` for stage progress `s`. Indoors is `[0, 1, 0.35, 1, 1, 0][Math.round(s)]`; indoors above 0.5 means 620 Hz, otherwise 3600 Hz. Gain is 0 when off, 0.02 past `s > 4.4` (sunrise, almost silent), 0.2 indoors, 0.13 outdoors.
  - `RAIN_LOOP_SECONDS`, `RAIN_FADE_SAMPLES`, `RAIN_STAGE_STEP` (0.08) and the time constants (filter 0.5 s, gain 0.4 s) as named constants.
- **Web Audio part, `src/components/rain-sound.ts`.** `createRain(): RainSound`, called only on the first press. It builds the `AudioContext` (with the `webkitAudioContext` fallback), a 2-channel looping buffer source (`loopEnd = 4 - 4000/sampleRate`), a low-pass biquad starting at 3000 Hz and a gain starting at 0. Every change goes through `setTargetAtTime`, never a direct value, so nothing clicks or jumps. `at(s)` only re-targets when `s` moved more than 0.08. `stop()` silences, stops the source and closes the context; it is safe to call twice. No React in this file.
- **Button, `src/components/rain-button.tsx`** (client). Renders `<button aria-pressed={on}><span>Rain</span> {on ? "on" : "off"}</button>`, as in the reference, plus an `aria-label` of "Rain on" or "Rain off", because the phone CSS would otherwise make the name "Rain Rain off". The sound object lives in a ref and is created on the first click. It follows the story through `storyStore.subscribe` and calls `at(s)` directly, so the stage never goes into React state. It calls `stop()` on unmount and on `pagehide`, then shows "off" again; on `pageshow` from the back/forward cache the next press builds a new context.
- **Header.** `SiteHeader` puts `<RainButton />` after Contact in the `nav`.
- **CSS.** Add the reference's `nav button` rules to `globals.css` next to `nav a`, including hover, `min-width: 4.1em` and `text-align: left`, plus the `width <= 760px` rules (`span` visually hidden, `min-width: 0`, `:before { content: "Rain " }`). The `nav a` selectors become `nav a, nav button` as in the reference.

## Files

| File                                  | Change                                           |
| ------------------------------------- | ------------------------------------------------ |
| `src/lib/rain.ts`                     | New: noise fill, scene target, constants         |
| `src/lib/rain.test.ts`                | New                                              |
| `src/components/rain-sound.ts`        | New: Web Audio graph, `createRain`               |
| `src/components/rain-sound.test.ts`   | New, with a fake `AudioContext`                  |
| `src/components/rain-button.tsx`      | New: the toggle                                  |
| `src/components/rain-button.test.tsx` | New                                              |
| `src/components/site-header.tsx`      | Add the button to `nav`                          |
| `src/components/site-header.test.tsx` | Nav now also has the button                      |
| `src/app/globals.css`                 | `nav button` rules, desktop and `width <= 760px` |

## Shared types

Agreed before parallel work starts.

```ts
// src/lib/rain.ts
export type RainTarget = { frequency: number; gain: number };
export function rainTarget(s: number, on: boolean): RainTarget;
export function fillRainNoise(
  channel: Float32Array,
  sampleRate: number,
  random?: () => number,
): void;
export const RAIN_LOOP_SECONDS = 4;
export const RAIN_FADE_SAMPLES = 4000;
export const RAIN_STAGE_STEP = 0.08;
export const RAIN_FILTER_TIME = 0.5;
export const RAIN_GAIN_TIME = 0.4;

// src/components/rain-sound.ts
export type RainSound = {
  toggle(on: boolean): void; // resumes the context, then re-targets
  at(s: number): void; // ignores moves under RAIN_STAGE_STEP
  stop(): void; // silences, stops, closes; idempotent
};
export function createRain(): RainSound;
```

## Tests

- `rain.test.ts`: `rainTarget` for every scene (facade, room, street, call, desk, sunrise), the 4.4 sunrise edge, and off → gain 0. `fillRainNoise` with a seeded `random`: length, values bounded, and the loop seam continuous (last sample flows into the first).
- `rain-sound.test.ts`: fake `AudioContext` records calls. Gain starts at 0; changes only use `setTargetAtTime`; `at` ignores small moves; `stop` closes the context once.
- `rain-button.test.tsx`: no `AudioContext` constructed on render or on scroll before a press; first press builds one and sets `aria-pressed="true"` and "on"; second press "off"; story updates call `at`; unmount and `pagehide` close the context and reset to "off".
- `site-header.test.tsx`: nav links unchanged, plus one button named "Rain off" that is not pressed.
- Manual: 1440x900 and 390x844 against `design/reference/screenshots/*-1-hero.jpg`; listen from hero to sunrise in Chrome and Firefox.

## Risks

- **Leaving the page.** A one-page site never unmounts the header when the tab is closed, so `pagehide` is what really stops the sound. A tab in the background keeps playing, as in the reference.
- **Autoplay rules.** The context is made inside the click handler, so browsers allow it. `resume()` is called on every press, as in the reference.
- **No JavaScript.** The server renders the button, as the reference does, but it does nothing without JavaScript. Reading still works. I'll keep the reference unless you want it hidden until hydration.
- **Width at 390px.** The nav grows by about 4.1em. The mobile rules drop the min-width; I'll check the header doesn't wrap at 390.
- **Outside this ticket:** the reference's `header.day` (dark text from `s > 4.55`) is missing from the current header. I'll leave it and mention it in the report.
