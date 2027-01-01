# ronin.py - the hero. A big straw hat, and nothing under it anyone has seen.
import sys, solve
from kit import *
from solve import P, H, use, KEYS
GUARD = dict(pel=(0, -.02, .885), hip=(-14, 3, 0), tr=(4, 5, 0), hd=(0, 7), fR=(.115, .27, 0, -4, 2), fL=(-.125, -.17, 0, 24, 16), g=(.015, .375, 1.055), b=(-.03, .84, .54), e=(0, .54, -.84), root=(0,))
HAT = (.455, 1.885, .265, .135)                          # radius, peak height, depth, forward tip
use(GUARD); G0 = solve.G0; STEP = .46
CUT = [P(0),
  P(.45, pel=(.015, -.07, .895), hip=(-22, 1, 1), tr=(-10, 1, 1), hd=(4, 8), g=(.235, .300, 1.20), b=(.42, .30, .86), e=(-.10, .95, -.28), fR=(.115, .25, 0, -4, 0), fL=(-.125, -.17, 0, 24, 9)),
  P(.90, pel=(.035, -.11, .890), hip=(-34, 1, 3), tr=(-20, 0, 4), hd=(9, 9), g=(.335, .175, 1.315), b=(.52, -.22, .82), e=(-.05, .96, .28), fR=(.12, .22, 0, -6, 0), fL=(-.125, -.17, 0, 26, 4)),
  P(1.24, pel=(.038, -.12, .868), hip=(-38, 2, 3), tr=(-24, 0, 5), hd=(11, 10), g=(.345, .145, 1.310), b=(.56, -.36, .75), e=(.02, .90, .43), fR=(.12, .21, 0, -6, 0), fL=(-.125, -.17, 0, 26, 3)),
  P(1.42, pel=(.022, .10, .845), hip=(-22, 6, 1), tr=(-20, 4, 3), hd=(6, 10), g=(.360, .330, 1.370), b=(.58, .02, .81), e=(-.32, .90, .28), fR=(.115, .48, .065, -3, -12), fL=(-.125, -.17, 0, 26, 24)),
  P(1.50, pel=(.005, .27, .800), hip=(-5, 11, -1), tr=(-2, 10, 0), hd=(2, 11), g=(.240, .720, 1.330), b=(.44, .72, .53), e=(-.55, .69, -.48), fR=(.11, .69, .02, -2, -8), fL=(-.125, -.17, 0, 26, 38), root=(.25,)),
  P(1.55, pel=(-.005, .345, .765), hip=(6, 13, -3), tr=(10, 15, -3), hd=(-1, 11), g=(.045, .860, 1.160), b=(.05, .995, -.06), e=(-.72, .0, -.69), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.17, 0, 27, 46), root=(.34,)),
  P(1.615, pel=(-.012, .385, .740), hip=(14, 15, -4), tr=(20, 19, -5), hd=(-4, 11), g=(-.160, .730, .910), b=(-.48, .70, -.53), e=(-.62, -.48, -.62), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.165, 0, 27, 50), root=(.40,)),
  P(1.73, pel=(-.015, .400, .726), hip=(19, 16, -4), tr=(25, 21, -6), hd=(-6, 12), g=(-.250, .560, .810), b=(-.74, .20, -.64), e=(-.42, -.88, .22), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.155, 0, 27, 51), root=(.43,)),
  P(1.98, pel=(-.013, .395, .736), hip=(18, 15, -4), tr=(23, 19, -5), hd=(-5, 9), g=(-.250, .565, .825), b=(-.74, .22, -.63), e=(-.42, -.88, .22), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.15, 0, 27, 50), root=(.44,)),
  P(2.48, pel=(-.010, .400, .752), hip=(14, 13, -3), tr=(18, 16, -4), hd=(-3, 7), g=(-.225, .590, .845), b=(-.68, .34, -.65), e=(-.48, -.87, .10), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.13, 0, 27, 46), root=(.45,)),
  H(2.98, STEP, pel=(-.005, .425, .835), hip=(-2, 7, -1), tr=(8, 9, -1), hd=(0, 7), g=(-.085, .770, .955), b=(-.30, .93, .06), e=(-.35, -.05, -.93), fL=(-.125, .16, .012, 25, 26)),
  H(3.48, STEP), H(3.72, STEP)]
