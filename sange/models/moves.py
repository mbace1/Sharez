# moves.py - every move in the game, for every body on our skeleton, in one small file.
#   python moves.py            -> moves.bin
#   python moves.py Cut2 Run   -> only those are worked out again; the rest come from the last run
# Strikes are posed by hand, because a strike is a promise about time. Walking, running, rising and falling
# are captured from people (see fetch_capture.sh and the credit in HANDOFF.md).
# A clip holds each bone's turn from its rest, against its parent, in the body's own frame, so it does not
# care how a model's bones were rolled. No cloth: the game swings that itself.
import sys, os, json, struct, time, numpy as np, subprocess, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
os.environ.setdefault('CMU', HERE + '/cmu/data')
import solve, ronin
from kit import *
from solve import P, use, sample, KEYS, DEF
from motion import *
BONES = [b for b in BODY if b != 'root']
WORK = os.environ.get('WORK', HERE + '/work')

# ── posing by hand. x his right, y forward, z up; see solve.py ──
use(ronin.GUARD); GUARD = dict(solve.G0)
def on(base, t, **k): return t, {**base, **k}
def play(keys, T=None):
    T = keys[-1][0]; n = int(round(T * FPS)) + 1; return [solve.solve(sample(keys, i / FPS)) for i in range(n)]
def cycle(f, T):                                                                # a loop, from a function of the angle round it
    n = int(round(T * FPS)); return [solve.solve({q: None if v is None else np.array(v, float) for q, v in f(2 * np.pi * i / n).items()}) for i in range(n + 1)]
def sway(base, **amp):
    """amp: key -> list of (amount per component, phase, harmonic)"""
    def f(w):
        o = {q: None if base[q] is None else np.array(base[q], float) for q in KEYS}
        for q, L in amp.items():
            for a, ph, h in L: o[q] = o[q] + np.array(a, float) * np.sin(w * h + ph)
        return o
    return f

# where the first cut leaves him, seen from where he now stands: the second starts here
END1 = {**GUARD, **dict(pel=(-.013, -.045, .736), hip=(18, 15, -4), tr=(23, 19, -5), hd=(-5, 9), g=(-.250, .125, .825), b=(-.74, .22, -.63), e=(-.42, -.88, .22), fR=(.11, .30, 0, -2, 0), fL=(-.125, -.59, 0, 27, 50))}
CUT2 = [(0, END1),                                                              # up from the left hip, stepping through
  on(END1, .10, hip=(24, 14, -5), tr=(30, 17, -6), g=(-.300, .06, .845), b=(-.80, -.18, -.57), e=(-.52, -.10, .85)),
  on(END1, .30, pel=(-.03, -.07, .715), hip=(31, 14, -6), tr=(37, 16, -7), hd=(-9, 9), g=(-.335, .015, .850), b=(-.66, -.62, -.42), e=(-.42, -.15, .89)),
  on(END1, .42, pel=(-.02, .08, .735), hip=(16, 13, -3), tr=(22, 14, -4), hd=(-5, 8), g=(-.235, .330, .900), b=(-.62, .62, -.48), e=(.30, .75, .59), fL=(-.13, -.12, .09, 14, 20)),
  on(END1, .48, pel=(-.005, .19, .765), hip=(0, 10, 0), tr=(2, 10, 0), hd=(0, 7), g=(.035, .620, 1.080), b=(.16, .985, .06), e=(.86, -.17, .48), fL=(-.14, .16, .05, 10, 0), root=(.15,)),
  on(END1, .54, pel=(.008, .265, .800), hip=(-14, 6, 2), tr=(-16, 5, 2), hd=(4, 6), g=(.270, .560, 1.290), b=(.70, .55, .46), e=(.38, -.86, .34), fL=(-.14, .33, .0, 8, 0), root=(.27,)),
  on(END1, .64, pel=(.014, .300, .822), hip=(-24, 3, 3), tr=(-30, 1, 3), hd=(8, 5), g=(.385, .360, 1.400), b=(.70, -.16, .70), e=(-.12, -.98, -.10), fL=(-.14, .37, 0, 8, 0), root=(.33,)),
  on(END1, .92, pel=(.014, .302, .820), hip=(-23, 3, 3), tr=(-28, 1, 3), hd=(8, 5), g=(.375, .355, 1.385), b=(.68, -.12, .72), e=(-.12, -.98, -.10), fL=(-.14, .37, 0, 8, 0), root=(.34,)),
  on(GUARD, 1.45, pel=(0, .33, .87), g=(.05, .70, 1.10), fR=(.12, .40, .04, -4, 10), fL=(-.13, .26, 0, 18, 6), root=(.36,)),
  on(GUARD, 1.85, pel=(0, .35, .885), g=(.015, .745, 1.055), fR=(.115, .64, 0, -4, 2), fL=(-.125, .20, 0, 24, 16), root=(.37,)),
  on(GUARD, 2.05, pel=(0, .35, .885), g=(.015, .745, 1.055), fR=(.115, .64, 0, -4, 2), fL=(-.125, .20, 0, 24, 16), root=(.37,))]
