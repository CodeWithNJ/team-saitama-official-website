# 011: Accessibility, speed and devices

Ticket: NJ-15 · Depends on: 004, 005, 006, 007, 008, 009, 010

## Why

The site has to work on the phone of whoever opens the link.

## Acceptance criteria

- [ ] Everything can be reached and used by keyboard, in a sensible order, with visible focus
- [ ] Text contrast meets WCAG AA in every scene, at both sizes. Known: header links over the brightest hero clouds go as low as about 3.1:1 without the canvas
- [ ] Text over the notebook can be read on short landscape screens, such as a phone on its side. Known: at 844x390, 720x450 and 667x375 the problem titles and description lie over the bright page, as low as about 1.2:1 where 4.5:1 is needed. The design's own camera and styles cause it, so Neeraj approves the fix first
- [ ] A screen reader gets the whole page in order, without the decoration
- [ ] Reduced motion checked in every scene
- [ ] Lighthouse on the preview, mobile: accessibility, best practices and SEO at least 95, performance at least 85
- [ ] Largest contentful paint under 2.5s, and layout shift under 0.1
- [ ] Checked on a real Android phone, a real iPhone, and in Chrome, Firefox and Safari
- [ ] Scrolling stays smooth on a mid-range phone, and memory doesn't grow while scrolling up and down

## Out of scope

New features. Larger problems become their own tickets.
