# SANGE cast: brief for anyone building a part of it

SANGE is a samurai duel game in the browser (three.js, no build step). Owner's direction, in their words:
"Bigger hat. No need to see face. Assume it's a skeleton samurai face but we don't know. All enemies are undead.
Lots of foggy atmosphere." and "Animations need a huge overhaul, should be central to atmosphere too. Look can come
slightly more from the Bushido Blade and Tenchu inspired."

What that means: feudal night, close fog, silhouettes first, detail second. Sober and quiet, never cartoonish or
gory. Few colours: indigo, bone, rust, straw, one dull red (the hero's scarf and lacing, which stays HIS colour).
Original work only: inspired by the mood of late-90s samurai games, copying no character, crest, level or logo.

## Folder: sange-2/models   (python: any venv with `pip install bpy scipy pillow`)
- kit.py     shared skeleton J (metres, Z up, facing -Y, his LEFT is +X), helpers grid/ell/tube/lerp_path/seg_w/add,
             textures(). READ IT FIRST. Do not edit it: put new textures in your own module's own_textures(T).
- solve.py   pose solver and cloth sim. Being worked on by someone else: do not edit.
- ronin.py   the hero: the best example of how a character module is written (GUARD, CLIPS, build()).
- build.py   `python build.py NAME` -> NAME.glb (imports NAME.py). Do not edit.
- view.html + shot.cjs   look at it:
  NODE_PATH=$(npm root -g) node shot.cjs out.jpg COLS W H plain "Clip,time,deg,dist,camY,targetY,tx,tz,fov" ...
  deg 0 = seen from the front, 90 = from his left. `plain` = neutral light; drop it for dusk. It loads ronin.glb unless
  you put m=NAME.glb first in the argument list. Then open the jpg with the Read tool and judge it honestly.
Grid winding: rings that run up the body with ell() face outward; rings running DOWN need flip=True. Check for parts
that render black: that is an inside-out surface.

## Rules
- 4 cores are shared with two other people. Keep every command under about a minute; never leave a process running.
- No git, no network, no publishing. Touch only the files named in your task.
- Work by looking: render, name what is wrong, fix, render again. At least four rounds. Compare against the hero.
