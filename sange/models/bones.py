# bones.py - undead anatomy on the shared skeleton. Every function add()s parts already weighted to their bones.
# Import it from a character module and call what shows; nothing here is needed by the hero.
#   T = skull(roll=10, jaw=14)   -> T(points) maps skull space to the model, so a hat can sit on it
#   ribs(), sternum(), spine(), pelvis(), shoulder(s), upper_arm(s), fore_arm(s), hand(s, curl), thigh(s), shin(s), foot(s)
#   sinew(a, b, bones), membrane(), clump(p, n, r, mat, bones), rag(path, width, bones)
# Materials: bone, sinew, void, ember, hair (kit). s is 'L' or 'R'; his left is +X.
import numpy as np
from kit import *
import kit
R9 = np.random.default_rng(41)
kit.PLAIN['ember'] = ((.02, .006, .002), 0, 1., (.80, .15, .03), .30)      # a coal, not an eye
SX = {'L': 1, 'R': -1}
def W1(b): return lambda P: {b: np.ones(len(P))}
def WS(bones, p=5): return lambda P: seg_w(P, list(bones), p)
def turn(ax, deg):
    a = np.radians(deg); x, y, z = nrm(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])

# ── solids from distance functions: smooth joins and cut-outs that rings cannot do ──
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def E(p, c, r): q = p - np.array(c); r = np.array(r, float); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r ** 2, axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def C(p, a, b, ra, rb=None):
    a = np.array(a, float); b = np.array(b, float); rb = ra if rb is None else rb; ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def nets(f, lo, hi, h):
    """surface nets -> (points, quads), outward faces"""
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(g); s = D < 0; n = np.array(D.shape) - 1; acc = np.zeros((*n, 3)); cnt = np.zeros(n)
    sl = lambda o, d: tuple(slice(o[i], o[i] + n[i]) for i in range(3))
    for d in range(3):
        for u in (0, 1):
            for v in (0, 1):
                o = [0, 0, 0]; e1, e2 = [q for q in range(3) if q != d]; o[e1] = u; o[e2] = v; q = list(o); q[d] = 1; A, B_ = D[sl(o, d)], D[sl(q, d)]; m = (A < 0) != (B_ < 0); t = np.where(m, A / np.where(m, A - B_, 1), 0); acc += np.where(m[..., None], g[sl(o, d)] + (g[sl(q, d)] - g[sl(o, d)]) * t[..., None], 0); cnt += m
    live = cnt > 0; idx = np.full(n, -1); idx[live] = np.arange(live.sum()); P = acc[live] / cnt[live][:, None]; F = []
    for d in range(3):
        e1, e2 = (d + 1) % 3, (d + 2) % 3; a = [slice(None)] * 3; b = [slice(None)] * 3; a[d] = slice(0, -1); b[d] = slice(1, None); S0, S1 = s[tuple(a)], s[tuple(b)]; I = np.argwhere(S0 != S1)
        for c in I:
            if c[e1] < 1 or c[e2] < 1 or c[e1] >= n[e1] or c[e2] >= n[e2]: continue
            q = []
            for u, v in ((-1, -1), (0, -1), (0, 0), (-1, 0)): k = c.copy(); k[e1] += u; k[e2] += v; q.append(int(idx[tuple(k)]))
            F.append(q if S0[tuple(c)] else q[::-1])
    gr = lambda p: np.stack([(f(p + V(*(1e-4 * np.eye(3)[i]))) - f(p - V(*(1e-4 * np.eye(3)[i])))) / 2e-4 for i in range(3)], -1)
    for _ in range(3): N = gr(P); P = P - np.clip(f(P), -h * .5, h * .5)[:, None] * N / np.maximum((N ** 2).sum(1), .25)[:, None]
    return P, F
def solid(f, lo, hi, h, mat, W, xf=lambda p: p, col=None, uv=6., cut=None, round_=0):
    """cut(P) -> mask of points that take the 'void' material (the bottom of a socket)"""
    P, F = nets(f, lo, hi, h); Q = xf(P); c = np.ones(len(P)) if col is None else col(P); Fa = np.array(F); n = np.cross(Q[Fa[:, 2]] - Q[Fa[:, 0]], Q[Fa[:, 3]] - Q[Fa[:, 1]]); k = np.abs(n).argmax(1); UV = [[tuple(Q[i][[j for j in range(3) if j != a]] * uv) for i in q] for q, a in zip(F, k)]
    if round_:                                                                # wrapped once round the middle instead: no seam down a forehead
        q = P * V(1, 1, 1); u = np.arctan2(q[:, 0], -q[:, 1]) / (2 * np.pi) * round_; v = np.arccos(np.clip(q[:, 2] / np.linalg.norm(q, axis=1), -1, 1)) / np.pi * round_ * .6; UV = []
        for f_ in F: a = u[f_]; a = np.where(a.max() - a > round_ / 2, a + round_, a); UV.append([(float(x), float(-y)) for x, y in zip(a, v[f_])])
    m = np.zeros(len(F), bool) if cut is None else cut(P)[Fa].all(1)
    for sel, mt in ((~m, mat), (m, 'void')):
        ii = np.nonzero(sel)[0]
        if not len(ii): continue
        used, inv = np.unique(Fa[ii], return_inverse=True); inv = inv.reshape(-1, 4); q = Q[used]; add(q, inv.tolist(), [UV[i] for i in ii], mt, W(q) if callable(W) else W, c[used])

