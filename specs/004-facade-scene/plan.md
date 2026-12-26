# Plan: building at night and at sunrise

## Approach

Port the facade shader `o1`, its uniforms from `xe` and the sign canvas `S` from `a0` into one scene that plugs into the engine of spec 003. The same scene draws slot 0 (night) and slot 5 (sunrise). On the page, add the five `.lit` buttons, hide the `h1` visually while the canvas is in use, and switch text to navy at sunrise.

**Scene.** `scenes/facade.ts` holds the shader, copied exactly, and `draw`, which sets `cam`, `day`, `cells`, `signW`, `signBox`, `edges`, `on` and `lamp` with the reference's numbers. Textures, in order: `city`, `people`, `sign`.

**Camera.** `facadeCamera` is pure and lives in `layout.ts`. The engine calls it for `onFrame` and the scene calls it for drawing, so buttons and picture share one camera. The reference hands `onFrame` the camera of the previous frame. That leaves its buttons a frame behind, and in still mode they stay wrong after a resize.

**Sign.** `sign.ts` draws "SaiTama" on a 2048x512 canvas as the reference does: weight 800, expanded, and the same size, spacing and baseline. It returns the letter edges and `signBox`. The font family comes from the computed style of `body`, because `next/font` generates the name. The canvas stays transparent until `document.fonts.load` settles, so no fallback letters flash. If loading fails, it draws with the fallback family. The width is set in the font shorthand (`800 expanded 400px ...`) as well as through `fontStretch`, for browsers without that property.

**Buttons.** `LitWindows` renders the five buttons after the header, as in the reference, so tab order matches. `CanvasStage` owns the engine and the header sits between them, so they talk through a small module, `stage-link.ts`, in the style of `story-store.ts`. Positions are written straight to `style` on each frame. Nothing goes through React state. The chair labels in 005 can use the same link.

**Hidden without the canvas, in CSS only.** The canvas comes before the header, `.lit` and `main`, so sibling selectors cover every case without new state:

| Rule                                              | Applies when                             |
| ------------------------------------------------- | ---------------------------------------- |
| `h1` visually hidden, still read aloud            | `.js canvas:not(.plain) ~ main`          |
| `.lit` displayed                                  | `.js canvas[data-on]:not(.plain) ~ .lit` |
| `.end` navy, `header[data-day]` navy (`s > 4.55`) | `.js canvas[data-on]:not(.plain) ~ ...`  |

Navy waits for `data-on`, so a slow load never shows navy text on the night poster.

## Differences from the reference

The picture is unchanged. These are needed for the acceptance criteria:

1. **Buttons follow the pointer drift.** The shader moves the building by up to 0.4% of the screen height with the pointer; the reference's buttons ignore that.
2. **Buttons use the canvas's shown size.** The canvas is `100lvh` high but drawn for `innerHeight`. With a phone's address bar showing, the two differ and the reference's buttons sit too high or low. A classic desktop scrollbar does the same to the width.
3. **Hover and focus work with reduced motion.** The reference never redraws there, so the window doesn't brighten. Here it brightens at once, with no fade.
4. **A window fully off screen has no focusable button.** Between aspect 0.85 and about 1.1 the outer windows are outside the view. Those people stay reachable from the team list.
5. **`.lit` uses `overflow: clip`, not `hidden`,** so focusing a half-visible window can't scroll the layer and misalign all five.

## Files

