# crowd.py - everything the dead wear and carry, thin enough for a dozen of them at once.
#   python build.py crowd --bare --lite --out crowd.glb
# No pictures are stored in crowd.glb: its materials are names, and body.js takes the pictures from ronin.glb and dead.glb.
# A dead man is a choice of these parts (see OUTFITS in ../puppet.js): bones, the ronin's clothes, a helmet, one weapon.
from kit import *
from bones import rag, WS
import kit, bones, dead, ronin, solve
GUARD = ronin.GUARD if hasattr(ronin, 'GUARD') else dead.GUARD
CLIPS = {}
KEEP = ('coat', 'collar', 'hakama', 'kimono', 'lame', 'iron', 'leather', 'sash', 'straw', 'strawin', 'wrap', 'tabi', 'blade', 'ito', 'hair', 'bind')
# how much of each part's triangles are kept
THIN = dict(bone=.24, bonein=.16, coat=.42, collar=.5, hakama=.42, kimono=.45, lame=.5, iron=.4, leather=.5, sash=.4, straw=.34, strawin=.2, zori=.3, wrap=.4, tabi=.4, blade=.7, ito=.35, hair=.6, bind=.35, skull=.24, trophy=.18, gskin=.22, jaw=.5)
NOSHADE = ('straw', 'strawin', 'helm', 'neckguard', 'crest', 'spike', 'coat', 'collar', 'haft', 'club', 'stud', 'bow', 'blade', 'sai', 'saiwrap', 'basket', 'staff', 'rings', 'beads', 'nodachi', 'longito', 'tsuba', 'glaive', 'trophy', 'trophyeye', 'trophyvoid', 'trophyhair', 'wisp', 'gskin', 'shroud', 'shroudbelt', 'longhair', 'cowl')
DOUBLE = ('coat', 'collar', 'lame', 'iron', 'neckguard', 'sinew', 'crest', 'jaw', 'cowl', 'wisp', 'shroud', 'longhair')
for n, c, m, r in (('helm', (.05, .047, .05), .7, .42), ('neckguard', (.1, .03, .03), 0, .5), ('crest', (.62, .42, .16), 1, .32), ('zori', (.5, .4, .2), 0, .9), ('haft', (.13, .075, .04), 0, .72), ('club', (.05, .038, .032), 0, .8), ('stud', (.2, .19, .19), .8, .45), ('spike', (.2, .19, .19), .8, .45), ('bow', (.07, .035, .025), 0, .5), ('bonein', (.6, .5, .4), 0, .7)): kit.PLAIN[n] = (c, m, r)
kit.PLAIN['wisp'] = ((.01, .02, .04), 0, 1., (.22, .52, 1.), 1.5)      # what is left where a head was

def one(b): return lambda P: {b: np.ones(len(P))}
def helmet():
    c = V(0, .005, 1.705)                                                        # the brow line of the skull
    R = []
    for u in np.linspace(0, 1, 7):
        a = u * np.pi / 2; th = np.linspace(0, 2 * np.pi, 24, endpoint=False); rib = 1 + .018 * (np.arange(24) % 2) * np.cos(a)
        R.append(np.stack([c[0] + np.sin(th) * .112 * np.cos(a) * rib, c[1] - np.cos(th) * .132 * np.cos(a) * rib, np.full(24, c[2] + .125 * np.sin(a))], 1))
    grid(R, 'helm', one('head'), us=6, vs=1)
    th = np.radians(np.linspace(-38, 38, 9)); grid([np.stack([np.sin(th) * r, -np.cos(th) * (r + .02), np.full(9, z)], 1) + V(0, .005, 0) for r, z in ((.112, 1.708), (.150, 1.690), (.166, 1.676))], 'helm', one('head'), closed=False)
    th = np.radians(np.linspace(52, 308, 19))                                    # the plates that hang behind and beside
    for k in range(4):
        r0, z0 = .118 + .022 * k, 1.708 - .036 * k; grid([np.stack([np.sin(th) * r, -np.cos(th) * r * 1.08, np.full(19, z)], 1) for r, z in ((r0, z0), (r0 + .026, z0 - .044))], 'neckguard', one('head'), closed=False, us=5)
    t = np.linspace(-1, 1, 13); w = .024 * (1 - t ** 2) ** .7 + .002; x = t * .135; z = 1.775 + .115 * t ** 2; y = np.full(13, -.142) - .012 * (1 - t ** 2)      # a thin moon on the brow
    grid([np.stack([x, y, z - w], 1), np.stack([x * .97, y - .004, z + w], 1)], 'crest', one('head'), closed=False)
