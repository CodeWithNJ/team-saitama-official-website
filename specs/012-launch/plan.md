# Plan: Launch on Hostinger

Status: draft, waiting for Neeraj's approval. Written 27 December 2026.

## Approach

Publish the site as plain files. GitHub builds it, and Hostinger serves the result. No Node.js server runs on Hostinger.

```
merge to main
  -> GitHub Actions: all checks, then a static build (Node 26, SITE_URL set)
  -> the built files are committed to the branch hosting-live
  -> Hostinger sees the push and publishes that branch to the domain
```

A second branch, `hosting-preview`, feeds a free `hostingersite.com` address in the same way. It is started by hand from any branch.

### Why static

- The site has one page and a "not found" page. Nothing is worked out per visitor.
- Hostinger offers Node.js up to 24 and this project is pinned to 26, so running or building it there means changing the version we test with.
- Hostinger's own guide limits Node.js apps to the Business and Cloud plans. Static files work on the cheaper plans.
- There is no server process to crash, restart or patch.

**Tried on 27 December 2026** in a scratch copy of `main`: the static build passes on Node 26 and Node 24 and is 2.5 MB. In Chromium the canvas starts, all five members are there, and there are no errors. The published files have not been tried on Hostinger itself.

## Changes to the spec and earlier decisions

These need approval, because the documents currently say Vercel.

1. In `spec.md`, "The repository is connected to Vercel: previews for pull requests, production from `main`" becomes "Hostinger publishes production from `main`, and a preview can be published from any branch before merging."
2. `docs/decisions.md` gets an entry for Hostinger and static files, which replaces the Vercel preview in "One long-lived branch".
3. The preview is manual instead of automatic for each pull request.
4. The unused Vercel fallback in `src/lib/site-url.ts` goes, with its tests.

## Files

| File                                                     | Change                                                                                                     |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `next.config.ts`                                         | `output: "export"`. Remove `cacheComponents` and `partialPrefetching`, which static export doesn't support |
| `src/app/robots.ts`, `sitemap.ts`                        | `export const dynamic = "force-static"`, or the static build fails                                         |
| `src/lib/site-url.ts` and its test                       | Remove the Vercel fallback                                                                                 |
| `public/.htaccess`                                       | The rules below                                                                                            |
| `.github/workflows/ci.yml`                               | Can be called by the publish workflow                                                                      |
| `.github/workflows/publish.yml`                          | Checks, build, then commit `out/` to `hosting-live` or `hosting-preview`. Stops if `SITE_URL` is missing   |
| `package.json`                                           | `next start` can't serve a static build, so `start` needs another command or goes                          |
| `docs/architecture.md`, `docs/decisions.md`, `README.md` | The new setup, and how to undo a release                                                                   |

`.htaccess` does five things:

- Unknown addresses show `404.html` with status 404.
- Files in `_next/static` are cached for a year, because their names change with their content. HTML is always checked for a newer version.
- `www` and `http` go to one address.
- `.git` can't be read.
- The `hostingersite.com` address tells search engines not to list it.

## Settings outside the repository

| Where     | Setting                                                                                                     | Who                          |
| --------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Hostinger | Buy hosting and the domain                                                                                  | Neeraj                       |
| Hostinger | Connect GitHub in hPanel, for this repository only                                                          | Neeraj                       |
| Hostinger | Two websites: preview on `hosting-preview`, production on `hosting-live`                                    | Agent, after Neeraj says yes |
| Hostinger | SSL certificate, then the HTTPS redirect                                                                    | Agent, after Neeraj says yes |
| GitHub    | Variables `SITE_URL` and `PREVIEW_SITE_URL`. They are public addresses, not secrets                         | Neeraj                       |
| GitHub    | Permission for the publish workflow to write to the repository. Set in the workflow file, for that job only | Agent                        |

## Hosting plan

The Hostinger account connected to this project had no hosting, website, domain or VPS on 27 December 2026. If the plan was bought with another account, connect that one instead.

Prices from Hostinger's catalogue that day, one year, before tax:

| Plan      | First year | Renewal | Fits                                                    |
| --------- | ---------- | ------- | ------------------------------------------------------- |
| Single    | ₹1,908     | ₹3,468  | One website, so no separate preview                     |
| Premium   | ₹2,628     | ₹5,388  | Three websites: production and preview. **Recommended** |
| Unlimited | ₹4,548     | ₹7,788  | More than this site needs                               |

Confirm at checkout: the number of websites, Git deployment, and whether a domain is free for the first year.

## Releasing

1. **Preview.** Publish to the preview address. Run the device checklist from 011 and Lighthouse there, which also finishes NJ-15.
2. **Go or no-go.** The open questions are answered and every member has approved their text.
3. **Production.** Neeraj merges. Check the list under Tests on the real domain.
4. **Tell people** only after the link preview looks right on LinkedIn and WhatsApp. Both keep old previews for a while.

## Undoing a release

Every release is one commit on `hosting-live`.

- **Fast:** revert the last commit on `hosting-live` and push. Hostinger publishes the previous version.
- **Then:** revert the change on `main`, or the next release brings the problem back.

Practise this once on the preview before launch.

## Tests

On the preview, and again on the domain:

- The page, `robots.txt`, `sitemap.xml`, the icons and the preview image load, and contain the right address
- An unknown address returns 404 with the styled page
- `http` and `www` arrive at the one HTTPS address in a single hop
- `/.git/config` is refused
- The preview is marked as not for search engines, and production is not
- Caching headers are as planned
- A new push appears without any manual step

## Risks

- **Hostinger's first deploy deletes what is already in the website's folder.** Only use new, empty websites.
- **The Git connection may behave differently from the documentation.** Try it on the preview first. Fallback: the publish workflow uploads the files over SSH or FTP, which needs a secret in GitHub.
- **Some `.htaccess` rules may work differently on Hostinger's server.** Each has a test above.
- **NJ-15 is not fully merged.** On 27 December 2026 a scroll fix in `src/components/story-scroll.tsx` was still open on `feature/NJ-15-leftovers`. Merge it before starting this ticket, so the preview shows the finished site.
- **Real phones are still untested.** Nobody has opened the finished site on one, and Lighthouse has not run with a real GPU.

## Decisions for Neeraj

1. Static files on Hostinger, as above?
2. Which hosting plan, and is this the right Hostinger account?
3. The domain name.
4. The other open questions in `docs/product.md`: demo and code links, each member's approval, and whether LinkedIn is the only contact.
