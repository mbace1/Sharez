# Time Machine Club / Aikakoneklubi: studio (draft)

Code-driven pipeline for the kids' history channel (ages 8-12): 9:16, 60 fps, English channel **Time Machine Club** and Finnish channel **Aikakoneklubi**, built from the same art, 3D and animation with separate voice and captions.
The host, **kid Toko** (a time-travelling boy, he), appears only in short beats; the story is carried by real places, museum objects and paintings.

```
scenes/*.json     one file per episode and language: script sentences, shot list, host beats, end card
pipeline/prep.py  voice (TTS or the narrator's WAV) -> word timings (faster-whisper) -> real music + recorded SFX mix (sidechain duck, EQ, scene reverb) at -14 LUFS, true peak <= -1 dBTP -> studio/public/<lang>/data.json
studio/           Remotion project (React): Toko rig, shots, captions, transitions, Three.js temple stage
props/            Sculta (npx sculta-3d) sources for props
tools/            fetch_assets.sh (CC0 / free media), fetch_audio.sh (music + CC0 SFX), cutout.py (rembg isnet); nothing downloaded is committed
render.sh         renders both languages and normalises loudness; prints per-step timings
CREDITS.md        every asset, URL and licence
```

## Run

```sh
cd studio && npm ci && cd ..
bash tools/fetch_assets.sh                      # Met, Cleveland, Poly Haven, Pexels (downloads only)
bash tools/fetch_audio.sh                       # Kevin MacLeod (CC BY 4.0) + Freesound CC0 SFX into audio_src/
python tools/cutout.py studio/public/art/544326.jpg studio/public/layers/coffin_cut.png
pip install faster-whisper numpy edge-tts rembg[cpu]
for l in en fi; do python pipeline/prep.py scenes/timemachine_$l.json; done
bash render.sh                                  # renders/tmc_proof_en.mp4, tmc_proof_fi.mp4
```

Software WebGL (`--gl=swangle`) renders about 6 frames a second on 8 CPU cores.

## Voice

The proof uses a placeholder TTS voice, **internal only, not licensed for publishing**. The final narration is Toko's own recording: set `"voice": {"mode": "recording", "recording": "path/to/narration.wav", ...}` in the scene file; `prep.py` finds the words with Whisper and cuts the sentences. The host does not lip-sync.

## Host rig and brand rules

`studio/src/Toko.tsx` is a cut-out SVG rig: a **perfectly circular head** (the badge carrier, the face on a disc; owner, 2026-10-14: "the circle fits as well"), the white face from the owner's master artwork (`tokoFace.ts`), black hoodie, yellow vest (#FFCC00), Club Watch. The head is **one flat carrier colour** taken from the Toko guide (toko/master/README.md measured references, toko/js/palette.js): Sky #33B2D2 (default), Blue #1149A6, Purple #7C1D96, Green #12783A, or Magenta #F0027F (the original). Set `host_carrier` in the scene file.
The master face has no pupils, so it acts only by lifting, squashing and tilting the arches and breathing the smile. Blinks follow the canon tempo (close 0.17 s, dwell 0.12 s, open 0.36 s). Expressions: happy, curious, surprised, laughing, thinking (a curious, puzzled smile), proud (a confident big smile). Poses: idle, wave, point, curious, hips. `ModelSheet.tsx` renders the model sheet from the rig itself (`kid-sheet` still).

## Audio

`pipeline/prep.py` builds the mix from real files in `audio_src/` (see `tools/fetch_audio.sh` and CREDITS.md): Kevin MacLeod's "Desert City" (CC BY 4.0, credit on the end card) as the bed, and Freesound CC0 recordings for whooshes, paper tear, curtain, stone, jar, sand and pops. The music is EQ'd to leave room for the voice and sidechain-ducked by the narration; SFX and voice get a small-room or stone-chamber reverb that follows the shot; the master is limited and loudness-normalised in two passes to -14 LUFS with true peak at or below -1 dBTP. No audio files are committed.

## Not committed

Renders, TTS audio, downloaded media (see `.gitignore`). Remotion needs a company licence if the team grows beyond 3 people.
