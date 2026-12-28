<p align="center">
  <img src="src/app/opengraph-image.jpg" width="100%" alt="The opening scene: a building on a rainy night, with SaiTama in large glowing letters on the roof and a person at work in each of five lit windows. The heading says: Everyone else has gone home.">
</p>

<h1 align="center">SaiTama</h1>

<p align="center">
  The website of a five-person hackathon team, told as one scroll through a hackathon weekend.
</p>

<p align="center">
  <a href="https://github.com/CodeWithNJ/team-saitama-official-website/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/CodeWithNJ/team-saitama-official-website/ci.yml?branch=main&label=CI&labelColor=0a1424&color=ffb866"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-ffb866?labelColor=0a1424">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-ffb866?labelColor=0a1424">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-ffb866?labelColor=0a1424">
  <img alt="WebGL2" src="https://img.shields.io/badge/WebGL2-hand--written-ffb866?labelColor=0a1424">
</p>

<p align="center">
  <a href="#the-weekend">The weekend</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#the-team">The team</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#project-map">Project map</a> ·
  <a href="#contact">Contact</a>
</p>

SaiTama is five full-stack engineers who enter hackathons together and will take a problem from any field. The page starts on Friday at 9 pm and ends at sunrise on Sunday. Scrolling moves the clock, the camera and the light.

## The weekend

<img align="left" width="440" src="docs/images/1-building.jpg" alt="A building at night in the rain. The rooftop sign reads SaiTama, and five windows are lit.">

### Friday, 9 pm

**The building.** Everyone else has gone home, and five lights are still on. Each lit window is a real button that leads to the person behind it.

<br clear="both"><br>

<img align="left" width="440" src="docs/images/2-desk.jpg" alt="Five people seen from behind at one long desk, with their names on their chairs and a rainy city beyond the window.">

### Friday, 10:30 pm

**The desk.** The camera flies in through a window and visits all five members in turn. The clock on the desk shows the same time as the one in the page header.

<br clear="both"><br>

<img align="left" width="440" src="docs/images/3-street.jpg" alt="A wet street at night through a fogged window with drops running down it. A street lamp glows on the right.">

### Saturday, 8 pm

**The street.** Bolo Shikayat turns a complaint spoken in Hindi into a proper civic one. It was shortlisted for the grand finale of India Runs on Voice. The broken streetlight comes on as you scroll, and the pointer wipes the fogged glass.

<br clear="both"><br>

<img align="left" width="440" src="docs/images/4-call.jpg" alt="A hand holding a phone on a call, with a sound wave on its screen, in front of a laptop showing code and a diagram of containers.">

### Sunday, 3 am

**The call.** OnCall Voice SRE talks an engineer through a Kubernetes failure in Hinglish. It came 13th of more than 180 teams at Infer-a-Thon. The failing container on the laptop recovers as you scroll.

<br clear="both"><br>

<img align="left" width="440" src="docs/images/5-notebook.jpg" alt="An open notebook on a dark desk with pencil sketches about cricket across both pages.">

### Sunday, 4:30 am

**The notebook.** Five problems the members have worked on. Choose one and a pencil sketches it across both pages.

<br clear="both"><br>

<img align="left" width="440" src="docs/images/6-sunrise.jpg" alt="The same building at sunrise under a pink and violet sky, with the sign now dark and the windows empty.">

### Sunday, 6 am

**Sunrise.** The same building, and a line from Keshav Jha, team leader: “Even when we lose, we want to lose as finalists.”

<br clear="both"><br>

Phones get their own layout: the windows are rearranged and the camera is framed for a tall screen.

<p align="center">
  <img width="30%" src="docs/images/phone-1-building.jpg" alt="The building on a phone, with the five lit windows rearranged to fit a tall screen.">
  <img width="30%" src="docs/images/phone-2-desk.jpg" alt="The desk on a phone: Keshav Jha from behind, with his role and story below.">
  <img width="30%" src="docs/images/phone-5-notebook.jpg" alt="The notebook on a phone, with the list of five problems above it.">
</p>

## How it works

The page is ordinary HTML. Behind it, one canvas draws whichever scene the scroll position asks for.

```mermaid
flowchart TD
    scroll["Scroll position"] --> story["readStory<br/>stage 0 to 5, plus progress in each scene"]
    story --> engine["Engine<br/>smooths the movement, one frame loop"]
    engine --> a["Current scene<br/>drawn to a texture"]
    engine -. "only between scenes" .-> b["Next scene<br/>drawn to a texture"]
    a --> glass["Glass pass<br/>blends scenes, adds water, fog and glow"]
    b -.-> glass
    glass --> canvas["Canvas"]
    engine --> link["Frame data<br/>camera, clock, layout"]
    link --> page["Header clock, window buttons<br/>and chair names"]
```

