# dead.py - a foot soldier who was buried and dug himself out. Broken iron hat, a plate hanging off him, a snapped sword he drags.
import sys, solve, bones
from kit import *
from bones import W1, WS, SX, clump, rag, sinew, turn
from solve import use, KEYS
N_ = np.random.default_rng(17)
WIND = .2
BUMP = dict(bone=1.5, rust=1.4, lac=.8, rotcloth=1.3, soil=2.2, moss=2.2, rotstraw=1.9, sinew=.9, ito=1.8)
DOUBLE = ('rotcloth', 'sinew', 'rust', 'lac')
#   his frame: x his right, y forward, z up. Bent at the hips and again at the ribs, head hung forward off the neck,
#   weight on the right leg, the left foot trailing on its toes. Right hand lets the sword drag; the left has nothing in it
GUARD = dict(pel=(.030, -.085, .832), hip=(-10, 21, 6), tr=(-7, 40, 12), hd=(3, 19), fR=(.125, .185, 0, -16, 0), fL=(-.105, -.225, 0, 15, 17),
             g=(.388, .140, .506), b=(.50, -.20, -.84), e=(.90, 0, .434), root=(0,), lh=(-.235, .330, .600), ld=(.10, .20, -.97))
use(GUARD); G0 = solve.G0
BLADE = .60                                                # where it broke, metres up from the fist (the hero's is .80)

def own_textures(T, n=512):
    bones.textures(T, n); y, x = np.mgrid[0:n, 0:n] / n; one = np.ones((n, n, 1)); H = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2; mix = lambda a, b, k: a * (1 - np.clip(k, 0, 1)[..., None]) + b * np.clip(k, 0, 1)[..., None]; cl = lambda c: np.clip(c, 0, 1)
    w = fnoise(n, 1.7, 205); f = fnoise(n, 1.0, 206); f2 = fnoise(n, .7, 207); big = fnoise(n, 2.0, 208); run_ = fnoise(n, 1.4, 209, sx=1., sy=.22)
    r = H('493426') * one * (1 + .22 * f + .12 * f2)[..., None]; r = mix(r, H('483227') * one, .75 * smooth(.3, 1.6, w)); r = mix(r, H('221813') * one, .85 * smooth(-.1, 1.4, big + .5 * f)); r = mix(r, H('45482c') * one, .55 * smooth(1.0, 2.0, fnoise(n, 1.8, 210))); T['rust'] = (cl(r), f * .5 + f2 * .3, cl(.84 + .05 * f))
    lost = smooth(.10, .40, w * .7 + f * .45 + run_ * .35 - .15); l = H('201e21') * one * (1 + .25 * f)[..., None]; l = mix(l, r * .95, lost); T['lac'] = (cl(l), -lost * .9 + f * .25, cl(.72 + .20 * lost + .04 * f))
    weave = .5 + .25 * np.sin(x * 2 * np.pi * 56) * np.sin(y * 2 * np.pi * 56); c = H('47443a') * one * (1 + .22 * run_ + .28 * (weave - .5))[..., None]; c = mix(c, H('1f1e1f') * one, .8 * smooth(.0, 1.6, w)); c = mix(c, H('5d553f') * one, .55 * smooth(.7, 1.9, big)); c = mix(c, H('0c0b0b') * one, smooth(1.5, 1.9, f * .6 + w * .6)); T['rotcloth'] = (cl(c), weave * .8 + .45 * run_, cl(.90 + .04 * w))
    c = H('3a2e21') * one * (1 + .35 * f + .30 * f2)[..., None]; c = mix(c, H('4a4034') * one, .6 * smooth(1.0, 2.0, f2)); T['soil'] = (cl(c), f + .6 * f2, one[..., 0] * .97)
    c = H('3d4226') * one * (1 + .35 * f + .40 * f2)[..., None]; c = mix(c, H('565a38') * one, .55 * smooth(.6, 1.8, f2)); c = mix(c, H('251f16') * one, .7 * smooth(.4, 1.5, w)); T['moss'] = (cl(c), f + f2, one[..., 0] * .97)
    st = fnoise(n, 1.0, 221, sx=.12, sy=1.0); rib = .5 + .5 * np.sin(x * 2 * np.pi * 12 + .5 * f); T['rotstraw'] = (cl(H('5c4b32') * one * (.62 + .35 * rib + .18 * st + .12 * w)[..., None]), rib * 1.4 + st * .6, one[..., 0] * .95)
    ed = np.minimum(x, 1 - x) * 6; c = H('6d6b69') * one * (1 + .12 * f)[..., None]; c = mix(c, r * 1.05, .55 + .40 * smooth(-.6, .8, .6 * w + .6 * f)); c = mix(c, H('8d8a84') * one, .50 * smooth(.30, .05, ed) * smooth(1.2, -.4, w * .5 + f * .6)); T['rblade'] = (cl(c), f * .3, cl(.55 + .30 * smooth(-.35, .55, w + .35 * f)))
METAL.update(rust=.25, lac=.10, rblade=.55); PLAIN['rcord'] = ((.045, .034, .024), 0, .95); PLAIN['shaft'] = ((.050, .034, .022), 0, .86)
#   triangles for the game's copy (build.py dead --light); what is not listed keeps LIGHT['*'] of what it had
LIGHT = {'*': .55, 'bone': 5600, 'sinew': .42, 'moss': .3, 'soil': .3, 'rotstraw': .32, 'hat_moss': .3, 'plate_moss': .3, 'rags_moss': .3, 'hat_lac': .72, 'hat_rust': .55, 'rags_rotcloth': .62, 'sword_rblade': .8, 'sword_ito': .5, 'spear_shaft': .8, 'spear_rblade': 1, 'ember': 1, 'void': .5, 'hair': .6}

TIP = BLADE - .004
def drag(o, tip):
    """point the blade so its broken end lies on the ground nearest to tip (x right, y forward). Use it in any clip where he trails the sword"""
    g = o['g']; f = np.array(tip, float) - g[:2]; f /= np.linalg.norm(f); z = -(g[2] - .010) / TIP; o['b'] = np.array([*(f * np.sqrt(max(1 - z * z, .02))), z]); return o
