# Plan: canvas engine and glass

## Approach

Port the frame loop of the reference's `a0` and the glass shader `d1` into `src/engine`, without the five scenes. Each scene becomes one file in `src/engine/scenes` that plugs into the engine through a fixed contract. Until 004 to 008 land, every scene slot draws a plain night gradient through the glass pass.

**What moves from `a0` into the engine core (this ticket)**

| From `a0`                                                                                                                       | Becomes                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `a`, `o`, `s`: compile, link, read uniforms                                                                                     | `gl.ts`. Non-blocking through `KHR_parallel_shader_compile`. A failed link calls `onFail` instead of throwing inside the frame                                                                             |
| Full-screen triangle, vertex shader                                                                                             | `gl.ts`, copied exactly                                                                                                                                                                                    |
| `p`, `_`, `v`: textures and image loading                                                                                       | `gl.ts` and `assets.ts`. Same three waves: `city`, `people`, then `room`, `train`, then `call`, `desk`, `pencil`. The first frame waits for wave 1, as `g` does. 1x1 `[8, 14, 26, 0]` until an image loads |
| `oe`, `se`: two scene framebuffers, resize, DPR cap 1.75                                                                        | `engine.ts`                                                                                                                                                                                                |
| `ce`, `A`: target and smoothed `s`, `q`, `1 - exp(-dt * 6.5)`                                                                   | `frame.ts`, pure                                                                                                                                                                                           |
| Pointer `j`, `le`: smoothed `1 - exp(-dt * 3)`                                                                                  | `engine.ts` listener, smoothing in `frame.ts`                                                                                                                                                              |
| Lightning `M`, `N`: first at 9 s, then every 13 to 22 s, decays `exp(-dt * 2.6)`                                                | `frame.ts`, pure, with the random source passed in                                                                                                                                                         |
| Hover lamps `de`, `ue`: `1 - exp(-dt * 9)`                                                                                      | `engine.ts`, exposed to scenes as `frame.lamp`. Used by 004 and 005                                                                                                                                        |
| Wipe canvas `D`, `O`, `ne`, `ee`: 256x160, strokes 34/24/15, fades `dt * 0.5` for 6 s                                           | `wipe.ts`. Painted on `pointermove` only while `abs(s - 2) < 0.45`, as `we` does. See Questions                                                                                                            |
| Blend choice: `b`, `x`, `S`, `C`, `w`, `enter`, fog `[0, 0, .36, 0, 0, 0]`, wet `[.22, 0, 1, 0, 0, 0]`, `dawn`                  | `frame.ts`, pure: `blendFor(s, ready)`. Falls back to `round(s)` when a neighbour's program isn't ready, as the reference does                                                                             |
| Resolution governor `Ce`, `ae`: after 2.5 s, +1 per frame over 24 ms, -0.6 under, past 45 and scale over 0.55 then scale x 0.82 | `frame.ts`, pure: `nextScale`                                                                                                                                                                              |
| Still mode: time fixed at 40, no pointer, no lightning, draw only when `dirty` or the smoothed state moved more than 1e-4       | `engine.ts`                                                                                                                                                                                                |
| `document.hidden`: skip the frame                                                                                               | `engine.ts`                                                                                                                                                                                                |
| `dataset.on` on the first drawn frame                                                                                           | `engine.ts`, so the CSS fade-in runs                                                                                                                                                                       |
| `go`, `snap`, `hover`, `stop`                                                                                                   | `Engine` API below. `sketch` and `setFace` are added by 008 and 005                                                                                                                                        |
| `i0`, `t0`, `n0`                                                                                                                | `layout.ts`, pure, tested                                                                                                                                                                                  |
| `T1`, `E1`, `e0`                                                                                                                | Already in `src/lib/math.ts` from spec 002. The engine imports them                                                                                                                                        |

**What stays out.** Shaders `o1`, `s1`, `c1`, `l1`, `u1` and `a1`, the sign, clock-face and sketch canvases, the per-scene uniforms in `xe`, the room camera `_e`, the facade camera `F`, `.lit` and `.chairs`. They belong to 004 to 008.

**`stop()` releases more than the reference does.** The reference leaks the shaders, the vertex buffer and the `webglcontextlost` listener, and an image that loads after `stop` still uploads. Here `stop()` deletes every texture, framebuffer, program, shader and the buffer, removes its three listeners (`resize`, `pointermove`, `webglcontextlost`; the reduced-motion query belongs to the component), cancels the frame, ignores late image loads, and calls each scene's `dispose`. The extension `WEBGL_lose_context` is not used, so React's development double mount gets a working context the second time.