# ── the skull. Skull space: origin mid-cranium, +x his left, -y forward, +z up ──
def _head(p):
    p = p * V(1, -1, 1); p = np.stack([np.sqrt(p[..., 0] ** 2 + 1e-6), p[..., 1], p[..., 2]], -1)           # x mirrored, y now forward
    d = E(p, (0, -.014, .004), (.0725, .090, .070)); d = smin(d, E(p, (0, .036, .004), (.056, .046, .056)), .022)
    d = smax(d, -E(p, (.086, .036, -.030), (.022, .030, .036)), .014); d = smin(d, E(p, (.030, .046, -.041), (.0330, .029, .0265)), .008)                                         # temples sunk in
    d = smin(d, C(p, (.010, .0800, -.0160), (.045, .062, -.0150), .0098, .0088), .010)                        # brow
    d = smin(d, C(p, (.0525, .056, -.018), (.0560, .048, -.056), .0068, .0085), .008)                         # outer rim of the socket
    d = smin(d, C(p, (.028, .067, -.068), (.0560, .047, -.060), .0100, .0115), .010)                          # cheekbone
    d = smin(d, C(p, (.058, .044, -.059), (.0665, .000, -.046), .0062, .0056), .006)                          # and its arch back to the ear
    d = smin(d, E(p, (0, .054, -.080), (.0285, .030, .030)), .014)                                            # upper jaw
    d = smin(d, C(p, (.0, .0755, -.012), (.0, .0840, -.034), .0082, .0062), .012)                              # nose bone
    d = smin(d, C(p, (.056, -.012, -.060), (.052, -.016, -.080), .012, .008), .010)                           # mastoid
    d = smin(d, smin(C(p, (.0245, .050, -.092), (.0150, .076, -.093), .0070), C(p, (.0150, .076, -.093), (0, .0825, -.093), .0070), .005), .006); d = smax(d, -E(p, (0, -.004, -.112), (.040, .050, .036)), .012)                                            # hollow under
    d = smax(d, -SOCK(p), .0055); d = smax(d, -NOSE(p), .003); return d
def SOCK(p): return smin(E(p, (.0300, .080, -.0400), (.0205, .038, .0180)), E(p, (.0360, .074, -.0430), (.0170, .034, .0170)), .006)
def NOSE(p): return smin(E(p, (.0060, .090, -.0720), (.0075, .026, .0095)), E(p, (.0, .092, -.0590), (.0065, .024, .0140)), .004)
HINGE = V(0, .000, -.056)
def _jaw(p):
    p = p * V(1, -1, 1); p = np.stack([np.sqrt(p[..., 0] ** 2 + 1e-6), p[..., 1], p[..., 2]], -1)
    d = C(p, (.0605, .000, -.056), (.0540, .008, -.110), .0072, .0085); d = smin(d, C(p, (.058, .016, -.062), (.0535, .020, -.106), .0045, .0080), .012)
    # the body is a plate on edge, not a rod: a tooth border and a lower border, both nearly level so it cannot curl into a grin
    top = smin(C(p, (.0525, .014, -.114), (.0232, .066, -.1230), .0072, .0066), C(p, (.0232, .066, -.1230), (.0, .0738, -.1235), .0066), .006); low = smin(C(p, (.0545, .008, -.119), (.0250, .067, -.1370), .0082, .0078), C(p, (.0250, .067, -.1370), (.0, .0775, -.1385), .0078, .0088), .008)
    d = smin(d, smin(top, low, .012), .009); d = smin(d, C(p, (.013, .0795, -.1425), (.0, .0810, -.1425), .0070), .008); return smax(d, -E(p, (0, .038, -.128), (.0185, .031, .034)), .005)
def _tooth(p, out, w, L, up, xf, missing=False):
    if missing: return
    side = np.cross(out, V(0, 0, 1)); R = []
    for t, k, dp in ((-.35, .80, .0036), (.30, 1.0, .0042), (.80, .96, .0030), (1., .62, .0016)):
        a = np.linspace(0, 2 * np.pi, 6, endpoint=False) + .5; R.append(np.array([p + side * np.sin(q) * w * k + out * np.cos(q) * dp + V(0, 0, up * L * t) for q in a]))
    grid(xf(np.array(R).reshape(-1, 3)).reshape(4, 6, 3), 'bone', W1('head'), us=.1, vs=.1, caps=(False, True), col=np.repeat([[.62], [1.], [1.], [1.]], 6, 1), flip=up > 0)
