# troll.py - the big ones. Same bones as everybody, other lengths: short legs, long arms, a head carried low and forward.
#   python build.py troll --bare --lite --out troll.glb
# One file, two bodies: what came down off the mountain (moss, a tree trunk, a small cherry growing on its back)
# and the oni (horns, an iron club). The only new pictures are its hide and its moss.
from kit import *
import kit, solve
CLIPS = {}; GUARD = None
# ── the same skeleton, stretched. A child's place is its old place from its parent, times the parent's row here ──
K = dict(root=(1, 1, .6454), hips=(1.75, 1, 1.05), spine=(1, 1, 1.10), clavL=(1.55, 1, 1), clavR=(1.55, 1, 1), armL=(1.22,) * 3, armR=(1.22,) * 3, foreL=(1.30,) * 3, foreR=(1.30,) * 3, handL=(1.5,) * 3, handR=(1.5,) * 3, thighL=(.6,) * 3, thighR=(.6,) * 3, shinL=(.6,) * 3, shinR=(.6,) * 3, footL=(1.35, 1.35, 1.0), footR=(1.35, 1.35, 1.0), chest=(1.5, 1.5, 1.0), neck=(1, 1, 1), head=(1.3, 1.6, 1.0))
AT = dict(neck=(0, -.115, .200), head=(0, -.110, .035))                         # and two that are somewhere else altogether
OLD = {n: v for n, v in J.items()}
for n, (h, t, p) in OLD.items():
    if p is None: continue
    k = np.array(K.get(p, (1, 1, 1)), float); nh = J[p][0] + (V(*AT[n]) if n in AT else (h - OLD[p][0]) * k); J[n] = (nh, nh + (t - h) * np.array(K.get(n, (1, 1, 1)), float), p)
import bones
from bones import smin, smax, E, C, WS, shaft, clump, rag, sinew, turn
PICTURES = ('hide', 'moss')
THIN = dict(hide=.30, moss=.6, tusk=.6, horn=.7, bone=.6, log=.7)
DOUBLE = ('moss', 'skirt', 'bloom', 'mane'); NOSHADE = ('skirt', 'log', 'kanabo', 'kstud', 'bloom', 'twig', 'mane', 'kgrip')
for n, c, m, r in (('tusk', (.62, .52, .36), 0, .5), ('horn', (.10, .08, .07), 0, .45), ('bone', (.6, .5, .4), 0, .7), ('log', (.10, .06, .035), 0, .85), ('kanabo', (.05, .045, .05), .8, .5), ('kstud', (.2, .19, .19), .8, .45), ('kgrip', (.2, .1, .05), 0, .8), ('skirt', (.45, .36, .2), 0, .9), ('rope', (.5, .42, .26), 0, .9), ('twig', (.05, .03, .025), 0, .8), ('bloom', (.88, .52, .60), 0, .7), ('stuck', (.4, .36, .32), .8, .5), ('mane', (.02, .018, .015), 0, .6)): kit.PLAIN[n] = (c, m, r)
def own_textures(T, n=512):
    H = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2; one = np.ones((n, n, 1)); mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]; f = fnoise(n, 1.0, 201); w = fnoise(n, 1.8, 202); v = fnoise(n, 1.35, 203); wr = 1 - np.clip(np.abs(fnoise(n, 1.25, 204, sx=.45, sy=1.3)) * 3.2, 0, 1); vein = 1 - np.clip(np.abs(fnoise(n, 1.7, 205)) * 9, 0, 1); pore = fnoise(n, .5, 206)
    c = H('8d8577') * one * (1 + .12 * w + .07 * f)[..., None]; c = mix(c, H('5b4a42') * one, .65 * smooth(.1, 1.7, v)); c = mix(c, H('39383f') * one, .45 * vein); c = mix(c, H('2c241e') * one, .6 * wr); T['hide'] = (np.clip(c, 0, 1), -wr * 1.5 + pore * .16 + v * .35 + vein * .3, np.clip(.62 + .10 * v - .08 * vein, 0, 1))
    g = fnoise(n, .55, 211); q = fnoise(n, 1.5, 212); T['moss'] = (np.clip(mix(H('46552a') * one * (1 + .35 * g + .2 * q)[..., None], H('7d7a3a') * one, .5 * smooth(.4, 1.6, q)), 0, 1), g * 1.3 + q * .5, np.full((n, n), .97))
