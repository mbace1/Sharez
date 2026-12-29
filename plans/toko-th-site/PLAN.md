# Toko Midori · Tomorrow House Oy — site plan

> **Status:** plan only, 2026-12-09 (Europe/Helsinki). Nothing here is built yet.
> **Owner and sign-off:** Toko alone signs off. When Toko gives permission, Grok Bot merges.
> **Users:** Toko and Markus (team admin, direct sales).
> **Repo rules:** all work goes in `mbace1/Sharez`. `mbace1/Suds-Jack` is read-only brand reference. The hub stays as it is.

---

## 1. Purpose and audiences

There is one site, and it has two jobs.

1. **A public front door for the consulting and sales side.** It tells a prospect or partner who Toko is, what Tomorrow House Oy does for studios (sales representation, consulting, and production or publishing help), shows proof (AriTunes, published games), and gives one clear way to get in touch.
2. **A private working area for Toko and Markus.** It's one place to start the day: current priorities, the pipeline, the calendar, brand assets, templates and notes, so neither of you has to dig through chats.

| Audience | What they need | Where they get it |
|---|---|---|
| Prospects (studios, publishers, brands) | Who Toko is, what she sells, proof, contact | Public pages |
| Partners (AriTunes, collaborators, press) | How working together goes, a media kit, links to partner sites | Public pages: Partners and Work |
| Toko and Markus | Priorities, pipeline, calendar, assets, templates | Private team room (§6), never in the public repo |