- **One hand-written engine, no 3D library.** Every pass is a single full-screen triangle and a fragment shader, and the scenes are built from [seven paintings](src/engine/assets.ts). There are no meshes for a library to manage. If frames stay slow, the engine [draws at a lower resolution](src/engine/frame.ts).
- **Scenes don't know about each other.** Each has [its own file](src/engine/scenes) with a shader and a function that sets its values. A scene can be changed and tested alone, and a missing one is a type error.
- **No React state per frame.** The engine publishes each frame through a [small link outside React](src/components/stage-link.ts), and the clock and buttons write to the DOM directly. Drawing a frame never re-renders the page.
- **The page is complete without the picture.** All the text is in the server's HTML and reads without JavaScript. If WebGL2 is missing or a shader fails, the page [falls back](src/components/canvas-stage.tsx) to a still painting.
- **Reduced motion is a real mode.** The engine draws still frames and cuts between scenes, sketches appear finished, and nothing moves by itself. The screenshots above were taken this way.

More in [docs/architecture.md](docs/architecture.md).

## The team

| Name                    | Job                                                    | Profile                                                          |
| ----------------------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Keshav Jha, team leader | Forward Deployed Engineer, MyOperator                  | [LinkedIn](https://www.linkedin.com/in/therealsaitama/)          |
| Aarjav Jain             | Applied AI Engineer and Software Developer, MyOperator | [LinkedIn](https://www.linkedin.com/in/aarjav-jain0715/)         |
| Yashash Gupta           | Forward Deployed Engineer, MyOperator                  | [LinkedIn](https://www.linkedin.com/in/yashash-gupta-4195bb1b4/) |
| Mohammad Kaif Ahmed     | Founder and AI Engineer, BraiinIt                      | [LinkedIn](https://www.linkedin.com/in/mohammad-kaif-ahmed/)     |
| Neeraj Jain             | Forward Deployed Engineer, MyOperator                  | [LinkedIn](https://www.linkedin.com/in/neeraj-jain-054937119/)   |

## Run it locally

You need Node 26, the version in [.nvmrc](.nvmrc).

```bash
npm ci
npm run dev
```

Then open http://localhost:3000.

| Command                | What it does                               |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Development server                         |
| `npm run build`        | Production build, as plain files in `out/` |
| `npm run lint`         | ESLint                                     |
| `npm run typecheck`    | Generates the route types and runs `tsc`   |
| `npm run test`         | All tests, once                            |
| `npm run format`       | Formats the project with Prettier          |
| `npm run format:check` | Checks the formatting only                 |

`SITE_URL` is optional. Set it to the site's full address when you build, so that link previews, the sitemap and the canonical URL use it. An invalid address fails the build.

```bash
SITE_URL=https://teamsaitama.tech npm run build
```

To look at the production build, serve `out/` with any static file server:

```bash
python3 -m http.server 3000 --directory out
```

Once the public site is switched on, merging to `main` publishes the site to `teamsaitama.tech`. How that works, and how to undo it, is in [docs/architecture.md](docs/architecture.md#hosting).

## Project map

```
src/
  app/          The route, metadata and all the CSS
  components/   Sections, controls and the scroll handling
  content/      The team's facts and the main copy, typed
  engine/       The WebGL2 engine, with no React
    scenes/     Five files; sunrise reuses the building
    shaders/    The glass pass and shared shader code
  lib/          Scroll maths, clock, rain, site address
  assets/       Paintings and the font
deploy/         What runs on the server
design/         The approved design, for reference only
docs/           How the project is designed and built
specs/          One folder per piece of work
```

| Read                                           | For                                |
| ---------------------------------------------- | ---------------------------------- |
| [docs/product.md](docs/product.md)             | What the site is and who it is for |
| [docs/architecture.md](docs/architecture.md)   | Code structure and the canvas      |
| [docs/design-system.md](docs/design-system.md) | Colours, type, motion, breakpoints |
| [docs/decisions.md](docs/decisions.md)         | Choices made, and why              |
| [specs/README.md](specs/README.md)             | Every spec and its status          |

## How we build

Work starts with a spec that says what must be true. A plan and a list of small tasks follow, and the plan is approved before any code is written. Finished work is checked against the spec, then goes through a pull request, where CI checks formatting, lint, types, tests and the build. The full process is in [docs/workflow.md](docs/workflow.md).

## Contact

Running a hackathon, or stuck on something that should be easier? [Message Keshav on LinkedIn](https://www.linkedin.com/in/therealsaitama/).

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo) by The Archivo Project Authors, under the [SIL Open Font License 1.1](src/assets/fonts/OFL.txt).
