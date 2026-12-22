# anim.py - how he moves. Poses are written in his own frame (x his right, y forward, z up) and
# solved to every bone: hips lead, the trunk follows, the blade comes last. Cloth is simulated.
import numpy as np
from geo import J, CHAINS, V, nrm, GRIP0, smooth
FPS = 60; M = np.diag([-1., -1., 1.])                     # his frame -> model space
def rot(ax, deg):
    a = np.radians(deg); x, y, z = nrm(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def euler(yaw, pitch, roll): return rot((0, 0, 1), yaw) @ rot((1, 0, 0), -pitch) @ rot((0, 1, 0), roll)       # +yaw turns left, +pitch bows forward, +roll leans right
def frame(d, ref): x = nrm(d); y = nrm(ref - x * (ref @ x)); return np.stack([x, y, np.cross(x, y)], 1)

# a pose: pel (x,y,z), hip (yaw,pitch,roll), tr trunk relative to hips, hd head yaw/pitch in the world,
# fL/fR ball of foot (x,y,z) yaw heel-lift, g right-hand grip, b blade direction, e edge direction
G0 = dict(pel=(0, -.02, .885), hip=(-14, 3, 0), tr=(4, 5, 0), hd=(0, 4), fR=(.115, .27, 0, -4, 2), fL=(-.125, -.17, 0, 24, 16), g=(.015, .375, 1.055), b=(-.03, .84, .54), e=(0, .54, -.84), root=(0,))
def P(t, **k): d = {**G0, **k}; return t, d
KEYS = ('pel', 'hip', 'tr', 'hd', 'fR', 'fL', 'g', 'b', 'e', 'root')
LEAD = dict(pel=.05, hip=.07, tr=.035, hd=.05, root=.05)                       # seconds each layer runs ahead of the blade
def pchip(t, y, x):
    t = np.asarray(t, float); y = np.asarray(y, float); h = np.diff(t)[:, None]; d = np.diff(y, axis=0) / h; m = np.zeros_like(y)
    s = d[1:] * d[:-1] > 0; w1 = 2 * h[1:] + h[:-1]; w2 = h[1:] + 2 * h[:-1]
    with np.errstate(divide='ignore', invalid='ignore'): m[1:-1] = np.where(s, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0)
    x = np.clip(x, t[0], t[-1]); i = np.clip(np.searchsorted(t, x, 'right') - 1, 0, len(t) - 2); hh = t[i + 1] - t[i]; u = (x - t[i]) / hh
    return (2 * u**3 - 3 * u**2 + 1) * y[i] + (u**3 - 2 * u**2 + u) * hh * m[i] + (-2 * u**3 + 3 * u**2) * y[i + 1] + (u**3 - u**2) * hh * m[i + 1]

STEP = .46
def home(d, **k):                                                              # the guard again, d metres further on
    o = {q: list(G0[q]) for q in KEYS}
    for q in ('pel', 'fR', 'fL', 'g'): o[q][1] += d
    o['root'] = (d,); o.update(k); return o
def H(t, d, **k): return t, home(d, **k)
CUT = [P(0),
  P(.42, pel=(.015, -.07, .905), hip=(-20, 0, 1), tr=(-6, -1, 2), hd=(0, 3), g=(.10, .27, 1.42), b=(.02, .28, .96), e=(0, .96, -.28), fR=(.115, .25, 0, -4, 0), fL=(-.125, -.17, 0, 24, 9)),
  P(.86, pel=(.03, -.10, .915), hip=(-30, -3, 3), tr=(-16, -7, 5), hd=(4, 4), g=(.135, .105, 1.655), b=(.18, -.62, .76), e=(.10, .78, .62), fR=(.12, .22, 0, -5, 0), fL=(-.125, -.17, 0, 26, 4)),
  P(1.22, pel=(.03, -.105, .895), hip=(-33, -3, 3), tr=(-19, -9, 6), hd=(5, 5), g=(.145, .085, 1.650), b=(.20, -.76, .62), e=(.10, .64, .76), fR=(.12, .21, 0, -5, 0), fL=(-.125, -.17, 0, 26, 3)),
  P(1.40, pel=(.02, .10, .865), hip=(-20, 4, 1), tr=(-12, 0, 3), hd=(3, 6), g=(.125, .215, 1.665), b=(.17, -.50, .85), e=(.10, .86, .50), fR=(.115, .48, .065, -3, -12), fL=(-.125, -.17, 0, 26, 24)),
  P(1.485, pel=(.005, .27, .815), hip=(-4, 9, -1), tr=(4, 9, 0), hd=(1, 7), g=(.065, .565, 1.555), b=(.09, .60, .80), e=(-.12, .80, -.60), fR=(.11, .69, .02, -2, -8), fL=(-.125, -.17, 0, 26, 38), root=(.25,)),
  P(1.535, pel=(-.005, .345, .775), hip=(6, 13, -3), tr=(12, 15, -3), hd=(-1, 8), g=(-.02, .790, 1.235), b=(-.09, .985, .10), e=(-.42, .05, -.90), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.17, 0, 27, 46), root=(.34,)),
  P(1.60, pel=(-.012, .385, .745), hip=(13, 15, -4), tr=(18, 20, -5), hd=(-3, 9), g=(-.135, .705, .915), b=(-.36, .74, -.57), e=(-.62, -.28, -.74), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.165, 0, 27, 50), root=(.40,)),
  P(1.71, pel=(-.015, .400, .728), hip=(18, 16, -4), tr=(23, 22, -6), hd=(-5, 10), g=(-.225, .565, .800), b=(-.66, .28, -.70), e=(-.52, -.85, .02), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.155, 0, 27, 51), root=(.43,)),
  P(1.95, pel=(-.013, .395, .738), hip=(17, 15, -4), tr=(21, 20, -5), hd=(-4, 7), g=(-.225, .570, .815), b=(-.66, .30, -.69), e=(-.52, -.85, .02), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.15, 0, 27, 50), root=(.44,)),
  P(2.45, pel=(-.010, .400, .752), hip=(14, 13, -3), tr=(18, 17, -4), hd=(-3, 5), g=(-.215, .585, .835), b=(-.62, .38, -.69), e=(-.56, -.83, .05), fR=(.11, .74, 0, -2, 0), fL=(-.125, -.13, 0, 27, 46), root=(.45,)),
  H(2.95, STEP, pel=(-.005, .425, .835), hip=(-2, 7, -1), tr=(8, 9, -1), hd=(0, 4), g=(-.085, .770, .955), b=(-.30, .93, .06), e=(-.35, -.05, -.93), fL=(-.125, .16, .012, 25, 26)),
  H(3.45, STEP), H(3.70, STEP)]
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