SWP = [P(0),
  P(.45, pel=(.02, -.06, .865), hip=(-30, 4, 1), tr=(-14, 6, 2), hd=(6, 4), g=(.17, .285, 1.02), b=(.52, .52, .44), e=(.80, -.50, -.30), fR=(.12, .25, 0, -10, 4)),
  P(.95, pel=(.045, -.11, .815), hip=(-50, 6, 3), tr=(-34, 9, 4), hd=(14, 5), g=(.315, .010, .975), b=(.50, -.86, -.06), e=(.86, .50, .05), fR=(.13, .20, 0, -16, 10), fL=(-.135, -.17, 0, 24, 4)),
  P(1.32, pel=(.05, -.12, .795), hip=(-54, 7, 3), tr=(-39, 10, 4), hd=(17, 6), g=(.325, -.035, .965), b=(.36, -.93, -.08), e=(.93, .36, .04), fR=(.13, .19, 0, -16, 10), fL=(-.135, -.17, 0, 24, 2)),
  P(1.52, pel=(.035, .08, .785), hip=(-30, 9, 1), tr=(-31, 9, 2), hd=(9, 6), g=(.415, .150, .985), b=(.72, -.69, -.03), e=(.69, .72, .04), fR=(.15, .47, .05, -8, -10), fL=(-.135, -.17, 0, 24, 22), root=(.12,)),
  P(1.60, pel=(.015, .235, .752), hip=(-4, 11, 0), tr=(-13, 10, 0), hd=(3, 7), g=(.400, .560, 1.015), b=(.97, .24, .02), e=(-.24, .97, 0), fR=(.16, .66, .01, -4, -5), fL=(-.135, -.17, 0, 26, 36), root=(.26,)),
  P(1.655, pel=(.0, .305, .735), hip=(16, 12, -1), tr=(6, 11, -1), hd=(-1, 7), g=(.060, .880, 1.030), b=(.24, .97, .04), e=(-.97, .24, 0), fR=(.16, .70, 0, -3, 0), fL=(-.135, -.17, 0, 28, 42), root=(.33,)),
  P(1.72, pel=(-.012, .340, .725), hip=(32, 12, -2), tr=(24, 11, -2), hd=(-6, 7), g=(-.300, .690, 1.030), b=(-.78, .62, .06), e=(-.62, -.78, 0), fR=(.16, .70, 0, -3, 0), fL=(-.135, -.165, 0, 30, 46), root=(.38,)),
  P(1.84, pel=(-.020, .355, .722), hip=(42, 11, -3), tr=(35, 9, -3), hd=(-12, 6), g=(-.400, .370, 1.060), b=(-.90, -.40, .17), e=(.38, -.90, -.10), fR=(.16, .70, 0, -3, 0), fL=(-.135, -.16, 0, 31, 47), root=(.40,)),
  P(2.08, pel=(-.018, .352, .732), hip=(40, 10, -3), tr=(33, 8, -3), hd=(-11, 5), g=(-.340, .355, 1.075), b=(-.90, -.38, .20), e=(.38, -.90, -.10), fR=(.16, .70, 0, -3, 0), fL=(-.135, -.155, 0, 31, 46), root=(.41,)),
  P(2.60, pel=(-.014, .365, .750), hip=(34, 9, -2), tr=(27, 7, -2), hd=(-8, 4), g=(-.310, .400, 1.080), b=(-.93, -.20, .30), e=(.18, -.96, -.10), fR=(.15, .70, 0, -3, 0), fL=(-.135, -.13, 0, 30, 42), root=(.41,)),
  H(3.10, .43, pel=(-.005, .395, .835), hip=(6, 5, 0), tr=(12, 6, 0), hd=(-1, 4), g=(-.115, .735, 1.065), b=(-.56, .72, .42), e=(-.60, -.10, -.80), fL=(-.13, .14, .012, 26, 26)),
  H(3.60, .43), H(3.85, .43)]
THR = [P(0),
  P(.40, pel=(.01, -.07, .865), hip=(-26, 4, 1), tr=(-12, 5, 1), hd=(6, 4), g=(.115, .235, 1.09), b=(-.05, .97, .22), e=(.45, .20, -.87)),
  P(.88, pel=(.02, -.14, .815), hip=(-42, 5, 3), tr=(-28, 7, 3), hd=(12, 5), g=(.205, .010, 1.155), b=(-.13, .985, .10), e=(.93, .12, .35), fR=(.115, .22, 0, -8, 5), fL=(-.13, -.17, 0, 26, 2)),
  P(1.24, pel=(.022, -.155, .795), hip=(-46, 6, 3), tr=(-32, 8, 4), hd=(14, 6), g=(.215, -.040, 1.150), b=(-.13, .988, .08), e=(.90, .10, .42), fR=(.115, .20, 0, -8, 8), fL=(-.13, -.17, 0, 26, 0)),
  P(1.41, pel=(.010, .11, .775), hip=(-26, 10, 1), tr=(-20, 9, 1), hd=(7, 7), g=(.170, .250, 1.175), b=(-.10, .993, .06), e=(.94, .09, .33), fR=(.11, .52, .05, -4, -10), fL=(-.13, -.17, 0, 26, 26), root=(.18,)),
  P(1.49, pel=(.0, .345, .738), hip=(-8, 14, 0), tr=(-2, 13, 0), hd=(2, 8), g=(.055, .960, 1.190), b=(-.03, .998, .06), e=(.98, .03, .20), fR=(.105, .82, 0, -2, 0), fL=(-.13, -.17, 0, 28, 46), root=(.38,)),
  P(1.55, pel=(-.004, .425, .722), hip=(-1, 16, 0), tr=(8, 16, 0), hd=(-1, 9), g=(.012, 1.215, 1.185), b=(0, .998, .06), e=(.99, 0, .12), fR=(.105, .84, 0, -2, 0), fL=(-.13, -.165, 0, 28, 52), root=(.46,)),
  P(1.66, pel=(-.005, .445, .716), hip=(1, 16, 0), tr=(10, 17, 0), hd=(-2, 9), g=(.005, 1.260, 1.180), b=(0, .998, .06), e=(.99, 0, .12), fR=(.105, .84, 0, -2, 0), fL=(-.13, -.155, 0, 28, 53), root=(.49,)),
  P(2.00, pel=(-.004, .440, .722), hip=(0, 15, 0), tr=(9, 16, 0), hd=(-1, 7), g=(.006, 1.240, 1.178), b=(0, .998, .06), e=(.99, 0, .12), fR=(.105, .84, 0, -2, 0), fL=(-.13, -.15, 0, 28, 52), root=(.50,)),
  P(2.26, pel=(.004, .37, .758), hip=(-14, 9, 1), tr=(-6, 9, 1), hd=(3, 6), g=(.095, .740, 1.150), b=(-.05, .99, .12), e=(.70, .10, -.70), fR=(.107, .84, 0, -3, 4), fL=(-.13, -.12, 0, 27, 36), root=(.52,)),
  H(2.85, .57, pel=(0, .505, .845), g=(.03, .915, 1.08), b=(-.04, .90, .42), e=(.10, .42, -.90), fL=(-.125, .24, .012, 25, 26)),
  H(3.35, .57), H(3.60, .57)]