def one(b): return lambda P: {b: np.ones(len(P))}
j = lambda n, i=0: J[n][i]
ALL = [b + s for b in ('clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe') for s in 'LR'] + ['hips', 'spine', 'chest', 'neck', 'head']
HC = j('head') + V(0, -.050, .070)                                              # the middle of the head
def noise(p): return .0055 * (np.sin(p[..., 0] * 31 + 4 * np.sin(p[..., 2] * 13)) * np.sin(p[..., 2] * 27 + 3 * np.sin(p[..., 1] * 17)) + .6 * np.sin(p[..., 1] * 47 + p[..., 2] * 22) * np.sin(p[..., 0] * 41))
def eyes(q): return E(q, HC + V(.050, -.128, .006), (.027, .045, .017))
def mouth(q): return E(q, HC + V(0, -.150, -.072), (.080, .070, .017))
def gash(q): return E(q, (.135, -.300, .845), (.100, .130, .125))
def trunk(p):
    x = p[..., 0]; q = np.stack([np.sqrt(x ** 2 + 1e-6), p[..., 1], p[..., 2]], -1); a = lambda n, i=0: V(abs(j(n + 'L', i)[0]), *j(n + 'L', i)[1:])
    d = E(q, (0, -.095, .800), (.300, .275, .235)); d = smin(d, E(q, (0, .020, .660), (.265, .200, .160)), .08); d = smin(d, E(q, (0, .010, 1.050), (.345, .255, .250)), .10); d = smin(d, E(q, (0, .180, 1.200), (.300, .215, .210)), .10); d = smin(d, E(q, (.140, -.175, 1.075), (.135, .080, .090)), .05)
    d = smin(d, C(q, a('clav') + V(.05, .03, .03), a('arm') + V(-.01, .01, .01), .120, .128), .07)
    d = smin(d, C(q, a('arm'), a('arm', 1), .112, .082), .04); mid = a('arm') + (a('arm', 1) - a('arm')) * .45; d = smin(d, E(q, mid + V(0, -.045, 0), (.080, .075, .095)), .04)
    # his right forearm is whole; the left is bone from the elbow down
    r = C(q, a('fore'), a('fore', 1), .085, .062); r = smin(r, E(q, a('fore') + (a('fore', 1) - a('fore')) * .30, (.096, .092, .105)), .04); c = a('hand', 1); h0 = a('hand'); r = smin(r, E(q, (h0 + c) / 2 + V(-.012, .010, .005), (.070, .064, .072)), .035)
    hd = nrm(c - h0); gr = nrm(np.cross(hd, V(0, -1, 0))); gr = gr if gr[2] > 0 else -gr; pn = np.cross(gr, hd); pn = pn if pn[1] < 0 else -pn
    for k in (-1, 0, 1): o = c + gr * k * .047; r = smin(r, C(q, o - hd * .02 - pn * .052, o + hd * .046 - pn * .012, .0245, .0245), .010); r = smin(r, C(q, o + hd * .046 - pn * .012, o + hd * .016 + pn * .050, .0240, .0200), .008)
    r = smin(r, C(q, c + gr * .070 - hd * .045, c + gr * .066 + pn * .055, .026, .021), .012); st = C(q, a('fore'), a('fore') + (a('fore', 1) - a('fore')) * .16, .078, .040)
    d = smin(d, np.where(x < 0, r, st), .03)
    d = smin(d, C(q, a('thigh') + V(.0, .0, .03), a('shin'), .142, .098), .06); d = smin(d, C(q, a('shin'), a('foot') + V(0, .005, 0), .092, .074), .04); d = smin(d, E(q, a('shin') + V(0, .035, -.09), (.080, .075, .095)), .04); t = a('toe'); d = smin(d, C(q, a('foot') + V(0, .015, -.025), t + V(0, .01, .040), .078, .066), .04); d = smax(d, .004 - q[..., 2], .012)
    for k in (-1, 0, 1): d = smin(d, C(q, t + V(k * .052, .0, .034), t + V(k * .064, -.075, .026), .034, .027), .012)
    d = smax(d, .002 - q[..., 2], .008)
    # the head: all brow and jaw
    n0 = j('chest', 1) + V(0, -.02, -.02); d = smin(d, C(q, n0, HC + V(0, .05, -.03), .165, .110), .07); h = E(q, HC, (.112, .130, .108)); h = smin(h, C(q, HC + V(0, -.120, .040), HC + V(.078, -.085, .030), .030, .026), .022); h = smin(h, E(q, HC + V(0, -.085, -.090), (.105, .098, .062)), .035); h = smin(h, C(q, HC + V(.035, -.100, -.105), HC + V(0, -.165, -.108), .036, .034), .02)
    h = smin(h, C(q, HC + V(0, -.125, .020), HC + V(0, -.172, -.022), .020, .036), .016); h = smin(h, E(q, HC + V(.028, -.158, -.030), (.022, .022, .018)), .010); h = smin(h, C(q, HC + V(.070, -.075, -.030), HC + V(.050, -.115, -.040), .034, .026), .02); h = smin(h, C(q, HC + V(.095, .000, .000), HC + V(.215, .045, .050), .032, .006), .02)
    h = smax(h, -eyes(q), .010); h = smax(h, -mouth(q), .008); d = smin(d, h, .035); d = d + noise(p)
    if_ = np.stack([x, p[..., 1], p[..., 2]], -1); return smax(d, -gash(if_), .012)
