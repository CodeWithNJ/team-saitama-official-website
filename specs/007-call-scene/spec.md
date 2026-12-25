# 007: The 3 am call

Ticket: NJ-13 · Depends on: 003

## Why

Shows OnCall Voice SRE at the moment it is needed.

## What must be true

- A person at a desk holds a phone on a call, with a failing system on the laptop behind it.
- A voice waveform moves on the phone, and the failing parts of the diagram recover as the visitor scrolls.

## Acceptance criteria

- [ ] Matches the `4-oncall` screenshots at both sizes
- [ ] The waveform and diagram line up with the painting at any window size
- [ ] With reduced motion the finished state is shown, without movement

## Reference

`app.readable.js`: `l1`, and scene 3 in the frame function of `a0`. Screenshots `4-oncall`.