def skull(roll=0, pitch=0, yaw=0, jaw=5, jaw_roll=0., jaw_shift=0., at=(0, -.016, 1.716), size=1.04, gaps=(2, 7), lower_gaps=(1, 5, 6), h=.0078, ember=.0016):
    RT = turn((0, 0, 1), yaw) @ turn((1, 0, 0), pitch) @ turn((0, 1, 0), roll); piv = V(0, .010, -.075)
    T = lambda p: ((np.asarray(p, float) - piv) @ RT.T + piv) * size + V(*at); JR = turn((0, 1, 0), jaw_roll) @ turn((1, 0, 0), jaw); hp = HINGE + V(-.058 * np.sign(jaw_roll), 0, 0); TJ = lambda p: T((np.asarray(p, float) - hp) @ JR.T + hp + V(jaw_shift, 0, 0))      # hung from one hinge: + drops his left side
    m = lambda p: np.stack([np.abs(p[:, 0]), -p[:, 1], p[:, 2]], 1)
    def tone(p):                                                              # holes go dark, and earth has settled in the low places
        q = m(p); deep = np.maximum(smooth(.0745, .054, q[:, 1]) * (SOCK(q) < .004), smooth(.088, .074, q[:, 1]) * (NOSE(q) < .003)); rim = smooth(.009, .001, np.minimum(SOCK(q), NOSE(q)))
        return (1 - .96 * deep) * (1 - .45 * rim) * (1 - .35 * smooth(-.045, -.075, q[:, 2]) * (q[:, 1] < .035))
    solid(_head, (-.084, -.110, -.112), (.084, .112, .084), h, 'bone', W1('head'), T, tone, round_=2, cut=lambda p: ((SOCK(m(p)) < .0022) & (m(p)[:, 1] < .066)) | ((NOSE(m(p)) < .002) & (m(p)[:, 1] < .080)))
    solid(_jaw, (-.074, -.096, -.156), (.074, .016, -.044), h * .95, 'bone', W1('head'), TJ, lambda p: 1 - .35 * smooth(-.03, .0, p[:, 1]))
    for n, z, L, up, xf, gp, r0, fy in ((12, -.1005, .0125, -1, T, gaps, (.0245, .032), .0515), (12, -.1205, .0115, 1, TJ, lower_gaps, (.0225, .030), .0480)):
        for i in range(n):
            a = np.radians(np.linspace(-82, 82, n)[i]); mid = 1 - abs(i - (n - 1) / 2) / n; _tooth(V(np.sin(a) * r0[0], -(fy + np.cos(a) * r0[1]), z), nrm(V(np.sin(a), -np.cos(a), 0)), .0034 + .0008 * mid * (up < 0), L * (1 + .10 * np.sin(i * 7.3)), up, xf, i in gp)
    if ember:
        for sx in (1, -1): a = np.linspace(-1.45, 1.45, 5); grid(T(np.vstack([ell((.0305 * sx, -.0535, -.0415 + ember * np.sin(q)), ember * np.cos(q), ember * np.cos(q), 8) for q in a])).reshape(5, 8, 3), 'ember', W1('head'), caps=(True, True))
    # dried muscle still holding the jaw on
    for sx in (1, -1):
        for a, b, w in (((.060, -.044, -.062), (.0555, -.022, -.112), .012), ((.066, -.018, -.050), (.0580, -.004, -.104), .009)): sinew(T(V(*a) * V(sx, 1, 1)), TJ(V(*b) * V(sx, 1, 1)), ['head'], w, .0030, out=V(sx, -.3, 0), sag=-.003)
    return T

# ── dried things ──
def sinew(a, b, bones, width=.008, th=.0022, out=(0, -1, 0), sag=.004, n=7, col=1., mat='sinew'):
    a = V(*a); b = V(*b); o = nrm(V(*out)); t = np.linspace(0, 1, n); p = a + (b - a) * t[:, None] - o * (sag * 4 * t * (1 - t))[:, None] ; k = np.sin(np.pi * t) ** .75; w = width * (.07 + .88 * k) * (1 + .15 * np.sin(t * 19 + a[0] * 90)); th = th * (.22 + .78 * k)      # a point at each end: sink both ends into bone
    grid(tube(p, np.stack([w, th], 1), 6, o), mat, bones if callable(bones) else WS(bones) if len(bones) > 1 else W1(bones[0]), us=1, vs=2, caps=(True, True), col=np.full((n, 6), col))
CLF = True
def clump(p, n, r, mat, bones, hgt=.35, seed=0, k=9):
    """earth or moss sitting on a surface: a low ragged mound. bones: a list, or a weight function of the thing it sits on"""
    q = np.random.default_rng(seed + int(abs(p[0]) * 1e4)); n = nrm(V(*n)); u = nrm(np.cross(n, V(.3, .9, .2))); w = np.cross(n, u); a = np.linspace(0, 2 * np.pi, k, endpoint=False); e = 1 + .20 * q.standard_normal(k).clip(-1.3, 1.3); R = []
    for t, z in ((1., -.55), (.90, .10), (.64, .46), (.30, .66)): R.append(V(*p) + (np.sin(a) * r * t * (e if t > .5 else 1))[:, None] * u + (np.cos(a) * r * t * (e if t > .5 else 1))[:, None] * w + n * (r * hgt * (z + .22 * q.random(k) * (t < .95)))[:, None])
    grid(R, mat, bones if callable(bones) else WS(bones) if len(bones) > 1 else W1(bones[0]), caps=(False, True), flip=CLF); o = PARTS[-1]; o['UV'] = [[(float((o['P'][i] - V(*p)) @ u * 7), float((o['P'][i] - V(*p)) @ w * 7)) for i in f] for f in o['F']]