def body():
    m = lambda P: np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)
    def tone(P): q = m(P); return (1 - .85 * smooth(.012, -.004, np.minimum(eyes(q), mouth(q)))) * (1 - .8 * smooth(.02, -.01, gash(P))) * (1 - .25 * smooth(.25, .0, P[:, 2]))
    def W(P):
        w = seg_w(P, ALL, 6); far = P[:, 2] > 1.0                               # his own legs and belly do not follow his hands
        for s, x in (('L', 1), ('R', -1)):
            for b in ('fore', 'hand'): w[b + s] = w[b + s] * (np.abs(P[:, 0]) > .40)
            for b in ('thigh', 'shin', 'foot', 'toe'): w[b + s] = w[b + s] * (P[:, 0] * x > -.01)
        t = sum(w.values()); return {b: v / np.maximum(t, 1e-6) for b, v in w.items()}
    bones.solid(trunk, (-1.02, -.52, -.01), (1.02, .44, 1.50), .0205, 'hide', W, uv=2.2, col=tone, cut=lambda P: (gash(P) < -.012) | (eyes(m(P)) < -.006))
def face():
    H = one('head')
    for s in (1, -1):
        a = np.linspace(-1.4, 1.4, 5); c = HC + V(.050 * s, -.100, .004); grid(np.array([ell(c + V(0, 0, .0085 * np.sin(q)), .0085 * np.cos(q), .0085 * np.cos(q), 8) for q in a]), 'ember', H, caps=(True, True))
        p = lerp_path([HC + V(.058 * s, -.140, -.090), HC + V(.074 * s, -.176, -.060), HC + V(.082 * s, -.184, -.012), HC + V(.076 * s, -.172, .036)], 9); grid(tube(p, np.interp(np.linspace(0, 1, 9), [0, .3, 1], [.017, .015, .002]), 7, V(1, 0, 0)), 'tusk', H, us=1, vs=1, caps=(True, True), col=np.repeat(np.linspace(.6, 1.1, 9)[:, None], 7, 1))
        p = lerp_path([HC + V(.062 * s, -.055, .075), HC + V(.105 * s, -.075, .150), HC + V(.150 * s, -.055, .230), HC + V(.150 * s, .0, .315)], 11); r = np.interp(np.linspace(0, 1, 11), [0, .15, 1], [.040, .034, .003]) * (1 + .07 * (np.arange(11) % 2)); grid(tube(p, r, 9, V(0, 1, 0)), 'horn', H, us=1, vs=2, caps=(True, True))
    for k in range(-3, 4): grid(tube(np.array([HC + V(k * .017, -.150 + abs(k) * .006, -.092), HC + V(k * .0175, -.160 + abs(k) * .006, -.068 + .004 * (k % 2))]), [.0075, .003], 5, V(1, 0, 0)), 'tusk', H, caps=(True, True), col=np.full((2, 5), .6))