END2 = {**GUARD, **dict(pel=(.014, -.035, .820), hip=(-23, 3, 3), tr=(-28, 1, 3), hd=(8, 5), g=(.375, .015, 1.385), b=(.68, -.12, .72), e=(-.12, -.98, -.10), fR=(.11, -.04, 0, -2, 20), fL=(-.14, .03, 0, 8, 0))}
CUT3 = [(0, END2),                                                              # straight down, everything behind it
  on(END2, .14, pel=(.02, -.07, .835), hip=(-28, 0, 3), tr=(-26, -3, 3), hd=(9, 4), g=(.370, .04, 1.500), b=(.52, -.42, .74), e=(-.45, .55, .70), fR=(.11, -.06, 0, -2, 30)),
  on(END2, .34, pel=(.02, -.10, .845), hip=(-30, -2, 3), tr=(-25, -6, 3), hd=(10, 4), g=(.350, .08, 1.560), b=(.42, -.55, .72), e=(-.10, .76, .64), fR=(.11, .02, .10, -2, 20)),
  on(END2, .47, pel=(.01, .16, .820), hip=(-16, 4, 1), tr=(-14, 2, 1), hd=(5, 8), g=(.270, .46, 1.500), b=(.30, .30, .90), e=(-.18, .95, -.26), fR=(.11, .52, .10, -2, -14), root=(.10,)),
  on(END2, .53, pel=(0, .40, .740), hip=(-4, 13, 0), tr=(0, 14, 0), hd=(0, 10), g=(.080, .96, 1.210), b=(.06, .98, .18), e=(-.05, .18, -.98), fR=(.11, .80, .02, -2, -4), root=(.32,)),
  on(END2, .59, pel=(0, .52, .640), hip=(4, 20, 0), tr=(6, 24, 0), hd=(-1, 14), g=(.0, .98, .860), b=(-.02, .92, -.39), e=(0, -.39, -.92), fR=(.11, .88, 0, -2, 0), fL=(-.14, .03, 0, 16, 40), root=(.46,)),
  on(END2, .70, pel=(0, .54, .590), hip=(6, 23, 0), tr=(9, 28, 0), hd=(-1, 15), g=(-.010, .90, .735), b=(-.04, .85, -.52), e=(0, -.52, -.85), fR=(.11, .88, 0, -2, 0), fL=(-.14, .03, 0, 18, 56), root=(.50,)),
  on(END2, 1.10, pel=(0, .54, .596), hip=(6, 22, 0), tr=(9, 27, 0), hd=(-1, 13), g=(-.010, .90, .745), b=(-.04, .86, -.51), e=(0, -.51, -.86), fR=(.11, .88, 0, -2, 0), fL=(-.14, .03, 0, 18, 56), root=(.51,)),
  on(GUARD, 1.75, pel=(0, .56, .835), hip=(-6, 9, 0), tr=(4, 10, 0), g=(.0, .92, .98), b=(-.03, .93, .36), e=(0, .36, -.93), fR=(.115, .86, 0, -4, 2), fL=(-.13, .28, .03, 22, 24), root=(.56,)),
  on(GUARD, 2.15, pel=(0, .57, .885), g=(.015, .965, 1.055), fR=(.115, .86, 0, -4, 2), fL=(-.125, .42, 0, 24, 16), root=(.59,)),
  on(GUARD, 2.35, pel=(0, .57, .885), g=(.015, .965, 1.055), fR=(.115, .86, 0, -4, 2), fL=(-.125, .42, 0, 24, 16), root=(.59,))]
