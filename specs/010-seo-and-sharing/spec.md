# 010: Search and link previews

Ticket: NJ-9 · Depends on: 001

## Why

The link will be shared in chats and on LinkedIn. It should look right there and be found by name.

## What must be true

- Title, description, canonical URL and social preview image, using the hero scene.
- Site icon and phone home-screen icon.
- `robots.txt`, a sitemap, and structured data naming the team and its members.
- A "page not found" page in the same style, with a link home.

## Acceptance criteria

- [ ] The preview image is 1200x630 and readable at small size
- [ ] The site URL is set in one place and comes from the environment
- [ ] Structured data contains only facts from `src/content`
- [ ] Unknown addresses return status 404 and show the styled page

## Reference

Screenshot `1-hero`, `src/content/site.ts`.