def arm_bones():
    a, b, _ = J['foreL']; d = nrm(b - a); u = nrm(np.cross(d, V(0, 1, 0))); w = WS(['foreL', 'handL'], 9); shaft([a + u * .020 + d * .02, (a + b) / 2 + u * .036, b + u * .022], .0200, w, 8, 13, (1.6, 1.7), seed=1); shaft([a - u * .020 - d * .01, (a + b) / 2 - u * .030, b - u * .022], .0185, w, 8, 13, (1.9, 1.5), seed=2); sinew(a + u * .03, b + u * .01, ['foreL', 'handL'], .016, .005, out=(0, 1, 0), mat='bone', col=.35)
    c = b; hd = nrm(J['handL'][1] - b); g = nrm(np.cross(hd, V(0, 1, 0))); g = g if g[2] > 0 else -g; pn = np.cross(g, hd); pn = pn if pn[1] < 0 else -pn; H = one('handL')
    for k in range(4):
        gk = (.054, .018, -.018, -.054)[k]; P = [c + g * gk * .4, c + hd * .080 + g * gk, c + hd * .145 + g * gk * 1.15 + pn * .008, c + hd * .200 + g * gk * 1.25 + pn * .045, c + hd * .215 + g * gk * 1.25 + pn * .100]
        for q in range(4): shaft([P[q], (P[q] + P[q + 1]) / 2, P[q + 1]], (.0125, .0115, .0105, .0080)[q], H, 6, 6, (1.35, 1.35 if q < 3 else .3), seed=k)
    P = [c + g * .03, c + hd * .035 + g * .080 + pn * .015, c + hd * .085 + g * .110 + pn * .050]; [shaft([P[q], (P[q] + P[q + 1]) / 2, P[q + 1]], .0125 - .003 * q, H, 6, 6, (1.35, 1.35 if q < 1 else .3)) for q in range(2)]
    for i in range(5):                                                          # ribs across the hole in him
        z = .945 - .046 * i; t = np.linspace(-.3, 1, 8); P = np.stack([.040 + .165 * (t + .3) / 1.3, -.335 + .055 * ((t - .15) ** 2) * 2.2, z - .012 * t], 1); grid(tube(P, np.full(8, .0125), 6, V(0, 0, 1)), 'bone', WS(['hips', 'spine', 'chest'], 4), us=.4, vs=1.5, caps=(True, True), col=np.full((8, 6), .8))