TIP0 = np.array([.715, .000]); SH0 = None
def idle(t):
    """he does not breathe. He settles, catches himself, and settles again, never quite in time. Once a loop the neck lets go:
    the head drops, stays wrong for a second, and is dragged back up. The sword's end is on the ground and scrapes after him in catches"""
    o = {q: None if G0[q] is None else np.array(G0[q], float) for q in KEYS}; w = 2 * np.pi * t / idle.T; a = np.sin(w); b = np.sin(2 * w + 1.1); c = np.sin(3 * w + 2.4); lag = np.sin(w - .8); lag2 = np.sin(2 * w + .2)
    drop = smooth(4.27, 4.40, t) * (1 - smooth(5.45, 6.75, t)); kick = np.exp(-((t - 4.43) / .06) ** 2) - .5 * np.exp(-((t - 4.58) / .07) ** 2)      # it falls, bounces once on the end of the spine, and hangs
    o['pel'] += (.034 * a + .006 * b, .012 * np.sin(w + 1.9), -.008 + .008 * b - .016 * drop); o['hip'] += (2.4 * lag, 1.5 * b, 2.6 * a); o['tr'] += (6.5 * lag + 3 * drop, 4.0 * lag2 + 1.2 * c + 3.5 * drop, 6.8 * lag + 1.6 * c)
    o['hd'] += (8.5 * np.sin(w - 1.5) - 11 * drop, 3.6 * np.sin(2 * w - .5) + 14. * drop + 3.5 * kick); o['g'] += (.010 * lag2, .010 * b, .004 * lag2); o['lh'] += (.045 * lag + .010 * c, .026 * lag2 - .02 * drop, .012 * b - .030 * drop); o['ld'] += (.08 * c, .10 * lag2, 0)
    global SH0                                                                # the sword hand hangs from its shoulder, so it goes where that goes
    sh = lambda o: solve.solve(o)[0]['armR'] * V(-1, -1, 1)
    if SH0 is None: SH0 = sh({q: None if v is None else np.array(v, float) for q, v in G0.items()})
    o['g'] += (sh(o) - SH0) * V(.85, .85, 1.)
    s = (t / idle.T * 5 + .12 * a) % 1; f = np.floor(t / idle.T * 5 + .12 * a) + smooth(.62, .92, s); st = np.sin(2 * np.pi * f / 5 - 1.1)      # stick and slip: the end stays put while the arm swings, then jumps to catch up
    return drag(o, TIP0 + (.055 * st, .030 * np.sin(2 * np.pi * f / 5 + .6) - .02 * drop))
idle.T = 7.; CLIPS = dict(Guard=idle)

# ── hanging things are shaped in the guard pose, where he spends his life, and carried back to the bind pose ──
def settle():
    X, R = solve.solve({q: None if v is None else np.array(v, float) for q, v in {**solve.DEF, **GUARD}.items()}); cl = solve.Cloth(WIND)
    for _ in range(150): cl.step(X, R, 1 / 60)
    return X, R
def skin(P, W, back=False):
    """P through the guard pose, or back out of it"""
    P = np.asarray(P, float); A = np.zeros((len(P), 3, 3)); t = np.zeros((len(P), 3))
    for b, w in W.items(): w = np.broadcast_to(np.asarray(w, float), (len(P),)); A += w[:, None, None] * GR[b]; t += w[:, None] * (GX[b] - GR[b] @ J[b][0])
    return np.einsum('nij,nj->ni', np.linalg.inv(A), P - t) if back else np.einsum('nij,nj->ni', A, P) + t
def at_guard(p, b): return GX[b] + GR[b] @ (np.asarray(p, float) - J[b][0])
def dn(b, v=(0, 0, -1)): return GR[b].T @ V(*v)                               # a direction of the guard pose (default: straight down) as bone b sees it at rest
def unpose(W): q = PARTS[-1]; q['W'] = W; q['P'] = skin(q['P'], W, True)      # the part just added was built in the guard pose
DN = np.array(sorted((d, i) for i, (d, _) in enumerate(COAT)), float); CN = [COAT[int(i)][1] for i in DN[:, 1]]
def skirt_w(deg, drop):
    """weights of skirt points, by angle round him and distance below the waist"""
    deg = np.asarray(deg, float); pos = np.interp(deg, DN[:, 0], np.arange(6)); pos = np.where((deg > -62) & (deg < 0), 2., np.where((deg >= 0) & (deg < 62), 3., pos)); h = np.asarray(drop, float) / .185; top = np.clip(1 - (h - .02) / .35, 0, 1); hh = np.clip(h - .5, 0, 1.999); o = {'hips': top}
    for q in range(6):
        for i in range(3): w = np.clip(1 - np.abs(pos - q), 0, 1) * np.clip(1 - np.abs(hh - i), 0, 1) * (1 - top); o[f'{CN[q]}{i}'] = w
    s = sum(o.values()); return {b: v / s for b, v in o.items() if np.max(v) > 0}
WAIST = lambda d: V(np.sin(np.radians(d)) * .139, -np.cos(np.radians(d)) * .080 + .006, 1.030 - .022 * np.cos(np.radians(d - 25)))
def hangs(d, L, m, cling=.72):
    """a line of wet cloth from the waist at angle d, L long, in the guard pose: most of the way to plumb, lying over the leg if one is there"""
    u = np.linspace(0, 1, m); W = skirt_w(np.full(m, d), u * L); r = np.array([WAIST(d) + V(0, 0, -L * q) for q in u]); a = skin(r, W); p = a[0] + (a - a[0]) * V(1 - cling, 1 - cling, 1)
    for _ in range(2):
        for s in 'LR':
            for b, rr in (('thigh', .036), ('shin', .034)): A, B_ = GX[b + s], GX[('shin' if b == 'thigh' else 'foot') + s]; ab = B_ - A; k = np.clip((p - A) @ ab / (ab @ ab), 0, 1); c = A + k[:, None] * ab; q = p - c; l = np.linalg.norm(q, axis=1); push = np.maximum(0, rr - l) * (u > .05); p = p + nrm(q) * push[:, None]
    p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return np.stack([np.interp(u * min(L, s[-1]), s, p[:, i]) for i in range(3)], 1)
def panel(segs, m=12, mat='rotcloth', seed=0, wave=.012, us=2.):
    """a width of skirt. segs: (from angle, to angle, length there, length here), each torn off square at its own height"""
    q = np.random.default_rng(seed); ds = []; lens = []
    for d0, d1, l0, l1 in segs: k = max(2, int(round(abs(d1 - d0) / 9)) + 1); ds += list(np.linspace(d0 + .4, d1 - .4, k)); lens += list(np.linspace(l0, l1, k) + .006 * q.standard_normal(k))
    cols = len(ds); R = np.zeros((m, cols, 3)); D = np.zeros((m, cols)); u = np.linspace(0, 1, m); mx = max(lens)
    for j, (d, L) in enumerate(zip(ds, lens)):
        p = hangs(d, L, m); out = GR['hips'] @ V(np.sin(np.radians(d)), -np.cos(np.radians(d)), 0); R[:, j] = p + (wave * u * L / mx * np.sin(d * .21 + seed + u * L * 6))[:, None] * out; D[:, j] = d
    U = np.outer(u, lens); W = skirt_w(D.ravel(), U.ravel()); grid(R, mat, W, closed=False, us=us, vs=mx * 3.2, flip=True, col=(1 - .42 * (U / mx) ** 2) * (.84 + .16 * q.random((m, cols)))); unpose(W); o = PARTS[-1]
    o['UV'] = [[(float(ds[i % cols] / 45), float(U.ravel()[i] * 3.2)) for i in f] for f in o['F']]                                  # cloth is woven at one scale however it tears

