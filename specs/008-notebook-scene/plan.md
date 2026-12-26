# Plan: the notebook

## Approach

Port the notebook shader `u1`, the five sketches and the pencil from `a0` into the engine, then let the problem picker tell the engine what to draw. The picker, its timing and the `desk` and `pencil` paintings are already in place.

**Sketch data.** `src/engine/sketches.ts` holds the path helpers (`U` to `g1`) and the five sketches (`_1`), copied exactly. `planSketch(index)` turns one into strokes: short segments with the hand wobble, width, start and length. The wobble comes from a seed made from the index, so a sketch is the same every time.

**Notebook.** `src/engine/notebook.ts` holds the page corners and their matrices (`x1`, `S1`), `pagePoint(page, x, y)` from sketch units to pixels of the painting (`C1`), the pencil's rest point (`w1`), and `createNotebook(document, still)`. That owns the 1536x768 ink canvas, left page in the left half, and has three jobs:

- `start(index, time)` clears the page and begins 0.25s later. In still mode it draws the whole sketch at once and leaves the pencil at rest.
- `step(time)` draws the ink due by now, over 4.6s, and says if the canvas needs uploading.
- `tip(time)` eases the pencil towards the end of the line (rate 26), or towards rest when done (rate 5). In still mode it is there at once.

**Scene.** `scenes/desk.ts` holds the shader, copied exactly after `SHADER_HEADER` and `CRISP`, `deskCamera(layout)` and the uniforms. The textures are `desk`, `pencil`, `ink`. `ink` stays last, because it is uploaded inside `draw` and must land on its own unit, as `face` does in the desk scene of 005.

**Starting a sketch.** `ProblemPicker` calls `stageLink.sketch(index)`, as the reference does:

- when the chosen problem changes, by a click or the rotation
- when the scene comes into view (`3.6 < s < 4.4`)
- when the problem already chosen is clicked again

`stageLink` remembers the last index and sends it to each engine that connects, the way it does for `hover`. No React state changes per frame.

## Decision for Neeraj

**Remove the placeholder?** `placeholder.ts` says it "goes away in spec 008", and after this ticket every slot has a scene. **Proposed:** delete it, make `SCENES` complete so a missing scene is a type error, and give the engine tests stand-in scenes. This touches `engine.ts` and `engine.test.ts` beyond what the notebook needs. The other choice is to leave it as unused code.

## Differences from the reference

- When the engine restarts, because the reduced-motion setting changed, it draws the chosen problem. The reference goes back to the first sketch while the picker still shows another.
- With reduced motion the ink is uploaded when it changes, not on every draw. It looks the same.
- In the 0.25s before the first line, the cleared page is uploaded once, not on every frame. It looks the same.

## Files

| File                                                                       | Change                                |
| -------------------------------------------------------------------------- | ------------------------------------- |
| `src/engine/sketches.ts`, `sketches.test.ts`                               | New. Paths and stroke planning        |
| `src/engine/notebook.ts`, `notebook.test.ts`                               | New. Page mapping, ink canvas, pencil |
| `src/engine/scenes/desk.ts`, `desk.test.ts`                                | New. Shader, camera, uniforms         |
| `src/engine/scenes/index.ts`                                               | Register `desk`, complete `SCENES`    |
| `src/engine/scenes/placeholder.ts`                                         | Deleted, if approved                  |
| `src/engine/types.ts`, `engine.ts`, `engine.test.ts`                       | `sketch`, and no placeholder          |
| `src/components/stage-link.ts`, `stage-link.test.ts`                       | `sketch`, remembered across restarts  |
| `src/components/problem-picker.tsx`, `problem-picker.test.tsx`             | The three triggers                    |
| `canvas-stage`, `lit-windows`, `chair-names`, `story-scroll`, `page` tests | Their fake engines gain `sketch`      |
| `docs/architecture.md`                                                     | How a sketch reaches the canvas       |
| `specs/008-notebook-scene/*`, `specs/README.md`                            | Evidence and status                   |
| `specs/011-quality-pass/spec.md`                                           | Contrast on short landscape screens   |

## Shared types

```ts
// Engine
/** Draws the sketch for a problem, 0 to 4, on a new page. */
sketch(index: number): void;

// SceneInstance, optional: only the desk has it
sketch?(index: number, time: number): void;

// stageLink
connect(engine: Pick<Engine, "hover" | "sketch"> | null): void;
sketch(index: number): void;
```

`Engine.sketch` passes the index and the shader time to the desk's instance and asks for a frame.

## Tests

- **Sketches:** five of them, in the order of `src/content/problems.ts`. Every point is on its page, the plan is the same on each call, and strokes follow each other with the 26 unit gap.
- **Page mapping:** the corners of each page land on the painting's corners, and the matrices undo `pagePoint` on both pages.
- **Notebook:** nothing before 0.25s, all of it by 4.85s, and no upload afterwards. The tip is on the line on both pages, then goes to rest. A new start clears the page. Still mode finishes at once.
- **Scene:** registered, header and `CRISP` first, `ink` last, camera at both sizes, uploads only when the ink changed.
- **Engine and link:** `sketch` reaches the desk, draws a frame in still mode, and is replayed to a new engine.
- **Picker:** each of the three triggers, and no sketch on leaving the scene.
- **Against the reference,** by a one-off script, not a test, because code may not import it: the shader byte for byte, and all five sketches and stroke plans number for number.
- **Browser,** Chromium at 1440x900 and 390x844: both `5-problems` screenshots with reduced motion on, all five sketches, frames part way through on each page to check the pencil tip, a new page on choosing another problem, a redraw on choosing the same one, and the start on scrolling in from either side.
- **Contrast:** measured from the drawn pixels behind the text at both sizes.

## Risks

- **No reference picture for four of the sketches.** The screenshots only show the cricket one. The others are checked by their numbers and by eye.
- **Uploading ink.** The ink canvas goes to the GPU on every frame for 4.6s, as in the reference. Speed on a real phone needs a check by hand.
- **Slow connections.** The notebook loads in the last wave, so a sketch can start before the page appears. The reference does the same.
- **Only Chromium is installed here.** Safari, Firefox and a real phone need a check by hand.