def rag(path, width, W, out=(0, -1, 0), mat='rotcloth', cols=6, rows=14, seed=0, fray=.05, wave=.008, us=None, taper=.45, top=1., side=None, notch=.35, square=False):
    """a hanging strip: ragged down both edges, eaten away at the end, never the same width twice"""
    q = np.random.default_rng(seed); c = lerp_path(path, rows); T_ = nrm(np.gradient(c, axis=0)); o = nrm(V(*out)); s = np.linspace(-1, 1, cols); R = []; end = 1 - fray * q.random(cols) * 3 * (1 + np.abs(s)); el = 1 - notch * q.random(rows) * smooth(.1, .5, np.linspace(0, 1, rows)); er = 1 - notch * q.random(rows) * smooth(.1, .5, np.linspace(0, 1, rows)); L = np.linalg.norm(c[-1] - c[0]); ph = q.random() * 6
    if square: end = 1 - fray * (q.random(cols) + 2.2 * (np.arange(cols) >= q.integers(1, cols)))                 # torn straight across, with one step in it
    for i in range(rows):
        t = i / (rows - 1); sd = nrm(np.cross(T_[i], o)) if side is None else nrm(V(*side)); w = width * (top + (1 - top) * smooth(0, .25, t)) * (1 - taper * t ** 1.6); lo, hi = -w * el[i], w * er[i]; x = lo + (hi - lo) * (s + 1) / 2
        back = np.maximum(0, t - end) * L; R.append(c[i] + x[:, None] * sd + (wave * (.3 + t) * np.sin(s * 2.6 + ph + t * 4))[:, None] * o - back[:, None] * T_[i])
    grid(R, mat, W, closed=False, us=width * 6 if us is None else us, vs=L * 3, col=np.array([np.full(cols, 1 - .45 * (i / (rows - 1)) ** 2) * (.85 + .15 * q.random(cols)) for i in range(rows)]))
def shaft(path, r, W, n=8, m=14, ends=(1.9, 1.7), flat=1., ref=V(0, 1, 0), col=1., wob=.06, seed=0, caps=(True, True), twin=(.18, .18)):
    """a long bone: thin waist, swollen ends that split into two knuckles"""
    c = lerp_path(path, m); t = np.linspace(0, 1, m); L = np.linalg.norm(c[-1] - c[0]); k = 1 + (ends[0] - 1) * np.exp(-(t / .085) ** 2) + (ends[1] - 1) * np.exp(-((1 - t) / .085) ** 2) + wob * np.sin(t * 9 + seed); k[0] *= .62; k[-1] *= .62
    tw = twin[0] * smooth(.2, 0, t) + twin[1] * smooth(.8, 1, t); rr = r * k; R = tube(c, np.stack([rr, rr * flat], 1), n, ref); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    R = c[:, None] + (R - c[:, None]) * (1 + tw[:, None] * np.cos(2 * a + np.pi)[None])[..., None]; grid(R, 'bone', W, us=1, vs=max(1, L * 5), caps=caps, col=np.repeat((col * (1 - .28 * np.exp(-(t / .10) ** 2) - .28 * np.exp(-((1 - t) / .10) ** 2)))[:, None], n, 1))

# ── trunk ──
def _rib(i, sx):
    """rib i of 0..9 on one side -> path from the spine round to the breastbone"""
    t = i / 9; rx = np.interp(t, [0, .2, .5, .8, 1], [.070, .108, .134, .136, .120]); ry = np.interp(t, [0, .3, .6, 1], [.066, .092, .104, .100]); z0 = 1.462 - .0285 * i; drop = np.interp(t, [0, .3, .7, 1], [.026, .060, .086, .080]); end = np.interp(t, [0, .62, .75, 1], [16, 13, 34, 62]); A = np.radians(np.linspace(168, end, 13)); u = np.linspace(0, 1, 13)
    y0 = np.interp(z0, [1.18, 1.32, 1.46], [.048, .052, .034]) - .044; x = np.sin(A) * rx; y = -np.cos(A) * ry * np.where(np.cos(A) > 0, .98, 1.) + y0 * (1 - u); z = z0 - drop * smooth(0, .86, u) + (.020 if i < 7 else .030) * smooth(.80, 1, u); return np.stack([x * sx, y, z], 1)
