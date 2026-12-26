# 007: The 3 am call

Ticket: NJ-13 · Depends on: 003

## Why

Shows OnCall Voice SRE at the moment it is needed.

## What must be true

- A person at a desk holds a phone on a call, with a failing system on the laptop behind it.
- A voice waveform moves on the phone, and the failing parts of the diagram recover as the visitor scrolls.

## Acceptance criteria

- [x] Matches the `4-oncall` screenshots at both sizes
- [x] The waveform and diagram line up with the painting at any window size
- [x] With reduced motion the finished state is shown, without movement

## Evidence

Checked on the production build in Chromium with software rendering.

- **Screenshots:** with reduced motion on, both sizes match `4-oncall`. The mean difference is 3.1 of 255 per channel at 1440x900 and 4.2 at 390x844; 0.6% and 1.7% of values differ by more than 20. The shader is byte-identical to the design's.
- **Waveform:** its shape changes between frames 0.7 seconds or more apart, at both sizes.
- **Recovery:** the container is pulsing orange at 0.2 of the scene, steady blue at 0.9, and orange again back at 0.2, at both sizes.
- **Alignment:** looked at near the start of the scene, with the container still failing and the pointer in the bottom right corner, at 1024x768, 1100x1000, 1199x1000, 768x1024, and at 960x540 and 1280x540 for the shapes of 1920x1080 and 2560x1080, which were too slow to capture here. The waveform stays on the phone and the glow on its container.
- **Right edge:** no dark strip at any of those sizes, measured from the pixels at 960x540 and by eye at the rest. **Decided by Neeraj:** the camera stops at the painting's edge, where the design's runs past it in some windows. 1440x900 and 390x844 keep the design's camera.
- **Reduced motion:** the diagram has recovered, and captures 2.5 seconds apart, after moving the pointer, and at another scroll position in the scene are identical.
- **Contrast,** as the average colour behind each 24px of text, failing and recovered: the lowest small text over repeated runs is 4.9:1 on desktop ("Work" in the header, where 4.5:1 is needed) and 11.1:1 on the phone, and the lowest heading 13.2:1. The header sits over the moving rain, so its numbers change from run to run: desktop runs gave lows from 4.9:1 to 5.9:1. At 1100x1000 and 768x1024, where the text lies over the laptop, the lowest is 5.5:1, measured while failing only.

Not checked: a real phone, Safari, Firefox, speed on a real GPU, and contrast at the peak of a lightning flash.

## Reference

`app.readable.js`: `l1`, and scene 3 in the frame function of `a0`. Screenshots `4-oncall`.