# low and gone: the blade trails, the hat leads
SLIP = dict(pel=(0, .10, .600), hip=(-26, 34, 0), tr=(-14, 26, 2), hd=(6, 16), g=(.360, -.02, .760), b=(.44, -.88, -.16), e=(.10, .23, -.97), fR=(.15, .52, 0, -4, 0), fL=(-.13, -.62, 0, 12, 62))
DODGEF = [P(0), P(.07, **SLIP), P(.24, **{**SLIP, 'pel': (0, .12, .590)}), P(.40, pel=(0, .08, .760), hip=(-20, 14, 0), tr=(-6, 12, 0), g=(.20, .22, .93), b=(.20, .60, .60), e=(.2, .6, -.77), fR=(.12, .36, 0, -4, 0), fL=(-.13, -.30, 0, 20, 34)), P(.62), P(.7)]
BACKP = dict(pel=(0, -.22, .720), hip=(-20, -6, 0), tr=(-6, 8, 0), hd=(0, 12), g=(.09, .24, 1.08), b=(-.06, .78, .62), e=(0, .62, -.78), fR=(.12, .34, .05, -4, -22), fL=(-.14, -.42, 0, 26, 30))
DODGEB = [P(0), P(.07, **BACKP), P(.24, **{**BACKP, 'pel': (0, -.20, .700), 'fR': (.12, .30, .0, -4, 0)}), P(.42, pel=(0, -.08, .80), hip=(-16, 4, 0), fR=(.115, .28, 0, -4, 0), fL=(-.13, -.30, 0, 24, 20)), P(.62), P(.7)]
# the edge between you and them, the left hand behind it
WARD = {**GUARD, **dict(pel=(0, -.06, .820), hip=(-22, 6, 0), tr=(-2, 8, 1), hd=(3, 9), g=(.270, .400, 1.070), b=(-.87, .10, .48), e=(.10, .985, -.03), lo=(.46,), fR=(.13, .29, 0, -6, 0), fL=(-.14, -.26, 0, 28, 18))}
WARDHIT = [(0, WARD), on(WARD, .05, pel=(0, -.17, .775), hip=(-24, 0, 1), tr=(-4, -4, 2), hd=(3, 16), g=(.262, .270, 1.090), b=(-.86, .02, .51), fL=(-.14, -.36, 0, 28, 10)), on(WARD, .16, pel=(0, -.15, .785), tr=(-3, 2, 2), g=(.265, .310, 1.080), fL=(-.14, -.36, 0, 28, 12)), on(WARD, .42, fL=(-.14, -.28, 0, 28, 18)), (.5, WARD)]
TURN = [(0, WARD), on(WARD, .06, pel=(.01, .05, .800), hip=(-6, 9, 0), tr=(14, 9, -2), hd=(-2, 9), g=(.02, .580, 1.260), b=(-.52, .66, .54), e=(-.62, .16, -.77), lo=(.10,)), on(WARD, .14, pel=(0, .08, .800), hip=(8, 9, -1), tr=(28, 9, -3), hd=(-5, 9), g=(-.220, .520, 1.170), b=(-.86, .36, .36), e=(-.50, -.76, -.42), lo=(-.165,)), on(WARD, .32, pel=(0, .08, .805), hip=(9, 9, -1), tr=(27, 9, -3), hd=(-5, 9), g=(-.225, .505, 1.165), b=(-.86, .34, .38), e=(-.50, -.76, -.42), lo=(-.165,)), P(.66), P(.75)]
FLINCH = [P(0), P(.06, pel=(-.02, -.16, .850), hip=(6, -10, 4), tr=(16, -14, 6), hd=(-10, -8), g=(.20, .22, 1.02), b=(.50, .62, .60), e=(.2, .6, -.77), fL=(-.15, -.30, .05, 28, 0)), P(.18, pel=(-.03, -.22, .815), hip=(10, -4, 4), tr=(20, -4, 6), hd=(-10, 6), g=(.22, .18, .95), b=(.56, .70, .44), e=(.2, .4, -.89), fL=(-.16, -.46, 0, 30, 6)), P(.40, pel=(-.01, -.10, .84), hip=(-6, 5, 1), tr=(8, 8, 2), hd=(-2, 9), fL=(-.13, -.28, .02, 26, 12)), P(.6), P(.7)]
# not dead: one knee, both hands on the hilt, the point in the ground
KNEEL = {**GUARD, **dict(pel=(.0, -.10, .470), hip=(-4, 16, 0), tr=(2, 24, 0), hd=(0, 34), g=(.03, .400, .770), b=(.0, .08, -.997), e=(0, .997, .08), lo=(-.13,), fR=(.14, .26, 0, -4, 0), fL=(-.12, -.40, 0, 10, 66))}
FALLK = [P(0), P(.10, pel=(0, -.14, .80), hip=(-8, -6, 2), tr=(8, -8, 3), hd=(0, -4), g=(.12, .28, .98)), on(KNEEL, .38, pel=(0, -.06, .56), hd=(0, 20), g=(.05, .40, .84), b=(.02, .40, -.92), e=(0, .92, .40)), on(KNEEL, .52, pel=(0, -.10, .445), tr=(2, 30, 0), hd=(0, 40)), (.8, KNEEL), (.9, KNEEL)]
STAND = [(0, KNEEL), on(KNEEL, .20, pel=(0, .02, .53), tr=(2, 34, 0), hd=(0, 26)), on(GUARD, .60, pel=(0, .02, .78), hip=(-10, 12, 0), tr=(4, 16, 0), hd=(0, 14), g=(.04, .42, .90), b=(0, .72, .20), e=(0, .2, -.97), fL=(-.125, -.24, .02, 18, 30)), P(.90), P(1.0)]
# to the knees, a breath, and down on his side of the blade
KNEES = {**GUARD, **dict(pel=(0, -.10, .435), hip=(-2, 4, 0), tr=(2, 14, 0), hd=(0, 24), g=(.10, .34, .70), b=(.10, .60, -.79), e=(0, .79, .60), fR=(.13, -.34, 0, -2, 70), fL=(-.12, -.40, 0, 8, 70))}
# the flick that clears the blade, and then nothing moves
FLICK = [P(0), P(.22, pel=(0, -.02, .870), hip=(-4, 4, 0), tr=(12, 5, 0), g=(-.16, .44, 1.17), b=(-.45, .70, .55), e=(-.55, .2, -.8)), P(.40, pel=(.01, -.03, .865), hip=(-22, 3, 1), tr=(-16, 4, 2), hd=(3, 10), g=(.40, .34, 1.02), b=(.86, .40, -.30), e=(.45, -.80, -.38), lh=(-.27, .10, .86), ld=(-.1, .3, -.95)),
  P(.50, pel=(.01, -.03, .860), hip=(-24, 3, 1), tr=(-20, 4, 2), hd=(4, 14), g=(.42, .24, .90), b=(.72, .30, -.62), e=(.40, -.90, -.10), lh=(-.27, .10, .85), ld=(-.1, .2, -.97)), P(1.6, pel=(.01, -.03, .872), hip=(-20, 2, 1), tr=(-14, 3, 1), hd=(3, 17), g=(.40, .20, .88), b=(.56, .34, -.75), e=(.40, -.90, -.10), lh=(-.27, .08, .85), ld=(-.1, .2, -.97)), P(2.4), P(2.6)]
for K in (FLICK,):                                                              # a hand that lets go has to leave from the hilt and come back to it
    for t, d in K:
        if d['lh'] is None: bl = nrm(np.array(d['b'], float)); d['lh'] = tuple(np.array(d['g']) + bl * -.165); d['ld'] = (.3, .8, .3)
RUNP = dict(pel=(0, 0, .85), hip=(0, 14, 0), tr=(-10, 14, 0), hd=(0, 10), g=(.350, -.02, .860), b=(.36, -.90, .06), e=(.05, -.02, -.99), fR=(.1, .2, 0, 0, 0), fL=(-.1, -.2, 0, 0, 0))