def rod(mat, a, b, pts, bone, n=8, rough=0, seed=1):
    r = np.random.default_rng(seed); a, b = np.array(a), np.array(b); path = [a + (b - a) * t for t, _ in pts]; grid(tube(np.array(path), [q for _, q in pts], n, V(0, 1, 0), (lambda i, th: rough * np.sin(th * 3 + i * 9)) if rough else None), mat, one(bone), us=2, vs=8, caps=(True, True))
def weapons():
    o, d = J['sword'][0], nrm(J['sword'][1] - J['sword'][0]); side = V(0, 1, 0); up = np.cross(d, side)
    rod('haft', o - d * .9, o + d * 1.62, [(t, .0155 - .003 * t) for t in np.linspace(0, 1, 12)], 'sword', 7)
    tip = o + d * 1.60; L = [(0, .016, .010), (.04, .030, .008), (.10, .027, .007), (.24, .017, .005), (.33, .001, .001)]; grid([np.array([tip + d * z + up * w, tip + d * z + side * t, tip + d * z - up * w, tip + d * z - side * t]) for z, w, t in L], 'spike', one('sword'))
    rod('club', o - d * .22, o + d * 1.22, [(0, .026), (.03, .030), (.05, .022), (.28, .023), (.36, .040), (.6, .062), (.94, .078), (.98, .070), (1, .03)], 'sword', 8)
    for k in range(30):
        z = .36 + .82 * k / 30; a = k * 2.4; r = .046 + .034 * (z - .36) / .82; n = np.cos(a) * side + np.sin(a) * up; p = o + d * z + n * r; u = np.cross(n, d)
        grid([np.array([p + u * .017, p + d * .017, p - u * .017, p - d * .017]), np.array([p + n * .042 + q for q in (u * .002, d * .002, -u * .002, -d * .002)])], 'stud', one('sword'))
    # the bow stands in the left hand, bending away from him
    h = J['handL'][1]; f = nrm(J['handL'][1] - J['handL'][0]); ax = nrm(np.cross(V(0, -1, 0), f)); ax = ax if ax[2] > 0 else -ax; t = np.linspace(-1, 1, 23)
    grid(tube(np.array([h + ax * (.92 * q + .12) + f * (.03 - .36 * q * q + .10 * max(0, abs(q) - .8) * 5 * abs(q)) for q in t]), [.0135 - .006 * abs(q) for q in t], 6, V(1, 0, 0)), 'bow', one('handL'), us=1, vs=12, caps=(True, True))

# ── the odd ones: what a ninja, a monk, a headless man, a hungry ghost and a drowned woman are cut from ──
GL = nrm(np.cross(nrm(J['handL'][1] - J['handL'][0]), V(0, 1, 0))); GL = GL if GL[2] > 0 else -GL; HD = {s: nrm(J['hand' + s][1] - J['hand' + s][0]) for s in 'LR'}
def fuller(o, d, e, L, w, th, bow, mat, bone, z0=0., m=16, tip=.10):
    """a curved single edge: across the section x runs edge, side, spine, side"""
    s = np.cross(d, e); t = np.linspace(0, 1, m); R = []
    for q in t: k = min(1, (1 - q) / tip) ** .6; c = o + d * (z0 + L * q) - e * (bow * q * q + w * .5 * (1 - k)); R.append([c + e * w * .5 * k, c + s * th * (.35 + .65 * k), c - e * w * .5 * k, c - s * th * (.35 + .65 * k)])
    grid(np.array(R), mat, one(bone), us=1, vs=L * 2, caps=(True, True))
def sai(o, d, e, bone):
    s = np.cross(d, e); R = lambda P, r, n=6: grid(tube(np.array(P), r, n, s), 'sai', one(bone), us=1, vs=4, caps=(True, True))
    R([o + d * z for z in (.045, .06, .20, .40, .47)], [.011, .0095, .0085, .0060, .0012]); R([o - d * .075, o - d * .062, o - d * .055], [.012, .015, .009])
    for k in (1, -1): R([o + d * .050, o + d * .052 + e * k * .030, o + d * .072 + e * k * .056, o + d * .120 + e * k * .062, o + d * .165 + e * k * .074], [.0085, .0080, .0070, .0055, .0012])
    grid(tube(np.array([o - d * .06, o, o + d * .048]), [.0125, .0135, .0125], 8, s), 'saiwrap', one(bone), us=1, vs=3)
