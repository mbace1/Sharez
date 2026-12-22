# crowd.py - everything the dead wear and carry, thin enough for a dozen of them at once.
#   python build.py crowd --bare --lite --out crowd.glb
# No pictures are stored in crowd.glb: its materials are names, and body.js takes the pictures from ronin.glb and dead.glb.
# A dead man is a choice of these parts (see OUTFITS in ../puppet.js): bones, the ronin's clothes, a helmet, one weapon.
from kit import *
import kit, bones, dead, ronin, solve
GUARD = ronin.GUARD if hasattr(ronin, 'GUARD') else dead.GUARD
CLIPS = {}
KEEP = ('coat', 'collar', 'hakama', 'kimono', 'lame', 'iron', 'leather', 'sash', 'straw', 'strawin', 'wrap', 'tabi', 'blade', 'ito', 'hair', 'bind')
# how much of each part's triangles are kept
THIN = dict(bone=.24, bonein=.16, coat=.42, collar=.5, hakama=.42, kimono=.45, lame=.5, iron=.4, leather=.5, sash=.4, straw=.34, strawin=.2, zori=.3, wrap=.4, tabi=.4, blade=.7, ito=.35, hair=.6, bind=.35)
NOSHADE = ('straw', 'strawin', 'helm', 'neckguard', 'crest', 'spike', 'coat', 'collar', 'haft', 'club', 'stud', 'bow', 'blade')
DOUBLE = ('coat', 'collar', 'lame', 'iron', 'neckguard', 'sinew', 'crest')
for n, c, m, r in (('helm', (.05, .047, .05), .7, .42), ('neckguard', (.1, .03, .03), 0, .5), ('crest', (.62, .42, .16), 1, .32), ('zori', (.5, .4, .2), 0, .9), ('haft', (.13, .075, .04), 0, .72), ('club', (.05, .038, .032), 0, .8), ('stud', (.2, .19, .19), .8, .45), ('spike', (.2, .19, .19), .8, .45), ('bow', (.07, .035, .025), 0, .5), ('bonein', (.6, .5, .4), 0, .7)): kit.PLAIN[n] = (c, m, r)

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
def build():
    dead.build(); D = [dict(p) for p in PARTS]; ronin.build(); R = [dict(p) for p in PARTS if p['mat'] in KEEP]; PARTS.clear(); out = ('head', 'neck', 'fore', 'hand', 'shin', 'foot', 'toe', 'arm')
    for p in D:
        b = max(p['W'], key=lambda k: p['W'][k].sum())
        if p['mat'] == 'bone' and not b.startswith(out): p['mat'] = 'bonein'
        PARTS.append(p)
    for p in R:
        if p['mat'] == 'straw' and np.mean(p['P'][:, 2]) < 1: p['mat'] = 'zori'
        PARTS.append(p)
    helmet(); weapons()