def ribs(broken={}, skip=(), r=(.0074, .0036)):
    """broken: {(i, 'L'): 0..1 length kept}"""
    for s, sx in SX.items():
        for i in range(10):
            if (i, s) in skip: continue
            k = broken.get((i, s), 1.); p = lerp_path(_rib(i, sx), 60)[:max(6, int(60 * k))][:: 1]; p = p[np.linspace(0, len(p) - 1, max(6, int(13 * k))).astype(int)]; m = len(p); t = np.linspace(0, k, m); w = np.interp(t, [0, .06, .5, .85, 1], [1.25, .85, 1.05, 1., .8]); ax = nrm(p - V(0, 0, 0) * p)
            grid(tube(p, np.stack([r[0] * w, r[1] * w * 1.1], 1), 6, nrm(V(.02 * sx, .0, 1.))) if False else _ribbon(p, r[0] * w, r[1] * w), 'bone', WS(['spine', 'chest'], 4), us=.4, vs=2, caps=(True, True), col=np.repeat((.95 - .30 * smooth(.80, 1, t) - .25 * smooth(.12, 0, t))[:, None], 6, 1))
def _ribbon(p, wz, wn, n=6):
    """oval section, tall in z, thin toward the middle of the chest"""
    T_ = nrm(np.gradient(p, axis=0)); out = nrm(p * V(1, 1, 0)); up = nrm(V(0, 0, 1) - T_ * (T_ @ V(0, 0, 1))[:, None]); nn = np.cross(up, T_); nn = nn * np.sign((nn * out).sum(1))[:, None]; a = np.linspace(0, 2 * np.pi, n, endpoint=False); s = np.sign((np.cross(T_, up) * nn).sum(1)).mean(); R = p[:, None] + np.cos(a)[None, :, None] * up[:, None] * np.broadcast_to(wz, len(p))[:, None, None] + s * np.sin(a)[None, :, None] * nn[:, None] * np.broadcast_to(wn, len(p))[:, None, None]; return R
def sternum():
    p = lerp_path([(0, -.062, 1.446), (0, -.082, 1.410), (0, -.097, 1.350), (0, -.103, 1.290), (0, -.104, 1.262)], 12); w = np.interp(np.linspace(0, 1, 12), [0, .15, .3, .75, .9, 1], [.021, .023, .014, .017, .010, .003]); grid(tube(p, np.stack([w, np.full(12, .0050)], 1), 8, V(0, 1, 0)), 'bone', WS(['spine', 'chest'], 4), us=.5, vs=1, caps=(True, True))
def spine_at(z): return np.interp(z, [1.00, 1.08, 1.18, 1.32, 1.42, 1.50, 1.56, 1.66], [.034, .022, .036, .060, .048, .022, .006, .000])
def spine(neck_top=1.638, z0=1.005):
    z = z0; i = 0
    while z < neck_top:
        t = smooth(1.05, 1.5, z); hgt = .0325 - .0165 * t; r = .0235 - .0095 * t; y = spine_at(z + hgt / 2); sl = (spine_at(z + hgt) - spine_at(z)) / hgt; ax = nrm(V(0, sl, 1)); c = V(0, y, z + hgt * .46); R = []; side = V(1, 0, 0); fw = np.cross(ax, side)
        for q, k in ((-.47, .80), (-.38, 1.03), (0, .82), (.38, 1.03), (.47, .80)): a = np.linspace(0, 2 * np.pi, 7, endpoint=False); R.append(c + ax * hgt * q + np.outer(np.sin(a) * r * k * 1.12, side) - np.outer(np.cos(a) * r * k * .85, fw))
        w = WS(['hips', 'spine', 'chest', 'neck', 'head'], 5); grid(R, 'bone', w, us=.5, vs=.2, caps=(True, True), col=np.repeat([[.55], [.9], [.7], [.9], [.55]], 7, 1))
        L = (.050 - .016 * t) * (1 + .25 * (z > 1.15) * (z < 1.40)); dn = .30 + .75 * smooth(1.12, 1.25, z) * smooth(1.46, 1.36, z); back = nrm(V(0, 1, -dn)); p = [c + V(0, r * .5, 0), c + V(0, r * .7, 0) + back * L * .5, c + V(0, r * .7, 0) + back * L]
        grid(tube(p, [(.0042, .0085), (.0030, .0070), (.0040, .0050)], 5, V(1, 0, 0)), 'bone', w, us=.3, vs=.3, caps=(False, True), col=np.full((3, 5), .92))
        if z < 1.5:
            W_ = .040 - .010 * t; grid(tube([c + V(-W_, r * .75, .004), c + V(-W_ * .4, r * .6, 0), c + V(W_ * .4, r * .6, 0), c + V(W_, r * .75, .004)], [(.0040, .0055), (.0036, .0046), (.0036, .0046), (.0040, .0055)], 4, V(0, 1, 0)), 'bone', w, us=.3, vs=.5, caps=(True, True), col=np.full((4, 4), .85))
        z += hgt; i += 1
