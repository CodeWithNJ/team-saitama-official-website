# Plan: Launch on the VPS

Status: approved by Neeraj on 28 December 2026 for the repository work. The server setup needs a separate yes. It replaces the plan for Hostinger web hosting approved earlier that day, because Neeraj bought a VPS and `teamsaitama.tech` instead.

## Approach

The site stays plain files. GitHub builds them, and the VPS fetches and serves them.

```
merge to main
  -> GitHub Actions: all checks, then a static build (Node 26, SITE_URL set)
  -> the built files are committed to the branch hosting-live
  -> the VPS looks at that branch every minute and switches to the new files
  -> Caddy, the web server, serves them on https://teamsaitama.tech
```

The branch `hosting-preview` feeds `https://preview.teamsaitama.tech` in the same way. It is started by hand from any branch that has the workflow.

### Why this way

- **The VPS fetches; GitHub never logs in.** The repository is public, so the VPS needs no key for GitHub, and GitHub holds no key to the server. The cost is a delay of up to a minute.
- **Most of the finished work stays.** The static build and the publish workflow barely change.
- **Undoing a release stays the same:** revert one commit on `hosting-live`.
- **Caddy** gets and renews the HTTPS certificates itself. In phase 2 it can also pass `api.teamsaitama.tech` to a backend.
- **No Node.js on the server** for the site, so there is no app process to crash or patch.

**Tried on 28 December 2026** with Caddy 2.11.9 on a local machine, over https with test certificates: the page, the styled 404 page, caching, compression, the `noindex` preview, the `www` redirect, and switching to a new release without a restart. The fetch script was tried against a local repository, and `setup.sh` in a sandbox that records system commands instead of running them. Real certificates and the VPS itself have not been tried.

## What exists now

Read from Hostinger on 28 December 2026. Nothing was changed.

| Thing     | State                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| VPS       | KVM 1, `srv2314405.hstgr.cloud`, running Ubuntu 26.04: 1 CPU, 4 GB memory, 50 GB disk                       |
| Addresses | `191.45.19.114` and `2a02:4780:83:4588::1`                                                                  |
| Login     | One SSH key for `root`, named `neeraj@NJ-Victus`. No Hostinger firewall is assigned                         |
| Domain    | `teamsaitama.tech` is active. It shows Hostinger's parking page; `www` follows it                           |
| Email     | The domain is set to send and receive none. This plan leaves that alone                                     |
| Billing   | The VPS renews monthly at ₹1,649. The yearly price is ₹8,388, against ₹19,788 for twelve months. Before tax |

## Files

| File                                                     | Change                                                                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `public/.htaccess`                                       | Delete. Caddy doesn't read it                                                                                       |
| `.github/workflows/publish.yml`                          | Stop expecting `.htaccess`; correct the comments. The rest stays                                                    |
| `deploy/caddy/`                                          | New. Shared rules, one file for the preview and one for production, so production can be switched on last           |
| `deploy/fetch-release.sh`                                | New. Fetches a hosting branch, unpacks it to its own folder, then switches to it in one step. Keeps the last five   |
| `deploy/system/`                                         | New. Timers that run the script every minute as a user without other rights, and the login and update settings      |
| `deploy/setup.sh`                                        | New. Sets up the server from nothing, and can be run again safely                                                   |
| `docs/architecture.md`, `docs/decisions.md`, `README.md` | Replace web hosting, `.htaccess` and `teamsaitama.com`. Add how to look after the server, and how to undo a release |

The Caddy rules do what `.htaccess` did:

- Unknown addresses show `404.html` with status 404.
- Files in `_next/static` are cached for a year. Everything else is always checked for a newer version.
- `http` and `www` go to `https://teamsaitama.tech` in one step.
- The preview tells search engines not to list it.
- Only the built files are unpacked, so there is no `.git` folder to protect.

## The server

`deploy/setup.sh` does this, after a snapshot:

