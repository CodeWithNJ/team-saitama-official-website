# Design system

Source of truth: `design/reference/styles.readable.css` and the screenshots next to it. If this page and the reference disagree, the reference wins.

## Colour

| Token     | Value     | Use                                            |
| --------- | --------- | ---------------------------------------------- |
| `--cream` | `#f6ead6` | Text at night                                  |
| `--lamp`  | `#ffb866` | Current item, job line, link hover, focus ring |
| `--night` | `#0a1424` | Page background                                |
| `--navy`  | `#1d1f3d` | Text at sunrise                                |

The button is navy on `#fff6ea`, and `#ffd29c` on hover.

## Type

One family: Archivo, using weight and width.

| Role            | Size                        | Weight | Width |
| --------------- | --------------------------- | ------ | ----- |
| Body            | 17px / 1.5 (16px on phones) | 400    | 100%  |
| Section heading | `clamp(34px, 4.3vw, 74px)`  | 640    | 112%  |
| Lead            | `clamp(18px, 1.45vw, 23px)` | 400    | 100%  |
| Wordmark        | 21px (18px on phones)       | 800    | 125%  |

Headings are sentence case with tight tracking (`-0.028em`). Line breaks in headings are part of the design and come from the content files.

## Layout

- Side padding: `--pad: clamp(20px, 4.2vw, 72px)`.
- Phone layout at 760px and below. A separate rule covers short, wide screens (640px high or less).
- The canvas has its own switch: an aspect ratio below 0.85 uses the tall composition.

## Motion

- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Headings rise out of a mask, 1s, with 90ms between lines.
- The underline slides between picker items in 600ms.
- With reduced motion: no movement; opacity changes only.

## Accessibility

- WCAG AA contrast for text over the paintings.
- Visible focus everywhere: 2px `--lamp` outline, 5px offset.
- Everything clickable on the canvas has a real button or link in the page.
