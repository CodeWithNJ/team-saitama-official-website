# Architecture

Next.js App Router, React, strict TypeScript, plain CSS, Motion for DOM animation, and a hand-written WebGL2 engine. One static route. No database, no API, and one optional environment variable, `SITE_URL`.

## Layers

| Folder           | Holds                                                            | May import                 |
| ---------------- | ---------------------------------------------------------------- | -------------------------- |
| `src/app`        | Route, layout, metadata, `globals.css`                           | everything                 |
| `src/components` | Sections and controls                                            | `content`, `lib`, `engine` |
| `src/content`    | Typed copy. No JSX.                                              | nothing                    |
| `src/lib`        | Scroll maths, clock, rain, motion constants, site address        | nothing                    |
| `src/engine`     | WebGL2, including its layout and cameras. **No React.**          | `lib`, `assets`            |
| `src/assets`     | The seven paintings, a lighter city for the poster, and the font | -                          |

## Rendering

- Section text is rendered on the server and must be readable with JavaScript off. This also covers search engines.
- Client components are the smallest pieces that need state, the DOM or motion, such as the problem picker, the rain button and the scroll stage. Each starts with `"use client"`.
- The canvas is decoration. It is `aria-hidden`, and the page must be complete without it.

## The site URL

`src/lib/site-url.ts` is the only place that knows the site's address. The canonical URL, link previews, `robots.txt`, the sitemap and the structured data all use it. It takes the first of these that is set, and keeps only the origin:

1. `SITE_URL`, a full address such as `https://example.com`. Set this at launch.
2. `VERCEL_PROJECT_PRODUCTION_URL`, a bare host that Vercel sets itself.
3. `http://localhost:3000`.

A value that isn't an http(s) address fails the build. The variable is read on the server at build time, so a change needs a new build. It has no `NEXT_PUBLIC_` prefix: never import this file from a client component.

## The canvas (specs 003 to 008)

```
scroll position
  -> stage progress s (0 to 5) and one local progress per scene q[0..5]   src/lib
  -> engine.go(s, q)                                                       src/engine
  -> scene A and, during a transition, scene B, each to its own texture
  -> glass pass blends them and adds water, fog and glow to the screen
  -> onFrame({ s, layout, cam, room, clock, view, pointer })
  -> clock, lit window buttons and chair labels move to match
```

Rules:

- One engine, one canvas, one frame loop.
- **Never put per-frame values in React state.** Use refs and write styles directly.
- A scene is one file in `src/engine/scenes` that exports its fragment shader and a function that sets its uniforms. Scenes don't import each other, so they can be built in parallel.
- The problem picker starts a sketch with `stageLink.sketch(index)`, which calls `engine.sketch(index)`. The link remembers the index, so an engine that restarts draws the same problem.
- Compile shaders without blocking (`KHR_parallel_shader_compile`), and load the images for later scenes after the first frame.
- Reduced motion: draw still frames, jump between scenes, and skip drawing when nothing changes. The frame loop itself keeps running.
- No WebGL2, or a shader fails: the page falls back to the look built in spec 001.
- Release everything in `stop()`: textures, programs, framebuffers, listeners, the frame request.

## Fonts

Archivo with its width axis, self-hosted in `src/assets/fonts` through `next/font/local`. It is the same file the design uses; the one `next/font/google` serves sets small text about 5% wider. The rooftop sign and the desk clock are drawn with it on a 2D canvas, so the engine reads the generated family name from computed style and waits for the font to load.
