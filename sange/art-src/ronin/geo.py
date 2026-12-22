# geo.py - the ronin's shapes and textures. Metres, Z up, facing -Y; his left is +X.
import numpy as np
rng = np.random.default_rng(7)
V = lambda *a: np.array(a, float)
def nrm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def smooth(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# rest skeleton: name -> (head, tail, parent)
J = {}
def B(n, h, t, p=None): J[n] = (V(*h), V(*t), p)
B('root', (0, 0, 0), (0, -.2, 0)); B('hips', (0, 0, .97), (0, 0, 1.08), 'root')
B('spine', (0, 0, 1.08), (0, 0, 1.24), 'hips'); B('chest', (0, 0, 1.24), (0, .005, 1.47), 'spine')
B('neck', (0, .01, 1.47), (0, -.005, 1.575), 'chest'); B('head', (0, -.005, 1.575), (0, -.005, 1.82), 'neck')
for s, x in (('L', 1), ('R', -1)):
    B('clav' + s, (.025 * x, 0, 1.43), (.175 * x, .01, 1.435), 'chest')
    B('arm' + s, (.175 * x, .01, 1.435), (.383 * x, .02, 1.225), 'clav' + s)
    B('fore' + s, (.383 * x, .02, 1.225), (.565 * x, -.005, 1.035), 'arm' + s)
    B('hand' + s, (.565 * x, -.005, 1.035), (.628 * x, -.014, .969), 'fore' + s)
    B('thigh' + s, (.095 * x, 0, .95), (.108 * x, -.018, .515), 'hips')
    B('shin' + s, (.108 * x, -.018, .515), (.113 * x, .022, .09), 'thigh' + s)
    B('foot' + s, (.113 * x, .022, .09), (.122 * x, -.115, .022), 'shin' + s)
    B('toe' + s, (.122 * x, -.115, .022), (.126 * x, -.195, .018), 'foot' + s)
# the sword bone sits in the right fist; its axis is the blade
HR0 = J['handR'][1]; ARM_D = nrm(J['handR'][1] - J['handR'][0])
GRIP0 = nrm(np.cross(ARM_D, V(0, 1, 0)))            # thumb side
GRIP0 = GRIP0 if GRIP0[2] > 0 else -GRIP0
B('sword', HR0, HR0 + GRIP0 * .2, 'handR')
# cloth chains
COAT = [(-62, 'cA'), (-105, 'cB'), (-152, 'cC'), (152, 'cD'), (105, 'cE'), (62, 'cF')]   # degrees from the front, + is his left
CHAINS = {}
def chain(n, pts, parent):
    prev = parent; names = []
    for i in range(len(pts) - 1):
        B(f'{n}{i}', pts[i], pts[i + 1], prev); prev = f'{n}{i}'; names.append(prev)
    CHAINS[n] = (names, parent)
def around(deg, rx, ry, z): a = np.radians(deg); return (np.sin(a) * rx, -np.cos(a) * ry, z)
for d, n in COAT: chain(n, [around(d, .165 + .035 * i, .135 + .04 * i, 1.02 - .185 * i) for i in range(4)], 'hips')
chain('hair', [(0, .105, 1.70), (0, .165, 1.60), (0, .185, 1.47), (0, .19, 1.33), (0, .19, 1.20)], 'head')
chain('scL', [(.05, .10, 1.50), (.08, .17, 1.40), (.10, .20, 1.26), (.11, .21, 1.11)], 'chest')
chain('scR', [(.01, .11, 1.50), (.0, .19, 1.41), (-.01, .22, 1.29), (-.015, .23, 1.16)], 'chest')
for s, x in (('L', 1), ('R', -1)): chain('slv' + s, [(.43 * x, .02, 1.175), (.43 * x, .04, 1.01)], 'fore' + s)
for s, x in (('L', 1), ('R', -1)): chain('tas' + s, [(.17 * x, -.06, 1.03), (.19 * x, -.075, .82)], 'hips')
chain('tasF', [(0, -.145, 1.03), (0, -.17, .82)], 'hips'); chain('tasK', [(0, .135, 1.03), (0, .16, .82)], 'hips')

PARTS = []
def seg_w(P, bones, power=5):
    D = []
    for b in bones:
        a, c, _ = J[b]; ab = c - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); D.append(np.linalg.norm(P - (a + t[:, None] * ab), axis=1))
    W = 1 / (np.array(D).T + .012) ** power; W /= W.sum(1, keepdims=True); W[W < .03] = 0; W /= W.sum(1, keepdims=True)
    return {b: W[:, i] for i, b in enumerate(bones)}