def cowl():
    c = V(0, .004, 1.712); W = lambda P: seg_w(P, ['head', 'neck', 'chest'], 6); H = one('head')
    ring = lambda rx, ry, z, y=0, n=26, a0=0, a1=2 * np.pi, end=False: np.stack([np.sin(q) * rx for q in [np.linspace(a0, a1, n, endpoint=end)]] + [y + .004 - np.cos(np.linspace(a0, a1, n, endpoint=end)) * ry, np.full(n, z)], 1)
    grid([ring(rx, ry, z, y) for rx, ry, z, y in ((.012, .012, 1.846, .01), (.050, .062, 1.838, .008), (.080, .100, 1.812, .004), (.096, .122, 1.775, 0), (.101, .128, 1.742, 0), (.101, .130, 1.726, 0))], 'cowl', H, us=2, vs=1, caps=(True, False))
    grid([ring(.101, .130, z, 0, 18, 1.02, 2 * np.pi - 1.02, True) for z in (1.727, 1.708, 1.690)], 'cowl', H, closed=False, us=2, vs=.3)
    grid([ring(rx, ry, z, y) for rx, ry, z, y in ((.100, .130, 1.691, 0), (.099, .135, 1.660, -.004), (.092, .128, 1.625, -.004), (.080, .104, 1.590, 0), (.074, .086, 1.555, .004), (.096, .092, 1.515, .008), (.150, .112, 1.480, .010), (.190, .126, 1.448, .012))], 'cowl', W, us=2, vs=1)
    grid([ring(rx, ry, z) for rx, ry, z in ((.103, .133, 1.752), (.107, .137, 1.745), (.107, .137, 1.722), (.103, .133, 1.716))], 'cowl', H, us=2, vs=.2, col=np.full((4, 26), .7))
    for k, x in ((1, .012), (2, -.016)): rag([(x, .130, 1.735), (x * 2, .175, 1.60), (x * 3, .20, 1.42), (x * 3.5, .205, 1.24), (x * 4, .21, 1.10)], .026, WS(['hair0', 'hair1', 'hair2', 'hair3'], 5), out=(0, 1, 0), mat='cowl', cols=3, rows=12, seed=k)
def basket():
    n = 28; a = np.linspace(0, 2 * np.pi, n, endpoint=False); R = []; q = [(.172, 1.515), (.176, 1.53), (.170, 1.62), (.160, 1.75), (.148, 1.86), (.138, 1.905), (.090, 1.922), (.01, 1.926)]
    for i, (r, z) in enumerate(q): R.append(np.stack([np.sin(a) * r, -np.cos(a) * r * 1.03 - .012, np.full(n, z)], 1))
    grid(R, 'basket', one('head'), us=9, vs=5, flip=True); I = np.array(R[:6]); grid(V(0, 0, 1) * I + V(1, 1, 0) * I * .955, 'basketin', one('head'), us=9, vs=5, col=np.full((6, n), .35))
    for z, r in ((1.522, .180), (1.64, .172), (1.885, .148)): grid(tube(np.stack([np.sin(a) * r, -np.cos(a) * r * 1.03 - .012, np.full(n, z)], 1)[[*range(n), 0, 1]], np.full(n + 2, .0065), 5, V(0, 0, 1)), 'basket', one('head'), us=1, vs=9)
    for k in range(7): x = (k - 3) * .017; y = -np.sqrt(max(0, 1 - (x / .163) ** 2)) * .168 - .015; grid(np.array([[V(x - .0045, y, 1.700), V(x + .0045, y, 1.700)], [V(x - .0045, y + .003, 1.752), V(x + .0045, y + .003, 1.752)]]), 'basketin', one('head'), closed=False, col=np.full((2, 2), .05))