def grown():
    """what has settled on him: moss on every upward side, a cherry, and other people's weapons"""
    q = np.random.default_rng(5); f = lambda p: trunk(p[None])[0]
    def onto(p, n):
        p = np.array(p, float); n = nrm(np.array(n, float)); lo, hi = -.25, .35
        for _ in range(26): m = (lo + hi) / 2; lo, hi = (m, hi) if f(p + n * m) < 0 else (lo, m)
        return p + n * lo
    W = ['chest', 'spine', 'clavL', 'clavR', 'armL', 'armR', 'neck']
    for i in range(40):
        a, b = q.uniform(-1.2, 1.2), q.uniform(-.35, 1.5); n = V(np.sin(a), .25 + .9 * np.sin(max(b, 0)), .7 + .6 * np.cos(b)); c = V(np.sin(a) * .25, .16, 1.17); clump(onto(c, n), n, q.uniform(.035, .085), 'moss', W, .42, i)
    for s, x in (('L', 1), ('R', -1)):
        for i in range(7): t = q.uniform(-.05, .75); c = j('arm' + s) + (j('arm' + s, 1) - j('arm' + s)) * t; n = V(x * .55, q.uniform(-.4, .6), 1.); clump(onto(c, n), n, q.uniform(.03, .06), 'moss', ['clav' + s, 'arm' + s], .4, i + 60)
    for i in range(5): n = V(q.uniform(-.5, .5), q.uniform(-.2, .7), 1.); clump(onto(HC, n), n, q.uniform(.03, .05), 'moss', ['head'], .4, i + 90)
    for i in range(13): x = (i - 6) * .014; clump(HC + V(x, -.128 + abs(x) * .5, -.152 - .012 * q.random()), (x * 3, -.6, -1), .024, 'moss', ['head'], .5, i + 100); 
    for i in range(11): x = (i - 5) * .017; L = q.uniform(.12, .24) * (1 - abs(i - 5) * .07); rag([HC + V(x, -.120, -.140), HC + V(x * 1.15, -.135, -.140 - L * .5), HC + V(x * 1.2, -.115, -.140 - L)], .016, WS(['head', 'chest'], 3), out=(0, -1, 0), mat='moss', cols=3, rows=6, seed=i, taper=.8)
    B = lambda P: {'chest': np.ones(len(P))}; r0 = onto((.05, .19, 1.22), (.12, .35, 1.)); br = lambda P, r: grid(tube(lerp_path(P, 7), np.linspace(r, r * .45, 7), 5, V(0, 1, 0)), 'twig', B, us=1, vs=1, caps=(True, True)); T1 = r0 + V(.02, .03, .17); br([r0 - V(0, 0, .03), r0 + V(-.02, .01, .09), T1], .016); tips = []
    for dx, dy, dz in ((.13, .02, .13), (-.14, .05, .11), (.02, .14, .15), (-.04, -.09, .17), (.09, -.10, .09), (-.10, -.05, .20)): e = T1 + V(dx, dy, dz); br([T1 - V(0, 0, .02), T1 + V(dx * .4, dy * .4, dz * .7), e], .0085); tips += [e, T1 + V(dx * .7, dy * .7, dz * .85)]
    for p in tips:
        for _ in range(15): c = p + q.normal(0, .034, 3); u = nrm(q.normal(size=3)); v = nrm(np.cross(u, q.normal(size=3))); s = q.uniform(.013, .024); grid(np.array([[c - u * s, c + v * s], [c - v * s, c + u * s]]), 'bloom', B, closed=False, col=np.full((2, 2), q.uniform(.75, 1.05)))
    for p, n, L, w in (((-.16, .15, 1.2), (-.5, .55, .8), .34, .5), ((.20, .12, 1.15), (.75, .5, .6), .26, .4), ((-.05, .20, 1.15), (-.1, 1., .4), .30, .35)):   # broken swords
        o = onto(p, n); d = nrm(V(*n) + q.normal(0, .15, 3)); e = nrm(np.cross(d, V(.3, .2, 1))); s = np.cross(d, e); R = [[o + d * z + e * .014, o + d * z + s * .004, o + d * z - e * .014, o + d * z - s * .004] for z in (-.05, L * .6, L * .62)]; grid(np.array(R), 'stuck', B, us=.3, vs=1, caps=(True, True)); grid(tube(np.array([o + d * z for z in (L * .62, L)]), [.0135, .0125], 6, e), 'twig', B, caps=(True, True))
    for i in range(6): n = nrm(V(q.uniform(-.8, .8), q.uniform(.1, 1), q.uniform(.4, 1))); o = onto((q.uniform(-.18, .18), .14, 1.15), n); d = nrm(n + q.normal(0, .25, 3)); grid(tube(np.array([o - d * .03, o + d * .32]), [.0045, .0045], 4, V(1, 0, 0)), 'twig', B, caps=(True, True))
