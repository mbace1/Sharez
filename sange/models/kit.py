# kit.py - what every fighter shares: the skeleton, shape helpers and textures. Metres, Z up, facing -Y; his left is +X.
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
B('neck', (0, .01, 1.47), (0, -.008, 1.55), 'chest'); B('head', (0, -.008, 1.55), (0, -.008, 1.795), 'neck')
for s, x in (('L', 1), ('R', -1)):
    B('clav' + s, (.025 * x, 0, 1.43), (.195 * x, .01, 1.435), 'chest')
    B('arm' + s, (.195 * x, .01, 1.435), (.403 * x, .02, 1.225), 'clav' + s)
    B('fore' + s, (.403 * x, .02, 1.225), (.585 * x, -.005, 1.035), 'arm' + s)
    B('hand' + s, (.585 * x, -.005, 1.035), (.652 * x, -.015, .965), 'fore' + s)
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
chain('hair', [(0, .095, 1.60), (0, .150, 1.51), (0, .180, 1.38), (0, .19, 1.24), (0, .19, 1.10)], 'head')
chain('scL', [(.05, .10, 1.50), (.08, .17, 1.40), (.10, .20, 1.26), (.11, .21, 1.11)], 'chest')
chain('scR', [(.01, .11, 1.50), (.0, .19, 1.41), (-.01, .22, 1.29), (-.015, .23, 1.16)], 'chest')
for s, x in (('L', 1), ('R', -1)): chain('slv' + s, [(.45 * x, .02, 1.175), (.45 * x, .04, 1.01)], 'fore' + s)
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
    bd = (y * 11 + .3 * np.sin(x * 2 * np.pi + 1)) % 1; T['bind'] = (col('3d3831', (.5 + .6 * smooth(0, .22, bd)) * (1 + .20 * wear + .2 * (weave - .5))), smooth(0, .25, bd) * 1.6 + weave * .5, np.full((n, n), .95))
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
PLAIN = {'void': ((0, 0, 0), 0, 1.), 'eye': ((.012, .010, .010), 0, .12), 'cord': ((.03, .022, .02), 0, .8), 'gold': ((.62, .42, .16), 1, .32), 'strawin': None}
METAL = {'blade': 1., 'iron': .75, 'lame': 0., 'gold': 1.}

def clear(): PARTS.clear()