1. Creates an administrator, `neeraj`, who logs in with the existing key. After that login is proven to work, turns off password login and `root` login.
2. Allows only SSH, http and https through the firewall.
3. Turns on automatic security updates, for Caddy too, with a restart at night when one is needed.
4. Installs Caddy from its official package source, and the fetch script with its timers.

If the login ever breaks, the way back is hPanel's browser terminal or the snapshot. Whether that terminal works without `root` over SSH is not known yet, so it is checked before `root` is turned off.

**Looking after it.** Unlike web hosting, this is ours to run. Once a month, someone checks that updates are running and the disk isn't full. The server holds nothing that can't be rebuilt from the repository, so the site needs no backup. A phase 2 database will.

## Settings outside the repository

| Where     | Setting                                                                                                    | Who                          |
| --------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------- |
| GitHub    | Variables `SITE_URL` = `https://teamsaitama.tech`, `PREVIEW_SITE_URL` = `https://preview.teamsaitama.tech` | Neeraj                       |
| Hostinger | Snapshot, then the server setup                                                                            | Agent, after Neeraj says yes |
| Hostinger | DNS for `preview`: A and AAAA records to the VPS                                                           | Agent, after Neeraj says yes |
| Hostinger | DNS for `@`: replace the parking address with the VPS, and add AAAA. `www` already follows                 | Agent, after Neeraj says yes |

## Releasing

GitHub only offers "Run workflow" once `publish.yml` is on `main`, so this ticket's pull request is merged before the first preview. That merge only creates the branch `hosting-live`. The site isn't public until step 4.

1. **Server.** Add the DNS records for `preview`, then set the server up. Only the preview is switched on.
2. **Preview.** Publish to `preview.teamsaitama.tech`. Run the tests below, the device checklist from 011 and Lighthouse.
3. **Go or no-go.** The open questions are answered, every member has approved their text, and Neeraj says yes.
4. **Production.** Point `@` at the VPS, wait until that is visible everywhere, then switch on production in Caddy. This order avoids failed certificate requests, which are limited. From then on, every merge to `main` is a release.
5. **Tell people** only after the link preview looks right on LinkedIn and WhatsApp. Both keep old previews for a while.

## Undoing a release

Every release is one commit on `hosting-live`.

- **Fast:** revert the last commit on `hosting-live` and push. The VPS follows within a minute.
- **Then:** revert the change on `main`, or the next release brings the problem back.

Practise this once on the preview before launch.

## Tests

On the preview, and again on the domain:

- The page, `robots.txt`, `sitemap.xml`, the icons and the preview image load, and contain the right address
- An unknown address returns 404 with the styled page
- `http` and `www` arrive at the one HTTPS address in a single hop, over IPv4 and IPv6
- The preview is marked as not for search engines, and production is not
- Caching headers are as planned
- A new push appears within two minutes without any manual step
- With GitHub out of reach, the site keeps serving the last release

On the server:

- Password and `root` logins are refused, and only ports 22, 80 and 443 answer
- After a restart, the site comes back by itself
- `setup.sh` run a second time changes nothing

## Phase 2

Not part of this ticket. A backend can run on the same VPS behind Caddy, at `api.teamsaitama.tech`, in any language, including Docker and WebSockets. It needs its own spec, with backups if it stores data. One CPU and 4 GB is a modest server; it can be upgraded in Hostinger.

## Risks

- **One server.** If it is down, so is the site. Accepted for a team page.
- **Locking ourselves out.** The new login is tested before the old one is closed, and there is a snapshot.
- **A failed fetch goes unnoticed.** The old version stays up. The monthly check looks at the timers.
- **Real phones are still untested.** Nobody has opened the finished site on one, and Lighthouse has not run with a real GPU.

## Decisions for Neeraj

1. This plan, including that the agent sets up the server over SSH with the key on this computer?
2. Yearly billing for the VPS? It saves about ₹11,400 a year, but commits for a year.
3. The open questions in `docs/product.md`: demo and code links, each member's approval, and whether LinkedIn is the only contact.
