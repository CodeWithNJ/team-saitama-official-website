# Design reference

The approved design, kept here so nobody has to open the published page to port from it. **Read only. Never import from this folder.**

| File                  | What it is                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `app.readable.js`     | The design's own code, taken from its build and formatted. Names are shortened by the bundler. |
| `styles.readable.css` | The complete stylesheet, formatted.                                                            |
| `screenshots/`        | Every scene at 1440x900 and 390x844, captured with reduced motion on.                          |

## Map of `app.readable.js`

| Find          | It is                                                                                   |
| ------------- | --------------------------------------------------------------------------------------- |
| `i1`          | Shared shader header: noise, box, rain helpers                                          |
| `o1`          | Facade shader (hero and sunrise)                                                        |
| `s1`          | Room shader (the desk with five people)                                                 |
| `c1`          | Street shader (Bolo Shikayat)                                                           |
| `l1`          | Phone call shader (OnCall Voice SRE)                                                    |
| `u1`          | Notebook shader                                                                         |
| `d1`          | Glass shader: the final pass, scene blending, wet glass, fog                            |
| `U` to `_1`   | Pencil drawing helpers and the five sketches                                            |
| `x1`, `S1`, `C1`, `w1` | Notebook page corners, their matrices, page-to-image mapping, pencil rest point |
| `T1`, `E1`, `e0` | Clamp, lerp, smootherstep                                                            |
| `t0`, `n0`, `r0` | Lit window cells, cell size, camera x for each person                                |
| `i0`          | Layout for a viewport: aspect, tall or wide, camera positions                           |
| `a0`          | The engine: programs, textures, sketch, frame loop, `go`, `snap`, `hover`, `sketch`, `stop` |
| `s0`, `c0`, `l0` | Members, problems, builds                                                            |
| `f0`, `m0`    | Clock: hours for each scene, and the formatter                                          |
| `h0`          | Chair label positions                                                                   |
| `g0`, `_0`    | Masked heading reveal, and the build section                                            |
| last function | The page: scroll handling, rain sound, all the markup                                   |

The canvas scenes in order: `facade`, `room`, `street`, `call`, `desk`, `facade` (sunrise).