def add(P, F, UV, mat, W, col=None):
    PARTS.append(dict(P=np.asarray(P, float), F=F, UV=UV, mat=mat, W=W, col=np.ones(len(P)) if col is None else np.asarray(col, float)))
def grid(R, mat, W, closed=True, us=1., vs=1., caps=(False, False), col=None, flip=False):
    """R: rings [m, n, 3]. UV runs us across, vs along."""
    R = np.asarray(R); m, n, _ = R.shape; P = R.reshape(-1, 3); F = []; UV = []
    for i in range(m - 1):
        for j in range(n if closed else n - 1):
            k = (j + 1) % n; q = [i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]
            uv = [(us * j / n, vs * i / (m - 1)), (us * (j + 1) / n, vs * i / (m - 1)), (us * (j + 1) / n, vs * (i + 1) / (m - 1)), (us * j / n, vs * (i + 1) / (m - 1))]
            if flip: q.reverse(); uv.reverse()
            F.append(q); UV.append(uv)
    P = [*P]; c = None if col is None else [*np.asarray(col, float).reshape(-1)]
    for e, on in enumerate(caps):
        if on:
            r = R[0 if e == 0 else -1]; P.append(r.mean(0)); ci = len(P) - 1; base = 0 if e == 0 else (m - 1) * n
            if c is not None: c.append(c[base])
            for j in range(n):
                q = [base + j, ci, base + (j + 1) % n] if (e == 0) != flip else [base + (j + 1) % n, ci, base + j]
                F.append(q); UV.append([(0, 0), (.5, .5), (1, 0)])
    P = np.array(P); add(P, F, UV, mat, W(P) if callable(W) else W, c)
def ell(c, rx, ry, n, pw=2., off=0., z=None):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False) + off; s, co = np.sin(a), -np.cos(a)
    return np.stack([c[0] + np.sign(s) * np.abs(s) ** (2 / pw) * rx, c[1] + np.sign(co) * np.abs(co) ** (2 / pw) * ry, np.full(n, c[2])], 1)
def tube(path, rad, n=16, ref=V(0, 1, 0), disp=None):
    path = np.asarray(path, float); T = nrm(np.gradient(path, axis=0)); out = []
    for i, (p, t) in enumerate(zip(path, T)):
        u = nrm(np.cross(t, ref)); w = np.cross(u, t); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        r = np.broadcast_to(np.asarray(rad[i], float), (2,)); d = 0 if disp is None else disp(i / (len(path) - 1), a)
        out.append(p + np.outer(np.sin(a) * (r[0] + d), u) + np.outer(np.cos(a) * (r[1] + d), w))
    return np.array(out)
def lerp_path(pts, m):
    pts = np.asarray(pts, float); x = np.linspace(0, len(pts) - 1, m); i = np.clip(x.astype(int), 0, len(pts) - 2); f = (x - i)
    P = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]]); a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]; f = f.reshape(-1, *([1] * (pts.ndim - 1)))
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)