def part(name, i, only=None):
    """everything added since PARTS[i] belongs to one switchable part: its materials become name_material, so the game can hide the hat, the plate,
    the shoulder guard, the rags, the sword or the spear by the start of a material's name. Small stuff is folded together to save draws"""
    fold = {'soil': 'moss', 'sinew': 'rcord'} if name != 'sword' else {'rcord': 'ito'}
    for q in PARTS[i:]:
        if only is None or q['mat'] in only: q['mat'] = name + '_' + fold.get(q['mat'], q['mat'])

def hat(T):
    """a foot soldier's iron hat, a wide low cone pulled down over the eyes. Whole from the front and from his left; behind his right ear
    something has gone through it, and that is where you find there is no head under it, only a skull"""
    n = 56; a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.degrees((a + np.pi) % (2 * np.pi) - np.pi)               # d: 0 front, + his left
    miss = smooth(-62, -76, d) * smooth(-150, -134, d); jag = .16 * np.sin(a * 13 + 1) + .11 * np.sin(a * 29 + 2) + .06 * N_.standard_normal(n); cut = 1 - miss * (.66 + jag * .7) - .035 * np.clip(np.sin(a * 5 + 2), 0, 1) * (1 - miss) * np.abs(np.sin(a * 17)); top, und = [], []; R0 = .335; tilt = turn((1, 0, 0), -10) @ turn((0, 1, 0), 2)
    def lie(k, d):                                                            # height of the cone at k of its radius: shallow crown, steeper skirt, a stove-in place on his left, the front edge bent down
        return .104 - .150 * k ** 1.10 - .008 * smooth(.86, 1, k) - .030 * np.exp(-((d - 112) / 24) ** 2 - ((k - .66) / .20) ** 2) - .012 * np.exp(-((d + 172) / 20) ** 2 - ((k - .80) / .2) ** 2) - .014 * np.exp(-((d - 38) / 30) ** 2) * smooth(.60, 1, k) + .010 * np.exp(-((d + 40) / 22) ** 2) * smooth(.75, 1, k)
    for t in np.linspace(0, 1, 9):
        k = t * cut; r = .004 + R0 * k; q = np.stack([np.sin(a) * r, -np.cos(a) * r, lie(k, d) + .012 * miss * smooth(.5, 1, t) * np.sin(a * 21)], 1); top.append(q); und.append(q * V(.988, .988, 1) - V(0, 0, .0055))
    Q = lambda R: np.array([T(q @ tilt.T + V(0, .014, .006)) for q in R]); hw = W1('head'); shade = np.array([.72 + .28 * smooth(0, .3, np.linspace(0, 1, 9))[i] * np.ones(n) for i in range(9)])
    grid(Q(top), 'lac', hw, us=7, vs=1.6, caps=(True, False), flip=True, col=shade); grid(Q(und), 'rust', hw, us=6, vs=1.5, col=np.full((9, n), .45)); e = top[-1]; o = nrm(e * V(1, 1, 0)); grid(Q([top[-1], e + o * .0035 - V(0, 0, .0015), e + o * .003 - V(0, 0, .0065), und[-1]]), 'rust', hw, us=6, vs=.1, flip=True)
    at = lambda deg, k: Q([[V(np.sin(np.radians(deg)) * (.004 + R0 * k), -np.cos(np.radians(deg)) * (.004 + R0 * k), lie(k, deg))]])[0, 0]; up = V(.05, .05, 1)
    grid(Q([ell((0, 0, .104 + z), r, r, 8) for z, r in ((-.008, .016), (.001, .013), (.004, .007))]), 'rust', hw, us=1, vs=.2, caps=(False, True))
    for dg in (-30, 6, 42, 78, 114, 150, 186): p = at((dg + 180) % 360 - 180, .86); clump(p, up, .0062, 'rust', ['head'], .8, k=5)
    for dg, k, r, m in ((150, .50, .050, 'moss'), (164, .72, .040, 'moss'), (134, .36, .034, 'moss'), (70, .84, .036, 'soil'), (98, .62, .040, 'soil'), (30, .58, .026, 'moss'), (-20, .80, .022, 'moss'), (-165, .60, .030, 'soil')): e = .02; tx = at(dg, k + e) - at(dg, k - e); ty = at(dg + 4, k) - at(dg - 4, k); nm = nrm(np.cross(tx, ty)); clump(at(dg, k), nm * np.sign(nm[2]), r, m, ['head'], .16, k=11)
    # the cord that held it, still tied to one side
    q = T((.076, -.034, -.100)); p = lerp_path([T((.098, .02, .030)), T((.082, -.020, -.040)), q, q + dn('head') * .05, q + dn('head') * .115], 12); grid(tube(p, [.0034] * 11 + [.0055], 5), 'rcord', hw, caps=(True, True))

