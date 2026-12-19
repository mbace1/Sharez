#!/bin/sh
# Rebuilds every model here from its Sculta-Pipe source in src/. Needs Node only:
#   sh models/build.sh
# Sculta (sculta-3d on npm, GPL-3.0-or-later) is the modelling tool; it is not
# part of what ships. The .glb files it writes are committed, so the disk needs
# no build step.
cd "$(dirname "$0")" || exit 1
for f in src/*.sculta; do
  n=$(basename "$f" .sculta)
  npx -y sculta-3d eval --strict --scene --out "$n.glb" "$f" > /dev/null || { echo "FAILED: $f"; exit 1; }
  echo "built $n.glb"
done
