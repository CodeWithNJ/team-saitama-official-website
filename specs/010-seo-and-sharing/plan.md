# Plan: Search and link previews

## Approach

Use Next.js's own metadata files, so there is no new dependency and the page itself doesn't change to look at.

- **Site URL, `src/lib/site-url.ts`.** The only place that knows the address. `resolveSiteUrl(env)` takes `SITE_URL` first, then Vercel's own `VERCEL_PROJECT_PRODUCTION_URL` (a bare host, so it gets `https://`), then `http://localhost:3000`. It returns the origin only. A value that isn't an http(s) URL fails the build with a clear message. The domain isn't chosen yet, and this way it is one setting at launch. It is read on the server at build time, so it has no `NEXT_PUBLIC_` prefix.
- **Metadata.** The layout keeps title and description, and gains `metadataBase` and the large-image Twitter card. The canonical URL and `openGraph` go in `page.tsx`, not the layout, so the "not found" page doesn't claim to be the home page. No `images` property anywhere: it would override the image file.
- **Preview image, `opengraph-image.jpg`.** A real capture of our own hero at 1200x630 with reduced motion on, so the sign, the five lit windows and the painting are the approved ones. The navigation, clock and small paragraph are hidden for the capture because they can't be read at thumbnail size. The sign and "Everyone else has gone home." stay. It is a committed file, not drawn at build time: `next/og` can't run the WebGL scene or read our `woff2` font. Kept under 300 KB. X falls back to this image, so there is no second file.
- **Icons.** Replace the default Next.js `favicon.ico` (16, 32, 48), and add `icon.png` (192, for Android) and `apple-icon.png` (180, for iPhone). One drawing: the "S" of the rooftop sign, Archivo 800 at 125% width, `--cream` on `--night`. Square and opaque, because phones round the corners themselves.
- **`robots.ts` and `sitemap.ts`.** Allow everything, point to the sitemap, list the one page. No `lastModified`, because we have no true date to give.
- **Structured data, `src/app/structured-data.ts`.** `structuredData(url)` builds a JSON-LD graph with a `WebSite` and an `Organization`. The organisation has name, description, URL and five `Person` members with `name`, `description` (the job line as written) and `sameAs` (LinkedIn). `jobTitle` is not used, because our job lines include the employer. `page.tsx` renders it in a script tag with `<` escaped.
- **Not found, `not-found.tsx`.** The night poster, the wordmark linking home, a heading in the hero's type, one sentence and the existing `.btn` link. A server component with no canvas. It doesn't reuse `SiteHeader`, whose links jump to sections that aren't on this page. Its copy goes in `src/content/site.ts`.

## Decisions for Neeraj

The spec and the design are silent on these, so they need your yes.

1. **Not-found copy** (new words): heading "This window / is dark.", text "There is no page at this address.", link "Go to the home page". Browser title "Page not found".
2. **Icon:** the sign's "S" on night blue. The design has no icon.
3. **Preview image:** sign, windows and headline, without the navigation, clock and small paragraph.

## Files

| File                                      | Change                                                  |
| ----------------------------------------- | ------------------------------------------------------- |
| `src/lib/site-url.ts`, `.test.ts`         | New: the one source of the site URL                     |
| `src/app/structured-data.ts`, `.test.ts`  | New: JSON-LD from `src/content`                         |
| `src/app/robots.ts`, `sitemap.ts`         | New                                                     |
| `src/app/metadata.test.ts`                | New: robots, sitemap and page metadata                  |
| `src/app/layout.tsx`                      | `metadataBase`, Twitter card                            |
| `src/app/page.tsx`                        | Canonical, Open Graph, JSON-LD script                   |
| `src/app/not-found.tsx`, `.test.tsx`      | New: the styled 404                                     |
| `src/content/site.ts`                     | `notFound` copy                                         |
| `src/app/globals.css`                     | A small `.lost` block for the 404                       |
| `src/app/opengraph-image.jpg`, `.alt.txt` | New: preview image and its description                  |
| `src/app/favicon.ico`                     | Replaced                                                |
| `src/app/icon.png`, `apple-icon.png`      | New                                                     |
| `docs/architecture.md`                    | It says "no environment variables"; document `SITE_URL` |

## Shared types

Agreed before parallel work starts.

```ts
// src/lib/site-url.ts
export function resolveSiteUrl(
  env: Readonly<Record<string, string | undefined>>,
): string; // origin, no trailing slash
export const siteUrl: string; // resolveSiteUrl(process.env)

// src/app/structured-data.ts
export function structuredData(url: string): object;

// src/content/site.ts, added to `site`
notFound: {
  title: string;
  lines: readonly[(string, string)];
  text: string;
  action: string;
}
```

## Tests

- `site-url.test.ts`: order of the three sources, trailing slash and path removed, a bad value throws.
- `structured-data.test.ts`: every text value in the graph, apart from schema.org keywords and the URL, is found in `src/content`; all five members are there.
- `metadata.test.ts`: robots points to the sitemap on the site URL; the sitemap has one entry; canonical and Open Graph are on the page and not on the layout.
- `not-found.test.tsx`: heading, text, and links to `/`.
- **On the production build** with `SITE_URL=https://example.com`: read the `<head>`, `/robots.txt` and `/sitemap.xml`; `curl` an unknown address for status 404 and the page's text; check that every image and icon URL answers.
- **By eye:** the preview at 1200x630 and shrunk to 300 px wide; the icon at 16 px; the 404 at 1440x900 and 390x844, with and without JavaScript; the home page unchanged against `1-hero`.

## Risks

- **`.js` rules on the 404.** With JavaScript the header's wordmark is hidden until the story shows it, and `.scene` is 210vh tall. The 404 marks its wordmark as shown and doesn't use `.scene`.
- **Status 404.** Next.js sends 200 if streaming has started. The page has nothing to wait for, so it shouldn't stream; the `curl` check proves it.
- **Employer names in structured data.** They are already on the page, but member approval is still an open question in `docs/product.md` and is settled at launch (012). Search engines would repeat them.
- **What can't be checked here:** the real LinkedIn and WhatsApp previews need a public address. That is already in 012.
