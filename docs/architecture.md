# Architecture

Next.js App Router, React, strict TypeScript, plain CSS, Motion for DOM animation, and a hand-written WebGL2 engine. One static route. No database, no API, no environment variables.

## Layers

| Folder           | Holds                                       | May import                 |
| ---------------- | ------------------------------------------- | -------------------------- |
| `src/app`        | Route, layout, metadata, `globals.css`      | everything                 |
| `src/components` | Sections and controls                       | `content`, `lib`, `engine` |
| `src/content`    | Typed copy. No JSX.                         | nothing                    |
| `src/lib`        | Pure functions: scroll maths, clock, layout | nothing                    |
| `src/engine`     | WebGL2. **No React.**                       | `lib`, `assets`            |
| `src/assets`     | The seven paintings and the font            | -                          |

`src/lib` and `src/engine` are created by the specs that need them.

## Rendering

- Section text is rendered on the server and must be readable with JavaScript off. This also covers search engines.
- Client components are the smallest piece that needs state: the problem picker, the rain button, the scroll stage.
- The canvas is decoration. It is `aria-hidden`, and the page must be complete without it.

## The canvas (specs 003 to 008)

```
scroll position
  -> stage progress s (0 to 5) and one local progress per scene q[0..5]   src/lib
  -> engine.go(s, q)                                                       src/engine
  -> scene A and, during a transition, scene B, each to its own texture
  -> glass pass blends them and adds water, fog and sunrise to the screen
  -> onFrame({ s, cam, layout, room, pointer })
  -> clock, lit window buttons and chair labels move to match
```

Rules:

- One engine, one canvas, one frame loop.
- **Never put per-frame values in React state.** Use refs and write styles directly.
- A scene is one file in `src/engine/scenes` that exports its fragment shader and a function that sets its uniforms. Scenes don't import each other, so they can be built in parallel.
- Compile shaders without blocking (`KHR_parallel_shader_compile`), and load the images for later scenes after the first frame.
- Reduced motion: draw still frames, jump between scenes, no animation loop when nothing changes.
- No WebGL2, or a shader fails: the page falls back to the look built in spec 001.
- Release everything in `stop()`: textures, programs, framebuffers, listeners, the frame request.

## Fonts

Archivo with its width axis, self-hosted in `src/assets/fonts` through `next/font/local`. It is the same file the design uses; the one `next/font/google` serves sets small text about 5% wider. The rooftop sign and the desk clock are drawn with it on a 2D canvas, so the engine reads the generated family name from computed style and waits for the font to load.