def ball(c, r, mat, W, n=7, m=5): a = np.linspace(-1.45, 1.45, m); grid(np.array([ell(V(*c) + V(0, 0, r * np.sin(q)), r * np.cos(q), r * np.cos(q), n) for q in a]), mat, W, us=.3, vs=.2, caps=(True, True))
def monk():
    o, d = J['sword'][0], GRIP0; e = HD['R']; s = np.cross(d, e); T = [(t, .0135) for t in np.linspace(0, 1, 10)]
    r = lambda P, q, n=6, u=s: grid(tube(np.array(P), q, n, u), 'rings', one('sword'), us=1, vs=4)
    grid(tube(np.array([o + d * z for z in np.linspace(-1.02, .72, 12)]), [.0135] * 12, 7, s), 'staff', one('sword'), us=1, vs=8, caps=(True, True)); a = np.linspace(-2.7, 2.7, 17); c = o + d * .80
    r([c - d * np.cos(q) * .078 * -1 * -1 + e * np.sin(q) * .064 for q in np.linspace(.35, 2 * np.pi - .35, 19)], np.full(19, .0062)); r([o + d * z for z in (.69, .71, .74, .76)], [.017, .021, .018, .012]); r([c + d * .070, c + d * .10, c + d * .135], [.013, .011, .001])
    for k in range(6):
        q = (1.2, 1.75, 2.3)[k % 3]; sg = 1 if k < 3 else -1; p = c + d * -np.cos(q) * .078 + e * np.sin(q) * .064 * sg; b = np.linspace(0, 2 * np.pi, 11); r([p + e * sg * .014 - d * .020 + (d * np.cos(w) + (s * .8 + e * .6 * sg) * np.sin(w)) * .026 for w in b], np.full(11, .0028), 4, e)
    P = lerp_path([(0, .110, 1.475), (.085, .075, 1.492), (.120, -.010, 1.468), (.105, -.105, 1.390), (.060, -.150, 1.270), (0, -.163, 1.215), (-.060, -.150, 1.270), (-.105, -.105, 1.390), (-.120, -.010, 1.468), (-.085, .075, 1.492)], 27)
    for i, p in enumerate(P): ball(p, .0195 if i != 13 else .029, 'beads', WS(['chest', 'spine'], 4), 6, 4)
def nodachi():
    o, d, e = J['sword'][0], GRIP0, HD['R']; fuller(o, d, e, 1.42, .040, .0052, .085, 'nodachi', 'sword', .075, 22, .06)
    grid(tube(np.array([o + d * z for z in (-.34, -.33, -.15, .02, .055)]), [(.013, .017), (.015, .019), (.0135, .0175), (.0145, .0185), (.0145, .0185)], 8, np.cross(d, e)), 'longito', one('sword'), us=1, vs=6, caps=(True, True))
    a = np.linspace(0, 2 * np.pi, 14, endpoint=False); s = np.cross(d, e); grid(np.array([o + d * z + np.outer(np.cos(a), e) * r + np.outer(np.sin(a), s) * r for z, r in ((.056, .02), (.057, .048), (.066, .048), (.067, .02))]), 'tsuba', one('sword'))
def glaive(): o, d, e = J['sword'][0], GRIP0, HD['R']; fuller(o, d, e, .62, .058, .006, .14, 'glaive', 'sword', 1.50, 14, .30); grid(tube(np.array([o + d * z for z in (1.46, 1.48, 1.55, 1.57)]), [.018, .024, .022, .012], 8, e), 'glaive', one('sword'))
def trophy(head):
    """his own head, tied to his belt by the hair"""
    c = V(0, -.02, 1.70); R3 = bones.turn((0, 0, 1), 38) @ bones.turn((0, 1, 0), -16) @ bones.turn((1, 0, 0), -12); at = V(.262, -.060, .800); W = lambda n: {'tasL0': np.ones(n)}
    for p in head: q = dict(p); q['P'] = (p['P'] - c) @ R3.T * .98 + at; q['W'] = W(len(q['P'])); q['mat'] = {'ember': 'trophyeye', 'void': 'trophyvoid'}.get(p['mat'], 'trophy'); PARTS.append(q)
    for k in range(5): x = (k - 2) * .012; grid(tube(lerp_path([V(.175, -.055, 1.035), V(.205 + x * .4, -.062, .975), at + V(x * 1.4 - .012, .01, .095), at + V(x * 3, .06, .045)], 7), [.010, .009, .010, .012, .013, .010, .003], 5, V(0, 1, 0)), 'trophyhair', lambda P: W(len(P)), us=1, vs=2)
def wisp():
    q = np.random.default_rng(3)
    for k in range(5):
        a = k * 1.256; w = .040 - .004 * k; b = V(np.sin(a) * .016, np.cos(a) * .016 + .004, 1.545); h = (.27, .20, .23, .16, .19)[k]; P = lerp_path([b, b + V(np.sin(a) * .03, np.cos(a) * .03 + .01, h * .35), b + V(-np.sin(a) * .01, .03, h * .7), b + V(np.sin(a) * .03, .06, h)], 8); sd = V(np.cos(a), -np.sin(a), 0); t = np.linspace(0, 1, 8); ww = w * np.sin(np.pi * np.clip(t * .85 + .15, 0, 1)) ** .8
        grid(np.array([[p - sd * x, p + sd * x] for p, x in zip(P, ww)]), 'wisp', WS(['neck', 'hair0', 'hair1'], 3), closed=False)