def build():
    global GX, GR
    PARTS.clear(); GX, GR = settle(); T = bones.skull(roll=11, pitch=0, yaw=-4, jaw=5, jaw_roll=4., jaw_shift=.005, h=.0080, at=(.006, -.018, 1.712)); i0 = len(PARTS); hat(T); part('hat', i0)
    # hair that never fell out, hanging from under the hat
    for i, (x0, z0, L) in enumerate(((-.050, -.016, .44), (-.044, -.028, .70), (-.041, -.034, .52), (-.014, -.038, .84), (-.009, -.030, .60), (.002, -.037, .95), (.031, -.034, .66), (.037, -.024, .80), (.040, -.032, .50), (.058, -.010, .40))):
        y0 = .014 + .090 * np.sqrt(1 - (x0 / .0725) ** 2 - ((z0 - .004) / .070) ** 2); root = V(x0, y0, z0); nm = nrm((root - V(0, .014, .004)) / V(.0725, .090, .070) ** 2); a = T(root - nm * .004); b = T(root + nm * .007 + V(0, .001, -.018)); q = np.random.default_rng(80 + i)
        m = 11; t = np.linspace(0, 1, m); W = {}; ps = at_guard(a, 'head'); pb = at_guard(b, 'head'); xb = (-.078, -.070, -.060, -.012, -.004, .006, .052, .061, .066, .088)[i]; bk = [V(xb * .8, .096, 1.482), V(xb, .128, 1.41), V(xb * 1.1, .143, 1.31), V(xb * 1.02, .140, 1.20)]; bk = [at_guard(v, 'chest') for v in bk]; pth = np.array([ps, pb, pb * .5 + bk[0] * .5 + V(0, 0, -.012), *bk]); p = lerp_path(pth, 40)[(39 * (.28 + .72 * L) * t).round().astype(int)] + np.stack([.012 * np.sin(t * 8 + i * 2.1) * t, 0 * t, .004 * np.sin(t * 11 + i)], 1)
        wh = np.repeat(1 - smooth(.06, .34, t), 4); W = {'head': wh, 'chest': 1 - wh}      # matted to his back with earth: it goes where the back goes. (On the hair chain it stood out like whiskers whenever he straightened up)
        wd = (.0026 + .0026 * q.random()) * np.sin(np.pi * t ** .8) ** .9 + .0003; grid(tube(p, np.stack([wd, wd * .45], 1), 4, V(0, 1, .3)), 'hair', W, us=1, vs=1.5, col=np.repeat((.45 + .55 * smooth(0, .3, t))[:, None], 4, 1)); unpose(W)
    for sx, y0, z0, L, k_ in ((1, -.012, -.010, .16, 0), (1, .030, -.004, .27, 2), (-1, .052, -.012, .25, 4)):          # a few by the temples, falling straight in the guard pose
        for j in range(2):
            y = y0 + .011 * j; x_ = .0725 * np.sqrt(max(0, 1 - ((y - .014) / .090) ** 2 - ((z0 - .004) / .070) ** 2)); a = T((sx * (x_ - .003), y, z0)); o_ = V(sx, 0, 0) * .010; l = L * (1 - .3 * j); p = lerp_path([a, a + o_ + dn('head') * .02, a + o_ * 1.3 + dn('head') * l * .5 + V(.004 * np.sin(k_ * 3 + j), .004 * j, 0), a + o_ * 1.1 + dn('head') * l + V(.007 * np.cos(k_ * 2 + j * 2), -.004, 0)], 9); t = np.linspace(0, 1, 9); wd = (.0024 - .0006 * j) * np.sin(np.pi * t ** .8) ** .8 + .0003; grid(tube(p, np.stack([wd * .35, wd], 1), 4, V(0, 1, 0)), 'hair', W1('head'), us=1, vs=1.5)
    bones.spine(1.632); bones.ribs(broken={(6, 'R'): .62, (4, 'R'): .80, (8, 'L'): .5, (9, 'R'): .45}, skip={(9, 'L')}); bones.sternum(); bones.pelvis(.0148)
    bones.membrane('R', 0, 3, .15, .75, 3); bones.membrane('L', 1, 7, .02, .55, 5); bones.membrane('R', 5, 8, .0, .38, 6)
    for s, x in SX.items():
        bones.shoulder(s); bones.upper_arm(s); bones.fore_arm(s); bones.hand(s, 1. if s == 'R' else .0); bones.thigh(s); bones.shin(s); bones.foot(s)
        A, El, Wr = J['arm' + s][0], J['fore' + s][0], J['fore' + s][1]; ar = ['clav' + s, 'arm' + s, 'fore' + s]; ln = lambda a, b, t: a + (b - a) * t
        sinew(ln(A, El, .05) + V(0, -.016, 0), ln(A, El, .80) + V(0, -.014, 0), ar, .017, .006, (0, -1, 0), -.004); sinew(ln(A, El, .15) + V(.010 * x, .014, .010), El + V(.010 * x, .012, .012), ar, .013, .005, (0, 1, 0), -.003)
        sinew(ln(El, Wr, -.03) + V(0, -.012, 0), ln(El, Wr, .62) + V(0, -.010, 0), ['arm' + s, 'fore' + s], .015, .005, (0, -1, 0), -.003); sinew(ln(El, Wr, .10) + V(0, .012, 0), ln(El, Wr, 1.) + V(0, .010, 0), ['fore' + s, 'hand' + s], .010, .004, (0, 1, 0), 0.)
        sinew(V(.030 * x, -.050, 1.444), T((.052 * x, .012, -.062)), ['chest', 'neck', 'head'], .006, .0040, (x, -.4, 0), .006, 11); sinew(V(.080 * x, .046, 1.440), T((.030 * x, .058, -.050)), ['chest', 'neck', 'head'], .0075, .0045, (x, .6, 0), .008, 11)
        H_, K, An = J['thigh' + s][0], J['shin' + s][0], J['shin' + s][1]; lg = ['thigh' + s, 'shin' + s, 'foot' + s]; hollow = K + V(-.004 * x, .016, .002); heel = V(An[0] + .001 * x, .054, .044); sinew(ln(H_, K, .10) + V(.026 * x, -.006, 0), K + V(0, -.022, .022), lg, .018, .008, (0, -1, 0), -.010, 10); sinew(ln(H_, K, .40) + V(.004 * x, -.004, 0), hollow, lg, .013, .006, (0, 1, 0), -.010, 10)
        sinew(hollow, heel, lg, .0105, .0055, (0, 1, 0), -.007, 11); sinew(ln(K, An, .70) + V(-.002 * x, -.002, 0), V(An[0] + .004 * x, -.030, .060), lg, .010, .004, (0, -1, .4), -.006)
        # rotted straw sandal, coming apart at the heel
        fw = lambda P, s=s: {'toe' + s: smooth(-.09, -.135, P[:, 1]), 'foot' + s: 1 - smooth(-.09, -.135, P[:, 1])}; a = np.linspace(0, 2 * np.pi, 22, endpoint=False); ox = np.interp(-np.cos(a) * .137 - .068, [-.2, .06], [.129, .113]) * x; fr = 1 + .05 * np.sin(a * 7 + x) + .04 * N_.standard_normal(22)
        o = lambda k, z: np.stack([ox + np.sin(a) * .050 * k * fr * np.interp(-np.cos(a), [-1, 1], [1.06, .80]), -np.cos(a) * .137 * k * fr - .068, np.full(22, z)], 1); grid([o(.9, .001), o(1.02, .005), o(1, .013), o(.86, .017)], 'rotstraw', fw, caps=(True, True), us=6, vs=.3)
        for q in ([(-.044, -.03, .016), (-.028, -.055, .072), (.0, -.13, .048), (.028, -.055, .072), (.044, -.03, .016)], [(-.034, .03, .040), (-.020, .012, .098), (.022, -.004, .100), (.036, .03, .040)]): grid(tube(lerp_path([(c[0] + .118 * x, c[1], c[2]) for c in q], 10), [.0042] * 10, 5), 'rotstraw', fw, us=.3, vs=1, col=np.full((10, 5), .7))
        for i in range(5): b = V(.118 * x + (.050 - .02 * N_.random()) * (1 if i % 2 else -1), -.17 + .055 * i, .010); grid(tube([b, b + V(.018 * (1 if i % 2 else -1), .010 * N_.standard_normal(), .002), b + V(.040 * (1 if i % 2 else -1), .014 * N_.standard_normal(), -.004)], [.0028, .0022, .0008], 4), 'rotstraw', W1('foot' + s) if i > 1 else W1('toe' + s), us=.2, vs=.3)
        clump((.112 * x, .020, .070), (0, .2, 1), .024, 'soil', ['foot' + s], .5); clump((.120 * x, -.075, .050), (.3 * x, 0, 1), .028, 'soil', ['foot' + s], .35)
    # ── the plate: one front half of a munition breastplate, rusted through its lacing, swung off him on his left side ──
    i0 = len(PARTS); piv = V(.165, .005, 1.36); RP = turn((0, 1, 0), 9.) @ turn((0, 0, 1), 15.) @ turn((1, 0, 0), 5.); PL = lambda p: (np.asarray(p, float) - piv) @ RP.T + piv + V(.004, -.006, -.018); nb = 22; deg = np.linspace(-44, 122, nb); an = np.radians(deg); eat = np.clip(.040 * np.sin(deg * .21 + 1) + .022 * np.sin(deg * .63) + .030 * N_.random(nb) + .07 * smooth(-10, -44, deg), 0, .15); R = []; m = 6; pw = lambda P: {'chest': np.full(len(P), .72), 'spine': np.full(len(P), .28)}
    for i in range(m):
        for e, t in ((0, i / m), (1, (i + 1) / m)):
            rx = np.interp(t, [0, .35, .8, 1], [.168, .180, .166, .172]) + .005 * e; ry = np.interp(t, [0, .35, .8, 1], [.128, .146, .142, .146]) + .005 * e; z = 1.402 - .268 * t - .060 * np.sin(an).clip(0) ** 2 * (1 - smooth(0, .4, t)) + .010 * np.cos(an) * (1 - t); z = np.maximum(z, 1.134 + eat); s_ = np.sin(an); c_ = np.cos(an); R.append(np.stack([np.sign(s_) * np.abs(s_) ** .85 * rx, -np.sign(c_) * np.abs(c_) ** .85 * ry * (1 - .10 * np.exp(-((deg - 12) / 9) ** 2 - ((t - .5) / .16) ** 2)), z], 1))
    R = np.array(R); inn = R * V(.968, .968, 1); grid(PL(R.reshape(-1, 3)).reshape(R.shape), 'lac', pw, closed=False, us=1.5, vs=.9, flip=True, col=np.repeat([[1.], [.72]] * m, nb, 1)); grid(PL(inn.reshape(-1, 3)).reshape(R.shape), 'rust', pw, closed=False, us=3, vs=2, col=np.full((2 * m, nb), .5))
    edge = np.vstack([R[::-1, 0], R[0], R[:, -1], R[-1][::-1]]); edin = np.vstack([inn[::-1, 0], inn[0], inn[:, -1], inn[-1][::-1]]); grid([PL(edin), PL((edge + edin) / 2 + nrm(edge - edin) * .003), PL(edge)], 'rust', pw, us=8, vs=.1, flip=False)
    rim = R[0] + V(0, 0, .001); grid(tube(PL(rim), [(.0052, .0068)] * nb, 6, V(0, 0, 1)), 'rust', pw, us=.4, vs=4, caps=(True, True))
    on = lambda i, j, k=.72: R[2 * i, j] * (1 - k) + R[2 * i + 1, j] * k                                                         # a point on lame i, k of the way down it
    for i in range(5):
        for j in (3, 8, 13, 18):
            if R[2 * i, j, 2] - R[2 * i + 1, j, 2] > .036: q = on(i, j); clump(PL(q), RP @ (q * V(1, 1, 0)), .0046, 'rust', pw, .7, k=5)
    RPL = [lambda j, i=i, on=on, R=R: R[2 * i, j] * .5 + R[2 * i + 1, j] * .5 for i in range(6)]; jc = 11; s0 = PL(R[0, jc]); sw_ = WS(['chest', 'clavL'], 4)
    def stw(P): k = smooth(.10, .02, np.linalg.norm(P - s0, axis=1)); o = {b: v * (1 - k) for b, v in sw_(P).items()}; o['chest'] = o['chest'] + .72 * k; o['spine'] = .28 * k; return o
    grid(tube(lerp_path([s0 + V(0, .004, -.022), s0 + V(0, -.004, .004), V(.112, -.092, 1.448), V(.116, -.010, 1.490), V(.112, .080, 1.440), V(.100, .108, 1.350)], 13), [(.017, .0042)] * 13, 6, V(0, .2, 1)), 'sinew', stw, us=.6, vs=3, caps=(True, True), col=np.full((13, 6), .8))
    # the skirt of the plate: most of it is in the ground. Two flaps left, one by a single cord
    for dg, half, bn, dz, keep in ((22, 15, 'tasF', .0, 3), (72, 17, 'tasL', -.010, 4)):
        R = []
        for i in range(keep):
            for e in (0, 1): t = (i + e) / 4; b = np.radians(np.linspace(dg - half, dg + half, 9)); R.append(np.stack([np.sin(b) * (.196 + .026 * t + .006 * e), -np.cos(b) * (.166 + .034 * t + .006 * e), 1.040 + dz - .19 * t + .018 * (b - np.radians(dg)) / np.radians(half) * (1 if bn == 'tasF' else -.5) - .012 * (i == keep - 1) * e * np.abs(np.sin(b * 23))], 1))
        w = lambda P, bn=bn: {bn + '0': np.ones(len(P))}; grid(R, 'lac', w, closed=False, us=.45, vs=.55, flip=True, col=np.repeat([[1.], [.7]] * keep, 9, 1))
        qp = PARTS[-1]; hp = J[bn + '0'][0]; RH = GR['hips']; v0 = RH @ V(0, 0, -1); v1 = nrm(v0 * .2 + V(0, 0, -1)); ax = np.cross(v0, v1); RD = turn(ax, np.degrees(np.arcsin(np.linalg.norm(ax)))) @ RH; qp['P'] = hp + (qp['P'] - hp) @ RD.T @ GR[bn + '0']      # they hang, whatever the chain is doing
        for k in ((-.7, .7) if bn == 'tasL' else (.75,)): b = np.radians(dg + half * k); p0 = PL(V(np.sin(b) * .172, -np.cos(b) * .146, 1.150)); p1 = V(np.sin(b) * .197, -np.cos(b) * .167, 1.028 + dz); grid(tube(lerp_path([p0, (p0 + p1) / 2 + V(0, -.012, -.010), p1], 7), [.0034] * 7, 5), 'rcord', WS(['spine', bn + '0'], 4))
    part('plate', i0); i0 = len(PARTS)
    # ── one shoulder guard, slipped down his left arm on what is left of its cords ──
    gw = lambda P: {'armL': np.full(len(P), .75), 'clavL': np.full(len(P), .25)}; R = []; A = J['armL'][0]; D = nrm(J['armL'][1] - A); ou = nrm(V(-D[2], 0, D[0])); ou = ou if ou[0] > 0 else -ou; RG = turn(ou, 14)
    for i in range(5):
        for e in (0, 1):
            t = (i + e) / 5; a = np.linspace(-.80, .80, 11); r = .100 + .005 * e + .006 * t; q = A + V(.006, .010, -.006) + RG @ (D * (.050 + .185 * t)) + np.array([ou * (r * np.cos(b) - .050 + .004 * t) + RG @ (V(0, 1, 0) * r * .98 * np.sin(b)) for b in a]); q = q - np.outer((i == 4) * e * .022 * N_.random(11), D); R.append(q)
    grid(R, 'lac', gw, closed=False, us=.8, vs=.7, flip=True, col=np.repeat([[1.], [.7]] * 5, 11, 1)); top = R[0]; grid(tube(top + ou * .001, [.0062] * 11, 6, ou), 'rust', gw, us=.4, vs=2, caps=(True, True))
    for j, q in ((1, V(.150, -.034, 1.462)), (5, V(.176, .004, 1.478)), (9, V(.150, .052, 1.462))): grid(tube(lerp_path([q, (q + top[j]) / 2 + V(.010, 0, .010), top[j]], 8), [.0036] * 8, 5), 'rcord', WS(['clavL', 'armL'], 3))
    p0 = R[-1][8]; grid(tube(lerp_path([p0, p0 + V(.006, 0, -.05), p0 + V(-.004, .004, -.11)], 7), [.0032] * 6 + [.0056], 5), 'rcord', gw, caps=(True, True))
    part('shoulder', i0); i0 = len(PARTS)
    # ── what is left of a short kimono ──
    prof = np.array([(1.10, .150, .118), (1.18, .152, .120), (1.27, .166, .128), (1.36, .186, .130), (1.42, .190, .114), (1.455, .150, .092), (1.485, .085, .066), (1.505, .072, .060)]); nn = 36; b = np.linspace(34, 256, nn); low = np.where(np.arange(nn) % 4 < 2, 1.0, .0) * .07; hem = np.interp(b, [28, 60, 110, 150, 190, 225, 268], [1.34, 1.30, 1.31, 1.20, 1.24, 1.33, 1.40]) - low + .05 * N_.standard_normal(nn).clip(-1.2, 1.2); R = []; CO = []
    for i in range(16):
        t = i / 15; z = 1.500 + (hem - 1.500) * t; rx = np.interp(z, prof[:, 0], prof[:, 1]) + .006; ry = np.interp(z, prof[:, 0], prof[:, 2]) + .008; a = np.radians(b); k = 1 + .035 * np.sin(b * .19 + t * 3) * t + .02 * np.sin(b * .5); R.append(np.stack([np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .87 * rx * k, -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .87 * ry * k, z + .010 * np.sin(b * .11) * t], 1)); CO.append((1 - .40 * t ** 2) * (.85 + .15 * np.sin(b * .5)))
    grid(R, 'rotcloth', WS(['spine', 'chest', 'clavL', 'clavR', 'neck'], 4), closed=False, us=5, vs=2.2, flip=True, col=CO); R = np.array(R); arc = np.vstack([np.zeros((1, nn)), np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2), axis=0)]).ravel(); o = PARTS[-1]; o['UV'] = [[(float(b[i % nn] / 62), float(arc[i] * 4.2)) for i in f] for f in o['F']]
    grid(tube(lerp_path([V(.030, .060, 1.505), V(.066, .010, 1.500), V(.074, -.060, 1.462), V(.062, -.098, 1.420), V(.040, -.126, 1.370), V(.034, -.130, 1.330)], 14), [(.019, .007)] * 13 + [(.010, .004)], 7, V(0, 1, .4)), 'rotcloth', WS(['chest', 'neck', 'spine'], 4), us=.5, vs=3, caps=(True, True))
    for q, w_, L, sd in ((-150, .034, .30, 1), (172, .042, .36, 2), (128, .030, .26, 3)):                                      # long rags down the back
        a = np.radians(q); p = V(np.sin(a) * .152, -np.cos(a) * .138, 1.30); rag([p, p + V(0, .014, -.5 * L), p + V(0, .020, -L)], w_, WS(['spine', 'hips', 'chest'], 4), out=(np.sin(a), -np.cos(a), 0), rows=9, cols=4, seed=sd)
    for s, x, end, seed in (('L', 1, .62, 1),):                                                             # sleeves torn off short
        A, E_ = J['arm' + s][0], J['fore' + s][0]; path = lerp_path([A - V(.055 * x, 0, -.004), A + (E_ - A) * .12, A + (E_ - A) * .5, A + (E_ - A) * end], 11); k = 20; ang = np.linspace(0, 2 * np.pi, k, endpoint=False); q = np.random.default_rng(seed); jag = .085 * q.random(k) * (np.arange(k) % 3 != 0) + .030 * np.sin(ang * 2 + x); dirn = nrm(E_ - A); R = tube(path, np.interp(np.linspace(0, 1, 11), [0, .2, .5, 1], [.052, .050, .044, .048]), k)
        for i in range(11): t = i / 10; R[i] += np.outer(jag * smooth(.35, 1, t) - .03 * smooth(.6, 1, t), dirn) + np.outer(.004 * np.sin(ang * 4 + t * 14), V(0, 0, 1)) - np.outer(np.clip(-nrm(R[i] - path[i])[:, 2], 0, 1) * -.0 + .035 * np.clip(-nrm(R[i] - path[i])[:, 2], 0, 1) * smooth(.4, 1, t), V(0, 0, 1))
        grid(R, 'rotcloth', WS(['chest', 'clav' + s, 'arm' + s], 5), us=2, vs=1.5, col=np.repeat((1 - .4 * np.linspace(0, 1, 11) ** 2)[:, None], k, 1))
    for p, L, w_, o_, sd in ((V(-.172, -.030, 1.455), .22, .034, (-.7, -.7, .2), 21), (V(-.196, .022, 1.462), .27, .040, (-1, .1, .2), 22), (V(-.168, .064, 1.448), .24, .034, (-.4, 1, .2), 23)):     # his right arm is bare but for these
        D_ = nrm(J['armR'][1] - J['armR'][0]); u_ = nrm(V(*o_)) * .014; rag([p - D_ * .05 - V(-.03, 0, -.004), p + u_, p + D_ * .5 * L + u_ * 1.6, p + D_ * L + u_ * 1.7], w_, WS(['chest', 'clavR', 'armR'], 5), out=o_, rows=11, cols=5, seed=sd, notch=.4)
    E_, Wr = J['foreL'][0], J['foreL'][1]; d_ = nrm(Wr - E_); u_ = nrm(np.cross(d_, V(0, 1, 0))); v_ = np.cross(d_, u_); m = 34; th = np.linspace(0, 2 * np.pi * 2.3, m); f = np.linspace(0, 1, m); f = f + .05 * np.sin(f * 11); q = np.random.default_rng(9); rad = np.interp(np.linspace(0, 1, m), [0, .3, .7, 1], [.029, .029, .0265, .025]) + .0020 * q.random(m)       # left: one long rag wound round and round, badly
    c = E_ + np.outer(.05 + .56 * f, Wr - E_) + (rad * np.sin(th))[:, None] * u_ + (rad * np.cos(th) * .62)[:, None] * v_; hw_ = np.interp(np.linspace(0, 1, m), [0, .1, .45, .6, 1], [.004, .017, .024, .013, .018]) * (1 + .22 * (q.random(m) - .5)); lo = np.outer(hw_, d_); sp = nrm(np.outer(np.sin(th), u_) + np.outer(np.cos(th), v_)); grid(np.stack([c - lo, c - lo * .35 + sp * .0035, c + lo * .35 + sp * .0030, c + lo - sp * .001], 1), 'rotcloth', WS(['armL', 'foreL'], 8), closed=False, us=.35, vs=5, col=np.repeat((.80 + .20 * np.sin(th * 1.0 + 1))[:, None], 4, 1))
    e0 = at_guard(c[-1], 'foreL'); fd = nrm(at_guard(Wr, 'foreL') - at_guard(E_, 'foreL')); m = 11; rag([e0 + V(0, 0, .010), e0 + V(.010, .004, -.09), e0 + V(.002, .010, -.18), e0 + V(.012, .008, -.27)], .026, W1('foreL'), out=(.5, -1, 0), rows=m, cols=5, seed=12, side=nrm(fd + V(.3, 0, .4)), square=True, taper=.25, wave=.012); k = np.repeat(smooth(.05, .45, np.linspace(0, 1, m)), 5); unpose({'foreL': 1 - k, 'slvL0': k})
    p = E_ * 0 + J['foreR'][0] + (J['foreR'][1] - J['foreR'][0]) * .16; d_ = nrm(J['foreR'][1] - J['foreR'][0]); grid(tube([p - d_ * .030, p - d_ * .012, p + d_ * .010, p + d_ * .024], [.0235, .0265, .0250, .0225], 9), 'rotcloth', WS(['foreR', 'armR'], 8), us=1, vs=.4)      # right: one knot of it at the elbow
    # waist: a straw rope over what is left of the skirt band
    a = np.linspace(0, 2 * np.pi, 25); rp = lambda ph: np.array([WAIST(np.degrees(q)) * V(1.03, 1.03, 1) + V(np.sin(q), -np.cos(q), 0) * .003 * np.sin(q * 9 + ph) + V(0, 0, .008 + .0035 * np.cos(q * 9 + ph)) for q in a])
    for ph in (0, np.pi): grid(tube(rp(ph), [.0072] * 25, 5, V(0, 0, 1)), 'rotstraw', W1('hips'), us=.5, vs=12)
    for dx, L in ((-.02, .20), (.012, .14)): p = at_guard(WAIST(18) * V(1, 1.05, 1) + V(dx, 0, 0), 'hips'); rws = 8; grid(tube(lerp_path([p, p + V(-.004, -.010, -.4 * L), p + V(dx * .5, -.006, -L)], rws), [.0066] * 7 + [.010], 5), 'rotstraw', W1('hips'), us=.5, vs=3); k = np.repeat(smooth(.05, .4, np.linspace(0, 1, rws)), 5); unpose({'hips': 1 - k, 'tasF0': k})
    # the skirt: one wide width left behind him on his left, a few ends in front, and nothing over the right thigh
    for k, sg in enumerate((((92, 107, .30, .35), (107, 121, .47, .49), (121, 130, .36, .37), (130, 152, .56, .59), (152, 160, .44, .42), (160, 176, .54, .52), (176, 187, .38, .33)), ((-172, -160, .47, .45), (-160, -152, .53, .50), (-152, -141, .31, .33)), ((-118, -105, .22, .17),),
                            ((3, 12, .37, .39), (12, 21, .44, .43), (21, 27, .28, .27)), ((38, 43, .22, .22), (43, 57, .52, .49)), ((66, 84, .18, .23),), ((-25, -14, .21, .15),))): panel(sg, seed=k + 2)
    # what clings to him: earth on everything that faced up, moss, and the roots he came through
    part('rags', i0, ('rotcloth',)); i0 = len(PARTS)
    for p, nm_, r, m_, bn in (((.120, .010, 1.476), (.2, 0, 1), .040, 'soil', ['clavL', 'chest']), ((.066, .058, 1.474), (0, .5, 1), .042, 'moss', ['chest']), ((-.105, .030, 1.462), (-.2, .2, 1), .044, 'moss', ['clavR', 'chest']), ((-.150, .010, 1.446), (-.4, 0, 1), .032, 'soil', ['clavR', 'chest']), ((-.020, .070, 1.474), (0, .6, 1), .036, 'soil', ['chest']),
                                ((-.100, .020, 1.098), (-.5, 0, 1), .026, 'moss', ['hips']), ((-.085, -.020, 1.060), (-.2, -.5, 1), .022, 'soil', ['hips']), ((.105, .010, 1.095), (.4, 0, 1), .024, 'soil', ['hips'])): clump(p, nm_, r, m_, bn, .34)
    part('rags', i0); i0 = len(PARTS)
    for i, j, r, m_ in ((0, 13, .034, 'moss'), (1, 17, .028, 'moss'), (2, 9, .024, 'soil'), (3, 15, .026, 'soil')): q = RPL[i](j); clump(PL(q), RP @ (q * V(1, 1, 0) + V(0, 0, .03)), r, m_, pw, .22, k=11)
    part('plate', i0)
    for i, (p, L, bn) in enumerate(((V(-.120, -.055, 1.235), .24, 'chest'), (V(-.070, -.085, 1.215), .17, 'chest'), (V(-.128, .02, 1.225), .20, 'chest'), (V(-.090, .030, 1.06), .22, 'hips'), (V(.030, .06, 1.19), .20, 'spine'))):
        q = np.random.default_rng(60 + i); c = [p]; 
        for k in range(4): c.append(c[-1] + V(.020 * q.standard_normal(), .016 * q.standard_normal(), -L / 4))
        c = [p + dn(bn, GR[bn] @ V(*(u - p)) * V(1, 1, 0) * .5 + V(0, 0, u[2] - p[2])) for u in c]; grid(tube(lerp_path(c, 10), np.linspace(.0030, .0008, 10), 4), 'rcord', W1(bn))
    i0 = len(PARTS); sword(); part('sword', i0); i0 = len(PARTS); spear(); part('spear', i0); return PARTS

