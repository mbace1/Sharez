# CREDITS: Time Machine Club / Aikakoneklubi proof clips (built 11 Dec 2026)

Every asset, its source URL and licence. No NC or editorial-only items are used.

| Asset | Source URL | Licence | Used as |
|---|---|---|---|
| Aerial drone footage of a pyramid (Giza), Pexels video 8134952, by Blanka OG (4K, cropped to 9:16, 8.5 s from 4 s) | https://www.pexels.com/video/drone-footage-of-a-pyramid-8134952/ (file https://videos.pexels.com/video-files/8134952/8134952-uhd_2560_1440_24fps.mp4) | Pexels Licence: free for commercial use, no attribution required (https://www.pexels.com/license/). Page lists "License: Free". Shows a real place; no identifiable people | Establishing shot of place |
| Canopic Jar with Falcon's Head, 1921.1018, 664-525 BCE, Cleveland Museum of Art: real 3D scan (Draco GLB, 90k triangles) | https://clevelandart.org/art/1921.1018 ; GLB https://3d.clevelandart.org/1921.1018/mobile/1921.1018.glb ; Sketchfab https://sketchfab.com/3d-models/19211018-canopic-jar-with-falcons-head-e1e86d7848ce42089343b700c3b9c5ae | CC0 (CMA Open Access; API field share_license_status = CC0, checked 11 Dec 2026) | "The real object" 3D reveal |
| Large Sandstone Blocks 01 (PBR diffuse, normal, roughness, 1k) | https://polyhaven.com/a/large_sandstone_blocks_01 | CC0 (Poly Haven) | Temple stage walls, floor, columns, plinth (our own box/cylinder geometry) |
| HDRI studio_small_09 (2k) | https://polyhaven.com/a/studio_small_09 | CC0 (Poly Haven) | Image-based lighting |
| Fishing and Fowling, Tomb of Ipuy, The Met 30.4.119 (object 547713) | https://www.metmuseum.org/art/collection/search/547713 | CC0 (Met Open Access, isPublicDomain true) | Story painting backdrop |
| Coffin of Khnumnakht, The Met 15.2.2a,b (object 544326) | https://www.metmuseum.org/art/collection/search/544326 | CC0 (Met Open Access) | Cut-out layer (rembg isnet-general-use) |
| Detail of a Wild Feline, Tomb of Khnumhotep, The Met (object 544547) | https://www.metmuseum.org/art/collection/search/544547 | CC0 (Met Open Access) | Blurred backdrop |
| Kid Toko: face outlines traced from the owner's master artwork | mbace1/Suds-Jack toko/master/ and toko/js/master.js (owner's brand canon, read only) | Owner's own artwork (Toko Midori) | The face on the host's mask |
| Kid Toko body, rig, Club Watch, reeds, curtain, torn-paper wipe, dust, paper texture, grain | Code-generated (`studio/src/*.tsx`, SVG) | Our own | Host and effects |
| Kid Toko model sheet and rig sheet | Rendered by code from the rig (`studio/src/ModelSheet.tsx`); the earlier GenerateImage sheet is retired because the guide forbids a generated face | Our own | Design reference |
| Music: "Desert City" by Kevin MacLeod | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Desert%20City.mp3 (https://incompetech.com) | **CC BY 4.0** https://creativecommons.org/licenses/by/4.0/ : commercial use allowed, credit required ("Music: Desert City by Kevin MacLeod (incompetech.com), CC BY 4.0", shown on the end card; repeat it in the video description) | Music bed, EQ'd and sidechain-ducked under the narration |
| SFX "Distorted Whoosh" by doudar41 | https://freesound.org/people/doudar41/sounds/728525/ | CC0 1.0 | Opening whoosh |
| SFX "Whoosh #1" by Kinoton | https://freesound.org/people/Kinoton/sounds/427823/ | CC0 1.0 | Wipe and parallax whoosh |
| SFX "Paper Ripping" by piedoom | https://freesound.org/people/piedoom/sounds/234221/ | CC0 1.0 | Torn-paper wipe |
| SFX "opening curtain .wav" by jeneveev | https://freesound.org/people/jeneveev/sounds/544639/ | CC0 1.0 | Curtain transition |
| SFX "Cartoon Pop (Clean)" by unfa | https://freesound.org/people/unfa/sounds/245645/ | CC0 1.0 | Kid Toko appears |
| SFX "bubble pop 2" by nomentero | https://freesound.org/people/nomentero/sounds/744140/ | CC0 1.0 | End-card pop |
| SFX "Opening the sarcophagus" by Breviceps | https://freesound.org/people/Breviceps/sounds/457529/ | CC0 1.0 | Stone slab under the 3D reveal |
| SFX "jar_and_ceramic_set_down.wav" by moxobna | https://freesound.org/people/moxobna/sounds/133893/ | CC0 1.0 | Jar set down on the plinth |
| SFX "Magic Portal Open" by Qvantor | https://freesound.org/people/Qvantor/sounds/880774/ | CC0 1.0 (synthesised in Chisper, not a field recording) | Time-machine portal swell |
| SFX "Whoosh Magic Sparkle" by Qvantor | https://freesound.org/people/Qvantor/sounds/877981/ | CC0 1.0 (synthesised in Chisper) | Sparkle on the reveal and end card |
| SFX "sand pour on sand FF662.aif" by martinimeniscus | https://freesound.org/people/martinimeniscus/sounds/199332/ | CC0 1.0 | Desert air under the establishing shot |
| Audio processing | ffmpeg filters (EQ, compressor, limiter, loudnorm), numpy (sidechain envelope, algorithmic stone-room reverb) in `pipeline/prep.py` | LGPL/GPL tools, BSD (numpy); our own code | Mix |
| Narration (PLACEHOLDER, internal-only) | edge-tts (https://github.com/rany2/edge-tts, GPL-3.0 tool) with en-US-AriaNeural and fi-FI-NooraNeural | Not licensed for publishing. The final narration is Toko's own recording: `voice.mode = "recording"` | Placeholder voice |
| Word timing | faster-whisper (MIT), Whisper small (MIT) | MIT | Captions |
| Background removal | rembg (MIT) with isnet-general-use (Apache-2.0). Not RMBG-2.0 (CC BY-NC) | MIT / Apache-2.0 | Layer cut-outs |
| Fonts | Lilita One, Atkinson Hyperlegible (via @remotion/google-fonts) | SIL OFL 1.1 | Display, captions |
| Remotion 4.0.549 (+ @remotion/three, media, transitions, google-fonts) | https://www.remotion.dev | Free for individuals and companies of up to 3 people; paid company licence above that | Animation engine |
| three.js, @react-three/fiber | https://github.com/mrdoob/three.js ; https://github.com/pmndrs/react-three-fiber | MIT | 3D rendering |
| Sculta 0.4.6 (npx sculta-3d) | https://github.com/wrong-nebula/sculta | see repo | Modelling props (`props/*.sculta`); not rendered in this proof, the real scan replaces the Sculta jar |
| Motion patterns (easing, closed-form spring, timing rules) | https://github.com/kiselas/every-frame-is-code | MIT | Reference, adapted in `src/lib.ts` |
| Read for pacing and QA ideas only (no code copied) | https://github.com/mylxsw/cinematic-video-skill (MIT); https://github.com/Vincentwei1021/video-shotcraft (Apache-2.0) | MIT / Apache-2.0 | Reference |

Not used, with reason: Smithsonian Open Access 3D (CC0) was searched for an Egyptian object; its CC0 3D set has Egyptian shells and corals but no Egyptian artefact scans (the Egyptian shabti and coffin records have no 3D package), so the Cleveland Museum of Art scan is used instead. Sketchfab downloads need a login and the Artheon listing was used only to find candidates. Pixabay returned a bot check (403) to the box, so Pexels is the only stock-video source tested.

Facts used in the script (verified): natron drying about 40 days; organs in canopic jars; belief the body was needed in the afterlife: Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies. Post captions carry the source link.

Audio notes: SFX are the Freesound HQ preview files (128 kbps mp3), which carry the same licence as the originals; swap in the full WAVs before publishing. Freesound pages were opened and their licence text read on 11 Dec 2026 (CC0 / zero 1.0). Not used: "Fabric Swish" by harrietniamh (CC BY), Kenney audio (kenney.nl returned 403 to the box), Pixabay sounds (403), Sonniss bundles (large manual downloads), Free Music Archive (no track picked). Narration remains the internal-only placeholder TTS (edge-tts, en-US-AriaNeural and fi-FI-NooraNeural, unchanged).
