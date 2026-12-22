# dead.py - bones only, first look
from kit import *
import bones, solve
from solve import use
GUARD = dict(pel=(0, 0, .95), hip=(0, 0, 0), tr=(0, 0, 0), hd=(0, 0), fR=(.13, .02, 0, 0, 0), fL=(-.13, 0, 0, 0, 0), g=(.40, .16, .80), b=(.2, .6, -.6), e=(0, -.6, -.6), root=(0,), lh=(-.42, .1, .75), ld=(-.2, .2, -.9))
use(GUARD)
def own_textures(T): bones.textures(T)
def idle(t): return solve.sample([(0, {**solve.G0}), (1, {**solve.G0})], 0)
idle.T = .1; CLIPS = dict(Guard=idle); DOUBLE = ('sinew',)
def build():
    PARTS.clear(); bones.skull(); bones.ribs(); bones.sternum(); bones.spine(); bones.pelvis()
    for s in 'LR': bones.shoulder(s); bones.upper_arm(s); bones.fore_arm(s); bones.hand(s, 1. if s == 'R' else 0.); bones.thigh(s); bones.shin(s); bones.foot(s)
    for p in PARTS: pass
    import collections; c = collections.Counter()
    for p in PARTS: c[p['mat']] += sum(len(f) - 2 for f in p['F'])
    print(dict(c), sum(c.values()))