def sword():
    g = GRIP0; e = nrm(ARM_D); sd = np.cross(g, e); O = J['handR'][1]; T_ = lambda a, b, c: O + g * a + e * b + sd * c; sw = W1('sword'); curve = lambda a: -.020 * ((a - .06) / .72) ** 2 * (1 if a > .06 else 0)
    R = []; A = np.linspace(.062, BLADE, 40); q = np.random.default_rng(3); chip = np.zeros(40)
    for c, d in ((.17, .0040), (.235, .0065), (.30, .003), (.372, .0085), (.385, .006), (.47, .005), (.53, .0075)): chip = np.maximum(chip, d * np.clip(1 - np.abs(A - c) / .010, 0, 1))
    for i, a_ in enumerate(A):
        h = .0155 - .003 * (a_ - .06) / .74; k = curve(a_); eb = k + h - chip[i] - .0008 * q.random(); bb = k - h; th = .0034; md = bb + (eb - bb) * .42; z = (i == 39) * V(1, 1, 1); s_ = lambda b: a_ - (i == 39) * (.030 * (k + h - b) / (2 * h)) + (i == 39) * .006 * np.sin(b * 900)       # snapped on a slant
        R.append([T_(s_(eb), eb, 0), T_(s_(md), md, th), T_(s_(bb), bb + .001, th * .8), T_(s_(bb), bb, 0), T_(s_(bb), bb + .001, -th * .8), T_(s_(md), md, -th)])
    grid(R, 'rblade', sw, us=1, vs=2, caps=(True, True)); grid(tube([T_(t, curve(t), 0) for t in (.05, .062, .078, .082)], [(.006, .0155), (.0066, .0165), (.0062, .0160), (.004, .0150)], 8, e), 'rust', sw, caps=(True, True))
    b = np.linspace(0, 2 * np.pi, 20, endpoint=False); br = 1 - .30 * np.exp(-((b - 4.2) / .35) ** 2); G = lambda a_, k: np.array([T_(a_, np.sin(u) * .036 * k * v, np.cos(u) * .034 * k * v) for u, v in zip(b, br)]); grid([G(.043, .2), G(.0425, .92), G(.044, 1), G(.049, 1), G(.0505, .92), G(.050, .2)], 'rust', sw, caps=(True, True), flip=True)
    hp = [T_(t, -.004 * ((t + .1) / .15) ** 2, 0) for t in np.linspace(.041, -.195, 16)]; grid(tube(hp, [(.0118 - .001 * np.sin(np.pi * i / 15), .0155 - .0022 * np.sin(np.pi * i / 15)) for i in range(16)], 10, e), 'ito', sw, us=2, vs=8, caps=(True, True), col=np.full((16, 10), .50))
    p = T_(-.150, .012, 0); grid(tube(lerp_path([p, p + e * .03 - g * .02, p + e * .05 - g * .08], 7), [.0036] * 7, 4), 'rcord', sw)