def build():
    PARTS.clear()
    # kimono torso
    prof = [(1.00, .150, .118, 2.2), (1.08, .142, .112, 2.2), (1.17, .147, .116, 2.3), (1.27, .163, .126, 2.4), (1.36, .180, .126, 2.6), (1.42, .178, .112, 2.6), (1.455, .135, .092, 2.3), (1.485, .078, .070, 2.), (1.52, .063, .062, 2.)]
    K = lerp_path([[z, a, b, p] for z, a, b, p in prof], 26)
    grid([ell((0, .003, k[0]), k[1], k[2], 40, k[3]) for k in K], 'kimono', lambda P: seg_w(P, ['hips', 'spine', 'chest', 'clavL', 'clavR', 'neck'], 4), us=5, vs=3)
    # crossed collar
    for sx, r in ((1, 1.), (-1, 1.02)):
        path = lerp_path([(-.066 * sx, .05, 1.515), (-.071 * sx, -.035, 1.494), (-.060 * sx, -.092 * r, 1.455), (-.036 * sx, -.118 * r, 1.418), (-.008 * sx, -.127 * r, 1.385), (.006 * sx, -.112 * r, 1.345)], 16)
        grid(tube(path, [(.021, .008)] * 16, 8, V(0, 1, .4)), 'collar', lambda P: seg_w(P, ['chest', 'neck', 'spine'], 4), us=1, vs=4, caps=(True, True))
    # neck, head under the hat, and the scarf pulled over the nose
    grid([ell((0, .005 - .01 * t, 1.46 + .14 * t), .058, .06, 18) for t in np.linspace(0, 1, 5)], 'skin', lambda P: seg_w(P, ['neck', 'head', 'chest'], 4))
    H = []
    for z, w, f, b in lerp_path([(1.565, .035, .055, .045), (1.585, .055, .083, .065), (1.62, .068, .09, .085), (1.66, .073, .089, .098), (1.70, .076, .092, .104), (1.745, .075, .088, .10), (1.785, .060, .066, .08), (1.81, .03, .03, .04)], 22):
        a = np.linspace(0, 2 * np.pi, 28, endpoint=False); x = np.sin(a) * w; c = np.cos(a); y = np.where(c > 0, -c * f, -c * b) - .008
        front = np.clip(c, 0, 1) ** 10; y -= front * .019 * np.exp(-((z - 1.655) / .022) ** 2) + np.clip(c, 0, 1) ** 4 * .006 * np.exp(-((z - 1.71) / .012) ** 2)
        y += .010 * np.exp(-((z - 1.692) / .011) ** 2) * (np.exp(-((a - .36) / .17) ** 2) + np.exp(-((a - 2 * np.pi + .36) / .17) ** 2))
        H.append(np.stack([x, y, np.full(28, z)], 1))
    grid(H, 'skin', lambda P: {'head': np.ones(len(P))}, caps=(True, True))
    for sx in (1, -1):
        c = V(.033 * sx, -.0855, 1.691); grid([ell((c[0], c[1], c[2] + .0065 * np.sin(t)), .0125 * np.cos(t) + 1e-4, .0065 * np.cos(t) + 1e-4, 10) for t in np.linspace(-1.5, 1.5, 6)], 'eye', lambda P: {'head': np.ones(len(P))})
        grid(tube(lerp_path([(.014 * sx, -.101, 1.703), (.034 * sx, -.099, 1.7105), (.057 * sx, -.081, 1.707)], 7), [(.004, .004)] * 7, 6), 'hair', lambda P: {'head': np.ones(len(P))}, caps=(True, True))
    S = []
    for i, (z, r, f) in enumerate(lerp_path([(1.440, .112, .114), (1.468, .134, .136), (1.500, .122, .128), (1.532, .088, .094), (1.562, .079, .098), (1.605, .083, .118), (1.648, .082, .1235), (1.670, .079, .114)], 34)):
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False); fold = .0065 * np.sin(z * 150 + 2.6 * np.sin(a * 2 + 1) + np.sin(a * 3)) * (1 - smooth(1.60, 1.66, z)) + .0035 * np.sin(a * 5 + z * 60)
        S.append(np.stack([np.sin(a) * (r + fold), -np.cos(a) * (np.where(np.cos(a) > 0, f, r + .012) + fold) - .004, z + .012 * np.cos(a) * smooth(1.5, 1.6, z) + .008 * np.sin(a * 3 + z * 9)], 1))
    grid(S, 'scarf', lambda P: {'head': smooth(1.53, 1.60, P[:, 2]), 'neck': smooth(1.47, 1.53, P[:, 2]) * (1 - smooth(1.53, 1.60, P[:, 2])), 'chest': 1 - smooth(1.47, 1.53, P[:, 2])}, us=4, vs=1.2)
    # hair, tail tied high
    grid([ell((0, .012, z), w, d, 24) for z, w, d in lerp_path([(1.62, .073, .088), (1.68, .083, .102), (1.74, .083, .103), (1.79, .066, .083), (1.815, .02, .03)], 9)], 'hair', lambda P: {'head': np.ones(len(P))}, us=6)
    hc = [J[b][0] for b in CHAINS['hair'][0]] + [J[CHAINS['hair'][0][-1]][1]]
    grid(tube(lerp_path(hc, 18), [(r, r * .8) for r in np.interp(np.linspace(0, 1, 18), [0, .1, .35, .7, 1], [.018, .024, .036, .027, .003])], 14, disp=lambda t, a: .0035 * np.sin(a * 6 + t * 5)), 'hair', lambda P: seg_w(P, ['head'] + CHAINS['hair'][0], 5), us=3, vs=1, caps=(True, True))
    # kasa: a wide shallow straw cone, a little battered
    a = np.linspace(0, 2 * np.pi, 56, endpoint=False); top, und = [], []
    for t in np.linspace(0, 1, 12):
        r = .012 + .315 * t; droop = .014 * np.sin(a * 2 + .7) * t ** 2 + .006 * np.sin(a * 7) * t ** 3; z = 1.875 - .165 * t ** 1.12 + droop
        top.append(np.stack([np.sin(a) * r, -np.cos(a) * r - .01, z], 1)); und.append(np.stack([np.sin(a) * r, -np.cos(a) * r - .01, z - .010 + .004 * t], 1))
    hw = lambda P: {'head': np.ones(len(P))}
    grid(top, 'straw', hw, us=8, vs=1, caps=(True, False), flip=True); grid(und, 'strawin', hw, us=8, vs=1, col=np.full((12, 56), .45)); grid([top[-1], und[-1]], 'straw', hw, us=8, vs=.05, flip=True)
    grid([np.stack([np.sin(a) * r, -np.cos(a) * r - .01, np.full(56, z)], 1) for r, z in ((.055, 1.858), (.060, 1.866), (.03, 1.884), (.004, 1.892))], 'straw', hw, us=4, vs=.3)
    for sx in (1, -1): grid(tube(lerp_path([(.115 * sx, -.02, 1.80), (.088 * sx, -.03, 1.68), (.055 * sx, -.055, 1.575), (0, -.068, 1.553)], 12), [.0035] * 12, 6), 'cord', hw)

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
            gk = g * (.027 - .0185 * k); r = .0098 - .0008 * (k == 3); q = [C + gk + hd * -.030 + back * .021, C + gk + hd * .010 + back * .025, C + gk + hd * .031 + back * .009, C + gk + hd * .029 - back * .013, C + gk + hd * .008 - back * .024, C + gk + hd * -.010 - back * .020]
            grid(tube(lerp_path(q, 14), np.interp(np.linspace(0, 1, 14), [0, .4, .9, 1], [r * 1.05, r * 1.1, r * .9, r * .5]), 9, g), 'skin', w, caps=(True, True))
        grid(tube(lerp_path([W0 - hd * .012, W0 + hd * .02 + back * .004, C - hd * .022 + back * .012, C + hd * .004 + back * .017], 9), [(.024, .021), (.028, .020), (.034, .018), (.039, .017), (.041, .016), (.042, .015), (.041, .0135), (.039, .012), (.036, .009)], 14, back), 'skin', w, caps=(True, True))
        grid(tube(lerp_path([C + g * .012 - hd * .040 - back * .004, C + g * .040 - hd * .018 - back * .012, C + g * .044 + hd * .006 - back * .020, C + g * .030 + hd * .020 - back * .026], 11), np.interp(np.linspace(0, 1, 11), [0, .4, .9, 1], [.016, .0115, .010, .005]), 9, back), 'skin', w, caps=(True, True))

    # breastplate: laced lames, stepping out as they go down
    R = []; n = 48; m = 6
    for i in range(m):
        t0, t1 = i / m, (i + 1) / m
        for e, t in ((0, t0), (1, t1)):
            z = 1.375 - .325 * t; rx = np.interp(t, [0, .35, .75, 1], [.172, .184, .164, .172]) + .006 * e; ry = np.interp(t, [0, .35, .75, 1], [.128, .143, .130, .136]) + .006 * e
            p = ell((0, 0, z), rx, ry, n, 2.5); an = np.linspace(0, 2 * np.pi, n, endpoint=False); p[:, 2] += (1 - smooth(0, .4, t)) * (-.050 * np.abs(np.sin(an)) ** 2 + .012 * np.abs(np.cos(an))); R.append(p)
    grid(R, 'lame', lambda P: seg_w(P, ['spine', 'chest', 'hips'], 4), us=12, vs=6, flip=True)
    grid([ell((0, 0, z), rx, ry, n, 2.5) + np.outer(-.050 * np.abs(np.sin(an)) ** 2 + .012 * np.abs(np.cos(an)), V(0, 0, 1)) for z, rx, ry in ((1.372, .174, .130), (1.386, .180, .136), (1.392, .174, .130), (1.383, .162, .118))], 'iron', lambda P: seg_w(P, ['chest', 'spine'], 4), flip=True)
    for sx in (1, -1):
        grid(tube(lerp_path([(.098 * sx, -.118, 1.355), (.112 * sx, -.108, 1.42), (.118 * sx, -.01, 1.487), (.110 * sx, .09, 1.43), (.098 * sx, .122, 1.36)], 18), [(.028, .009)] * 18, 10, V(sx, 0, .2)), 'leather', lambda P: seg_w(P, ['chest', 'clavL', 'clavR'], 4), caps=(True, True), vs=2)
    # shoulder guard, his left only: he lost the other
    R = []
    for i in range(6):
        for e in (0, 1):
            t = (i + e) / 6; a = np.linspace(-1.25, 1.25, 18); r = .088 + .007 * e + .012 * t; c = V(.205 + .115 * t, .008, 1.468 - .165 * t); ou = nrm(V(.78, 0, .62)); dn = nrm(V(.62, 0, -.78))
            R.append(np.array([c + ou * (r * np.cos(b) - .028) + V(0, 1, 0) * r * 1.16 * np.sin(b) for b in a]))
    R = np.array(R); w = lambda P: {'armL': np.full(len(P), .62), 'clavL': np.full(len(P), .38)}
    grid(R, 'lame', w, closed=False, us=6, vs=6, flip=True)
    grid([R[0] + V(-.012, 0, .010), R[0] + V(.004, 0, .014), R[0]], 'iron', w, closed=False, flip=True)
    # sash and the empty scabbards
    grid([ell((0, 0, z), .166 + .006 * np.sin(z * 210), .134 + .006 * np.sin(z * 210), 40, 2.4) for z in np.linspace(1.00, 1.085, 14)], 'sash', lambda P: seg_w(P, ['hips', 'spine'], 4), us=5, vs=1)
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

