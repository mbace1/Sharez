#!/bin/bash
# Downloads the royalty-free music and CC0 SFX used by the proof into audio_src/ (nothing here is committed; see CREDITS.md for licences).
# Run from the folder that holds pipeline/:  bash tools/fetch_audio.sh
set -e
D="$(cd "$(dirname "$0")/.." && pwd)/audio_src"; mkdir -p "$D"; cd "$D"
# Music: Kevin MacLeod, "Desert City", CC BY 4.0 (credit required: see CREDITS.md and the end card)
curl -sL -m 120 -o Desert_City.mp3 "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Desert%20City.mp3"
# SFX: Freesound, all CC0 1.0 (the page is checked for the CC0 licence text; the site's HQ preview mp3 is used)
fs() { # <page url> <name>
  curl -sL -m 30 -A 'Mozilla/5.0' "$1" -o page_$2.html
  grep -q 'publicdomain/zero/1.0' page_$2.html || { echo "NOT CC0: $1"; exit 1; }
  curl -sL -m 60 -o $2.mp3 "$(grep -o 'https://cdn.freesound.org/previews/[^"]*-hq.mp3' page_$2.html | head -1)"
}
fs https://freesound.org/people/doudar41/sounds/728525/ whoosh1
fs https://freesound.org/people/Kinoton/sounds/427823/ whoosh3
fs https://freesound.org/people/piedoom/sounds/234221/ paper_rip
fs https://freesound.org/people/jeneveev/sounds/544639/ curtain
fs https://freesound.org/people/unfa/sounds/245645/ pop
fs https://freesound.org/people/nomentero/sounds/744140/ pop2
fs https://freesound.org/people/Breviceps/sounds/457529/ stone_sarc
fs https://freesound.org/people/moxobna/sounds/133893/ jar_set
fs https://freesound.org/people/Qvantor/sounds/880774/ portal_open
fs https://freesound.org/people/Qvantor/sounds/877981/ magic_sparkle
fs https://freesound.org/people/martinimeniscus/sounds/199332/ sand_pour
rm -f page_*.html; ls -la
