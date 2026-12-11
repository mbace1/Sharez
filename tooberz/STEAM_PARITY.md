# TOOBERZ — the road to Steam parity

Owner, 2026-12-11: *"plan and execute this to be on visual and playability
parity with Steam games."*

"Steam parity" means the bar a paid couch party game on Steam meets: Fall Guys,
Gang Beasts, Ultimate Chicken Horse, Overcooked, Pico Park. The list below is
the distance from Tooberz to that bar, in the order it will be worked.
Each pass is one version, ends in screenshots (a gate certifies *works*, never
*looks*), and is struck off here when it ships.

## What a Steam party game has that Tooberz did not (2026-12-11)

| | Steam bar | Tooberz v6 |
|---|---|---|
| Frame | anti-aliased, bloom, colour grade, soft shadows | MSAA only, no post, hard shadows |
| Music | a score that follows the game | none, sound effects only |
| Settings | volume per bus, graphics, accessibility, remembered | one mute key |
| Menus | walked with a pad, highlighted, consistent | tap lines and hotkeys |
| Content | several tracks, a cup or season, reasons to replay | one river |
| Ending | podium, points, rematch / next race | a table, then the lobby |
| Characters | expressive faces, ragdoll comedy, cosmetics | static beans, no unlocks |
| Water | depth colour, refraction, caustics, shore foam | colour by depth, flow foam |
| Onboarding | a first-run walkthrough, control hints in context | a line of text in the lobby |
| Meta | achievements, stats, unlocks | a best time |
| Controls | rebinding, pad hot-plug, glyphs that match the pad | fixed bindings, Xbox words |

## Passes

### v7 — the finished frame, music, options ✅
- Post: multisampled HDR target → bloom (only what is brighter than sunlight)
  → tone map → grade (saturation, split tone, vignette, grain). Soft 2048 shadows.
- GRAPHICS HIGH / LOW, remembered; phones start LOW.
- Adaptive steel-pan score; music and SFX buses with their own volumes.
- Options panel; every menu walked with ↑ ↓ / d-pad / stick, ENTER / A, ESC / B.

### v8 — a cup, not a race
- **Three rivers** with their own character, not reseeds of one: the current
  river; a gorge (narrow, steep, ledges and falls); a lazy delta (wide, slow,
  braided channels, whirlpools, ducks). `river.js` takes a course table.
- **The cup**: three races, points 10/7/5/3/2/1, standings between races,
  a tie broken by the last race.
- **Podium**: the top three on a podium in 3D with their tubes, confetti, the
  winner's emote; then NEXT RACE / REMATCH / LOBBY.
- Lobby picks SINGLE RACE or CUP, and which river.

### v9 — characters you care about
- Faces that react: eyes and mouth swap on bump, dunk, pickup, overtake, win.
- Ragdoll comedy: a dunked bean flails, arms windmill on a drop.
- **Cosmetics**: hats and tube patterns, unlocked by playing (cups won, first
  dunk with every weapon, …), chosen in the lobby per seat, remembered.

### v10 — water you want to look at
- Depth: the bed shows through shallow water and darkens with depth (a real
  absorption term, not a vertex lerp); caustics on the riverbed.
- Shore foam where water meets bank; mist at the base of every drop.
- **Time of day per river**: morning, golden hour, dusk with lanterns.
- Splash particles as soft sprites instead of spheres.

### v11 — first run and the long tail
- First-run walkthrough on the lobby river: paddle, hop, crate, fire — each
  prompt in the glyphs of the device that is playing.
- Achievements and a stats page (local only: nothing leaves the browser).
- Controller rebinding; PlayStation / Xbox / Switch glyphs by pad id.
- Accessibility: colour-blind safe player colours, reduce flashing, hold-to-fire.

## Out of scope, on purpose
- **Online play.** The disk serves static files; there is no server to match
  players or relay a physics sim. Couch first is the brief.
- **A Steam build.** Parity is the bar, not the store; a desktop wrapper
  (Electron / Tauri) is a later, separate decision.