CLIPS = dict(Cut=CUT, Sweep=SWP, Thrust=THR)

def idle(t):
    w = 2 * np.pi * t / 4.; o = {q: None if G0[q] is None else np.array(G0[q], float) for q in KEYS}; br = np.sin(w); b2 = np.sin(w - .7); s = np.sin(w / 1 + 2)
    o['pel'] += (.006 * s, .004 * b2, .0055 * br); o['tr'] += (1.0 * s, -1.6 * br, 0); o['hip'] += (.6 * s, 0, .3 * s); o['g'] += (.004 * s, .004 * br, .010 * b2); o['b'] += (.012 * s, 0, .030 * np.sin(w - 1.1)); o['hd'] += (0, .8 * br); return o

idle.T = 4.; CLIPS = dict(Guard=idle, **CLIPS)
# The hands. A fist round a hilt is how they were made and how they rest; in the game's own file (`build.py ronin --bare`) every
# finger has its three joints and the thumb two, and what the fingers do is decided there (`hands()` in body.js)
KNUCKLE, THUMB = (1., 2.4, 4.), (.30, 1.35)
def palm(s):
    hd = nrm(J['hand' + s][1] - J['hand' + s][0]); g = nrm(np.cross(hd, V(0, 1, 0))); g = g if g[2] > 0 else -g; pn = np.cross(g, hd); return hd, g, -(pn if pn @ V(0, -1, 0) > 0 else -pn), J['hand' + s][1]
def finger(s, k):
    hd, g, back, C = palm(s); gk = g * (.027 - .0185 * k); return [C + gk + hd * a + back * b for a, b in ((-.030, .021), (.010, .025), (.031, .009), (.029, -.013), (.008, -.024), (-.010, -.020))], .0096 - .0009 * (k == 3)
def thumb(s): hd, g, back, C = palm(s); return [C + g * a + hd * b + back * c for a, b, c in ((.012, -.040, -.004), (.040, -.018, -.012), (.044, .006, -.020), (.030, .020, -.026))]
def joints(J):
    on = lambda q, x: lerp_path(q, 1001)[int(round(x / (len(q) - 1) * 1000))]
    for s in 'LR':
        for n, q, at in [(f'f{s}{k}', finger(s, k)[0], KNUCKLE) for k in range(4)] + [(f'th{s}', thumb(s), THUMB)]:
            P = [on(q, x) for x in at] + [q[-1]]; up = 'hand' + s
            for i in range(len(at)): J[f'{n}{i}'] = (P[i], P[i + 1], up); up = f'{n}{i}'