# ── the dead ──
# They were swordsmen. The arm remembers more than the rest of them does.
SLUMP = {**GUARD, **dict(pel=(.03, -.02, .840), hip=(-10, 10, 4), tr=(-8, 26, 7), hd=(6, 34), g=(.345, .10, .720), b=(.18, .62, -.76), e=(0, -.76, -.62), lh=(-.27, .22, .74), ld=(0, .25, -.96), fR=(.14, .16, 0, -14, 0), fL=(-.13, -.16, 0, 24, 8))}
DCUT = [(0, SLUMP),                                                             # hauls it up, stands there with it, falls after it
  on(SLUMP, .45, pel=(.05, -.10, .850), hip=(-26, 4, 5), tr=(-22, 10, 9), hd=(12, 22), g=(.480, -.04, .980), b=(.55, -.55, .30), e=(.2, -.3, .93), lh=(-.30, .34, .98), ld=(-.1, .8, .2)),
  on(SLUMP, .90, pel=(.05, -.14, .868), hip=(-34, -2, 5), tr=(-28, -6, 9), hd=(16, 12), g=(.420, .0, 1.500), b=(.42, -.62, .66), e=(-.2, .62, .75), lh=(-.26, .46, 1.12), ld=(0, .9, .3)),
  on(SLUMP, 1.12, pel=(.05, -.15, .866), hip=(-36, -3, 5), tr=(-30, -8, 9), hd=(17, 11), g=(.415, -.02, 1.520), b=(.42, -.66, .62), e=(-.2, .60, .77), lh=(-.26, .48, 1.13), ld=(0, .9, .3)),
  on(SLUMP, 1.27, pel=(.03, .10, .830), hip=(-12, 10, 2), tr=(-8, 10, 4), hd=(6, 16), g=(.340, .52, 1.400), b=(.30, .60, .74), e=(-.2, .77, -.60), lh=(-.30, .20, .95), ld=(0, .5, -.8), fR=(.14, .50, .05, -8, 0), root=(.16,)),
  on(SLUMP, 1.34, pel=(0, .28, .740), hip=(4, 20, 0), tr=(10, 26, 0), hd=(0, 24), g=(.12, .86, .960), b=(.02, .97, -.22), e=(-.1, -.22, -.97), lh=(-.34, .06, .86), ld=(-.2, 0, -.97), fR=(.14, .62, 0, -6, 0), root=(.32,)),
  on(SLUMP, 1.44, pel=(-.01, .34, .665), hip=(10, 27, -1), tr=(18, 36, -2), hd=(-2, 34), g=(-.04, .78, .600), b=(-.18, .86, -.48), e=(-.2, -.48, -.85), lh=(-.36, .08, .72), ld=(-.2, 0, -.97), fR=(.14, .64, 0, -6, 0), fL=(-.13, -.16, 0, 26, 44), root=(.38,)),
  on(SLUMP, 1.95, pel=(-.01, .34, .672), hip=(9, 27, -1), tr=(16, 37, -2), hd=(-2, 40), g=(-.02, .76, .600), b=(-.16, .87, -.47), e=(-.2, -.48, -.85), lh=(-.34, .16, .66), ld=(-.1, 0, -.99), fR=(.14, .64, 0, -6, 0), fL=(-.13, -.16, 0, 26, 44), root=(.40,)),
  on(SLUMP, 2.75, pel=(.02, .38, .815), hip=(-6, 14, 3), tr=(-2, 30, 6), hd=(4, 38), g=(.29, .56, .690), b=(.12, .66, -.74), e=(0, -.74, -.66), lh=(-.28, .58, .72), fR=(.14, .62, 0, -10, 0), fL=(-.13, .18, .02, 24, 20), root=(.44,)),
  on(SLUMP, 3.2, pel=(.03, .44, .840), g=(.345, .56, .720), lh=(-.27, .68, .74), fR=(.14, .62, 0, -14, 0), fL=(-.13, .30, 0, 24, 8), root=(.46,))]
DSWEEP = [(0, SLUMP),                                                           # the point drags round behind him, and comes back level
  on(SLUMP, .50, pel=(.05, -.08, .810), hip=(-36, 12, 4), tr=(-26, 22, 7), hd=(14, 26), g=(.500, -.12, .760), b=(.42, -.86, -.28), e=(.90, .40, -.1), lh=(-.20, .40, .92), ld=(.2, .8, -.2)),
  on(SLUMP, .92, pel=(.06, -.12, .800), hip=(-48, 10, 4), tr=(-38, 16, 7), hd=(20, 20), g=(.440, -.26, .900), b=(.10, -.98, -.16), e=(.98, .10, .05), lh=(-.12, .46, .98), ld=(.3, .8, -.2)),
  on(SLUMP, 1.08, pel=(.06, -.13, .796), hip=(-50, 10, 4), tr=(-40, 15, 7), hd=(21, 20), g=(.430, -.29, .910), b=(.05, -.98, -.16), e=(.98, .10, .05), lh=(-.12, .46, .98), ld=(.3, .8, -.2)),
  on(SLUMP, 1.24, pel=(.03, .06, .775), hip=(-22, 14, 2), tr=(-22, 16, 4), hd=(8, 20), g=(.500, .26, .960), b=(.88, .46, -.08), e=(-.46, .88, 0), lh=(-.30, .16, .90), ld=(-.2, .4, -.8), fR=(.16, .46, .04, -8, 0), root=(.14,)),
  on(SLUMP, 1.32, pel=(.0, .22, .748), hip=(8, 16, 0), tr=(6, 18, 0), hd=(0, 22), g=(.120, .80, .980), b=(.10, .99, -.06), e=(-.99, .10, 0), lh=(-.38, -.04, .92), ld=(-.6, 0, -.7), fR=(.16, .58, 0, -4, 0), root=(.27,)),
  on(SLUMP, 1.42, pel=(-.02, .28, .738), hip=(34, 17, -3), tr=(34, 20, -4), hd=(-10, 24), g=(-.360, .55, .900), b=(-.94, .30, -.12), e=(-.30, -.94, 0), lh=(-.40, -.20, .90), ld=(-.8, -.2, -.5), fR=(.16, .58, 0, -4, 0), fL=(-.13, -.16, 0, 34, 40), root=(.33,)),
  on(SLUMP, 1.90, pel=(-.02, .28, .738), hip=(36, 19, -3), tr=(36, 28, -4), hd=(-12, 34), g=(-.330, .46, .760), b=(-.80, .30, -.52), e=(-.35, -.93, 0), lh=(-.38, -.12, .80), ld=(-.4, -.1, -.9), fR=(.16, .58, 0, -4, 0), fL=(-.13, -.16, 0, 34, 40), root=(.35,)),
  on(SLUMP, 2.75, pel=(.02, .34, .815), hip=(0, 14, 3), tr=(4, 30, 6), hd=(2, 38), g=(.20, .52, .700), b=(.0, .66, -.75), e=(0, -.74, -.66), lh=(-.28, .50, .72), fR=(.14, .54, 0, -10, 0), fL=(-.13, .12, .02, 24, 20), root=(.37,)),
  on(SLUMP, 3.15, pel=(.03, .36, .840), g=(.345, .48, .720), lh=(-.27, .60, .74), fR=(.14, .54, 0, -14, 0), fL=(-.13, .22, 0, 24, 8), root=(.38,))]