def sample(keys, t):
    T = [k[0] for k in keys]; o = {}
    for q in KEYS: o[q] = pchip(T, [np.atleast_1d(k[1][q]) for k in keys], np.clip(t + LEAD.get(q, 0) * float(smooth(0, .15, t)), 0, T[-1]))
    return o
def idle(t):
    w = 2 * np.pi * t / 4.; o = {q: np.array(G0[q], float) for q in KEYS}; br = np.sin(w); b2 = np.sin(w - .7); s = np.sin(w / 1 + 2)
    o['pel'] += (.006 * s, .004 * b2, .0055 * br); o['tr'] += (1.0 * s, -1.6 * br, 0); o['hip'] += (.6 * s, 0, .3 * s); o['g'] += (.004 * s, .004 * br, .010 * b2); o['b'] += (.012 * s, 0, .030 * np.sin(w - 1.1)); o['hd'] += (0, .8 * br); return o

ARM = {s: (np.linalg.norm(J['arm' + s][1] - J['arm' + s][0]), np.linalg.norm(J['fore' + s][1] - J['fore' + s][0]), np.linalg.norm(J['hand' + s][1] - J['hand' + s][0])) for s in 'LR'}
LEG = {s: (np.linalg.norm(J['thigh' + s][1] - J['thigh' + s][0]), np.linalg.norm(J['shin' + s][1] - J['shin' + s][0])) for s in 'LR'}
over = {}
def two(a, c, l1, l2, pole, tag):
    d = c - a; L = np.linalg.norm(d); mx = (l1 + l2) * .9985
    if L > mx: over[tag] = max(over.get(tag, 0), L - mx); c = a + d / L * mx; L = mx
    x = (l1**2 - l2**2 + L**2) / (2 * L); u = nrm(c - a); p = nrm(pole - u * (pole @ u)); return a + u * x + p * np.sqrt(max(l1**2 - x**2, 1e-6)), c
