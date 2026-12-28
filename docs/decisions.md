# Decisions

Newest first. Add an entry when a choice would surprise the next person.

## 2026-12-28: Static files on our own VPS, not Vercel

The site has one page and nothing is worked out per visitor, so `next build` writes plain files and there is no Next.js server to run or patch. The cost: `cacheComponents`, `partialPrefetching` and other features that need that server are off, and previews are started by hand. The files are served by Caddy on a VPS at Hostinger, which leaves room for a backend later. The price of that is a server we look after ourselves.

## 2026-12-28: The VPS fetches releases, GitHub doesn't push them

GitHub Actions commits the built files to a branch, and the VPS looks at that branch every minute. Sending the files over SSH would be faster, but GitHub would then hold a key to the server. This way neither side holds a key to the other, and undoing a release is reverting one commit.

## 2026-12-25: Next.js instead of the prototype's Vite setup

The prototype renders everything in the browser, so its HTML is an empty `div`. Next.js puts the team's names and work in the HTML for search engines and link previews, and deploys to Vercel without configuration. (Hosting changed on 2026-12-28, see above.)

## 2026-12-25: Port the engine by hand, don't import the bundle

The prototype's build is minified. It is kept in `design/reference` as something to read. The production engine is written in typed modules so each scene can be changed and tested alone. Shader maths and constants are copied exactly, because they are the design.

## 2026-12-25: Plain CSS, no Tailwind or component library

The approved stylesheet is small and specific. Copying it keeps the result identical.

## 2026-12-25: Build the page without the canvas first

It gives us something to launch early, and it is the fallback the finished site needs anyway.

## 2026-12-25: One long-lived branch

`main` is production. Each ticket gets a short branch and a pull request, and Vercel previews replace a staging branch. (Since 2026-12-28 there is one preview site, see above.)