def spear():
    """the other weapon, on the same bone and the same grip: show either the sword_ or the spear_ materials, never both. 2.35 m, held .9 m from the butt"""
    g = GRIP0; e = nrm(ARM_D); sd = np.cross(g, e); O = J['handR'][1]; T_ = lambda a, b=0, c=0: O + g * a + e * b + sd * c; sw = W1('sword'); t = np.linspace(-.90, 1.12, 26); bow = lambda a: .010 * np.sin((a + .9) * 1.55)
    grid(tube([T_(a, bow(a) + .0012 * np.sin(a * 23)) for a in t], [.0142 - .0018 * (a > .9) for a in t], 7, e), 'shaft', sw, us=.3, vs=6, caps=(True, True)); k0 = bow(1.12)
    grid(tube([T_(a, bow(a)) for a in (-.905, -.90, -.83, -.825)], [.012, .0165, .0162, .0145], 7, e), 'rust', sw, caps=(True, True)); grid(tube([T_(a, bow(a)) for a in (1.02, 1.03, 1.12, 1.15)], [.0140, .0168, .0150, .0100], 7, e), 'rust', sw, caps=(True, True))
    for a0 in (.70, .93): grid(tube([T_(a, bow(a)) for a in np.linspace(a0, a0 + .07, 5)], [.0150, .0168, .0163, .0170, .0150], 7, e), 'rcord', sw)
    A = np.linspace(1.13, 1.45, 13); R = []                                                               # a straight leaf of a blade, bitten on one side
    for i, a_ in enumerate(A):
        u = i / 12; h = .0165 * np.interp(u, [0, .12, .55, .86, 1], [.55, 1, .95, .62, .04]); c = .006 * np.exp(-((u - .42) / .04) ** 2) + .004 * np.exp(-((u - .70) / .04) ** 2); th = .0042 * np.interp(u, [0, .8, 1], [1.3, .8, .1]); R.append([T_(a_, k0 + h - c, 0), T_(a_, k0, th), T_(a_, k0 - h, 0), T_(a_, k0, -th)])
    grid(R, 'rblade', sw, us=1, vs=1.4, caps=(True, True))
    for j, L in enumerate((.16, .11, .19)): p = T_(1.0, bow(1.) + .014 * np.cos(j * 2.1), .014 * np.sin(j * 2.1)); q = dn('sword'); rows = 6; grid(tube(lerp_path([p, p + q * L * .5 + V(.006 * np.sin(j * 3), .006 * np.cos(j * 2), 0), p + q * L], rows), [(.0085, .0016)] * 5 + [(.002, .001)], 4), 'rcord', sw)
if __name__ == '__main__':
    import collections; build(); c = collections.Counter()
    for p in PARTS: c[p['mat']] += sum(len(f) - 2 for f in p['F'])
    print(sum(c.values()), 'tris', len(c), 'materials', dict(c))