REACHP = {**SLUMP, **dict(g=(.26, .40, 1.02), b=(-.1, .2, .97), e=(0, .97, -.2), lh=(-.25, .44, 1.00), ld=(0, .9, .1))}
DCLAW = [(0, REACHP),                                                           # empty hands: rears back, throws itself
  on(REACHP, .45, pel=(0, -.14, .850), hip=(-10, -4, 0), tr=(-4, -14, 2), hd=(0, -4), g=(.36, .10, 1.46), b=(-.1, -.3, .95), e=(0, .95, .3), lh=(-.36, .14, 1.44), ld=(0, .3, .95)),
  on(REACHP, .72, pel=(0, -.16, .846), hip=(-10, -6, 0), tr=(-4, -17, 2), hd=(0, -6), g=(.37, .07, 1.49), b=(-.1, -.35, .94), e=(0, .94, .35), lh=(-.37, .11, 1.47), ld=(0, .25, .97)),
  on(REACHP, .84, pel=(0, .22, .800), hip=(-4, 16, 0), tr=(0, 16, 0), hd=(0, 4), g=(.20, .82, 1.24), b=(-.1, .5, .86), e=(0, .86, -.5), lh=(-.20, .84, 1.22), ld=(0, .95, -.1), fR=(.14, .56, 0, -6, 0), root=(.24,)),
  on(REACHP, .96, pel=(0, .34, .720), hip=(2, 28, 0), tr=(4, 34, 0), hd=(0, 14), g=(.12, .82, .820), b=(-.1, .8, .5), e=(0, .5, -.8), lh=(-.12, .84, .80), ld=(.1, .6, -.8), fR=(.14, .60, 0, -6, 0), fL=(-.13, -.16, 0, 26, 46), root=(.34,)),
  on(REACHP, 1.35, pel=(0, .34, .725), hip=(2, 28, 0), tr=(4, 38, 0), hd=(0, 26), g=(.16, .74, .700), b=(-.1, .85, .3), e=(0, .3, -.85), lh=(-.16, .76, .68), ld=(0, .4, -.9), fR=(.14, .60, 0, -6, 0), fL=(-.13, -.16, 0, 26, 46), root=(.36,)),
  on(REACHP, 2.0, pel=(.03, .38, .840), g=(.26, .80, 1.02), lh=(-.25, .84, 1.00), fR=(.14, .56, 0, -14, 0), fL=(-.13, .24, 0, 24, 8), root=(.40,)), on(REACHP, 2.2, pel=(.03, .38, .840), g=(.26, .80, 1.02), lh=(-.25, .84, 1.00), fR=(.14, .56, 0, -14, 0), fL=(-.13, .24, 0, 24, 8), root=(.40,))]
PIKE = {**GUARD, **dict(pel=(.0, -.04, .850), hip=(-34, 8, 2), tr=(-10, 18, 3), hd=(16, 20), g=(.200, .02, .960), b=(-.10, .985, .10), e=(0, .1, -.99), lo=(.62,), fR=(.16, -.20, 0, -40, 4), fL=(-.12, .24, 0, 8, 0))}
DPIKE = [(0, PIKE), on(PIKE, .45, pel=(.02, -.18, .820), hip=(-50, 6, 3), tr=(-20, 14, 4), hd=(24, 18), g=(.250, -.34, 1.000), b=(-.12, .985, .08), fL=(-.12, .16, 0, 8, 0), lo=(.72,)), on(PIKE, .74, pel=(.02, -.20, .810), hip=(-54, 6, 3), tr=(-22, 14, 4), hd=(26, 18), g=(.255, -.38, 1.000), b=(-.12, .985, .08), fL=(-.12, .16, 0, 8, 0), lo=(.72,)),
  on(PIKE, .84, pel=(0, .22, .750), hip=(-30, 16, 1), tr=(-4, 16, 1), hd=(12, 16), g=(.130, .40, 1.060), b=(-.06, .995, .02), fL=(-.12, .62, 0, 4, 0), fR=(.16, -.20, 0, -40, 40), lo=(.46,), root=(.26,)), on(PIKE, .92, pel=(0, .32, .725), hip=(-24, 18, 0), tr=(2, 20, 0), hd=(8, 18), g=(.110, .62, 1.050), b=(-.05, .995, .0), fL=(-.12, .66, 0, 4, 0), fR=(.16, -.20, 0, -40, 50), lo=(.40,), root=(.34,)),
  on(PIKE, 1.25, pel=(0, .32, .728), hip=(-24, 18, 0), tr=(2, 22, 0), hd=(8, 22), g=(.115, .60, 1.030), b=(-.05, .995, -.02), fL=(-.12, .66, 0, 4, 0), fR=(.16, -.20, 0, -40, 50), lo=(.40,), root=(.36,)), on(PIKE, 1.9, pel=(0, .34, .850), g=(.200, .40, .960), fR=(.16, .18, 0, -40, 4), fL=(-.12, .62, 0, 8, 0), root=(.38,)), on(PIKE, 2.1, pel=(0, .34, .850), g=(.200, .40, .960), fR=(.16, .18, 0, -40, 4), fL=(-.12, .62, 0, 8, 0), root=(.38,))]
