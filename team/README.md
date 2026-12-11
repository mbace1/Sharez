# Toko Team hub (`team/`)

Live at `https://mbace1.github.io/Sharez/team/`. One page for the team and the
clients it works for: goals, tasks, AriTunes (the primary client), games, bots,
socials, and the team chat. It replaces the AriTunes sales hub at
`aritunes/client/`, which stays up until Toko says to remove it.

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