def solve(o):
    """-> {bone: (head position, 3x3 rotation taking rest to posed)} in model space, cloth left out"""
    R = {}; X = {}
    def put(b, pos, r): X[b] = pos; R[b] = r
    def follow(b, p, r=None): r = R[p] if r is None else r; put(b, X[p] + R[p] @ (J[b][0] - J[p][0]), r)
    hipR = M @ euler(*o['hip']) @ M; put('root', M @ V(0, o['root'][0], 0), np.eye(3)); put('hips', M @ o['pel'], hipR)
    tr = o['tr']; half = M @ euler(*(tr * .45)) @ M; full = M @ euler(*tr) @ M; follow('spine', 'hips', hipR @ half); follow('chest', 'spine', hipR @ full)
    hd = M @ euler(o['hd'][0], o['hd'][1], 0) @ M; ch = R['chest']; U, _, Vt = np.linalg.svd(ch + hd); follow('neck', 'chest', U @ Vt); follow('head', 'neck', hd)
    blade = nrm(M @ o['b']); edge = M @ o['e']; edge = nrm(edge - blade * (edge @ blade)); gr = M @ o['g']; F0 = frame(GRIP0, nrm(J['handR'][1] - J['handR'][0])); SW = frame(blade, edge) @ F0.T
    for s, sx in (('R', -1), ('L', 1)):
        c = gr if s == 'R' else gr - blade * .165 - edge * .006; l1, l2, lh = ARM[s]; cl = 'clav' + s
        sh0 = X['chest'] + ch @ (J['arm' + s][0] - J['chest'][0]); cp = X['chest'] + ch @ (J[cl][0] - J['chest'][0]); reach = nrm(c - sh0); d0 = nrm(sh0 - cp); amt = .30 * float(smooth(.30, .62, np.linalg.norm(c - sh0))) + .16 * max(0., reach[2])
        d1 = nrm(d0 + reach * amt); follow(cl, 'chest', frame(d1, ch[:, 2]) @ frame(d0, ch[:, 2]).T @ ch); a = X[cl] + R[cl] @ (J['arm' + s][0] - J[cl][0])
        pole = ch @ nrm(V(.50 * sx, .26, -.90)); 
        if reach[2] > .1: pole = nrm(pole + ch @ V(.35 * sx, -.45, .35) * min(1, reach[2] * 1.6))
        hdv = -edge
        for _ in range(5):
            w = c - hdv * lh; el, w2 = two(a, w, l1, l2, pole, 'arm' + s); f = nrm(w2 - el); k = np.clip(f @ blade, -.55, .55); pr = nrm(f - blade * (f @ blade)); hdv = nrm(pr * np.sqrt(1 - k * k) + blade * k)
        el, w2 = two(a, c - hdv * lh, l1, l2, pole, 'arm' + s)
        rest = nrm(V(0, 1, -.35)); fa = lambda b, d, ref: put(b[0], b[1], frame(d, ref) @ frame(J[b[0]][1] - J[b[0]][0], rest).T)
        pl = nrm(el - (a + w2) / 2); fa(('arm' + s, a), el - a, pl); 
        hf0 = frame(J['hand' + s][1] - J['hand' + s][0], nrm(np.cross(nrm(J['hand' + s][1] - J['hand' + s][0]), V(0, 1, 0))) * (1 if np.cross(nrm(J['hand' + s][1] - J['hand' + s][0]), V(0, 1, 0))[2] > 0 else -1)); hR = frame(hdv, blade) @ hf0.T
        fR = frame(w2 - el, pl) @ frame(J['fore' + s][1] - J['fore' + s][0], rest).T
        # let the forearm share the twist of the hand
        fd = nrm(w2 - el); rl = fR.T @ hR; ax = nrm(J['fore' + s][1] - J['fore' + s][0]); q = np.array([rl[2, 1] - rl[1, 2], rl[0, 2] - rl[2, 0], rl[1, 0] - rl[0, 1]]) / 2; tw = np.degrees(np.arctan2(q @ ax, (np.trace(rl) - ax @ rl @ ax) / 2)); put('fore' + s, el, fR @ rot(ax, tw * .5)); put('hand' + s, w2, hR)
    put('sword', gr, SW)
    for s, k, sx in (('R', 'fR', -1), ('L', 'fL', 1)):
        fx, fy, fz, yaw, lift = o[k]; ball0 = J['toe' + s][0] * V(1, 1, 0); yR = M @ rot((0, 0, 1), yaw) @ M; fr = yR @ rot((1, 0, 0), lift); ball = M @ V(fx, fy, fz)
        an = ball + fr @ (J['foot' + s][0] - ball0); h = X['hips'] + R['hips'] @ (J['thigh' + s][0] - J['hips'][0]); l1, l2 = LEG[s]; toe = yR @ V(0, -1, 0); pole = nrm(toe + R['hips'] @ V(.25 * sx, -.8, 0)); kn, an2 = two(h, an, l1, l2, pole, 'leg' + s)
        rest = V(0, -1, 0); pl = nrm(kn - (h + an2) / 2); put('thigh' + s, h, frame(kn - h, pl) @ frame(J['thigh' + s][1] - J['thigh' + s][0], rest).T); put('shin' + s, kn, frame(an2 - kn, pl) @ frame(J['shin' + s][1] - J['shin' + s][0], rest).T)
        put('foot' + s, an2, fr); follow('toe' + s, 'foot' + s, yR @ rot((1, 0, 0), min(lift, 0)))
    return X, R