BOWP = {**SLUMP, **dict(pel=(.02, -.02, .845), hip=(-38, 8, 3), tr=(-34, 14, 4), hd=(34, 16), g=(.24, .30, .90), b=(.1, .9, .3), e=(0, .3, -.95), lh=(.02, .50, .96), ld=(0, .75, -.6))}
DRAW = [(0, BOWP), on(BOWP, .32, tr=(-36, 4, 4), hd=(38, 6), g=(.10, .52, 1.30), lh=(.02, .66, 1.30), ld=(0, .98, .1)), on(BOWP, .85, pel=(.02, -.06, .842), hip=(-44, 4, 3), tr=(-44, -4, 3), hd=(46, 2), g=(.17, .02, 1.36), lh=(.02, .70, 1.33), ld=(0, .98, .1)), on(BOWP, 1.15, pel=(.02, -.07, .842), hip=(-45, 4, 3), tr=(-46, -5, 3), hd=(47, 2), g=(.18, -.02, 1.36), lh=(.02, .70, 1.33), ld=(0, .98, .1)),
  on(BOWP, 1.21, pel=(.02, -.07, .842), hip=(-46, 4, 3), tr=(-49, -6, 3), hd=(48, 2), g=(.30, -.24, 1.32), b=(-.6, .4, .6), lh=(.03, .71, 1.30), ld=(0, .96, -.1)), on(BOWP, 1.45, hip=(-44, 4, 3), tr=(-46, -2, 3), hd=(46, 6), g=(.34, -.18, 1.18), b=(-.4, .5, .6), lh=(.03, .68, 1.22), ld=(0, .95, -.2)), on(BOWP, 1.9), on(BOWP, 2.0)]
DHIT = [(0, SLUMP), on(SLUMP, .06, pel=(-.02, -.18, .835), hip=(14, -8, -4), tr=(26, -12, -8), hd=(-22, -10), g=(.42, .06, .92), b=(.60, .50, .10), e=(.1, -.2, -.97), lh=(-.42, .22, 1.10), ld=(-.6, .5, .5)), on(SLUMP, .22, pel=(-.04, -.30, .800), hip=(18, 2, -5), tr=(30, 8, -8), hd=(-24, 26), g=(.42, -.04, .74), b=(.50, .50, -.60), e=(.1, -.7, -.7), lh=(-.40, .06, .84), ld=(-.4, .1, -.9), fL=(-.17, -.56, 0, 30, 4)), on(SLUMP, .62, fL=(-.13, -.28, .02, 24, 10)), (.95, SLUMP), (1.0, SLUMP)]

GRIP_DEAD = None
def limbs(T, armR=None, bow=0, head=(0, 0), low=0):
    """bow the trunk of a capture, drop the hips a little: a man's walk made worse"""
    for i in range(T.n):
        if bow:
            for b in ('spine', 'chest'): T.R[b][i] = T.R[b][i] @ rot((1, 0, 0), bow * (.45 if b == 'spine' else 1.))
            for b in ('neck', 'head'): T.R[b][i] = T.R[b][i] @ rot((1, 0, 0), bow + head[1] * (.5 if b == 'neck' else 1)) @ rot((0, 0, 1), head[0] * (.5 if b == 'neck' else 1)) @ rot((0, 1, 0), 0)
    L = local(T); hp = T.X['hips'] - V(0, 0, low); X, R = fk(hp, L); O = Take(X, R, T.hold)
    for s in 'LR':
        for i in range(T.n): pole = nrm(T.X['shin' + s][i] - (T.X['thigh' + s][i] + T.X['foot' + s][i]) / 2 + (T.R['hips'][i] @ V(0, -1, 0)) * .02); leg(O.X, O.R, s, i, T.X['foot' + s][i], T.R['foot' + s][i], T.R['toe' + s][i], pole)
    O.X['sword'] = O.X['handR'] + np.einsum('nij,nj->ni', O.R['handR'], np.einsum('nji,nj->ni', T.R['handR'], T.X['sword'] - T.X['handR'])); return O
def upper(T, pose, w=1., follow=.5, both=True, lag=5, free=None):
    """legs from the capture, sword arm from a pose"""
    G = solve.solve({k: None if v is None else np.array(v, float) for k, v in pose.items()}); T = carry(T, G, w, follow, lag); return hilt(T, pose.get('lo', (-.165,))[0]) if both else T
def gait(name, a, b, secs, face='path', fix=None, mix=.2):
    T = take(name, a, b, face=face); T = fix(T) if fix else T; T, d, i = loop(T, secs, mix); n = T.n - 1; yaw = np.arctan2(d[0], -d[1])       # the heading of the loop itself, made straight ahead
    line = np.outer(np.arange(T.n) / n, d); T = Take({k: v - (line if k != 'root' else 0) for k, v in T.X.items()}, T.R, T.hold); Z = yawm(-yaw); T = Take({k: v @ Z.T for k, v in T.X.items()}, {k: v if k == 'root' else Z @ v for k, v in T.R.items()}, T.hold); return T, dict(speed=round(float(np.linalg.norm(d)) / (n / FPS), 3), err=i['err'])
def turnto(T, k, still_at=None):                                                # stand the body over the middle, facing ahead, at frame k
    d = T.R['hips'][k] @ V(0, -1, 0); Z = yawm(-np.arctan2(d[0], -d[1])); o = T.X['hips'][k] * V(1, 1, 0); return Take({b: (v - (o if b != 'root' else 0)) @ Z.T for b, v in T.X.items()}, {b: v if b == 'root' else Z @ v for b, v in T.R.items()}, T.hold)
def into(T, pose, secs, both=True):
    """the end of a take, blended into a pose held still"""
    G = solve.solve({k: None if v is None else np.array(v, float) for k, v in pose.items()}); n = T.n; w = smooth(n - 1 - int(secs * FPS), n - 1, np.arange(n)); S = still(G, n); return blend(T, S, w)