**The React side is one small client component.** `CanvasStage` renders `<canvas aria-hidden="true">` right after `.poster`. In `useEffect` it starts the engine with the reduced-motion preference, calls `snap` with `storyStore.get()`, and subscribes with `storyStore.subscribe` to call `go`. It never puts per-frame values in state. A change of the reduced-motion preference stops and restarts the engine, as the reference does through its effect dependency. If `startEngine` throws or `onFail` fires, it stops the engine and sets `class="plain"` on the canvas directly, and logs one `console.warn`.

**CSS, from `styles.readable.css`.**

- `canvas`: `position: fixed; inset: 0; width: 100%; height: 100lvh; opacity: 0; transition: opacity 1.1s`, and `opacity: 1` with `[data-on]`.
- The poster is fixed again while the canvas is in use: `.js .poster:has(+ canvas:not(.plain))` gets `position: fixed; inset: 0; height: auto`. Without JavaScript, or with `.plain`, the poster keeps the spec 001 rule and scrolls away.
- `canvas.plain` is `display: none`, so a failed canvas leaves exactly the spec 001 look. The reference instead shows a gradient over the poster; the spec asks for the 001 look. See Questions.
- Reduced motion: the 1.1 s fade stays, as it is opacity only.

**Night placeholder.** `scenes/placeholder.ts` is a four-line fragment shader of the `canvas.plain` gradient (`#0a1424`, `#1a2440` at 60%, `#3a2a2c`). The engine uses it for any slot whose scene isn't registered. It is not in the design and goes away in 008.

## Files

| File                                   | Change                                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/engine/types.ts`                  | The shared types below                                                                                                                                                                                                    |
| `src/engine/layout.ts`                 | `layoutFor(width, height)` (`i0`), `WINDOW_CELLS` (`t0`), `CELL` (`n0`)                                                                                                                                                   |
| `src/engine/layout.test.ts`            | Wide, tall, the 0.85 and 0.49 thresholds, 1.67 and up, `into` for both arrangements                                                                                                                                       |
| `src/engine/frame.ts`                  | `approach`, `smoothStory`, `blendFor`, `lightning`, `nextScale`, `FOG`, `WET`                                                                                                                                             |
| `src/engine/frame.test.ts`             | Every function above                                                                                                                                                                                                      |
| `src/engine/shaders/common.ts`         | `SHADER_HEADER` (`i1`) and `VERTEX` exactly                                                                                                                                                                               |
| `src/engine/shaders/glass.ts`          | `GLASS` (`d1`) exactly                                                                                                                                                                                                    |
| `src/engine/gl.ts`                     | Program compile and readiness, uniform lookup, texture create and upload, framebuffer pair                                                                                                                                |
| `src/engine/assets.ts`                 | The seven painting URLs from `@/assets/art` and the three load waves                                                                                                                                                      |
| `src/engine/wipe.ts`                   | The wipe canvas: `paint(x, y)`, `fade(dt)`, `reset()`                                                                                                                                                                     |
| `src/engine/scenes/index.ts`           | `SCENES`: the registry, empty in this ticket. `SLOTS`: `facade, room, street, call, desk, facade`                                                                                                                         |
| `src/engine/scenes/placeholder.ts`     | The night gradient shader                                                                                                                                                                                                 |
| `src/engine/engine.ts`                 | `startEngine`                                                                                                                                                                                                             |
| `src/engine/engine.test.ts`            | With a recording fake WebGL2 context: `stop()` deletes everything created and removes listeners; start, stop, start on one canvas; `getContext` null throws; a failed link calls `onFail` and never throws from the frame |
| `src/components/canvas-stage.tsx`      | Client. Starts and stops the engine, feeds it from `storyStore`, sets `.plain` on failure                                                                                                                                 |
| `src/components/canvas-stage.test.tsx` | Engine mocked: snap on mount, go on store change, no re-render on store change, `.plain` on throw and on `onFail`, restart on reduced-motion change, stop on unmount                                                      |
| `src/app/page.tsx`                     | Mount `CanvasStage` after `.poster`                                                                                                                                                                                       |
| `src/app/page.test.tsx`                | Canvas is `aria-hidden` and the server HTML is unchanged otherwise                                                                                                                                                        |
| `src/app/globals.css`                  | The canvas and poster rules above                                                                                                                                                                                         |

## Shared types

Agreed before parallel work starts. 004 to 008 build on these.

```ts
// src/engine/types.ts
import type { PerScene } from "@/lib/story";

export type SceneName = "facade" | "room" | "street" | "call" | "desk";
/** Index into SLOTS, 0 to 5. Slot 5 is the facade at sunrise. */
export type Slot = 0 | 1 | 2 | 3 | 4 | 5;

export type Camera = { x: number; y: number; z: number };
export type Cell = readonly [number, number];

