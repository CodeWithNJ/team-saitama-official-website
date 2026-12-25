# Decisions

Newest first. Add an entry when a choice would surprise the next person.

## 2026-12-25: Next.js instead of the prototype's Vite setup

The prototype renders everything in the browser, so its HTML is an empty `div`. Next.js puts the team's names and work in the HTML for search engines and link previews, and deploys to Vercel without configuration.

## 2026-12-25: Port the engine by hand, don't import the bundle

The prototype's build is minified. It is kept in `design/reference` as something to read. The production engine is written in typed modules so each scene can be changed and tested alone. Shader maths and constants are copied exactly, because they are the design.

## 2026-12-25: Plain CSS, no Tailwind or component library

The approved stylesheet is small and specific. Copying it keeps the result identical.

## 2026-12-25: Build the page without the canvas first

It gives us something to launch early, and it is the fallback the finished site needs anyway.

## 2026-12-25: One long-lived branch

`main` is production. Each ticket gets a short branch and a pull request, and Vercel previews replace a staging branch.