def c_guard(): return play_loop(ronin.idle, 4.), {}
def play_loop(f, T): n = int(T * FPS); return [solve.solve({q: None if v is None else np.array(v, float) for q, v in f(i / FPS).items()}) for i in range(n + 1)]
def hero_walk(back=False):
    T, m = gait('136_09', 1.4, 6., (.8, 1.8)); return upper(limbs(T, bow=-9, head=(0, -13)), GUARD, follow=.7), m
def hero_run():
    T, m = gait('127_03', 2.0, 4.5, (.5, .95), mix=.12); pose = {**GUARD, **RUNP}; T = limbs(T, bow=7, head=(0, -10)); return upper(T, pose, follow=.8, both=False), m
def shamble(name, a, b, secs, bow=0, head=(0, 0), low=0, pose=None, w=.85):
    T, m = gait(name, a, b, secs, fix=lambda T: limbs(T, bow=bow, head=head, low=low) if bow or low or head != (0, 0) else T); return (upper(T, pose, w, follow=.6, both=False) if pose else T), m
def rise(name, a, b, face, pose, secs=.9, keys=None):
    T = take(name, a, b, face=face, lay=True); T = turnto(T, T.n - 1); T = into(T, pose, secs); return (warp(T, keys) if keys else T), {}
def drop(name, a, b, face, pose, keys, secs=.25, lay=True):
    """a fall: out of a pose, quickly"""
    T = take(name, a, b, face=face, lay=lay, feet=False); T = turnto(T, 0); G = solve.solve({k: None if v is None else np.array(v, float) for k, v in pose.items()}); T = warp(T, keys); n = T.n; w = smooth(0, int(secs * FPS), np.arange(n)); return blend(still(G, n), T, w), {}
def undo(name, a, b, face, pose, keys, secs=.3):
    """a rise, run backwards: a collapse"""
    T = take(name, a, b, face=face, lay=True, feet=False); T = turnto(T, T.n - 1); T = Take({k: v[::-1].copy() for k, v in T.X.items()}, {k: v[::-1].copy() for k, v in T.R.items()}, {k: v[::-1].copy() for k, v in T.hold.items()}); T = warp(T, keys); G = solve.solve({k: None if v is None else np.array(v, float) for k, v in pose.items()}); n = T.n; w = smooth(0, int(secs * FPS), np.arange(n)); return blend(still(G, n), T, w), {}