**What the site is not:** a shop (the shop stays on tokomidori.com), or a game arcade (that's the Sharez hub). It also never holds commercial terms, prices or rates.

---

## 2. What exists today

- **tokomidori.com** is a **Shopify** store (theme in Inter) operated by Tomorrow House Oy:
  - `/pages/toko`: the masked creator ("Remember this face")
  - `/pages/games`: Bone Dust and Die by the Blade credits
  - `/pages/publishing`: Create, Launch, Grow
  - `/pages/tomorrow-house-oy`: "Since 2008, Yesterday's values. For new generations." (apparel, first release in preparation)
  - `/pages/contact`: toko@tokomidori.com
  - Collections and products
- **DNS:**
  - Nameservers are Google Cloud DNS (`ns-cloud-b*.googledomains.com`).
  - The apex `A` record points to Shopify (23.227.38.65), and `www` is a CNAME to `shops.myshopify.com`.
  - Mail goes through Google (`smtp.google.com`).
- **Sharez** (`mbace1.github.io/Sharez/`):
  - The demo-scene hub, plus the AriTunes public site at `/aritunes/` and the client showcase at `/aritunes/client/`.
  - The repo is **public**.
  - Every push to `main` deploys via `pages.yml` to `gh-pages`.
- **Already shared between Toko and Markus:** Google Calendar invites, the Team Plan sheet, and `TEAM_INFO.md` (public-safe board) in Sharez.

What's missing is the business story. tokomidori.com speaks to shoppers and players, not to a studio deciding whether to hire a sales rep.

---

## 3. Proposed sitemap and page outlines

The public site sits under one folder (see §4 for where it lives). It uses English first, with no forms, no cookies and no analytics.

```
toko/                       Home
toko/services/              What Tomorrow House does
toko/work/                  Clients, partners, credits
toko/partners/              Working together + media kit
toko/company/               Tomorrow House Oy, the team, legal
toko/contact/               Email links only
(toko/team/ is NOT a page, see §6)
```

**Home**
- Hero: the master face (white on magenta), the lockup, and one line on what Toko does for studios.
- Three service tiles that link to Services.
- A proof strip with AriTunes and the published games, linking to Work.
- One call to action: "Email Toko" (mailto).
- A footer with Tomorrow House Oy, a Shop link (tokomidori.com), the Sharez hub, and a quiet "Team" link (§6).

**Services**
- **Sales representation:** taking a studio's services to buyers, finding and opening the right doors, and following up.
- **Consulting:** go-to-market, positioning, partnerships, and pitch materials.
- **Production and publishing help:** kept in step with the existing `/pages/publishing` copy (Create, Launch, Grow), so the two never contradict each other.
- Each service gets: who it's for, what you get, how it starts ("Every collaboration starts with a conversation").
- There are no prices on the page.

**Work**
- **AriTunes** (game audio): a short card that links to `/Sharez/aritunes/`. Client claims stay the ones Toko approved for the AriTunes pages, and nothing new is added here.
- **Published and co-created games:** Bone Dust and Die by the Blade, credited exactly as on tokomidori.com/pages/games.
- **Demos:** the Sharez hub, labelled as demos.
- Any further names appear only once Toko clears them (§9).

**Partners**
- How it works: first conversation, scope, kickoff, regular check-ins.
- What a partner gets from Toko and Markus: who to contact, response times, the reporting rhythm.
- **Media kit:** the face badge (SVG/PNG), the lockup, a short bio of the masked persona, and the usage do's and don'ts from the canon. All of it is generated from the canon files and doesn't need to be redrawn.

**Company**
- Tomorrow House Oy, Finland, since 2008. "Toko Midori is a trade name of Tomorrow House Oy."
- Public trade-register facts only: business ID and city.
- The team: Toko (the mask, no photo) and Markus (name and title only if Toko chooses, §9).
- Privacy note: no cookies, no tracking, and email is the only data path.

**Contact**
- `toko@tokomidori.com`, plus Markus's address if he is listed.
- No form, so a static site has nothing to store or leak.

---

## 4. Where it lives, and how the domain points at it

| Option | How | Pros | Cons |
|---|---|---|---|
| **A. `/Sharez/toko/`** (recommended for now) | A new top-level `toko/` folder in Sharez with no `sharez.json`, so it never appears in the launcher | Nothing to set up. Deploys with the existing `pages.yml` on merge. Same conventions and tests as `aritunes/`. Free | The URL is `mbace1.github.io/Sharez/toko/`, not Toko's own domain. It sits beside a demo-scene disk. The repo is public |
| **B. Custom domain on Sharez** | A `CNAME` file in Sharez | — | GitHub Pages allows **one domain per repo**, so the hub, the games and AriTunes would all move to that domain. **Not recommended** |
| **C. Subdomain such as `work.tokomidori.com`** | A small separate repo (an exception to "all work in Sharez", so Toko decides) served by Pages "Deploy from a branch" (`main`, root). It needs **no workflow file**, which suits the token. DNS: add `CNAME work → mbace1.github.io` in Google Cloud DNS, set the custom domain in that repo's Pages settings, tick Enforce HTTPS, and verify `tokomidori.com` in the GitHub account's Pages settings to prevent takeover | Toko's own domain, a clean URL for prospects, and the shop is untouched | One more repo to keep, and one DNS record that Toko (or whoever holds the DNS login) adds |
| **D. Apex `tokomidori.com`** | Re-point the apex `A` and `www` records | — | **Breaks the Shopify shop.** Not an option while the shop is there |
| **E. Pages inside Shopify** | Toko edits them in the Shopify admin | It's the real domain already | Outside the repo: no PRs, no review, no shared brand code. The bots can't build it without Shopify access |

**Recommendation:**
- Build at **A** now, with relative paths and all copy in one `toko/content.json`.
- Moving to **C** later is then a copy of one folder plus one DNS record.
- Until then, Toko adds a "Work with Toko" link to the Shopify menu that points at the A URL.
- The `www` and apex records are never touched.

---

## 5. Brand application (from the Suds-Jack canon, read-only)

The source is `Suds-Jack/toko/BRAND.md` and `toko/master/`. Pieces are copied into Sharez as a **snapshot** and are never edited in Suds-Jack. Following the Sharez rule for copied work, the source commit is recorded next to the copy.

- **The face comes from the trace only.** It uses the traced master outlines (`master.js`), never `GEO`, never a redraw by eye, never a generated face, and never pupils. Toko is masked, so there are **no photos**.
- **Colour:**
  - The default is magenta `#F0027F` with black `#000000`, and white is the paper.
  - The hero is white on magenta, the canon's "when there is no reason to choose".
  - There are no tints, gradients or drop shadows.
  - The mark uses one face on one ground, never two colours inside it.
- **Magenta is never body copy.**
  - Body copy is white on black (or `--toko-smoke` for secondary text), or black on white.
  - Magenta is for the mark and large display only.
- **Carriers:** one flat colour per surface at most, for example a single carrier tile on the Partners page. The nine-colour sheet is never used as a page palette.
- **The lockup** is the owner's traced logotype (`master/logo-original.png`, `wordmark.js` LOGO), standing at the face's height and never stretched. The logotype font itself is never shipped.
- **Badge and favicon:** the face on a disc. The mark is never smaller than 44px, and over busy backgrounds it sits on its own badge.
- **Motion:** the blink is the only animation, and it is off under `prefers-reduced-motion`. There's no glitch or sting on business pages, though one subtle sting on Home is optional.
- **Type:**
  - Body copy uses the system UI font stack. That keeps zero dependencies, and the site says it is a substitute, as the canon asks.
  - Inter (the Shopify theme) is the alternative if Toko wants the two to match.
- **Voice:** tokomidori.com's register, which is short, deadpan and a little theatrical ("Every collaboration starts with a conversation."). It is first person plural for the company, and Toko speaks as Toko.
- **Tomorrow House:**
  - It appears in the black and white "Since 2008" treatment used on tokomidori.com.
  - The unapproved "Smile Signal" personal or Tomorrow House kit is **not** used.
- **Other brands keep their own identity.**
  - AriTunes keeps AriTunes branding on its own pages.
  - This site shows AriTunes by name and link, and uses its wordmark only if Toko clears it.

---

## 6. The shared and internal parts for Toko and Markus

**The constraint, stated plainly:**
- Sharez is a **public repo**, and GitHub Pages has **no login**. Private Pages needs GitHub Enterprise Cloud.
- Anything committed to Sharez, or served from it, is public. That includes a "hidden" page or a JavaScript password, which only hides things and protects nothing.
- So the private area **cannot** live in Sharez.

**Realistic setup, phase 3 (recommended):**
- **The team room is a private Google Drive folder** owned by Toko and shared with Markus's Google account. Google's sharing is the access control. It holds:
  - a **Start here** Doc with this week's priorities and links
  - the **Team Plan** sheet (pipeline and targets)
  - the shared **calendar**
  - **Assets** (canon exports and the media kit masters)
  - **Templates** (intro email, one-pager, follow-up)
  - **Notes**, one Doc per meeting
- Commercial terms live only there (or in Toko's own files), never on the site.
- The public site's footer **Team** link points at the folder. Anyone not invited just sees Google's "request access" page.
- `TEAM_INFO.md` in Sharez stays the public-safe board, linked from the Start page.

**Later, optional (phase 5): a real private web area.**
- A private repo deployed to **Cloudflare Pages**, protected by **Cloudflare Access**.
  - Its free tier covers small teams. Toko and Markus sign in by email one-time code or Google.
  - Only their two addresses are allowed in.
- It would live at something like `team.tokomidori.com`, via a CNAME to the `*.pages.dev` project in Google Cloud DNS.
- Toko needs her own Cloudflare account for this.
- It's only worth doing if the Drive room stops being enough, for example if you want custom dashboards. It could also be folded into the private hub already planned for the AriTunes team room instead of a second private site.

---

## 7. Tech approach (Sharez conventions)

- The site is a `toko/` top-level folder with **no `sharez.json`**, so the launcher and `hub/` stay untouched, like `aritunes/`.
- Vanilla HTML, plain CSS and ES modules. **No build step, no dependencies, no CDN.**
- **Relative paths only.** The Sharez checker fails root-absolute paths, and relative paths also make a later move to a subdomain a copy.
- All copy and claims live in one **`toko/content.json`**. It includes a `toko_go_ahead: false` flag that shows a DRAFT banner and sets `noindex` until Toko says go. This is the same pattern as the AriTunes pages.
- Brand code is a snapshot copied from Suds-Jack (the trace, the badge, and the lockup), using only what runs, with the source commit recorded. Fixes are made by copying again, never by editing Suds-Jack.
- **Accessibility and phone use:**
  - Targets are 44px minimum, and there is no sideways scroll on a phone.
  - `prefers-reduced-motion` is respected.
  - Contrast meets WCAG AA for all text.
  - Every page has real headings and an alt text on the mark.
- **Tests:** `test/toko.cjs`, alongside `test/aritunes.cjs`, checks that:
  - every page opens
  - there are no root-absolute paths
  - the draft banner matches the flag
  - there are no forbidden words (a denylist covering commercial terms and any client Toko has not cleared)
  - the mark is at least 44px
  - phones have no sideways scroll
- Gates before every push: `node tools/check.mjs` and the smoke tests. CI runs them on the PR.
- **No workflow changes are needed.** `pages.yml` already publishes every folder on merge. The bot token can't write workflow files, and doesn't need to.
- **Secrets:** none in the repo, ever. There are no tracking scripts and no third-party embeds.

---

## 8. Phased build and milestones

| Phase | What | Done when | Gate |
|---|---|---|---|
| **0. Plan** | This document | Toko answers the open decisions (§9) | Toko |
| **1. Skeleton** | `toko/` with Home and Contact, the content file, draft banner, `noindex`, brand snapshot, tests | PR is green, screenshots go to Toko, the page is live at `/Sharez/toko/` as a draft | Toko says merge |
| **2. Public pages** | Services, Work, Partners (with media kit), Company. Copy comes from Toko's material (§10) | Every page is filled with approved copy, no placeholders, and tests pass | Toko signs off the copy, then merge |
| **3. Team room** | Private Drive folder, Start Doc, links to the plan sheet, calendar, assets and templates. Footer Team link | Markus opens it from his own account. The repo contains no private data | Toko approves sharing with Markus |
| **4. Go live** | Flip `toko_go_ahead`, drop `noindex`, add the "Work with Toko" link in the Shopify menu, and send the links to Markus | The live URL shows no banner and the shop links to it | Toko says go |
| **5. Optional** | Move to `work.tokomidori.com` (§4 C) and/or a Cloudflare Access team area (§6) | The custom domain serves over HTTPS, the old URL points to it, and the private area admits only Toko and Markus | Toko decides |

Phases 1 and 3 can run in parallel. Each phase is one PR, and nothing merges without Toko's word.

---

## 9. Open decisions for Toko

1. **Where the site lives:** `/Sharez/toko/` now, moving later (recommended), or `work.tokomidori.com` from day one (one extra repo plus one DNS record)?
2. **Team room:** a private Drive folder (recommended), or straight to a login-protected site?
3. **Markus on the public site:** named with a title, or not shown?
4. **Logo:** the canon "Toko / Midori / Games" lockup, or the face badge with "Toko Midori · Tomorrow House Oy"?
5. **Languages:** English only, or English plus Finnish?
6. **Names on Work:** besides AriTunes and the published games, which clients or partners may be shown?

---

## 10. What Toko needs to supply

- **Positioning:** one or two sentences in Toko's voice on what she does for studios.
- **Services:** the list, with one line each on who it's for and what they get (no prices).
- **Cleared names and claims** for Work, with nothing beyond what's already approved for AriTunes.
- **Company footer facts:** business ID and city, as in the public trade register.
- **Markus:** whether he's shown, his title, his public email, and the Google account for the team room.
- **Short persona bio** for the media kit, or approval of a draft written from the canon.
- **Shopify:** adding the "Work with Toko" menu link at go-live, or telling us who does it.
- **DNS** (only if §4 C is chosen): whoever holds the Google Cloud DNS login adds one CNAME record.