SOFT = {'hair': (.03, .978, .22), 'scL': (.012, .985, 1.), 'scR': (.012, .985, 1.), 'slvL': (.05, .96, .3), 'slvR': (.05, .96, .3)}     # pull back to shape, drag, wind
class Cloth:
    def __init__(s): s.p = {}; s.v = {}; s.t = 0
    def step(s, X, R, dt):
        s.t += dt; sub = 4; h = dt / sub; wind = V(.45, .75, .05) * (.55 + .45 * np.sin(s.t * 1.3) + .3 * np.sin(s.t * 3.1 + 1))
        cap = [(X['thigh' + q], X['shin' + q], .120) for q in 'LR'] + [(X['shin' + q], X['foot' + q], .078) for q in 'LR'] + [(X['hips'] - R['hips'] @ V(0, 0, .02), X['chest'] + R['chest'] @ V(0, 0, .16), .150)]
        rest = {}
        for n, (bs, par) in CHAINS.items():
            pts = [J[b][0] for b in bs] + [J[bs[-1]][1]]; rest[n] = np.array([X[par] + R[par] @ (p - J[par][0]) for p in pts])
            if n not in s.p: s.p[n] = rest[n].copy(); s.v[n] = np.zeros_like(rest[n]); s.r0 = getattr(s, 'r0', {}); 
        old = getattr(s, 'last', rest)
        for q in range(sub):
            f = (q + 1) / sub
            for n, (bs, par) in CHAINS.items():
                tas = n.startswith('tas'); pull, drag, wk = SOFT.get(n, (.16, .93, .1) if tas else (.022, .975, .8)); p, v = s.p[n], s.v[n]; tgt = old[n] + (rest[n] - old[n]) * f; L = [np.linalg.norm(J[b][1] - J[b][0]) for b in bs]
                vv = v * drag ** (h * 60) + h * V(0, 0, -9.81); vv += h * (wind * (1 + .5 * np.sin(s.t * 5 + len(n) + tgt[0, 0] * 9))) * wk; x = p + vv * h; x[0] = tgt[0]
                for _ in range(3):
                    for i in range(1, len(x)):
                        d = x[i] - x[i - 1]; dl = np.linalg.norm(d) + 1e-9; x[i] = x[i - 1] + d / dl * L[i - 1]
                    # stay near the shape it was cut to, in the frame of the link above
                    for i in range(1, len(x)):
                        up = nrm(tgt[1] - tgt[0]) if i == 1 else nrm(x[i - 1] - x[i - 2]) ; x[i] += (x[i - 1] + (up if i > 1 else nrm(tgt[1] - tgt[0])) * L[i - 1] - x[i]) * pull * (1.6 if i == 1 else 1)
                    if n[0] in 'cts':
                        for A, Bb, r in cap:
                            if n[:3] == 'slv' : continue
                            ab = Bb - A
                            for i in range(1, len(x)):
                                k = np.clip((x[i] - A) @ ab / (ab @ ab), 0, 1); c = A + ab * k; d = x[i] - c; dl = np.linalg.norm(d); rr = r + (.012 if n[0] != 's' else .03)
                                if dl < rr: x[i] = c + d / (dl + 1e-9) * rr
                    x[1:, 2] = np.maximum(x[1:, 2], .03)
                if n[0] == 'h' or n[:2] == 'sc':                       # hair and scarf stay outside his back
                    bk = R['chest'] @ V(0, 1, 0)
                    for i in range(2, len(x)): d = (x[i] - X['chest']) @ bk; x[i] += bk * max(0, .15 - d) * (x[i][2] < X['neck'][2] + .05)
                v[:] = (x - p) / h; sp = np.linalg.norm(v, axis=1, keepdims=True); v *= np.minimum(1, 14 / (sp + 1e-9)); p[:] = x
            # neighbours in the coat hold together
            for a, b in (('cA', 'cB'), ('cB', 'cC'), ('cD', 'cE'), ('cE', 'cF')):
                pa, pb = s.p[a], s.p[b]; r0 = np.linalg.norm(np.array([J[q][1] for q in CHAINS[a][0]]) - np.array([J[q][1] for q in CHAINS[b][0]]), axis=1); d = pb[1:] - pa[1:]; dl = np.linalg.norm(d, axis=1); k = np.where(dl > r0 * 1.15, (dl - r0 * 1.15) / dl, np.where(dl < r0 * .6, (dl - r0 * .6) / dl, 0))[:, None] * .3; pa[1:] += d * k; pb[1:] -= d * k
        s.last = rest
        for n, (bs, par) in CHAINS.items():
            ref = R[par]
            for i, b in enumerate(bs):
                d0 = J[b][1] - J[b][0]; d1 = s.p[n][i + 1] - s.p[n][i]; rf = V(0, 1, 0) if abs(nrm(d0)[1]) < .8 else V(1, 0, 0); R[b] = frame(d1, ref @ rf) @ frame(d0, rf).T; X[b] = s.p[n][i].copy(); ref = R[b]
def run(name):
    """every frame of a clip, cloth settled first"""
    cl = Cloth(); out = []
    if name == 'Guard': T = 4.; pre = 8.; f = lambda t: idle(t)
    else: k = CLIPS[name]; T = k[-1][0]; pre = 2.; f = lambda t: sample(k, t) if t > 0 else {q: np.array(G0[q], float) for q in KEYS}
    n = int(round(T * FPS))
    for i in range(-int(pre * FPS), n + 1):
        X, R = solve(f(i / FPS)); cl.step(X, R, 1 / FPS)
        if i >= 0: out.append((X, R))
    return out

if __name__ == '__main__':
    import sys
    fr = run(sys.argv[1]); names = list(J); np.savez(sys.argv[2], X=np.array([[x[n] for n in names] for x, _ in fr]), R=np.array([[r[n] for n in names] for _, r in fr])); print(sys.argv[1], len(fr), {k: round(v * 1000) for k, v in over.items()}, 'mm short')
