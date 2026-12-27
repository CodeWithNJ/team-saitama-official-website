# 011: Accessibility, speed and devices

Ticket: NJ-15 · Depends on: 004, 005, 006, 007, 008, 009, 010

## Why

The site has to work on the phone of whoever opens the link.

## Acceptance criteria

- [x] Everything can be reached and used by keyboard, in a sensible order, with visible focus
- [x] Text contrast meets WCAG AA in every scene, at both sizes. Known: header links over the brightest hero clouds go as low as about 3.1:1 without the canvas
- [x] Text over the notebook can be read on short landscape screens, such as a phone on its side. Known: at 844x390, 720x450 and 667x375 the problem titles and description lie over the bright page, as low as about 1.2:1 where 4.5:1 is needed. The design's own camera and styles cause it, so Neeraj approves the fix first
- [ ] A screen reader gets the whole page in order, without the decoration
- [x] Reduced motion checked in every scene
- [ ] Lighthouse on the preview, mobile: accessibility, best practices and SEO at least 95, performance at least 85
- [ ] Largest contentful paint under 2.5s, and layout shift under 0.1
- [ ] Checked on a real Android phone, a real iPhone, and in Chrome, Firefox and Safari
- [ ] Scrolling stays smooth on a mid-range phone, and memory doesn't grow while scrolling up and down

## Evidence

Checked on the production build in Chromium with software rendering, unless it says otherwise. Contrast is the average colour behind each 24px of text.

- **Keyboard:** 44 stops with the canvas and 39 without, counting forwards and backwards together, at 1440x900 and 390x844, with and without reduced motion. Each was on screen, visible and outlined.
- **Contrast at 1440x900 and 390x844,** on still frames of the hero, the team heading, all five members, both builds, the problems and the end: the lowest small text is 4.98:1 and the lowest large text 5:1, with one exception. "is" in the street heading on the phone is 2.7:1, where 3:1 is needed. **Decided by Neeraj in 006: keep it as designed.**
- **Header during the opening flight,** with normal motion: at least 5.17:1 at eight points on the phone. On desktop at least 4.57:1 at the points measured, except for a moment when the glowing sign passes behind it, where it falls to 1.6:1. The design's camera does this. **Decided by Neeraj on 27 December 2026: keep it as designed.**
- **Header without WebGL:** the worst single pixel at the top is 5.06:1 on desktop and 6.93:1 on the phone.
- **Closing scene on other phones:** passes at 360x640, 375x667, 360x740 and 412x915. At 320x640 the sign crosses the line with Keshav's name, 2:1. The design's layout does this, and nothing was changed.
- **Notebook on short screens:** at least 8.8:1 at 844x390, 720x450, 667x375, 760x640, 761x640, 1024x600 and 1280x640. All five descriptions were measured at 844x390 and 667x375, where they also fit on the screen.
- **Screen reader:** Chromium's accessibility tree has all six sections and five members in order, without the canvas, at the top, in the team, at the problems and at the end. No real screen reader was used.
- **Reduced motion:** captures of every scene seconds apart are identical at both sizes.
- **Lighthouse, mobile, local build:** accessibility, best practices and SEO were 100 before the changes in this ticket. With WebGL off, three runs after the lighter poster gave performance 87 to 90, largest contentful paint 1.8 to 2.0s, layout shift 0. With WebGL on, performance was 56 before the changes, and the run after them timed out, because the canvas is drawn without a GPU here.
- **Memory:** after 10 trips down and up the page, the number of GPU objects is unchanged. The heap went from 5.5 MB after the first trip to 6.1 MB, growing less each time.
- **Firefox 162:** every scene draws at 390x844 with reduced motion on, with no page errors.

Not checked: Safari, because WebKit could not run here; a real phone; a real GPU; Lighthouse on the preview. These are in [device-checklist.md](device-checklist.md).

## Out of scope

New features. Larger problems become their own tickets.
