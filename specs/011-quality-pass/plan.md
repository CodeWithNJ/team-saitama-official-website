# Plan: Accessibility, speed and devices

## Approach

Fix what a first measurement already shows, then measure everything against the spec and fix only what fails. No new dependencies: Lighthouse and the browser scripts stay outside the project.

### Measured before starting

Production build on this machine, Chromium with software rendering.

| Check                                      | Result                                                             |
| ------------------------------------------ | ------------------------------------------------------------------ |
| Lighthouse mobile, one run                 | Accessibility 100, best practices 100, SEO 100, **performance 56** |
| Largest contentful paint                   | **2.8s**, needs under 2.5s. It is the city painting on the poster  |
| Layout shift                               | 0                                                                  |
| Blocking time                              | 164s, nearly all of it drawing WebGL without a GPU                 |
| Notebook text at 844x390, 720x450, 667x375 | Lowest **1.2:1, 1.3:1 and 1.4:1**, needs 4.5:1                     |
| Notebook text at 667x375                   | Also runs off the bottom of the screen: ends at 399px of 375px     |
| Tab key, from the top                      | Every stop has the focus outline                                   |

Two gaps come from how sections are hidden, which is the same in the design:

- A section that has scrolled past gets `visibility: hidden`. Screen readers skip it, and tabbing backwards from Contact can't return to it.
- Only the member on show is displayed, so a screen reader finds one member of five, and tabbing misses the LinkedIn links of the rest.

### Fixes

1. **Notebook on short screens.** On screens 640px high or less, a dark shade behind the text that fades out below the last line, in the scene's own background colour so its edge doesn't show. At 760px wide or less, the five titles also wrap in rows, as they do on wider screens, so everything fits. Larger screens and portrait phones don't change. A first try with a navy shade lifted the titles to 5.6:1 or more, but its fade began too early and left the description at 3.2:1, so the shade must be solid to the end of the text.
2. **Header without the canvas.** Darken only the top strip of the poster until the links reach 4.5:1. This poster also shows for a moment before the canvas fades in.
3. **Reading and tab order.** Sections that have passed, and members not on show, become invisible but stay in the page for screen readers and the keyboard. They take no clicks. When a link inside one gets focus, the page scrolls to that section or member, so focus is always visible. It looks the same to everyone else.
4. **Largest paint.** Preload the city painting with high priority. The browser now finds it only after the stylesheet. **Changed on 27 December 2026, approved by Neeraj:** the preload alone left it at 2.7s, so the poster gets its own copy of the painting, the same size in pixels but 58 KB instead of 155 KB. The canvas keeps the original. The check is that each file is fetched once.

5. **Header over the opening scene, and the closing line on phones.** Added on 27 December 2026, approved by Neeraj. The links measured 4.39:1 and "Running a hackathon" 4.18:1. A faint strip behind the header stays for the whole opening scene, and on phones the shade under the closing line darkens sooner.

### Measuring

- **Contrast:** every scene at both sizes, plus the three landscape sizes and sizes around the 640px limit, as the average colour behind each 24px of text.
- **Keyboard and screen reader:** tab forwards and backwards through the whole page, and read Chromium's accessibility tree at several scroll positions.
- **Reduced motion:** two captures of every scene some seconds apart must be identical.
- **Lighthouse:** median of three runs, with WebGL and with it switched off, to separate the page's cost from the software drawing.
- **Memory:** JavaScript heap and the number of live GPU objects over repeated trips up and down the page.
- **Browsers:** Firefox and WebKit through Playwright. WebKit on Linux is close to Safari but isn't Safari.

## Decisions

**Approved by Neeraj on 26 December 2026, all four as proposed.**

1. **The notebook shade.** The spec needs your approval first. **Proposed:** fix 1 above. The other choice is to move the camera so the notebook sits lower, but at 390px high hardly any of it would be left.
2. **The header strip.** Fix 2 changes the poster slightly. **Proposed:** do it.
3. **The preview.** This spec needs Lighthouse on a preview, but connecting Vercel is in 012, which waits for this ticket. **Proposed:** you connect Vercel for previews during this ticket, and 012 keeps the domain and production. The other choice is to measure the local build here and move the preview check to 012.
4. **Performance of 85.** Lighthouse often runs without a GPU, where the canvas alone can sink the score. **Proposed:** fix the paint time, measure on the preview, and if it is still under 85, come back to you with numbers before touching the engine.

## Only Neeraj can check

A real Android phone, a real iPhone, desktop Safari, and smoothness on a mid-range phone. I'll write a short checklist. Those criteria stay open until you report back.

## Files

| File                                                       | Change                                        |
| ---------------------------------------------------------- | --------------------------------------------- |
| `src/app/globals.css`                                      | Shade, title rows, poster strip, hidden state |
| `src/app/page.tsx`, `page.test.tsx`                        | Preload the city painting                     |
| `src/components/story-scroll.tsx`, `story-scroll.test.tsx` | Passed sections stay readable, focus scrolls  |
| `src/components/team-stage.tsx`, `team.test.tsx`           | Members not on show stay readable             |
| `specs/011-quality-pass/*`, `specs/README.md`              | Checklist, evidence, status                   |

## Shared types

None. Two attributes are agreed: `data-gone` on a `.hold` that has faded out, and the existing `data-on` on the member on show.

## Tests

- **Sections:** a passed one is marked, not hidden, and focus inside it scrolls to it.
- **Members:** all five stay in the accessibility tree, and focusing a link of one not on show scrolls to that member.
- **Preload:** the page asks for the city painting with high priority.
- Contrast, paint time and memory are checked in the browser, not in unit tests.

## Risks

- **Focus and scrolling.** The browser scrolls to a focused link by itself, which may fight with ours. Checked by tabbing both ways, with and without reduced motion.
- **Invisible text catching clicks** meant for the chairs or lit windows. Checked by clicking them in the browser.
- **Numbers from this machine** say little about real phones, because it draws without a GPU.