def belly():
    """skin drawn tight over nothing, and a stomach like a drum"""
    S = lambda p: np.stack([np.sqrt(p[..., 0] ** 2 + 1e-6), p[..., 1], p[..., 2]], -1); m = lambda n, i: V(abs(J[n][i][0]), *J[n][i][1:]); L = [('arm', .031, .023), ('fore', .025, .015), ('thigh', .050, .030), ('shin', .030, .018)]
    def f(p):
        q = S(p); d = bones.E(q, (0, -.085, 1.085), (.170, .195, .165)); d = bones.smin(d, bones.E(q, (0, .000, 1.33), (.128, .098, .165)) + .0045 * np.sin(q[..., 2] * 2 * np.pi / .043 - np.abs(q[..., 0]) * 9), .04); d = bones.smin(d, bones.C(q, (0, .035, 1.0), (0, .055, 1.45), .034, .030) + .006 * np.sin(q[..., 2] * 2 * np.pi / .036), .03); d = bones.smin(d, bones.C(q, (0, .012, 1.44), (0, -.004, 1.62), .040, .034), .03); d = bones.smin(d, bones.C(q, (.03, .0, 1.425), (.195, .01, 1.435), .034, .038), .03)
        for n, a, b in L: d = bones.smin(d, bones.C(q, m(n + 'L', 0), m(n + 'L', 1), a, b), .022)
        return d
    bones.solid(f, (-.62, -.31, .10), (.62, .16, 1.64), .0135, 'gskin', WS([b + s for b in ('clav', 'arm', 'fore', 'thigh', 'shin') for s in 'LR'] + ['hips', 'spine', 'chest', 'neck'], 6), uv=3, col=lambda P: .86 + .14 * np.sin(P[:, 2] * 2 * np.pi / .043) * (np.abs(P[:, 2] - 1.33) < .13))
def shroud():
    n = 34; a = np.linspace(0, 2 * np.pi, n, endpoint=False); deg = np.degrees((a + np.pi) % (2 * np.pi) - np.pi); D = np.array([-152, -105, -62, 62, 105, 152]); N = ['cC', 'cB', 'cA', 'cF', 'cE', 'cD']
    def W(P):
        g = np.degrees(np.arctan2(P[:, 0], -P[:, 1])); out = {}; k = smooth(1.06, .98, P[:, 2]); s = np.clip((1.02 - P[:, 2]) / .185 - .5, 0, 2); w = np.stack([np.interp(np.abs((g - d + 180) % 360 - 180), [0, 50], [1, 0]) + 1e-3 for d in D], 1); w[np.abs(g) < 62] = 0; f = np.abs(g) < 62; w[f, 2] = (62 - g[f]) / 124; w[f, 3] = (62 + g[f]) / 124; w /= w.sum(1, keepdims=True)
        for j, c in enumerate(N):
            for i in range(3): out[f'{c}{i}'] = k * w[:, j] * np.clip(1 - np.abs(s - i), 0, 1)
        up = seg_w(P, ['hips', 'spine', 'chest', 'clavL', 'clavR'], 5)
        for b, v in up.items(): out[b] = out.get(b, 0) + v * (1 - k)
        return out
    R = [ell((0, y, z), rx * (1 + .0), ry, n, 2.2) for rx, ry, z, y in ((.090, .080, 1.500, .01), (.170, .110, 1.475, .01), (.195, .130, 1.420, .005), (.180, .135, 1.300, 0), (.160, .125, 1.160, 0), (.158, .125, 1.050, 0), (.172, .140, .960, 0), (.195, .165, .820, .01), (.215, .190, .660, .02), (.235, .215, .480, .04), (.250, .240, .300, .07), (.255, .255, .140, .10), (.250, .260, .0, .13))]
    fold = lambda i: 1 + .035 * max(0, i - 5) / 7 * np.sin(a * 9 + i * .3) + .03 * max(0, i - 5) / 7 * np.sin(a * 5 + 1); grid([r * np.stack([fold(i), fold(i), np.ones(n)], 1) for i, r in enumerate(R)], 'shroud', W, us=4, vs=4, flip=True, col=np.array([1 + .16 * max(0, i - 5) / 7 * np.sin(a * 9 + i * .3) - .1 for i in range(len(R))]))
    grid([ell((0, 0, z), .166, .134, n, 2.2) for z in (1.105, 1.075, 1.045, 1.015)], 'shroudbelt', WS(['hips', 'spine'], 5), us=3, vs=.3, flip=True)
    for s in 'LR':
        x = 1 if s == 'L' else -1; p = lerp_path([J['arm' + s][0] + V(-.03 * x, 0, .01), (J['arm' + s][0] + J['arm' + s][1]) / 2, J['arm' + s][1], (J['fore' + s][0] + J['fore' + s][1]) / 2, J['fore' + s][1] - V(.02 * x, 0, -.02)], 10); m = 16; q = np.linspace(0, 2 * np.pi, m, endpoint=False); R = []
        for i, c in enumerate(p):
            t = i / 9; hang = .04 + .37 * smooth(.22, .62, t) * (1 - .16 * smooth(.86, 1, t)); r = .070 + .030 * t; dn = np.minimum(1, 1.35 * np.maximum(0, -np.cos(q))) * (1 + .05 * np.sin(q * 5 + i * 1.9)); R.append(np.stack([c[0] + np.sin(q) * r * .35 * x, c[1] + np.sin(q) * r, c[2] + np.cos(q) * r * .8 - dn ** 2 * hang], 1))
        def Ws(P, s=s, p=p, x=x):
            w = seg_w(P, ['clav' + s, 'arm' + s, 'fore' + s], 5); ln = np.interp(np.abs(P[:, 0]), np.abs(p[:, 0]), p[:, 2]) - P[:, 2]; k = smooth(.06, .20, ln) * (np.abs(P[:, 0]) > .33); w = {b: v * (1 - k) for b, v in w.items()}; w[f'slv{s}0'] = k; return w
        grid(R, 'shroud', Ws, us=2, vs=2.5, flip=x < 0)
