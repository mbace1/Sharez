#!/bin/sh
# Fetches only the captures we use into ./cmu (about 60 MB, not committed).
set -e; cd "$(dirname "$0")"
[ -d cmu ] || git clone -q --depth 1 --filter=blob:none --sparse https://github.com/una-dinosauria/cmu-mocap cmu
cd cmu && git sparse-checkout set --no-cone $(for f in 002/02_05 002/02_07 002/02_08 002/02_09 017/17_03 077/77_14 091/91_05 091/91_25 111/111_02 113/113_02 090/90_16 090/90_18 120/120_22 136/136_09 137/137_33 139/139_16 139/139_18 139/139_19 140/140_01 009/09_06 140/140_08 016/16_35 020/20_08; do echo "/data/$f.bvh"; done)
