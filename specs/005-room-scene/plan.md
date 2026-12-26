# Plan: the desk

## Approach

Port the room shader `s1`, its uniforms from `xe`, the camera `_e` and the clock face `T` from `a0` into one scene for slot 1. On the page, add the five `.chairs` labels and let the canvas set the header clock.

**Scene.** `scenes/room.ts` holds the shader, copied exactly, and `draw`, which sets `cam`, `who`, `focus`, `side` and `lamp`. Textures, in order: `city`, `room`, `train`, `face`. The `crisp` helper (`a1`) goes into `shaders/common.ts`, because 007 and 008 need it too.

**Camera.** `roomCamera` is pure and lives in `layout.ts`. It builds on `roomFocus` in `lib/story`. The scene, the chair labels and the clock all use it, so they can't drift apart.

**Chair labels.** `ChairNames` renders after `LitWindows`, as in the reference, and places the names from `stageLink` frames with the pure `chairPoint`. That includes the drift with camera and pointer that the shader gives the chairs. They stay `aria-hidden` and out of the tab order: the name list under the text does the same job for keyboards and screen readers.

**One clock.** Today `StoryScroll` works out the header time from the raw scroll position, while the engine smooths it. Two sources would disagree during a scroll. So the engine works out the time once per frame, draws `face` on the desk clock and sends `label` with the frame, and `StoryScroll` writes that label. With no canvas, or before its first frame, `StoryScroll` uses its own time as now.

**Desk clock.** `clock-face.ts` draws the time on a 256x128 canvas as the reference does, and uploads it only when the text changes. The font family comes from the scene context, as for the sign.

## Differences from the reference

1. **The clock face is redrawn when Archivo arrives.** The reference keeps the fallback font until the time next changes.
2. **Labels use the canvas's shown size,** as the window buttons do since 004, so a phone's address bar doesn't shift them.
3. **Chair labels sit under the page text, not over it.** In the reference a large chair label covers the top of the name list when the camera is close, so a click on "Keshav" can go to Yashash. `main` lets clicks through around its text while the canvas is in use.
4. **A label that has faded out can't be clicked.** On phones the reference leaves invisible buttons over the member's text.
5. **Reduced motion: the camera cuts from person to person.** Agreed with Neeraj, see below.

## Reduced motion

With reduced motion the reference still pans and zooms between people as you scroll. The spec doesn't mention it. `docs/design-system.md` says "no movement", and `docs/architecture.md` says "jump between scenes".

**Decided by Neeraj:** cut to the next person at the moment the text changes. The three resting views are the same as the reference, so the screenshots still match. The phone's opening pan along the desk keeps following the scroll, because the phone screenshot was taken part way through it.

## Files

| File                                                           | Change                                                                  |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `src/engine/types.ts`                                          | `RoomView`; `room` and `clock` on `EngineFrame`; `face` on `SceneFrame` |
| `src/engine/layout.ts`, `layout.test.ts`                       | `roomCamera`, `chairPoint`                                              |
| `src/engine/engine.ts`, `engine.test.ts`                       | Work out room view and clock once per frame, and send them              |
| `src/engine/shaders/common.ts`                                 | `CRISP`                                                                 |
| `src/engine/clock-face.ts`, `clock-face.test.ts`               | New. The clock canvas                                                   |
| `src/engine/scenes/room.ts`, `room.test.ts`                    | New. Shader and uniforms                                                |
| `src/engine/scenes/index.ts`                                   | Register `room`                                                         |
| `src/components/chair-names.tsx`, `chair-names.test.tsx`       | New. The five labels                                                    |
| `src/components/stage-link.ts`, `stage-link.test.ts`           | `drawing()`                                                             |
| `src/components/story-scroll.tsx`, `story-scroll.test.tsx`     | Header time from the frame while the canvas draws                       |
| `src/components/lit-windows.test.tsx`, `canvas-stage.test.tsx` | New `EngineFrame` fields in the test frames                             |
| `src/lib/motion.ts`                                            | `CHAIR_STAGE = { min: 0.84, max: 1.6 }`                                 |
| `src/app/page.tsx`, `page.test.tsx`, `globals.css`             | Mount `ChairNames` after `LitWindows`; `.chairs` rules                  |

## Shared types

Agreed before parallel work starts.

```ts
// src/engine/types.ts
/** Where the desk scene looks. x, y and z are in pixels of the 1672x941 painting, y down; z is the height in view. */
export type RoomView = { cam: Camera; who: number; focus: number };
// EngineFrame gains: room: RoomView, clock: { label: string; face: string }
// SceneFrame gains:  face: string

// src/engine/layout.ts
/** `_e`. `q1` is the smoothed progress of the team scene. */
export function roomCamera(layout: Layout, q1: number, still: boolean): RoomView;
/** Centre of a chair's name in CSS pixels from the top left of the canvas, its scale, and its opacity. */
export function chairPoint(
  index: number,
  frame: Pick<EngineFrame, "s" | "layout" | "room" | "pointer" | "view">,
): { x: number; y: number; scaleX: number; scaleY: number; opacity: number };

// src/engine/shaders/common.ts
/** `a1`: the sharpening sampler, placed after SHADER_HEADER. */
export const CRISP: string;

// src/engine/clock-face.ts
export type ClockFace = {
  canvas: HTMLCanvasElement;
  /** Draws `text`. True when the canvas changed. */
  draw(text: string): boolean;
  /** Draws the current text again, once the font is in. */
  redraw(): void;
};
export function createClockFace(document: Document, family: string): ClockFace;

// src/components/stage-link.ts gains:
/** True from the first frame an engine publishes until it disconnects. */
drawing(): boolean;
```

## Tests

- **Unit:** `roomCamera` at the wide view, each person and midway, in both arrangements and in still mode. `chairPoint` against hand-worked values at 1440x900 and 390x844, with pointer drift and with `shownHeight` different from `height`.
- **Scene and clock face,** with fake contexts: every uniform, `side` for each person, one upload per change of time, a redraw after the font loads, nothing after `dispose`.
- **Clock:** for a sweep of `s` and `q1`, `label` always contains `face`. The header shows the frame's label while the canvas draws, and its own time otherwise.
- **Labels:** hidden outside the stage range, not clickable when faded, hover reaches the engine, click scrolls to the right person, no re-render per frame.
- **Browser,** Chromium at 1440x900 and 390x844: the three team views against all six screenshots with reduced motion on. Labels against the drawn chairs mid-move and with the pointer in each corner. Header and desk clock compared during a scroll. The name list and LinkedIn links clickable for every person. WebGL2 blocked, and JavaScript off.
- **Contrast:** measured from the drawn pixels behind the text of all five people, at both sizes, with the metro at its brightest position behind the text.

## Risks

- **Contrast may fail in places.** The design is fixed, so if any text measures under AA I'll report the numbers and ask rather than darken the picture.
- **Only Chromium is installed here, and there is no GPU.** Safari, Firefox and speed on a real phone need a check by hand.
- **The camera leaves into the placeholder.** Until 006 lands, the next scene is the plain night gradient.