def _pelvis(p):
    q = np.stack([np.sqrt(p[..., 0] ** 2 + 1e-6), -p[..., 1], p[..., 2]], -1); n_ = nrm(V(.66, -.70, -.28)); u_ = nrm(V(.70, .68, .0) - n_ * (n_ @ V(.70, .68, .0))); wing = E((q - V(.086, -.004, .058)) @ np.stack([n_, u_, np.cross(n_, u_)], 1), (0, 0, 0), (.0115, .070, .062)); d = wing
    d = smin(d, C(q, (.085, .004, .012), (.092, .010, -.020), .020, .024), .016); d = smin(d, C(q, (.088, .020, -.018), (.010, .052, -.040), .0105, .0110), .012); d = smin(d, C(q, (.080, -.008, -.036), (.052, .010, -.092), .013, .0115), .012); d = smin(d, C(q, (.052, .012, -.090), (.012, .048, -.050), .0085, .0095), .010)
    d = smin(d, E(q, (0, -.040, .034), (.046, .016, .046)), .014); d = smin(d, C(q, (0, -.046, .0), (0, -.030, -.058), .013, .004), .012); d = smin(d, C(q, (.040, -.040, .042), (.088, -.030, .060), .011, .010), .012); d = smin(d, C(q, (.052, -.052, .092), (.090, -.004, .122), .0080), .010); d = smin(d, C(q, (.090, -.004, .122), (.128, .046, .080), .0080, .0095), .010); return smax(d, -E(q, (.112, .010, -.018), (.018, .022, .022)), .006)
def pelvis(h=.0130): solid(_pelvis, (-.150, -.090, -.115), (.150, .080, .145), h, 'bone', W1('hips'), lambda p: p + V(0, 0, .975), lambda p: .92 - .35 * smooth(.02, -.03, p[:, 2]) * (p[:, 1] > .0), uv=5)
def shoulder(s):
    x = SX[s]; a = J['clav' + s][0]; b = J['clav' + s][1]; w = WS(['chest', 'clav' + s], 5); shaft([a + V(-.004 * x, -.058, .004), a + V(.055 * x, -.066, .006), a + V(.115 * x, -.034, .004), b + V(-.018 * x, -.012, -.016)], .0068, w, 7, 11, (1.6, 1.5), seed=x)
    tip = [V(.080 * x, .074, 1.440), V(.098 * x, .088, 1.300), V(.156 * x, .044, 1.402), V(.170 * x, .032, 1.418)]; R = []                                        # shoulder blade: a dished triangle and its spine
    for t in np.linspace(0, 1, 7): l = tip[0] + (tip[1] - tip[0]) * t; r = tip[2] + (tip[1] - tip[2]) * t; v = np.linspace(0, 1, 6)[:, None]; R.append(l + (r - l) * v + V(0, -.008, 0) * (4 * v * (1 - v)))
    R = np.array(R); wb = lambda P: {'clav' + s: np.full(len(P), .75), 'chest': np.full(len(P), .25)}; o = V(0, .0045, 0); grid(R + o, 'bone', wb, closed=False, us=1, vs=1, flip=x > 0); grid(R, 'bone', wb, closed=False, us=1, vs=1, flip=x < 0, col=np.full((7, 6), .5))
    shaft([tip[0] + V(.004 * x, .010, -.036), V(.130 * x, .068, 1.440), b + V(-.016 * x, .014, -.012)], .0062, wb, 6, 8, (1.0, 1.9))

# ── limbs ──
def upper_arm(s): a, b, _ = J['arm' + s]; m = (a + b) / 2; shaft([a - (b - a) * .02 + V(-.006 * SX[s], 0, -.004), m + V(0, .004, 0), b], .0118, WS(['arm' + s, 'fore' + s], 9), 8, 15, (2.35, 1.85), seed=SX[s])
def fore_arm(s, gap=.0125):
    a, b, _ = J['fore' + s]; d = nrm(b - a); u = nrm(np.cross(d, V(0, 1, 0))) * SX[s] * -1; w = WS(['fore' + s, 'hand' + s], 9)
    shaft([a + u * gap * .8 - d * .010, (a + b) / 2 + u * gap * 1.45, b + u * gap * .95 - d * .006], .0078, w, 7, 13, (1.45, 1.75), seed=1); shaft([a - u * gap * .6 - d * .022, (a + b) / 2 - u * gap * 1.05 + V(0, .006, 0), b - u * gap * .85 - d * .010], .0072, w, 7, 13, (1.95, 1.25), seed=2)
