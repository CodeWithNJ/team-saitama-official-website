# Plan: the 3 am call

## Approach

Port the phone call shader `l1` and its three uniforms from `xe` into one scene for slot 3. The engine already loads the `call` painting, and the text, the header clock and the scroll story are in place, so nothing outside `src/engine/scenes` changes.

**Scene.** `scenes/call.ts` holds the shader, copied exactly after `SHADER_HEADER` and `CRISP`, and `draw`. One texture, `call`. `q` is the smoothed `q[3]`, or 1 in still mode. `tall` is 1 or 0. `cam` comes from the function below.

**Camera.** `callCamera(layout)` is pure and exported from the scene file, because nothing else on the page needs it. It returns pixels of the 1254x1254 painting. Wide: x `0.985 - 0.43a` above aspect 1.2 and `0.55` below, y `0.47`, height `0.86`. Tall: height `min(1.62, 0.97 / a)`, with x and y from the reference. The small zoom with `q` is in the shader.

**Lining up.** The shader places the waveform and the diagram's glow in pixels of the painting, with the same pointer drift as the painting. They can't separate from it at any size, as long as the camera is right.

**Recovery.** The failing container turns from pulsing orange to blue between `q` 0.50 and 0.62, and light then runs along the links. It depends on `q` alone, so scrolling back makes it fail again. The waveform moves with time, not with scroll.

**Reduced motion.** `q` is 1 and the engine holds time at 40, so the diagram has recovered and the waveform is a still shape, as in the screenshots.

## Decision for Neeraj

**The reference shows a dark strip at the right edge in some windows.** Its camera runs past the end of the painting there. Calculated from its numbers:

| Window                           | Strip, at the scene's start | At its end |
| -------------------------------- | --------------------------- | ---------- |
| 1440x900, 390x844, all tall ones | none                        | none       |
| 1100x1000                        | 37px                        | 22px       |
| 1199x1000                        | 87px                        | 71px       |
| 2560x1080                        | 7px                         | none       |
| 3840x1080                        | 19px                        | none       |

**Proposed:** in the wide layout, limit the camera's x to `1 - 0.86 * 1.02 * a / 2`, so the view stops at the painting's edge. Both reference sizes keep exactly the same camera. The other choice is to copy the reference, strip included.

## Differences from the reference

Only the camera limit above, if approved.

## Files

| File                                        | Change                        |
| ------------------------------------------- | ----------------------------- |
| `src/engine/scenes/call.ts`                 | New. Shader, camera, uniforms |
| `src/engine/scenes/call.test.ts`            | New                           |
| `src/engine/scenes/index.ts`                | Register `call`               |
| `specs/007-call-scene/*`, `specs/README.md` | Evidence and status           |

## Shared types

None change. `Scene`, `SceneFrame` and `Layout` already have what is needed.

## Tests

- **Scene,** with a fake context: registered, header and `CRISP` first, `call` its only texture, `q` follows `q[3]` both ways, `q` is 1 in still mode, `tall` in both layouts.
- **Camera:** the reference's numbers at 1440x900 and 390x844, both sides of aspect 1.2, and the tall limits. If the limit is approved, the view never passes the painting's right edge from aspect 0.3 to 3.6.
- **Shader:** compared byte for byte with `l1` by a one-off script, not a test, because code may not import the reference.
- **Browser,** Chromium at 1440x900 and 390x844: both `4-oncall` screenshots with reduced motion on. Two frames apart in time, to see the waveform move. The diagram failing, recovered, and failing again while scrolling down and back. With reduced motion, two captures apart in time are identical.
- **Alignment:** the waveform on the phone and the glow on the container at 1024x768, 1100x1000, 768x1024, 1920x1080 and 2560x1080, with the pointer in a corner too.
- **Contrast:** measured from the drawn pixels behind the text at both sizes, failing and recovered.

## Risks

- **Contrast on desktop.** The heading runs over the laptop screen. The design is fixed, so I'll report the numbers and ask if any fall short.
- **The painting loads in the last wave.** Someone who jumps straight here on a slow connection sees the waveform on a dark screen until it arrives. The reference does the same.
- **The next scene is still the placeholder.** Until 008 lands, leaving the call goes to the plain night gradient.
- **Only Chromium is installed here.** Safari, Firefox, a real phone and speed on a real GPU need a check by hand.