def longhair():
    q = np.random.default_rng(11)
    def W(P):
        k = smooth(1.60, 1.42, P[:, 2]); f = P[:, 1] < .06; b = seg_w(P, ['hair0', 'hair1', 'hair2', 'hair3'], 5); out = {'head': 1 - k, 'chest': k * f}
        for n, v in b.items(): out[n] = v * k * ~f
        return out
    for i, g in enumerate(np.linspace(-172, 180, 23)):
        a = np.radians(g + q.uniform(-5, 5)); u = V(np.sin(a), -np.cos(a), 0); L = q.uniform(.40, .56) if abs(g) < 100 else q.uniform(.62, .82); r = .118 if abs(g) < 100 else .125
        P = [V(0, .0, 1.838) + u * .012, V(0, .0, 1.822) + u * .070 * V(.9, 1.1, 1), V(0, .0, 1.755) + u * (r - .012) * V(.9, 1.12, 1), V(0, 0, 1.64) + u * r * V(.98, 1.12, 1), V(0, 0, 1.64 - L * .45) + u * r * V(1.05, 1.22, 1), V(0, 0, 1.64 - L) + u * r * V(1.05, 1.18, 1)]
        rag(P, .036, W, out=u, mat='longhair', cols=4, rows=15, seed=i + 3, fray=.12, wave=.010, taper=.75, notch=.18, us=1.)
def build():
    dead.build(); D = [dict(p) for p in PARTS]; ronin.build(); R = [dict(p) for p in PARTS if p['mat'] in KEEP]; PARTS.clear(); out = ('head', 'neck', 'fore', 'hand', 'shin', 'foot', 'toe', 'arm')
    head = []
    for p in D:
        b = max(p['W'], key=lambda k: p['W'][k].sum())
        if b == 'head': p['mat'] = {'bone': 'skull', 'sinew': 'jaw'}.get(p['mat'], p['mat']); head.append(p)
        if p['mat'] == 'bone' and not b.startswith(out): p['mat'] = 'bonein'
        PARTS.append(p)
    for p in R:
        if p['mat'] == 'straw' and np.mean(p['P'][:, 2]) < 1: p['mat'] = 'zori'
        PARTS.append(p)
    helmet(); weapons(); sai(J['sword'][0], GRIP0, HD['R'], 'sword'); sai(J['handL'][1], GL, HD['L'], 'handL'); cowl(); basket(); monk(); nodachi(); glaive(); trophy(head); wisp(); belly(); shroud(); longhair()