def clothes():
    D = np.array([-152, -105, -62, 62, 105, 152]); N = ['cC', 'cB', 'cA', 'cF', 'cE', 'cD']; q = np.random.default_rng(8)
    for i in range(34):
        g = -180 + 360 * i / 34 + q.uniform(-4, 4); a = np.radians(g); u = V(np.sin(a), -np.cos(a), 0); k = np.abs((g - D + 180) % 360 - 180).argmin(); L = q.uniform(.24, .36); c = N[k]; b = V(0, -.02, .665); P = [b + u * V(.285, .235, 0), b + u * V(.315, .265, 0) - V(0, 0, L * .35), b + u * V(.335, .285, 0) - V(0, 0, L * .7), b + u * V(.340, .290, 0) - V(0, 0, L)]
        def W(P, c=c): s = np.clip((.66 - P[:, 2]) / .185, 0, 1); return {'hips': 1 - s * .8, c + '0': s * .5, c + '1': s * .3}
        rag(P, .040, W, out=u, mat='skirt', cols=4, rows=8, seed=i, taper=.55, us=2, notch=.5)
    a = np.linspace(0, 2 * np.pi, 41); 
    for tw in (0, np.pi): P = np.stack([np.sin(a) * (.300 + .014 * np.cos(a * 14 + tw)), -.025 - np.cos(a) * (.250 + .014 * np.cos(a * 14 + tw)), .690 + .020 * np.sin(a * 14 + tw)], 1); grid(tube(P, np.full(41, .0235), 6, V(0, 0, 1)), 'rope', one('hips'), us=1, vs=14)
    for i in range(16):                                                         # the oni has a mane instead of a garden
        g = np.radians(-118 + 236 * i / 15) + np.pi; u = V(np.sin(g), -np.cos(g), 0); o = HC + V(0, .01, .06) + u * V(.09, .10, 0); L = q.uniform(.30, .46); rag([HC + V(0, 0, .108) + u * .02, o + V(0, 0, .02), o + u * .07 - V(0, 0, L * .4), o + u * .12 - V(0, 0, L)], .036, WS(['head', 'hair0', 'hair1', 'chest'], 4), out=u, mat='mane', cols=4, rows=10, seed=i + 40, taper=.7, us=1)
def arms():
    o, d = J['sword'][0], GRIP0; q = np.random.default_rng(2); s = V(0, 1, 0); u = np.cross(d, s); S = one('sword')
    z = np.linspace(-.24, 1.02, 15); r = np.interp(z, [-.24, 0, .12, .5, .95, 1.02], [.036, .035, .042, .068, .105, .085]) * (1 + .05 * np.sin(z * 23)); grid(tube(np.array([o + d * t + u * .012 * np.sin(t * 6) for t in z]), r, 10, s, lambda t, th: .008 * np.sin(th * 3 + t * 9) + .005 * np.sin(th * 7)), 'log', S, us=2, vs=6, caps=(True, True))
    for k in range(9): a = k * .698 + .2; n = s * np.cos(a) + u * np.sin(a); b = o + d * (.95 + .04 * (k % 2)) + n * .07; L = q.uniform(.12, .24); grid(tube(lerp_path([b - n * .04, b + n * L * .5 + d * L * .35, b + n * L * .9 + d * L * q.uniform(-.1, .7)], 6), [.034, .030, .024, .017, .011, .003], 6, d), 'log', S, us=1, vs=1.5, caps=(True, True))
    for t, a in ((.30, .4), (.46, 2.6), (.62, 4.4), (.74, 1.3)): n = s * np.cos(a) + u * np.sin(a); b = o + d * t + n * .05; grid(tube(np.array([b, b + n * .06 + d * .03, b + n * .085 + d * .05]), [.020, .015, .012], 6, d), 'log', S, caps=(True, True))
    z = np.array([-.30, -.285, -.26, -.25, .10, .13, .16, .60, 1.04, 1.07, 1.09]); r = np.array([.02, .042, .042, .028, .030, .046, .046, .066, .086, .080, .03]); grid(tube(np.array([o + d * t for t in z]), r, 8, s), 'kanabo', S, us=1, vs=5, caps=(True, True)); grid(tube(np.array([o + d * t for t in (-.24, .0, .10)]), [.034, .035, .034], 8, s), 'kgrip', S, us=1, vs=5)
    for i in range(7):
        for k in range(8): a = (k + .5 * (i % 2)) * np.pi / 4; n = s * np.cos(a) + u * np.sin(a); t = .24 + .125 * i; rr = np.interp(t, [.16, .6, 1.04], [.046, .066, .086]); p = o + d * t + n * rr * .95; v = np.cross(n, d); grid(np.array([p + v * .020, p + d * .020, p - v * .020, p - d * .020])[None].repeat(2, 0) + np.array([[[0, 0, 0]], [[0, 0, 0]]]) if False else np.array([[p + v * .020, p + d * .020, p - v * .020, p - d * .020], [p + n * .038 + w for w in (v * .003, d * .003, -v * .003, -d * .003)]]), 'kstud', S, caps=(False, True))
def build(): PARTS.clear(); body(); face(); arm_bones(); grown(); clothes(); arms()