def hand(s, curl=1.):
    """curl 1: wrapped on a grip along GRIP0 exactly as the hero's fist is. curl 0: an open hand, fingers half hooked"""
    x = SX[s]; W0, Cc, _ = J['hand' + s]; hd = nrm(Cc - W0); g = nrm(np.cross(hd, V(0, 1, 0))); g = g if g[2] > 0 else -g; pn = np.cross(g, hd); pn = pn if pn @ V(0, -1, 0) > 0 else -pn; back = -pn; w = W1('hand' + s); O = lambda gk, a, b: Cc + g * gk + hd * a + back * b
    if curl < .5: back0 = back
    for k in range(4):
        gk = .027 - .0185 * k; sp = 1 + (1 - curl) * .45; L = (.86, .92, .85, .70)[k]
        grip = [O(gk, .010, .0235), O(gk, .031, .010), O(gk, .029, -.012), O(gk, .008, -.0235), O(gk, -.010, -.0195)]
        open_ = [O(gk, .010, .016), O(gk * sp, .010 + .032 * L, .020), O(gk * sp * 1.15, .010 + .055 * L, .006), O(gk * sp * 1.2, .010 + .064 * L, -.017), O(gk * sp * 1.2, .010 + .058 * L, -.038)]
        fx = (.55, .95, 1.25, 1.5)[k]; sw = (-.010, -.002, .004, .010)[k]                 # no two fingers alike: the little one has closed furthest
        open_[2:] = [O(gk * sp * 1.12 - sw * .5, .010 + .057 * L - .006 * fx, .014 - .012 * fx), O(gk * sp * 1.18 - sw, .010 + .074 * L - .016 * fx, .004 - .024 * fx), O(gk * sp * 1.20 - sw, .010 + .080 * L - .028 * fx, -.008 - .032 * fx)]
        q = [a * curl + b * (1 - curl) for a, b in zip(grip, open_)]; t = np.linspace(0, 1, 13); r = .0056 * (1 - .10 * (k == 3)) * (np.interp(t, [0, .9, 1], [1.0, .74, .30]) + .32 * np.exp(-(t / .06) ** 2) + .40 * np.exp(-((t - .30) / .055) ** 2) + .34 * np.exp(-((t - .62) / .05) ** 2)); r[0] *= .75; c = .95 - .45 * np.exp(-((t - .30) / .03) ** 2) - .45 * np.exp(-((t - .62) / .03) ** 2)
        kn = q[0] + (q[0] - q[1]) * .10; grid(tube(lerp_path([kn] + q[1:], 13), r, 5, g), 'bone', w, us=.9, vs=.40, caps=(True, True), col=np.repeat(c[:, None], 5, 1))
        kn = q[0] + (q[1] - q[0]) * .08; shaft([W0 + hd * .012 + g * gk * .45 + back * .004, (W0 + kn) / 2 + g * gk * .18 + back * .006, kn], .0046, w, 5, 7, (1.3, 1.75), col=.9)
    q0 = [W0 + hd * .014 + g * .012, O(.040, -.020, -.008), O(.044, .004, -.018), O(.030, .019, -.026)]; q1 = [W0 + hd * .014 + g * .012, O(.044, -.022, .000), O(.066, .010, -.008), O(.070, .036, -.022)]; t = np.linspace(0, 1, 12)
    grid(tube(lerp_path([a * curl + b * (1 - curl) for a, b in zip(q0, q1)], 12), .0066 * (np.interp(t, [0, .9, 1], [1.1, .85, .35]) + .4 * np.exp(-((t - .36) / .06) ** 2) + .4 * np.exp(-((t - .70) / .06) ** 2)), 6, back), 'bone', w, us=.9, vs=.40, caps=(True, True))
    grid(tube([W0 - hd * .014, W0 - hd * .004, W0 + hd * .010, W0 + hd * .020], [(.012, .009), (.021, .013), (.020, .012), (.012, .008)], 8, back), 'bone', WS(['fore' + s, 'hand' + s], 5), us=.4, vs=.3, caps=(True, True), col=np.full((4, 8), .7))
def thigh(s):
    x = SX[s]; a, b, _ = J['thigh' + s]; w = WS(['thigh' + s, 'shin' + s], 9); shaft([a + V(.028 * x, .006, -.020), a + V(.030 * x, -.006, -.12), (a + b) / 2 + V(.014 * x, -.016, 0), b + V(0, .002, -.006)], .0138, w, 9, 16, (1.75, 2.35), seed=3, twin=(.05, .24)); shaft([a + V(.012 * x, 0, .000), a + V(.022 * x, .003, -.012), a + V(.034 * x, .006, -.030)], .0135, W1('thigh' + s), 8, 6, (1.7, 1.2), twin=(0, 0))
def shin(s):
    x = SX[s]; a, b, _ = J['shin' + s]; w = WS(['shin' + s, 'foot' + s], 9); shaft([a + V(-.004 * x, .004, -.002), a + (b - a) * .4 + V(-.008 * x, -.010, 0), b + V(-.006 * x, -.002, .006)], .0118, w, 9, 15, (2.55, 1.75), seed=4, twin=(.26, .1)); shaft([a + V(.0185 * x, .011, -.026), a + (b - a) * .16 + V(.0205 * x, .013, 0), a + (b - a) * .55 + V(.0215 * x, .011, 0), b + V(.016 * x, .004, -.006)], .0060, w, 6, 12, (1.6, 1.8), seed=5)
    # the joint keeps its gristle, and the kneecap hangs in it
    wk = lambda P: {'thigh' + s: smooth(-.022, .022, P[:, 2] - a[2]), 'shin' + s: 1 - smooth(-.022, .022, P[:, 2] - a[2])}; wh = lambda P: {'thigh' + s: np.full(len(P), .5), 'shin' + s: np.full(len(P), .5)}
    grid([ell(a + V(0, -.004, z), rx, ry, 9) for z, rx, ry in ((-.036, .012, .012), (-.020, .025, .024), (0, .029, .028), (.018, .026, .026), (.034, .014, .014))], 'sinew', wk, us=1, vs=.6, caps=(True, True))
    grid([a + V(0, -.0275, .004) + np.stack([np.sin(q) * .017 * k * (1 - .12 * np.cos(q)), np.full(8, -.007 * e), np.cos(q) * .023 * k - .003], 1) for q in [np.linspace(0, 2 * np.pi, 8, endpoint=False)] for k, e in ((.5, -1), (1, -.4), (.95, .4), (.5, 1))], 'bone', wh, us=.5, vs=.3, caps=(True, True), flip=True, col=np.repeat([[.3], [.45], [.72], [.80]], 8, 1))
    sinew(a + V(0, -.026, .016), a + V(-.004 * x, -.010, -.090), ['thigh' + s, 'shin' + s], .013, .004, (0, -1, 0), -.011)
