# Plan: complete page without the canvas

## Approach

Server-rendered sections that read typed content. One small client component, the problem picker. The stylesheet is ported from the reference with the same class names, so later specs can add to it.

Differences from the reference, all because nothing is pinned yet:

- `.scene` sections have natural height with at least `100svh`, and `.hold` is not sticky.
- The header is `position: absolute`, not fixed, so text doesn't scroll underneath it. The wordmark is always visible.
- Members are stacked, in normal flow.
- The contact section uses cream text on the night background, as the design does without WebGL.

## Files

| File                                | Change                                                |
| ----------------------------------- | ----------------------------------------------------- |
| `src/content/types.ts`              | Shared types (done during setup)                      |
| `src/content/team.ts`               | `members: readonly Member[]`                          |
| `src/content/builds.ts`             | `builds: readonly Build[]`                            |
| `src/content/problems.ts`           | `problems: readonly Problem[]`                        |
| `src/content/site.ts`               | `site`: all other copy, as below                      |
| `src/content/content.test.ts`       | Content checks                                        |
| `src/app/layout.tsx`                | Archivo with width axis, metadata, `<html lang="en">` |
| `src/app/page.tsx`                  | Puts the sections in order                            |
| `src/app/globals.css`               | Ported styles                                         |
| `src/components/site-header.tsx`    | Wordmark and navigation                               |
| `src/components/hero.tsx`           | Hero                                                  |
| `src/components/team.tsx`           | Team                                                  |
| `src/components/build-section.tsx`  | One build                                             |
| `src/components/problems.tsx`       | Section around the picker                             |
| `src/components/problem-picker.tsx` | Client component                                      |
| `src/components/contact.tsx`        | Contact                                               |
| `src/app/page.test.tsx`             | Page behaviour                                        |

## Shared types

`Member`, `Build` and `Problem` are in `src/content/types.ts`. `site` has this shape:

```ts
export const site = {
  name: "SaiTama",
  title: "SaiTama hackathon team",
  description: "...", // one or two sentences, only from facts in the design
  hero: { lines: ["Everyone else", "has gone home."], text: "..." },
  team: { lines: ["One desk.", "Nobody has just one job."] },
  problems: { lines: ["Same five people.", "Any problem."] },
  contact: { quote: ["...", "..."], by: "...", text: "...", action: "..." },
} as const;
```

The contact button links to the team leader's `linkedin` from `members`.

## Tests

- Content: five members, two builds, five problems, unique ids, LinkedIn URLs are `https`, no empty strings.
- Page: one `h1`; every member, build and problem title is present; navigation points to ids that exist; picking a problem by mouse and by keyboard changes the description; no demo or code link without a URL.

## Risks

- Archivo must be the same file as in the design, with its width range declared, or small text sets wider and wide headings fall back without any error. Check it in the browser.
- Hidden problem descriptions must still show without JavaScript. Use a `noscript` style.
