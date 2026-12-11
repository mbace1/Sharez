# Time Machine Club / Aikakoneklubi: studio (draft)

Code-driven pipeline for the kids' history channel (ages 8-12): 9:16, 60 fps, English channel **Time Machine Club** and Finnish channel **Aikakoneklubi**, built from the same art, 3D and animation with separate voice and captions.
The host, **kid Toko** (a time-travelling boy, he), appears only in short beats; the story is carried by real places, museum objects and paintings.

```
scenes/*.json     one file per episode and language: script sentences, shot list, host beats, end card
pipeline/prep.py  voice (TTS or the narrator's WAV) -> word timings (faster-whisper) -> music + SFX mix at -14 LUFS -> studio/public/<lang>/data.json
studio/           Remotion project (React): Toko rig, shots, captions, transitions, Three.js temple stage
props/            Sculta (npx sculta-3d) sources for props
tools/            fetch_assets.sh (CC0 / free media, not committed), cutout.py (rembg isnet)
render.sh         renders both languages and normalises loudness; prints per-step timings
CREDITS.md        every asset, URL and licence
```

## Run

```sh
cd studio && npm ci && cd ..
bash tools/fetch_assets.sh                      # Met, Cleveland, Poly Haven, Pexels (downloads only)
python tools/cutout.py studio/public/art/544326.jpg studio/public/layers/coffin_cut.png
pip install faster-whisper numpy edge-tts rembg[cpu]
for l in en fi; do python pipeline/prep.py scenes/timemachine_$l.json; done
bash render.sh                                  # renders/tmc_proof_en.mp4, tmc_proof_fi.mp4
```

Software WebGL (`--gl=swangle`) renders about 6 frames a second on 8 CPU cores.

## Voice

The proof uses a placeholder TTS voice, **internal only, not licensed for publishing**. The final narration is Toko's own recording: set `"voice": {"mode": "recording", "recording": "path/to/narration.wav", ...}` in the scene file; `prep.py` finds the words with Whisper and cuts the sentences. The host does not lip-sync.

## Host rig

`studio/src/Toko.tsx` is a cut-out SVG rig: magenta egg head, the white face from the owner's master artwork (`tokoFace.ts`), black hoodie, yellow vest, Club Watch. The master face has no pupils, so it acts only by lifting, squashing and tilting the arches and breathing the smile (canon). Expressions: happy, curious, surprised, laughing, thinking, proud. Poses: idle, wave, point, curious.

## Not committed

Renders, TTS audio, downloaded media (see `.gitignore`). Remotion needs a company licence if the team grows beyond 3 people.