| File                                                       | Change                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/engine/types.ts`                                      | `StageView`; `cam` and `view` on `EngineFrame`; `fontFamily` on `SceneContext` |
| `src/engine/layout.ts`, `layout.test.ts`                   | `facadeCamera`, `windowRect`                                                   |
| `src/engine/engine.ts`, `engine.test.ts`                   | Send `cam` and `view`, pass `fontFamily`, redraw on `hover` in still mode      |
| `src/engine/sign.ts`, `sign.test.ts`                       | New. The sign canvas, letter edges and box                                     |
| `src/engine/scenes/facade.ts`, `facade.test.ts`            | New. Shader and uniforms                                                       |
| `src/engine/scenes/index.ts`                               | Register `facade`                                                              |
| `src/components/stage-link.ts`, `stage-link.test.ts`       | New. Frames out, hover in                                                      |
| `src/components/canvas-stage.tsx`, `canvas-stage.test.tsx` | Connect the engine to the link, disconnect on stop                             |
| `src/components/lit-windows.tsx`, `lit-windows.test.tsx`   | New. The five buttons                                                          |
| `src/components/scroll-to-member.ts`, `member-list.tsx`    | Move the existing scroll helper out so both can use it                         |
| `src/components/site-header.tsx`, `site-header.test.tsx`   | `data-day`                                                                     |
| `src/lib/motion.ts`                                        | `DAY_STAGE = 4.55`, `LIT_STAGE = 0.2`                                          |
| `src/app/page.tsx`, `page.test.tsx`, `globals.css`         | Mount `LitWindows` after the header; the rules above                           |

## Shared types

Agreed before parallel work starts.

```ts
// src/engine/types.ts
/** Viewport in CSS pixels, read on resize. */
export type StageView = {
  width: number;
  /** innerHeight: what the picture is drawn for. */
  height: number;
  /** Width the canvas is shown at: innerWidth less a classic scrollbar. */
  shownWidth: number;
  /** Height the canvas is shown at (100lvh). */
  shownHeight: number;
};
// EngineFrame gains:  cam: Camera (night facade camera), view: StageView
// SceneContext gains: fontFamily: string

// src/engine/layout.ts
/** Slot 0 flies from `night` to `into` with `s`; slot 5 settles on `dawn` with `q5`. */
export function facadeCamera(
  slot: 0 | 5,
  frame: { s: number; q5: number; still: boolean },
  layout: Layout,
): Camera;
/** A window and its sill in CSS pixels, from the top left of the canvas. */
export function windowRect(
  cell: Cell,
  frame: Pick<EngineFrame, "cam" | "pointer" | "view">,
): { x: number; y: number; width: number; height: number };

// src/engine/sign.ts
export const SIGN_TEXT = "SaiTama";
export type Sign = {
  canvas: HTMLCanvasElement;
  /** Right edge of each letter, then 1. 8 values, 0 to 1. */
  edges: Float32Array;
  /** Text width and baseline offset, as fractions of the canvas. */
  box: readonly [number, number];
};

// src/components/stage-link.ts
export const stageLink: {
  /** Called by CanvasStage; null when the engine stops. */
  connect(engine: Pick<Engine, "hover"> | null): void;
  publish(frame: EngineFrame): void;
  subscribe(listener: (frame: EngineFrame) => void): () => void;
  hover(index: number): void;
};
```

## Tests

- **Unit:** `facadeCamera` at `s` 0, part way and 1, and at `q5` 0 and 1, in both arrangements. `windowRect` against hand-worked values at 1440x900 and 390x844, with pointer drift and with `shownHeight` different from `height`.
- **Scene and sign,** with fake contexts: uniforms for both slots, still and moving; transparent until the font settles; nothing drawn after `dispose`; `SIGN_TEXT` equals `site.name`.
- **Components:** button names, hover and focus reach the engine, click scrolls to the right person, no re-render per frame, `data-day` threshold, `h1` still in the server HTML.
- **Browser,** Chromium at 1440x900 and 390x844: hero and end against the four screenshots with reduced motion on. Button rectangles against the drawn windows there and at 1024x768, 1920x1080 and 2560x1080. Tab, Enter and the focus ring. Sign letters coming on, the flight through the middle window, lights going out. WebGL2 blocked, and JavaScript off.

## Risks

- **Only Chromium is installed here.** The wide sign in Safari and Firefox needs a check by hand.
- **No GPU in this environment.** Software rendering can check the picture, not the speed on a real phone. This is the heaviest shader so far.
- **The flight ends in the placeholder.** Until 005 lands, the camera goes through the window into the plain night gradient.