# ── textures: (colour, height, roughness), tileable ──
def fnoise(n, beta=1.6, seed=0, sx=1, sy=1):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((n, n))); fx = np.fft.fftfreq(n)[None] * n * sx; fy = np.fft.fftfreq(n)[:, None] * n * sy; k = np.sqrt(fx ** 2 + fy ** 2); k[0, 0] = 1
    o = np.real(np.fft.ifft2(f / k ** beta)); o -= o.mean(); return o / o.std()
def textures(n=512):
    y, x = np.mgrid[0:n, 0:n] / n; T = {}; H = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
    def col(h, m): return np.clip(H(h)[None, None] * m[..., None], 0, 1)
    weave = .5 + .25 * np.sin(x * 2 * np.pi * 64) * np.sin(y * 2 * np.pi * 64) + .12 * fnoise(n, .8, 3); wear = fnoise(n, 1.7, 5)
    def cloth(h, w=.16, stripes=0):
        m = 1 + w * wear + .22 * (weave - .5)
        if stripes: m = m * (1 - .30 * smooth(.86, .95, np.cos(x * 2 * np.pi * stripes)))
        return col(h, m), weave * .8 + .25 * wear, np.clip(.88 + .04 * wear, 0, 1)
    T['kimono'] = cloth('39404f'); T['coat'] = cloth('2f3340', .22); T['lining'] = cloth('6b2a26', .2); T['collar'] = cloth('b9ae98', .10); T['hakama'] = cloth('4c4a4d', .18, 8); T['scarf'] = cloth('662420', .13); T['sash'] = cloth('9c8f78', .16); T['tabi'] = cloth('2b2a2d', .14)
    band = (y * 8 + .22 * np.sin(x * 2 * np.pi)) % 1; T['wrap'] = (col('8d8271', (.62 + .5 * smooth(0, .22, band)) * (1 + .14 * wear + .2 * (weave - .5))), smooth(0, .25, band) * 1.6 + weave * .5, np.full((n, n), .92))
    # one laced lame per tile: lacquer, a rolled lower edge, silk cords
    u = (x * 4) % 1; v = y; cord = smooth(.17, .12, np.abs(u - .5)) * smooth(.05, .12, v) * smooth(.90, .80, v); braid = .5 + .5 * np.sin((v * 22 + np.abs(u - .5) * 9) * 2 * np.pi); chips = smooth(1.35, 1.9, fnoise(n, 1.1, 11)); lac = 1 + .35 * fnoise(n, 1.5, 12)
    base = col('1d1a1c', lac); base = base * (1 - chips[..., None] * .8) + col('6a5444', np.ones((n, n))) * chips[..., None] * .8; red = col('7c2a24', (.55 + .55 * braid) * (1 + .15 * wear)); C = base * (1 - cord[..., None]) + red * cord[..., None]
    T['lame'] = (C, cord * (1.1 + .5 * braid) + smooth(.84, .95, v) * 1.6 - chips * .4, np.clip(.36 + .5 * cord + .3 * chips + .05 * wear, 0, 1))
    st = fnoise(n, 1.0, 21, sx=.12, sy=1.0); rib = .5 + .5 * np.sin(x * 2 * np.pi * 12); T['straw'] = (col('a68a57', .72 + .22 * rib + .16 * st), rib * 1.4 + st * .5, np.full((n, n), .9))
    # hilt wrap: diamonds of ray skin between crossed cord
    d1 = np.abs(((x * 2 + y) % 1) - .5); d2 = np.abs(((x * 2 - y) % 1) - .5); over = np.minimum(d1, d2); dia = smooth(.24, .30, over); peb = .5 + .5 * np.sin(x * 2 * np.pi * 26) * np.sin(y * 2 * np.pi * 26); c2 = col('26232b', 1 + .2 * wear) * (1 - dia[..., None]) + col('cfc6b2', .75 + .25 * peb) * dia[..., None]; T['ito'] = (c2, (1 - dia) * 2 + peb * .4 * dia, np.full((n, n), .8))
    # blade: across x is once round the section; edge at x=0 and 1. A wandering temper line
    ed = np.minimum(x, 1 - x) * 6; ham = .62 + .10 * np.sin(y * 2 * np.pi * 9 + 1.3 * np.sin(y * 2 * np.pi * 4)) + .05 * np.sin(y * 2 * np.pi * 23); hz = smooth(ham + .10, ham - .10, ed); T['blade'] = (col('9aa0a8', 1 + 0 * x) * (1 - hz[..., None]) + col('e8ecef', np.ones((n, n))) * hz[..., None], x * 0, .20 + .24 * hz)
    pores = fnoise(n, .7, 31); T['skin'] = (col('a9795c', 1 + .05 * wear + .03 * pores), pores * .25, np.full((n, n), .62))
    strand = fnoise(n, 1.0, 41, sx=1.0, sy=.05); T['hair'] = (col('17130f', 1 + .45 * strand), strand * 1.1, np.clip(.46 + .08 * strand, 0, 1))
    T['leather'] = (col('4a3226', 1 + .2 * wear), fnoise(n, 1.0, 51) * .6, np.full((n, n), .7)); T['iron'] = (col('56545a', 1 + .22 * wear), fnoise(n, 1.2, 61) * .35, np.clip(.44 + .10 * wear, 0, 1))
    T['saya'] = (col('4a1512', 1 + .10 * wear), wear * .05, np.full((n, n), .26)); return T
PLAIN = {'eye': ((.012, .010, .010), 0, .12), 'cord': ((.03, .022, .02), 0, .8), 'gold': ((.62, .42, .16), 1, .32), 'strawin': None}
METAL = {'blade': 1., 'iron': .75, 'lame': 0., 'gold': 1.}
