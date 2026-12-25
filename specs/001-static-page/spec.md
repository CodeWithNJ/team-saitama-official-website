# 001: Complete page without the canvas

Ticket: NJ-5 · Depends on: nothing

## Why

The team gets a complete site that could go live by itself. Visitors without WebGL, and search engines, will always see this version.

## What must be true

- One page with six sections in this order: hero, team, Bolo Shikayat, OnCall Voice SRE, any problem, contact. Anchors: `#top`, `#team`, `#work` (Bolo Shikayat), `#problems`, `#contact`.
- The header shows the SaiTama wordmark, linking to the top, and links to Team, Work and Contact.
- The hero shows "SaiTama" as the page's only `h1`, at 17vw.
- The team section shows its heading, then all five members one after another: name, job line, headline, detail, LinkedIn link. Keshav's job line starts with "Team leader."
- Each build shows the problem as its heading, then the name, what it does, the result and the event. Demo and code links appear only when their URL exists.
- The problem section lists five buttons. The chosen one is marked, and its description and builder are shown. The first is chosen at the start.
- The contact section shows the quote, who said it, the invitation, and the LinkedIn button.
- The city painting sits behind the hero, fading into the night colour, and scrolls away with it. In the design it is fixed behind the canvas; without the canvas, small text would cross its bright clouds and become hard to read.
- With JavaScript off, everything can be read, including all five problem descriptions.

## Acceptance criteria

- [x] The server HTML contains the hero, all five members, both builds, all five problems and the closing quote with the contact link
- [x] All facts and section copy come from `src/content`, short interface labels may sit in components, and all of it matches the approved design word for word
- [x] Team, Work and Contact links jump to their sections
- [x] Choosing a problem shows its description, by mouse and by keyboard
- [x] No demo or code link is shown while its URL is missing
- [x] No sideways scroll at 390px or 1440px
- [x] Lint, typecheck, tests and build pass

## Out of scope

Pinned sections, the clock, the member picker and all animation (002). The canvas (003 to 008). The rain button (009). Link previews and icons (010).

## Reference

`app.readable.js`: `s0`, `c0`, `l0`, `_0` and the last function. `styles.readable.css`: everything except `.lit`, `.chairs`, `.five` and `canvas`. The screenshots show type, spacing and alignment; their backgrounds come later.
