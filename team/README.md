# Toko Team hub (`team/`)

Live at `https://mbace1.github.io/Sharez/team/`. One page for the team and the
clients it works for: goals, tasks, AriTunes (the primary client), games, bots,
socials, and the team chat. It replaced the AriTunes sales hub: `aritunes/client/`
now only redirects here. The email templates, segments and brand kit moved into the
AriTunes block; the pitch deck and one-pager are still pages under `aritunes/client/`.

## Where the data lives

Nothing day-to-day is typed into the page. It reads GitHub issues in this repo
with the public API, so anyone on the team changes the hub by changing an issue.

| on the hub | on GitHub |
|---|---|
| a goal | an issue labelled `hub` + `hub:goal`. Its task list (`- [ ]` / `- [x]`) is the progress bar. Close it to take it off. |
| a task | an issue labelled `hub` + `hub:task`. Add `doing` for In progress; close it for Done. A `Due: 2026-12-14` line in the body sets the date. |
| who and where | `who:toko`, `who:markus`; `client:aritunes`, `area:games`, `area:socials`, `area:team` |
| AriTunes pipeline numbers | the one issue labelled `hub:pipeline`: lines like `Contacted: 3` |
| the chat | comments on issue #14 |

The AriTunes schedule comes from `aritunes/client/content.json`, the disk from
`hub/disk.json`, and the bots' "last update" time from `TEAM_INFO.md` (the time
only: the board's text is never shown here, because a client may read this page).
People, areas, bots, checkpoints and links are in `team.json`.

## Signing in (writing from the page)

Signed out, the hub only reads. **Sign in** (top bar) takes a GitHub token and
then the page also writes: send a chat message, tick a goal step, start or finish
a task, add a task. The token is kept in `sessionStorage` (this tab only) unless
"Keep me signed in" is ticked, then in `localStorage`; it is sent to
`api.github.com` and nowhere else, and Sign out removes it.

The token needs read and write on Issues for this repo. For the repo owner that is
a fine-grained token limited to `mbace1/Sharez`. Keep it that narrow: every page
on `mbace1.github.io` shares one browser storage, including games other people
push to the disk, so a token kept on the device should be able to do nothing but
edit issues here.

## Rules

- It is **public**. No target names, contact details or commercial terms, in the
  issues or in the chat.
- Toko's look (black, white, magenta) everywhere except the AriTunes block, which
  uses AriTunes blue on paper and the AriTunes logo only. The two never mix.
- GitHub allows about 60 unauthenticated reads an hour per network. The page reads
  the chat every 75 s and the issues every 3 min while it is visible, keeps the
  last good answer in `localStorage`, and says so when it is showing saved data.

Gate: `NODE_PATH=$(npm root -g) node test/team.cjs` (GitHub is stubbed, so it is
deterministic and offline).

## The widget (`team/widget/`)

Live at `https://mbace1.github.io/Sharez/team/widget/`: the hub's working parts as
a short stack of Home-screen tiles, made to be shared as a link (it has a Share
button, and a phone's "Add to Home screen" keeps it as an icon).

| tile | what it is |
|---|---|
| Next checkpoint | one strip with a ticking countdown |
| Team chat | the live thread (issue #14). Signed in: a composer, Enter sends, and it re-reads every 15 s. Signed out: every 90 s, with "Write on GitHub". |
| Tasks | the open tasks, late first. Signed in, the ring on a row starts a task, then finishes it. |
| Goals | each goal with its bar and its steps. Signed in, a step is a tick box. |
| AriTunes | the pipeline numbers, then the real files: deck and sales sheet (PDF and web), wordmarks, icon, share image, each with its kind and its size as served. |
| Docs and places | the info base (with the date of its last entry), the private docs, the hub, the disk. |

Signing in is the hub's: the same token, the same storage key, so signing in on
either page covers both. Signed out it only reads. It reads the same issues under
the same `localStorage` keys as the hub, so the two share one saved answer.

The private docs are plain links marked Private; they open only for people who
already have access. The tracker is named generically here, with no count or
market date, by the same rule as the rest of the hub.

Gate: `NODE_PATH=$(npm root -g) node test/widget.cjs`.
