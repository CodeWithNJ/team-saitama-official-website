# 009: Rain sound

Ticket: NJ-8 · Depends on: 002

## Why

A small extra for people who want the full mood.

## What must be true

- A "Rain off / Rain on" button in the header. Sound is off until it is pressed.
- The rain is generated in the browser, without an audio file.
- It gets quieter and duller indoors, and almost silent at sunrise.

## Acceptance criteria

- [ ] No sound, and no audio context, before the first press
- [ ] The button's state is announced to screen readers
- [ ] The sound changes with the scene, without clicks or jumps
- [ ] Leaving the page stops the sound and closes the audio context
- [ ] On phones the button still fits in the header at 390px

## Reference

`app.readable.js`: the audio function in the last function. `styles.readable.css`: `nav button`.
