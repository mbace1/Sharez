# The ronin

A candidate replacement for Sange's code-drawn fighter: one skinned mesh on 57
bones, with a guard and three sword moves. **Not in the game yet.**

Built by script in Blender, which installs as a Python package:

```
python3 -m venv v && v/bin/pip install bpy          # Python 3.13, about 430 MB
v/bin/python build.py --out ronin.glb               # about 30 s; add --blend for a .blend
```

- `geo.py`   every shape, its bone weights, and the painted textures
- `anim.py`  the moves, written as key poses in his own frame, and the solver:
  the hips lead, the trunk follows, the blade comes last; both hands are solved
  to the hilt and both feet to the ground. Coat, scarf, hair and sleeves are
  simulated and baked into bones, so the game plays them back for nothing.
- `build.py` puts them together, bakes contact shadow into vertex colour, exports

| clip | seconds | blade lands | ground covered |
|---|---|---|---|
| Guard | 4.00, loops | | |
| Cut | 3.70 | 1.54 | 0.46 m |
| Sweep | 3.85 | 1.66 | 0.43 m |
| Thrust | 3.60 | 1.55 | 0.57 m |

Every move starts and ends in the guard. The step forward is on the `root` bone.
The keys were posed by hand; there is no motion capture in it.
