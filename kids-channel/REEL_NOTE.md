# Kid Toko animation test reel (round 4, 12 Dec 2026)

Toko's feedback: the animations must be much better made, with smoother transitions; maybe 3D; peeks from the side; more emotion tests with approved faces; deliberate interaction with the content.

## What changed
- **New rig (A, `src/reel/Kid2.tsx`).** Arms use two-bone IK toward hand targets, so he can actually reach, point, tap, brush and hold things. Squash and stretch are on the body only, with volume kept. The knees bend for crouches, and a yellow scarf trails his past positions (secondary motion). There is a soft contact shadow on the ground.
- **The face is never rotated or squashed.** The disc and face only ever move (translate). The old rig's whole-head tilt is removed (BRAND.md 7: never rotate the flat mark).
- **Motion (`src/reel/anim.ts`).**
  - Every channel is a closed-form damped spring or an eased curve, so moves overshoot and settle. There are no linear tweens or pops.
  - Hops follow arcs, with anticipation crouches before jumps and squash on landing.
  - Overlapping action: the hands follow the body about 55 ms late.
  - Expressions cross-blend over 0.12 s.
  - Motion blur (Remotion `CameraMotionBlur`, 6 samples) is applied only while he moves fast.
- **Transitions.** He arrives through a torn time-slit on the time-jump sound (from motif A) and leaves with an anticipation hop off frame. Scenes change with a torn-paper wipe, not fades.
- **Peeks.** From the frame edge (lean in, hold, quick duck), then from behind the jar (lean out, startled, duck back, second peek laughing), then he steps out.
- **Interactions, each timed to its narration word.**
  - Reacts to the Day counter and jumps on "forty".
  - Thinks on "Why?", walks over, and points on "afterlife": the painting answers with a gold ring.
  - Brushes sand off a block in three strokes to reveal a carved ankh.
  - Is startled by the coffin rising, cowers, peeks back and laughs it off.
  - Taps the jar on "jars" (it wobbles) and holds up a ruler on "this".
- **A vs B, side by side.** B (`src/reel/Reel3D.tsx`) is a toon-shaded 3D body in the CC0 temple set. Its face is a camera-facing flat billboard: the traced master paths as flat, unlit shapes on a Blue disc, so it is never shaded, rotated or put in perspective. B gets real depth, occlusion behind a column, a contact shadow and parallax from a slow camera move.
- **Emotion tests.** Eight beats of 1.4 s each, one continuous body, one approved face per beat. The emotion is carried by pose, timing and weight, not by new faces.
- **Sound.** The round-3 identity, made by `pipeline/reel_audio.py`: time-jump and motif A, a log-drum "tok" on every peek and landing, claves on the counter, harp notes when the painting lights up, and CC0 foley (parchment, sand steps, sand brush, stone, jar, cloth). The placeholder EN voice is internal only. Mixed to -14 LUFS with true peak at or below -1.5 dBTP.

## Approved faces used (no new faces drawn)
| Beat | Face | Source |
|---|---|---|
| Happy / rest | canon resting face (closed eyes, smile) + canon blink (0.17 / 0.12 / 0.36 s) + breathing smile | toko/master (traced master, tokoFace.ts), BRAND.md 2c, 5 |
| Curious | rig 'Curious' | model sheet kid_toko_model_sheet.jpg (approved) |
| Surprised | rig 'Surprised' | model sheet (approved) |
| Uh-oh / a bit scared | rig 'Surprised' face; cowering body | model sheet (approved) |
| Laughing | rig 'Laughing' | model sheet (approved) |
| Thinking | rig 'Thinking' (puzzled smile) | redesigned 11 Dec (approved) |
| Proud | rig 'Proud' (big grin) | redesigned 11 Dec (approved) |
| Delighted | rig 'Laughing' face; jump | model sheet (approved) |
None reads sad. Thinking and Proud are the positive redesigns.

## Recommendation
**A (the 2D rig) for episodes now. B for 3D reveal shots, held back until the body gets a proper design pass.**
- A matches the flat look of the channel (paper, cut-out paintings, burned-in captions). It renders fast, and it keeps the mark exactly as canon at any frame.
- B proves the billboard face works: the mark stays flat and upright while the body turns in depth. But the primitive body still looks like a placeholder next to the scanned museum objects, and the 3D render costs about three times as much per frame.
- Use B where depth is the point (walking behind a real 3D artefact or a column), once the body has a proper design (Sculta or Blender) and a walk cycle.
