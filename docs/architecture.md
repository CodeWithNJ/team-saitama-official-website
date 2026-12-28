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

`src/lib/site-url.ts` is the only place that knows the site's address. The canonical URL, link previews, `robots.txt`, the sitemap and the structured data all use it. It takes `SITE_URL`, a full address such as `https://teamsaitama.tech`, and keeps only the origin. Without it, the address is `http://localhost:3000`.

A value that isn't an http(s) address fails the build. The variable is read on the server at build time, so a change needs a new build. It has no `NEXT_PUBLIC_` prefix: never import this file from a client component.

## Hosting

`npm run build` writes the whole site to `out/` as plain files (`output: "export"`). There is no Next.js server in production, so features that need one, such as redirects in `next.config.ts`, don't work. Caddy, the web server on the VPS, does that job: the 404 page, caching, HTTPS, and one address without `www`.

```
publish.yml: all checks, then a build
  -> commits out/ to a hosting branch
  -> the VPS looks at that branch every minute (deploy/fetch-release.sh)
  -> Caddy serves the new files (deploy/caddy)
```

| Started by                                   | Address variable   | Branch            | Published to               |
| -------------------------------------------- | ------------------ | ----------------- | -------------------------- |
| A push to `main`                             | `SITE_URL`         | `hosting-live`    | `teamsaitama.tech`         |
| Actions > Publish > Run workflow, any branch | `PREVIEW_SITE_URL` | `hosting-preview` | `preview.teamsaitama.tech` |

The variables are in GitHub under Settings > Secrets and variables > Actions > Variables. They are public addresses, not secrets. A branch cut before `publish.yml` existed needs `main` merged into it before it can be previewed. Running an old release again does nothing once `main` has moved on. Never edit the hosting branches by hand, except to undo a release.

### Undoing a release

1. Bring back the previous version. Each release is one commit. To go further back, revert the older `Publish ...` commits by their hash, newest first; reverting `HEAD` a second time only undoes the undo. The very first commit can't be undone this way: a release without a page is refused, and the site stays as it is.

   ```bash
   git fetch origin hosting-live
   git switch hosting-live
   git pull --ff-only
   git revert --no-edit HEAD
   git push origin hosting-live
   ```

2. Open the site and check that the old version is back.
3. Revert the change on `main` too, through a pull request. Otherwise the next release brings the problem back.

### The server

[deploy/setup.sh](../deploy/setup.sh) sets up the VPS from nothing. Files in `deploy/` don't reach the server by themselves: after changing one, copy the folder over and run the script again. It is safe to repeat.

```bash
scp -r deploy neeraj@191.45.19.114:
ssh -t neeraj@191.45.19.114 sudo deploy/setup.sh
```

**A new server.** Add the DNS records for `preview` first, then:

```bash
scp -r deploy root@191.45.19.114:
ssh -t root@191.45.19.114 deploy/setup.sh
scp -r deploy neeraj@191.45.19.114:
ssh -t neeraj@191.45.19.114 sudo deploy/setup.sh --lock-ssh
```

The last command turns off `root` and password logins. It refuses unless you logged in over SSH as `neeraj`. Before running it, take a snapshot in hPanel and find out whether hPanel's browser terminal would still work without `root` over SSH. If it wouldn't, the snapshot is the way back in.

**The public site.** `sudo deploy/setup.sh --live` adds it. Use it only once the domain points at the server, because failed certificate requests are limited.

Once a month, log in and check that:

- `systemctl list-timers 'fetch-release*'` shows both timers, and `systemctl --failed` shows nothing
- `df -h /` shows free space
- `/var/log/unattended-upgrades/unattended-upgrades.log` has recent entries

If a new version doesn't appear, `journalctl -u fetch-release@live -n 20` says why. The server holds nothing that can't be rebuilt from this repository, so it has no backup of its own.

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
