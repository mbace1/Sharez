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

Live at `https://mbace1.github.io/Sharez/team/widget/`: the hub at a glance, as a
mobile-friendly site on one shareable page (it has a Share button, and a
phone's "Add to Home screen" keeps it as an icon).

- **Top bar**: the live sync status, refresh, sign in, a link to the full hub and Share. On a phone, a jump menu (Tasks, Chat with its unread count, Docs).
- **Pulse strip**: the next checkpoint with its countdown, open tasks, in progress, and goals with their progress bars. On a phone it sits under the top row, so tasks and chat come first.
- **Top left**: top tasks (late first, then in progress), and the next 7 days: due tasks, late tasks and the weekly checkpoints.
- **Top right**: the team chat, newest first. Messages newer than your last visit (on a first visit, from the last 24 hours) are highlighted with a New pill and counted in the header and the jump menu. Mark read, or replying, clears them; what you have seen is kept in `localStorage` (`tokoteam:widget:seen`). Each message shows its age ("12m ago"), and the header says "Updated just now".
- **Bottom**: preview cards for the AriTunes showcase, the pitch deck (HTML and PDF), the sales sheet (HTML and PDF), the Toko Team hub and TEAM_INFO.md, each with a picture and format badges. Then the AriTunes pipeline, the info base and private doc links, and the hub links.

Signed out it only reads. Signed in with a GitHub token (the same sign-in and the
same stored token as the hub), you can reply in the chat and start or finish a
top task. The token is sent to `api.github.com` and nowhere else, and Sign out
removes it. The preview pictures are in `team/widget/previews/`; the sales sheet
PDF picture is cropped above its contact strip. The private docs
are plain links marked Private; they open only for people who already have access.
The tracker is named generically here, with no count or market date, by the same
rule as the rest of the hub.

Gate: `NODE_PATH=$(npm root -g) node test/widget.cjs`.