def build():
    PARTS.clear()
    # kimono torso
    prof = [(1.00, .146, .118, 2.2), (1.08, .134, .110, 2.2), (1.17, .142, .115, 2.3), (1.27, .168, .127, 2.4), (1.36, .195, .128, 2.6), (1.42, .196, .114, 2.6), (1.455, .150, .094, 2.3), (1.48, .080, .070, 2.), (1.51, .063, .062, 2.)]
    K = lerp_path([[z, a, b, p] for z, a, b, p in prof], 26)
    grid([ell((0, .003, k[0]), k[1], k[2], 40, k[3]) for k in K], 'kimono', lambda P: seg_w(P, ['hips', 'spine', 'chest', 'clavL', 'clavR', 'neck'], 4), us=5, vs=3)
    # crossed collar
    for sx, r in ((1, 1.), (-1, 1.02)):
        path = lerp_path([(-.066 * sx, .05, 1.515), (-.071 * sx, -.035, 1.494), (-.060 * sx, -.092 * r, 1.455), (-.036 * sx, -.118 * r, 1.418), (-.008 * sx, -.127 * r, 1.385), (.006 * sx, -.112 * r, 1.345)], 16)
        grid(tube(path, [(.021, .008)] * 16, 8, V(0, 1, .4)), 'collar', lambda P: seg_w(P, ['chest', 'neck', 'spine'], 4), us=1, vs=4, caps=(True, True))
    # what is under the hat: nothing you can see. No face is modelled, on purpose
    grid([ell((0, -.004 - .006 * t, z), w_, d_, 26) for t, z, w_, d_ in ((0, 1.44, .060, .062), (.3, 1.54, .062, .070), (.6, 1.60, .078, .100), (.8, 1.68, .088, .108), (1, 1.78, .080, .096), (1, 1.83, .03, .03))], 'void', lambda P: seg_w(P, ['neck', 'head', 'chest'], 4), caps=(True, True))
    S = []
    for z, r, f in lerp_path([(1.432, .118, .118), (1.458, .146, .142), (1.488, .134, .136), (1.515, .098, .104), (1.542, .088, .108), (1.580, .090, .124), (1.625, .089, .128), (1.655, .084, .117)], 34):
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False); fold = .0065 * np.sin(z * 150 + 2.6 * np.sin(a * 2 + 1) + np.sin(a * 3)) + .0035 * np.sin(a * 5 + z * 60)
        S.append(np.stack([np.sin(a) * (r + fold), -np.cos(a) * (np.where(np.cos(a) > 0, f, r + .012) + fold) - .006, z + .010 * np.cos(a) * smooth(1.49, 1.58, z) + .008 * np.sin(a * 3 + z * 9)], 1))
    grid(S, 'scarf', lambda P: {'head': smooth(1.52, 1.58, P[:, 2]), 'neck': smooth(1.465, 1.52, P[:, 2]) * (1 - smooth(1.52, 1.58, P[:, 2])), 'chest': 1 - smooth(1.465, 1.52, P[:, 2])}, us=4, vs=1.2)
    # a long tail of hair, out from under the hat
    hc = [J[b][0] for b in CHAINS['hair'][0]] + [J[CHAINS['hair'][0][-1]][1]]
    grid(tube(lerp_path(hc, 18), [(r, r * .8) for r in np.interp(np.linspace(0, 1, 18), [0, .1, .35, .7, 1], [.018, .024, .036, .027, .003])], 14, disp=lambda t, a: .0035 * np.sin(a * 6 + t * 5)), 'hair', lambda P: seg_w(P, ['head'] + CHAINS['hair'][0], 5), us=3, vs=1, caps=(True, True))
    # the hat: a huge deep straw cone, tipped forward, its edge broken by weather
    a = np.linspace(0, 2 * np.pi, 96, endpoint=False); top, und = [], []; e = np.zeros(96)
    for c_, w_, d_ in ((.55, .10, .030), (2.3, .06, .022), (3.6, .16, .018), (4.9, .07, .034), (5.7, .05, .016)): e += d_ * np.exp(-((a - c_) / w_) ** 2)
    e += .005 * np.sin(a * 23) + .004 * np.sin(a * 41 + 1)
    for t in np.linspace(0, 1, 16):
        r = HAT[0] * t + .010 - e * smooth(.8, 1, t); sag = (.016 * np.sin(a * 2 + .7) + .008 * np.sin(a * 5)) * t ** 2; x_ = np.sin(a) * r; y_ = -np.cos(a) * r; z = HAT[1] - HAT[2] * t ** 1.10 + sag + y_ * HAT[3]
        top.append(np.stack([x_, y_ - .012, z], 1)); und.append(np.stack([x_, y_ - .012, z - .013 + .006 * t], 1))
    hw = lambda P: {'head': np.ones(len(P))}
    grid(top, 'straw', hw, us=11, vs=1.4, caps=(True, False), flip=True); grid(und, 'strawin', hw, us=11, vs=1.4, col=np.full((16, 96), .22)); grid([top[-1], und[-1]], 'straw', hw, us=11, vs=.05, flip=True)
    for t_ in (.36, .70):                                                     # two stitched hoops
        k = int(round(t_ * 15)); q = top[k] + V(0, 0, .003); grid([q + V(0, 0, 0), q * V(1.012, 1.012, 1) + V(0, 0, .003), q * V(1.026, 1.026, 1) - V(0, 0, .009)], 'cord', hw, flip=True)
    grid([np.stack([np.sin(a) * r, -np.cos(a) * r - .012, np.full(96, HAT[1] + z)], 1) for r, z in ((.066, -.036), (.071, -.022), (.036, .012), (.004, .022))], 'straw', hw, us=5, vs=.3)
    for sx in (1, -1): grid(tube(lerp_path([(.125 * sx, -.02, 1.76), (.105 * sx, -.05, 1.66), (.074 * sx, -.085, 1.565), (0, -.122, 1.535)], 12), [.0038] * 12, 6), 'cord', hw)

    # sleeves: wide, bagging under the forearm
    for s, x in (('L', 1), ('R', -1)):
        A, E, Wr = J['arm' + s][0], J['fore' + s][0], J['fore' + s][1]; mid = E + (Wr - E) * .62
        path = lerp_path([A - V(.05 * x, 0, -.005), A + (E - A) * .15, A + (E - A) * .6, E, E + (mid - E) * .5, mid], 26)
        R = []
        for i, p in enumerate(tube(path, [(1, 1)] * 26, 26)):
            t = i / 25; c = path[i]; d = p - c; down = np.clip(-nrm(d)[:, 2], 0, 1); ang = np.linspace(0, 2 * np.pi, 26, endpoint=False)
            r = np.interp(t, [0, .15, .45, .7, 1], [.058, .066, .060, .066, .074]); bag = .105 * smooth(.45, .95, t) * down ** 1.6
            f = .0045 * np.sin(t * 34 + 1.4 * np.sin(ang + x)) * smooth(.1, .3, t) + .003 * np.sin(ang * 4 + t * 9)
            R.append(c + nrm(d) * (r + f)[:, None] + V(0, 0, -1) * bag[:, None])
        def sw(P, s=s, E=E, mid=mid):
            W = seg_w(P, ['clav' + s, 'arm' + s, 'fore' + s], 5); ax = nrm(mid - E); al = (P - E) @ ax; off = np.linalg.norm(P - E - np.outer(al, ax), axis=1); k = smooth(.075, .16, off) * smooth(-.02, .06, al)
            for b in W: W[b] = W[b] * (1 - k)
            W['slv' + s + '0'] = k; return W
        grid(R, 'coat', sw, us=3, vs=3); IN = np.array(R[14:]); grid(np.array([c + (r - c) * .96 for c, r in zip(path[14:], IN)]), 'lining', sw, us=2, vs=2, flip=True, col=np.full((12, 26), .5))
        # wrapped forearm with a small plate
        fp = lerp_path([E + (Wr - E) * .1, E + (Wr - E) * .5, Wr + (Wr - E) * .02], 12)
        grid(tube(fp, np.interp(np.linspace(0, 1, 12), [0, .35, 1], [.045, .046, .031]), 16, disp=lambda t, a: .0014 * np.sin(t * 60 + a)), 'wrap', lambda P, s=s: seg_w(P, ['fore' + s, 'hand' + s], 6), us=2, vs=4)
        # hand: a fist closed round the hilt
        hd = nrm(J['hand' + s][1] - J['hand' + s][0]); g = nrm(np.cross(hd, V(0, 1, 0))); g = g if g[2] > 0 else -g; pn = np.cross(g, hd)     # thumb side, back of hand
        pn = pn if (pn @ V(0, -1, 0)) * 1 > 0 else -pn; C = J['hand' + s][1]; w = lambda P, s=s: {'hand' + s: np.ones(len(P))}; W0 = J['hand' + s][0]
        # palm behind the grip on the back-of-hand side, knuckles past it, fingers curling round to the palm side
        back = -pn
        for k in range(4):
            q, r = finger(s, k); jn = [f'f{s}{k}{i}' for i in range(3)]; x = np.linspace(0, 5, 18)
            on = [smooth(c - .38, c + .38, x) if jn[0] in J else 0 * x for c in KNUCKLE] + [0 * x]; rows = lambda v: np.r_[np.repeat(v, 9), v[0], v[-1]]
            grid(tube(lerp_path(q, 18), r * (np.interp(x / 5, [0, .85, 1], [1.05, .92, .55]) + .20 * np.exp(-((x / 5 - .38) / .07) ** 2) + .16 * np.exp(-((x / 5 - .66) / .06) ** 2) - .08), 9, g), 'bind', {'hand' + s: rows(1 - on[0]), **({n: rows(on[i] - on[i + 1]) for i, n in enumerate(jn)} if jn[0] in J else {})}, caps=(True, True))
        grid(tube(lerp_path([W0 - hd * .012, W0 + hd * .02 + back * .004, C - hd * .022 + back * .012, C + hd * .004 + back * .017], 9), [(.024, .021), (.028, .020), (.034, .018), (.039, .017), (.041, .016), (.042, .015), (.041, .0135), (.039, .012), (.036, .009)], 14, back), 'bind', w, caps=(True, True))
        x = np.linspace(0, 3, 13); on = [smooth(c - .35, c + .35, x) if f'th{s}0' in J else 0 * x for c in THUMB] + [0 * x]; rows = lambda v: np.r_[np.repeat(v, 9), v[0], v[-1]]
        grid(tube(lerp_path(thumb(s), 13), np.interp(x / 3, [0, .4, .9, 1], [.016, .0115, .010, .005]), 9, back), 'bind', {'hand' + s: rows(1 - on[0]), **({f'th{s}{i}': rows(on[i] - on[i + 1]) for i in range(2)} if f'th{s}0' in J else {})}, caps=(True, True))

    # breastplate: laced lames, stepping out as they go down
    R = []; n = 48; m = 6
    for i in range(m):
        t0, t1 = i / m, (i + 1) / m
        for e, t in ((0, t0), (1, t1)):
            z = 1.375 - .325 * t; rx = np.interp(t, [0, .35, .75, 1], [.186, .196, .158, .168]) + .006 * e; ry = np.interp(t, [0, .35, .75, 1], [.128, .143, .130, .136]) + .006 * e
            p = ell((0, 0, z), rx, ry, n, 2.5); an = np.linspace(0, 2 * np.pi, n, endpoint=False); p[:, 2] += (1 - smooth(0, .4, t)) * (-.050 * np.abs(np.sin(an)) ** 2 + .012 * np.abs(np.cos(an))); R.append(p)
    grid(R, 'lame', lambda P: seg_w(P, ['spine', 'chest', 'hips'], 4), us=12, vs=6, flip=True)
    grid([ell((0, 0, z), rx, ry, n, 2.5) + np.outer(-.050 * np.abs(np.sin(an)) ** 2 + .012 * np.abs(np.cos(an)), V(0, 0, 1)) for z, rx, ry in ((1.372, .188, .130), (1.386, .194, .136), (1.392, .188, .130), (1.383, .174, .118))], 'iron', lambda P: seg_w(P, ['chest', 'spine'], 4), flip=True)
    for sx in (1, -1):
        grid(tube(lerp_path([(.098 * sx, -.118, 1.355), (.112 * sx, -.108, 1.42), (.118 * sx, -.01, 1.487), (.110 * sx, .09, 1.43), (.098 * sx, .122, 1.36)], 18), [(.028, .009)] * 18, 10, V(sx, 0, .2)), 'leather', lambda P: seg_w(P, ['chest', 'clavL', 'clavR'], 4), caps=(True, True), vs=2)
    # shoulder guard, his left only: he lost the other
    R = []
    for i in range(6):
        for e in (0, 1):
            t = (i + e) / 6; a = np.linspace(-1.25, 1.25, 18); r = .088 + .007 * e + .012 * t; c = V(.226 + .118 * t, .008, 1.468 - .165 * t); ou = nrm(V(.78, 0, .62)); dn = nrm(V(.62, 0, -.78))
            R.append(np.array([c + ou * (r * np.cos(b) - .028) + V(0, 1, 0) * r * 1.16 * np.sin(b) for b in a]))
    R = np.array(R); w = lambda P: {'armL': np.full(len(P), .62), 'clavL': np.full(len(P), .38)}
    grid(R, 'lame', w, closed=False, us=6, vs=6, flip=True)
    grid([R[0] + V(-.012, 0, .010), R[0] + V(.004, 0, .014), R[0]], 'iron', w, closed=False, flip=True)
    # sash and the empty scabbards
    grid([ell((0, 0, z), .159 + .006 * np.sin(z * 210), .134 + .006 * np.sin(z * 210), 40, 2.4) for z in np.linspace(1.00, 1.085, 14)], 'sash', lambda P: seg_w(P, ['hips', 'spine'], 4), us=5, vs=1)
    for off, L, r in ((0, .74, .0195), (1, .50, .017)):
        p0 = V(.150 + .022 * off, -.135 + .02 * off, 1.075 + .012 * off); d = nrm(V(.20, .86, -.46) + V(0, 0, .10) * off); P = [p0 + d * L * t + V(0, 0, -.045) * (t * (1 - t)) * 4 * .5 for t in np.linspace(-.02, 1, 22)]
        grid(tube(P, [(r * .72, r)] * 20 + [(r * .62, r * .85), (r * .3, r * .4)], 14, V(0, 0, 1)), 'saya', lambda P: {'hips': np.ones(len(P))}, caps=(True, True), vs=1)
        if off:
            Q = [p0 - d * t for t in np.linspace(.02, .17, 10)]; grid(tube(Q, [(.0125, .0155)] * 10, 12, V(0, 0, 1)), 'ito', lambda P: {'hips': np.ones(len(P))}, caps=(True, True), us=1, vs=3)
        grid(tube([p0 + d * t for t in (.0, .004, .012, .016)], [(.014, .018), (r * .9, r * 1.2), (r * .9, r * 1.2), (.014, .018)], 14, V(0, 0, 1)), 'iron', lambda P: {'hips': np.ones(len(P))})

    # hanging lames over the hips
    for deg, half, bn in ((0, 17, 'tasF'), (52, 17, 'tasL'), (-52, 17, 'tasR'), (180, 26, 'tasK')):
        R = []
        for i in range(4):
            for e in (0, 1):
                t = (i + e) / 4; b = np.radians(np.linspace(deg - half, deg + half, 12)); R.append(np.stack([np.sin(b) * (.180 + .030 * t + .007 * e), -np.cos(b) * (.148 + .036 * t + .007 * e), 1.035 - .20 * t + .008 * np.cos((b - np.radians(deg)) * 5)], 1))
        grid(R, 'lame', lambda P, bn=bn: {bn + '0': smooth(1.04, 1.0, P[:, 2]), 'hips': 1 - smooth(1.04, 1.0, P[:, 2])}, closed=False, us=3 * half / 17, vs=4, flip=True)
    # coat tails: split at the front and back, torn along the hem
    names = [n for _, n in COAT]
    for lo, hi, idx in ((-172, -36, (0, 1, 2)), (36, 172, (5, 4, 3))):
        nn = 34; mm = 22; R = []; C0 = []; b = np.linspace(lo, hi, nn); hem = .53 + .035 * np.sin(b * .21) + .022 * rng.random(nn) + .02 * (np.abs(b) > 120)
        for i in range(mm):
            t = i / (mm - 1); aa = np.radians(b); drop = hem * t; pl = (.006 + .020 * t) * np.sin(b * .33) * smooth(0, .3, t); R.append(np.stack([np.sin(aa) * (.160 + .108 * t + pl), -np.cos(aa) * (.128 + .122 * t + pl), 1.035 - drop], 1)); C0.append(np.full(nn, 1 - .55 * t ** 2.2) * (.92 + .08 * np.sin(b * .33)))
        def cw(P, idx=idx):
            deg = np.degrees(np.arctan2(P[:, 0], -P[:, 1])); W = {}; D = np.array([COAT[k][0] for k in idx], float); o = np.argsort(D); D = D[o]; nm = [names[idx[k]] for k in o]
            pos = np.interp(deg, D, np.arange(3)); h = np.clip((1.02 - P[:, 2]) / .185, -1, 2.999); top = smooth(0, -.12, h) if False else np.clip(1 - (h + .08) / .3, 0, 1); hh = np.clip(h - .5, 0, 1.999)
            for k in range(3):
                wa = np.clip(1 - np.abs(pos - k), 0, 1)
                for q in range(3): W[f'{nm[k]}{q}'] = wa * np.clip(1 - np.abs(hh - q), 0, 1) * (1 - top)
            W['hips'] = top; return W
        grid(R, 'coat', cw, closed=False, us=3, vs=4, col=C0, flip=True)
    # scarf tails
    for n, wd in (('scL', .052), ('scR', .044)):
        c = [J[b][0] for b in CHAINS[n][0]] + [J[CHAINS[n][0][-1]][1]]; p = lerp_path(c, 20); R = []
        for i, q in enumerate(p):
            t = i / 19; s_ = np.linspace(-1, 1, 7); R.append(np.stack([q[0] + s_ * wd * (.45 + .55 * smooth(0, .3, t)), q[1] + .009 * np.sin(s_ * 5 + t * 6), q[2] - .02 * (t > .97) * rng.random(7)], 1))
        grid(R, 'scarf', lambda P, n=n: seg_w(P, ['chest'] + CHAINS[n][0], 5), closed=False, us=1, vs=3)

    # legs: baggy to the knee, gathered into wrapped shins
    grid([ell((0, .0, z), rx, ry, 32, 2.4) for z, rx, ry in ((1.03, .152, .120), (.97, .166, .134), (.91, .172, .138), (.86, .160, .125), (.835, .12, .08))], 'hakama', lambda P: seg_w(P, ['hips', 'thighL', 'thighR'], 4), us=4, vs=1, caps=(False, True), flip=True)
    for s, x in (('L', 1), ('R', -1)):
        T, Kn, An = J['thigh' + s][0], J['shin' + s][0], J['shin' + s][1]; p = lerp_path([T + V(.0, 0, -.02), T + (Kn - T) * .35, T + (Kn - T) * .75, Kn, Kn + (An - Kn) * .16, Kn + (An - Kn) * .27], 26)
        R = tube(p, np.interp(np.linspace(0, 1, 26), [0, .2, .5, .75, .92, 1], [.092, .108, .112, .108, .088, .058])[:, None] * V(1, 1.05), 32, V(0, 1, 0), lambda t, a: (.010 * np.sin(a * 8) * (1 - smooth(.2, .9, t) * .5) + .006 * np.sin(t * 42 + 2 * np.sin(a * 2)) * smooth(.45, .8, t)))
        grid(R, 'hakama', lambda P, s=s: seg_w(P, ['hips', 'thigh' + s, 'shin' + s], 6), us=4, vs=3)
        sp = lerp_path([Kn + (An - Kn) * .2, Kn + (An - Kn) * .5, An + V(0, 0, .01)], 14); sh = lambda P, s=s: seg_w(P, ['shin' + s, 'foot' + s], 7)
        grid(tube(sp, np.interp(np.linspace(0, 1, 14), [0, .35, 1], [.055, .056, .038]), 18, disp=lambda t, a: .0016 * np.sin(t * 70 + a)), 'wrap', sh, us=2, vs=6)
        R = []
        for i, q in enumerate(sp[1:12]):
            t = i / 10; b = np.linspace(-1.15, 1.15, 17); r = np.interp(t, [0, .3, 1], [.069, .069, .052]); rib = .0035 * np.abs(np.sin(b * 5.5)); R.append(np.stack([q[0] + np.sin(b) * (r + rib), q[1] - np.cos(b) * (r + rib) * 1.06, np.full(17, q[2]) + .018 * np.cos(b * 1.3) * (1 - t)], 1))
        grid(R, 'iron', sh, closed=False, flip=True)
        # foot: split-toe sock on a straw sandal
        F_ = []; so = []; L = [(.062, .020, .030), (.050, .030, .046), (.015, .034, .058), (-.03, .037, .050), (-.075, .043, .036), (-.12, .047, .027), (-.16, .044, .022), (-.188, .030, .016), (-.197, .008, .008)]
        for y, w_, h in lerp_path(L, 22):
            a = np.linspace(0, 2 * np.pi, 18, endpoint=False); cx = np.interp(y, [-.2, .06], [.129, .113]) * x; zz = np.sin(a); F_.append(np.stack([cx + np.cos(a) * w_, np.full(18, y), .014 + h + h * np.where(zz < 0, zz * .98, zz)], 1))
        fw = lambda P, s=s: {'toe' + s: smooth(-.09, -.135, P[:, 1]), 'foot' + s: (1 - smooth(-.09, -.135, P[:, 1])) * (1 - smooth(.075, .11, P[:, 2])), 'shin' + s: (1 - smooth(-.09, -.135, P[:, 1])) * smooth(.075, .11, P[:, 2])}
        grid(F_, 'tabi', fw, caps=(True, True), us=2, vs=3)
        a = np.linspace(0, 2 * np.pi, 28, endpoint=False); ox = np.interp(-np.cos(a) * .137 - .068, [-.2, .06], [.129, .113]) * x; o = lambda k, z: np.stack([ox + np.sin(a) * .050 * k * np.interp(-np.cos(a), [-1, 1], [1.02, .8]), -np.cos(a) * .137 * k - .068, np.full(28, z)], 1)
        grid([o(.9, .001), o(1, .004), o(1, .014), o(.9, .017)], 'straw', fw, caps=(True, True), us=6, vs=.3)
        for q in ([(-.045, -.03, .02), (-.03, -.055, .075), (.0, -.13, .058), (.03, -.055, .075), (.045, -.03, .02)], [(-.036, .03, .06), (-.02, -.01, .115), (.02, -.01, .115), (.036, .03, .06)]):
            grid(tube(lerp_path([(c[0] + .118 * x, c[1], c[2]) for c in q], 12), [.0045] * 12, 7), 'cord', fw)

    # the sword, along +g from the fist; built flat then turned into place
    g = GRIP0; e = nrm(ARM_D); sd = np.cross(g, e); O = J['handR'][1]; T_ = lambda a, b, c: O + g * a + e * b + sd * c          # a along the blade, b toward the edge, c sideways
    sw = lambda P: {'sword': np.ones(len(P))}
    curve = lambda a: -.020 * ((a - .06) / .72) ** 2 * (1 if a > .06 else 0)
    R = []
    for a_ in np.linspace(.062, .800, 34):
        tip = smooth(.755, .800, a_); h = .0155 - .003 * (a_ - .06) / .74; k = curve(a_); eb = k + h; bb = k - h + 2 * h * .92 * tip ** 1.5
        th = .0034 * (1 - .75 * tip); mid_ = bb + (eb - bb) * .42; R.append([T_(a_, eb, 0), T_(a_, mid_, th), T_(a_, bb + .001, th * .8), T_(a_, bb, 0), T_(a_, bb + .001, -th * .8), T_(a_, mid_, -th)])
    grid(R, 'blade', sw, us=1, vs=1, caps=(True, True))
    grid(tube([T_(t, curve(t), 0) for t in (.05, .062, .078, .082)], [(.006, .0155), (.0066, .0165), (.0062, .0160), (.004, .0150)], 12, e), 'gold', sw, caps=(True, True))
    b = np.linspace(0, 2 * np.pi, 32, endpoint=False); G = lambda a_, k: np.array([T_(a_, np.sin(q) * (.037 + .0022 * np.cos(4 * q)) * k, np.cos(q) * (.035 + .0022 * np.cos(4 * q)) * k) for q in b])
    grid([G(.043, .2), G(.0425, .92), G(.044, 1), G(.049, 1), G(.0505, .92), G(.050, .2)], 'iron', sw, caps=(True, True))
    hp = [T_(t, -.004 * ((t + .1) / .15) ** 2, 0) for t in np.linspace(.041, -.235, 26)]
    grid(tube(hp, [(.0125 - .001 * np.sin(np.pi * i / 25), .0165 - .0022 * np.sin(np.pi * i / 25)) for i in range(26)], 16, e), 'ito', sw, us=2, vs=9, caps=(True, True))
    grid(tube([T_(t, -.003, 0) for t in (-.222, -.225, -.240, -.246)], [(.0135, .0175), (.0145, .0185), (.014, .018), (.008, .012)], 14, e), 'iron', sw, caps=(True, True))
    return PARTS