def foot(s, lift=.012):
    x = SX[s]; fw = lambda P: {'toe' + s: smooth(-.09, -.135, P[:, 1]), 'foot' + s: 1 - smooth(-.09, -.135, P[:, 1])}; ox = lambda y: np.interp(y, [-.2, .06], [.129, .113]) * x
    p = lerp_path([(0, .064, .020), (0, .050, .034), (0, .022, .056), (0, -.012, .058), (0, -.046, .042)], 8); p[:, 0] = [ox(y) for y in p[:, 1]]; p[:, 2] += lift; grid(tube(p, [(.010, .012), (.017, .020), (.019, .021), (.020, .017), (.022, .015), (.026, .013), (.026, .011), (.018, .007)], 9, V(1, 0, 0) if False else V(0, 0, 1)), 'bone', fw, us=.5, vs=1, caps=(True, True), col=np.full((8, 9), .8))
    for k in range(5):
        o = (k - 2) * .0155 * -x; tip = -.196 + (.0, .002, .010, .020, .034)[k]; q = [(ox(-.035) + o * .75, -.035, .046 - .003 * k), (ox(-.09) + o * .98, -.088, .036 - .003 * k), (ox(-.13) + o * 1.12, -.128 + .008 * (k > 2), .015), (ox(-.16) + o * 1.18, (-.128 + tip) / 2, .024), (ox(-.19) + o * 1.2, tip, .008)]; q = np.array(q) + V(0, 0, lift); t = np.linspace(0, 1, 11); r = (.0076 if k == 0 else .0052) * (np.interp(t, [0, .3, .9, 1], [1.3, .9, .85, .4]) + .55 * np.exp(-((t - .50) / .06) ** 2) + .35 * np.exp(-((t - .75) / .05) ** 2))
        grid(tube(lerp_path(q, 11), r, 5, V(0, 0, 1)), 'bone', fw, us=.2, vs=.7, caps=(True, True), col=np.repeat((.95 - .35 * np.exp(-((t - .54) / .04) ** 2))[:, None], 5, 1))
def membrane(s, i0, i1, u0=.15, u1=.7, seed=0, mat='sinew'):
    """dried skin between ribs i0 and i1, holed and sunken"""
    q = np.random.default_rng(seed); x = SX[s]
    for i in range(i0, i1):
        a, b = (lerp_path(_rib(k, x), 41) for k in (i, i + 1)); lo = int(40 * np.clip(u0 + .14 * q.standard_normal(), 0, .5)); hi = int(40 * np.clip(u1 + .14 * q.standard_normal(), .55, 1)); ii = np.linspace(lo, hi, 9).astype(int); A, B_ = a[ii], b[ii]; inn = -nrm(A * V(1, 1, 0)); f = .5 + .28 * q.random(9); f[[0, -1]] = .12
        grid([A, A + (B_ - A) * f[:, None] * .5 + inn * .007, A + (B_ - A) * f[:, None] + inn * .003], mat, WS(['spine', 'chest'], 4), closed=False, us=1, vs=.3, flip=x > 0, col=np.repeat([[.8], [.6], [.75]], 9, 1))

def textures(T, n=512):
    """bone and dried skin, as kit.textures() makes them: (colour, height, roughness)"""
    H = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2; mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]; one = np.ones((n, n, 1)); w = fnoise(n, 1.7, 105); f = fnoise(n, 1.0, 106); st = fnoise(n, 1.35, 107); cr = np.abs(fnoise(n, 1.5, 108)); crack = smooth(.075, .0, cr) * smooth(.2, 1.1, fnoise(n, 1.8, 109)); pit = smooth(1.5, 2.3, fnoise(n, .8, 110))
    c = H('b3a486') * one * (1 + .10 * f + .10 * w)[..., None]; c = mix(c, H('6a5438') * one, .62 * smooth(-.2, 1.5, st)); c = mix(c, H('2e2519') * one, np.clip(.85 * crack + .75 * pit, 0, 1)); c = mix(c, H('4c5138') * one, .35 * smooth(1.0, 2.0, fnoise(n, 1.8, 111)))
    T['bone'] = (np.clip(c, 0, 1), f * .22 - crack * 1.5 - pit * 1.3, np.clip(.80 + .06 * f, 0, 1))
    s = fnoise(n, 1.1, 121, sx=1.0, sy=.14); c = H('41352a') * one * (1 + .30 * s + .15 * w)[..., None]; T['sinew'] = (np.clip(c, 0, 1), s * .9, np.clip(.62 + .08 * w, 0, 1))