/** `i0`: everything that depends on the viewport. */
export type Layout = {
  /** Aspect, width / height. */
  a: number;
  /** True below aspect 0.85: phones use the tall window arrangement. */
  tall: boolean;
  /** Sign width. */
  sign: number;
  cells: readonly [Cell, Cell, Cell, Cell, Cell];
  night: Camera;
  dawn: Camera;
  into: Camera;
};

/** What a scene gets each time it draws. */
export type SceneFrame = {
  slot: Slot;
  /** Shader time `T` in seconds. 40 in still mode. */
  time: number;
  /** Seconds since the first frame, not clamped (`ge`). */
  elapsed: number;
  still: boolean;
  /** Smoothed story. */
  s: number;
  q: PerScene<number>;
  layout: Layout;
  /** Hover glow per lit window, 0 to 1. */
  lamp: readonly number[];
};

export type Uniforms = Readonly<Record<string, WebGLUniformLocation | null>>;

export type SceneContext = {
  gl: WebGL2RenderingContext;
  still: boolean;
  /** Upload a canvas or image the scene made itself, bound later as `t_<name>`. */
  setTexture(name: string, source: TexImageSource, mipmap: boolean): void;
  /** Ask for another frame in still mode. */
  invalidate(): void;
};

export type SceneInstance = {
  /** Sets this scene's own uniforms. The engine has already set T, R, M, flash and bound `textures`. */
  draw(uniforms: Uniforms, frame: SceneFrame): void;
  dispose(): void;
};

/** One file in src/engine/scenes, registered in SCENES. */
export type Scene = {
  name: SceneName;
  /** Full fragment source, starting with SHADER_HEADER. */
  fragment: string;
  /** Texture names bound in order to `t_<name>`. */
  textures: readonly string[];
  create(context: SceneContext): SceneInstance;
};

/** Sent before each drawn frame. 004 adds the facade camera, 005 the room camera and clock face. */
export type EngineFrame = {
  s: number;
  layout: Layout;
  /** Smoothed pointer, -1 to 1. */
  pointer: readonly [number, number];
};

export type EngineOptions = {
  still: boolean;
  onFrame?: (frame: EngineFrame) => void;
  /** A shader failed to compile or link. The engine has stopped drawing. */
  onFail: (error: unknown) => void;
};

export type Engine = {
  /** Resolves when the first wave of paintings has loaded. */
  first: Promise<void>;
  go(s: number, q: PerScene<number>): void;
  snap(s: number, q: PerScene<number>): void;
  /** Lit window under the pointer or focus, -1 for none. */
  hover(index: number): void;
  stop(): void;
};

// src/engine/engine.ts
/** Throws when WebGL2 isn't available. */
export function startEngine(
  canvas: HTMLCanvasElement,
  options: EngineOptions,
): Engine;
```

Adding a scene is: write `src/engine/scenes/<name>.ts` exporting a `Scene`, and add it to `SCENES`.

## Tests

- Unit: `layout.ts` and `frame.ts` cover the viewport layout, the smoothing and the blend choice. Easing is already tested in `src/lib/math.test.ts`; T1 adds a case for `smootherstep` at the points `blendFor` relies on if one is missing.
- Engine against a fake WebGL2 context that records every `create*` and `delete*`: evidence for `stop()` and for the double mount.
- Component with the engine mocked: snap, go, fallback, restart, unmount, and a render counter to show the store doesn't re-render it.
- Browser (Playwright Chromium in `~/.cache/ms-playwright`), 1440x900 and 390x844: canvas fades in over the fixed poster with the night gradient in every scene; a transition shows the glass sheet and the dawn change; resolution drops when frames are slowed with CPU throttling; nothing is drawn while the tab is hidden (frame counter); reduced motion draws only on change; with `--disable-webgl` / WebGL2 blocked the page looks like the spec 001 screenshots and has no console error visible to the visitor. The scenes can't match the design screenshots yet, because they are 004 to 008.

## Risks

- **No GPU in WSL headless Chromium.** It falls back to SwiftShader, which is slow, so the resolution governor will fire. That shows the governor works but can't judge real-device speed.
- **`:has()`** is needed for the poster rule. It is in every current browser; without it the poster scrolls away as in 001, which is still correct.
- **The scene contract has to hold for five scenes.** The desk scene's sketch and the room's clock face need commands beyond `draw`. 005 and 008 add them to `Engine` (`setFace`, `sketch`) and to their own `SceneInstance`; the core stays the same.
- **Static image imports** from a non-React module: checked against `node_modules/next/dist/docs` before T3.

## Decisions

Agreed with Neeraj when the plan was approved.

1. **The wipe canvas** and its pointer painting are built here, as an input of the glass pass. 006 keeps the street shader and its checks.
2. **The failure look** is spec 001: the canvas is hidden and the poster scrolls away. The reference's gradient canvas is not used.