def hat_check(name):
    """how deep the blade, hilt or arms ever go into the hat, in mm: (depth, time, what)"""
    worst = (0, 0, '')
    for i, (X, R) in enumerate(solve.run(sys.modules[__name__], name)):
        pts = [('blade', X['sword'] + R['sword'] @ (GRIP0 * q)) for q in np.linspace(-.23, .80, 40)]
        for s in 'LR': pts += [('arm' + s, X['fore' + s] + (X['hand' + s] - X['fore' + s]) * q) for q in np.linspace(0, 1, 8)] + [('fist' + s, X['hand' + s] + R['hand' + s] @ (J['hand' + s][1] - J['hand' + s][0]))]
        for w, p in pts:
            q = R['head'].T @ (p - X['head']) + J['head'][0]; r = np.hypot(q[0], q[1] + .012); pad = {'b': .012, 'a': .045, 'f': .035}[w[0]]
            if r > HAT[0]: continue
            h = HAT[1] - HAT[2] * (r / HAT[0]) ** 1.10 + q[1] * HAT[3]; d = pad + .006 - abs(q[2] - h)
            if d > worst[0]: worst = (round(d * 1000), round(i / solve.FPS, 2), w)
    return worst
if __name__ == '__main__':
    import ronin
    for c in CLIPS: print(c, ronin.hat_check(c))