CLIPS = {
  # the living one
  'Guard': (lambda: (play_loop(ronin.idle, 4.), {}), dict(loop=1)),
  'Walk': (hero_walk, dict(loop=1)), 'Run': (hero_run, dict(loop=1)),
  'Cut': (lambda: (play(ronin.CUT), {}), dict(load=1.22, strike=1)), 'Cut2': (lambda: (play(CUT2), {}), dict(load=.30, strike=1)), 'Cut3': (lambda: (play(CUT3), {}), dict(load=.34, strike=1)),
  'Sweep': (lambda: (play(ronin.SWP), {}), dict(load=1.32, strike=1)), 'Thrust': (lambda: (play(ronin.THR), {}), dict(load=1.24, strike=1)),
  'DodgeF': (lambda: (play(DODGEF), {}), {}), 'DodgeB': (lambda: (play(DODGEB), {}), {}),
  'Block': (lambda: (cycle(sway(WARD, pel=[((0, .004, .006), 0, 1)], tr=[((.6, -1.2, 0), .4, 1)], g=[((.002, .003, .006), .8, 1)]), 3.), {}), dict(loop=1)),
  'BlockHit': (lambda: (play(WARDHIT), {}), {}), 'Parry': (lambda: (play(TURN), {}), {}), 'Hit': (lambda: (play(FLINCH), {}), {}),
  'Fall': (lambda: (play(FALLK), {}), {}), 'Down': (lambda: (cycle(sway(KNEEL, pel=[((0, 0, .006), 0, 1)], tr=[((0, -2.2, 0), .3, 1)], hd=[((0, 2.5), .9, 1)]), 2.6), {}), dict(loop=1)), 'Stand': (lambda: (play(STAND), {}), {}),
  'Flick': (lambda: (play(FLICK), {}), {}),
  'Die': (lambda: undo('140_01', .3, 5.2, 5.0, GUARD, [(0, 0), (.45, 1.2), (.85, 2.3), (1.25, 3.4), (1.7, 4.4), (2.0, 4.88)]), {}),
  # the dead
  'Sway': (lambda: (cycle(sway(SLUMP, pel=[((.018, .006, .004), 0, 1), ((0, 0, .004), 1, 2)], hip=[((2, 0, 1.2), .3, 1)], tr=[((3.5, 2, 2.4), .7, 1), ((0, 1.5, 0), 2, 3)], hd=[((7, 3), 1.4, 1), ((3, 2), .3, 3)], g=[((.01, .012, .006), .9, 1)], lh=[((.012, .02, .006), 1.6, 1)]), 5.), {}), dict(loop=1)),
  'Shamble1': (lambda: shamble('120_22', 1.6, 8, (1., 2.6), low=.03, pose=SLUMP), dict(loop=1)), 'Shamble2': (lambda: shamble('91_25', 4, 12, (1., 2.4), bow=10, low=.02, pose=SLUMP), dict(loop=1)), 'Shamble3': (lambda: shamble('137_33', 2, 10, (.8, 2.2), pose=SLUMP, w=.6), dict(loop=1)),
  'Reach': (lambda: shamble('20_08', 0, 1.7, (.9, 1.6), bow=6, low=.02), dict(loop=1)),
  'Lope': (lambda: shamble('127_03', 2.0, 4.5, (.5, .95), bow=16, head=(0, -14), low=.03, pose={**GUARD, **RUNP}), dict(loop=1)),
  'DCut': (lambda: (play(DCUT), {}), dict(load=1.12, strike=1)), 'DSweep': (lambda: (play(DSWEEP), {}), dict(load=1.08, strike=1)), 'DClaw': (lambda: (play(DCLAW), {}), dict(load=.72, strike=1)), 'DPike': (lambda: (play(DPIKE), {}), dict(load=.74, strike=1)),
  'PikeIdle': (lambda: (cycle(sway(PIKE, pel=[((.012, .006, .004), 0, 1)], tr=[((2, 1.5, 1), .7, 1)], hd=[((4, 3), 1.4, 1)], g=[((.006, .01, .006), .9, 1)]), 4.), {}), dict(loop=1)),
  'BowIdle': (lambda: (cycle(sway(BOWP, pel=[((.012, .006, .004), 0, 1)], tr=[((2, 1.5, 1), .7, 1)], hd=[((4, 3), 1.4, 1)]), 4.), {}), dict(loop=1)), 'Draw': (lambda: (play(DRAW), {}), {}),
  'DHit': (lambda: (play(DHIT), {}), {}),
  'Rise1': (lambda: rise('140_01', .6, 5.2, 5.0, SLUMP, 1.1, [(0, 0), (.9, .9), (2.6, 4.3), (2.9, 4.6)]), {}), 'Rise2': (lambda: rise('139_18', .3, 6., 5.8, SLUMP, 1.1), {}), 'Rise3': (lambda: rise('140_08', 1.0, 5.6, 5.5, SLUMP, 1.0, [(0, 0), (.5, .5), (2.7, 4.3), (3.0, 4.6)]), {}),
  'DieBack': (lambda: drop('90_18', .42, 2.0, .5, SLUMP, [(0, 0), (.62, .66), (.9, .98), (1.4, 1.5)], .14), {}),
  'DieFront': (lambda: undo('140_01', .3, 5.2, 5.0, SLUMP, [(0, .2), (.22, 1.4), (.5, 2.6), (.82, 3.9), (1.2, 4.7), (1.4, 4.88)], .2), {}),
  'DieKnees': (lambda: undo('139_16', .6, 4.0, 3.9, SLUMP, [(0, 0), (.3, .7), (.55, 1.1), (.95, 1.5), (1.25, 2.2), (1.5, 2.9), (1.8, 3.38)], .25), {}),
}
def work(n):
    f, o = CLIPS[n]; fr, m = f(); T = of(fr) if isinstance(fr, list) else fr; root = T.X['root'].copy(); tr = -root[:, 1]
    fps = 60 if o.get('strike') else 30; idx = np.arange(0, T.n, FPS // fps)
    L = local(T); q = np.stack([Ro.from_matrix(L[b] if b != 'hips' else T.R['hips']).as_quat() for b in BONES], 1); hp = T.X['hips'] - root; sw = np.einsum('nji,nj->ni', T.R['handR'], T.X['sword'] - T.X['handR'])
    meta = dict(fps=fps, n=len(idx), sec=round((len(idx) - 1) / fps, 3), **{k: v for k, v in o.items() if k != 'strike'}, **m)
    if o.get('strike'):
        tip = T.X['sword'] - root + np.einsum('nij,j->ni', T.R['sword'], GRIP0 * .7); s = np.linalg.norm(np.gradient(tip, axis=0), axis=1) * FPS; k0 = int(o['load'] * FPS); pk = k0 + int(s[k0:].argmax()); lo = hi = pk
        while lo > k0 and s[lo] > s[pk] * .45: lo -= 1
        while hi < len(s) - 1 and s[hi] > s[pk] * .45: hi += 1
        meta.update(live=[round(lo / FPS, 3), round(hi / FPS, 3)], peak=round(float(s[pk]), 1), travel=round(float(tr[-1]), 3), go=[round(float(v), 3) for v in tr[::6]])
    # y up, facing +z: x stays, up is up, his front is +z
    q = np.stack([q[..., 0], q[..., 2], -q[..., 1], q[..., 3]], -1); yup = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); rows = np.concatenate([np.round(q[idx].reshape(len(idx), -1) * 32767), np.round(yup(hp[idx]) * 8192), np.round(yup(sw[idx]) * 8192)], 1).astype('<i2')
    zmin = float(min(T.X[b][:, 2].min() for b in ('toeL', 'toeR', 'head', 'hips'))); np.savez(f'{WORK}/{n}.npz', rows=rows, meta=json.dumps(meta), X=np.array([[T.X[b][i] for b in BODY] for i in range(T.n)])); print(f'{n:9s}', meta, {k: round(v * 1000) for k, v in solve.over.items() if v > .02} or '', 'lowest', round(zmin, 2), flush=True)
if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True); a = [x for x in sys.argv[1:] if not x.startswith('-')]
    if '-w' in sys.argv: [work(n) for n in a]; sys.exit()
    t0 = time.time(); todo = a or list(CLIPS); jobs = 4; ps = [subprocess.Popen([sys.executable, os.path.abspath(__file__), '-w', *todo[i::jobs]]) for i in range(jobs) if todo[i::jobs]]; bad = [p.wait() for p in ps]
    head = {}; data = []; off = 0
    for n in CLIPS:
        f = f'{WORK}/{n}.npz'
        if not os.path.exists(f): print('missing', n); continue
        z = np.load(f); m = json.loads(str(z['meta'])); m['at'] = off; head[n] = m; data.append(z['rows']); off += len(z['rows'])
    h = json.dumps(dict(bones=BONES, clips=head), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); out = HERE + '/moves.bin'
    open(out, 'wb').write(struct.pack('<4sI', b'MOVE', len(h)) + h + np.concatenate(data).tobytes()); print(out, os.path.getsize(out) // 1024, 'KB', len(head), 'clips', off, 'rows', round(time.time() - t0, 1), 's', 'FAILED' if any(bad) else '')
