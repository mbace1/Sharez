# gloves.py - his hands and sleeves. A hand is a distance field over its bones, so the leather
# runs smoothly from finger to palm; for a grip the bones are closed on the tool itself, joint by
# joint, until they touch it. Hand space: the wrist at the origin, fingers along +z, palm down
# (-y), thumb on +x: a right hand. A left one is worked out in the mirror and drawn there too.
#   python gloves.py [open fist stick rifleR rifleL hookR hookL sleeve]     writes ../gloves.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import *
import tools
from skimage.measure import marching_cubes

COL = dict(toolglove=((.36, .175, .070), 0, .72), toolstitch=((.60, .46, .28), 0, .9), toolstrap=((.085, .040, .020), 0, .60), toolcanvas=((.40, .28, .165), 0, .95), toolbrass=tools.COL['toolbrass'])
KN = [(.0315, .0030, .0900), (.0105, .0060, .0945), (-.0110, .0040, .0895), (-.0305, -.0020, .0800)]; LEN = [(.044, .027, .022), (.049, .031, .023), (.045, .029, .023), (.035, .022, .020)]; RAD = [.0112, .0114, .0109, .0099]
CMC = V(.0215, -.0080, .0200); TL = (.044, .034, .026)
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def rot(axis, a): return np.array(Matrix.Rotation(a, 3, Vector(axis)))

def finger(i, ang, spread=0.0):
    """the four points of a finger bent by ang at each joint (radians, down into the palm)"""
    d = rot((0, 1, 0), spread) @ V(0, 0, 1); side = rot((0, 1, 0), spread) @ V(1, 0, 0); p = [V(*KN[i])]
    for a, l in zip(ang, LEN[i]): d = rot(side, a) @ d; p.append(p[-1] + d * l)
    return np.array(p)
def thumb(ab, fl, mp, ip):
    """out from the hand by ab, across under the palm by fl, then two more joints"""
    d = unit(V(math.sin(ab), -math.sin(fl) * .9, math.cos(ab))); n = unit(np.cross(d, V(math.cos(fl), math.sin(fl) * .4, 0))); hinge = unit(np.cross(n, d) * .25 + n * .97); p = [CMC, CMC + d * TL[0]]
    for a, l in ((mp, TL[1]), (ip, TL[2])): d = rot(hinge, -a) @ d; p.append(p[-1] + d * l)
    return np.array(p)

class Solid:
    """how far a point is from a set of parts, less than nothing inside them"""
    def __init__(s, parts): s.t = tree(parts)
    def d(s, p):
        c, n, i, d = s.t.find_nearest(Vector(p)); return 9 if c is None else (d if (Vector(p) - c).dot(n) >= 0 else -d)
    def seg(s, a, b, n=5): return min(s.d(a + (b - a) * t) for t in np.linspace(.15, 1, n))
def close(S, most=(1.45, 1.75, 1.15), spread=(.05, 0, -.05, -.10), fixed={}):
    """shut the fingers on it"""
    out = []
    for i in range(4):
        if i in fixed: out.append(finger(i, *fixed[i])); continue
        a = [-.15, .12, .08]; stop = [False] * 3; r = [RAD[i] * .93, RAD[i] * .90, RAD[i] * .84]
        for step in range(90):
            for j in range(3):
                if stop[j] or a[j] >= most[j]: continue
                b = list(a); b[j] += .025 * (1, 1.15, .7)[j]; p = finger(i, b, spread[i]); hit = [S.seg(p[k], p[k + 1]) < r[k] for k in range(j, 3)]
                if any(hit): stop[j] = True; [stop.__setitem__(k, True) for k in range(j)] if hit[0] else None
                else: a = b
        out.append(finger(i, a, spread[i])); print('  finger', i, [round(math.degrees(q)) for q in a])
    return out
def thumb_on(S, want=None):
    """the thumb where its pad lies on the thing, nearest to a place it would like to be"""
    best = (9, None)
    for ab in np.arange(-.1, 1.15, .14):
        for fl in np.arange(-.3, 1.3, .16):
            for mp in np.arange(0, .9, .22):
                p = thumb(ab, fl, mp, .30 + mp * .5); m = min(S.seg(p[1], p[2], 3) - .0118, S.seg(p[2], p[3], 4) - .0100); e = abs(m) * 30 + (max(0, -m) * 260) + (np.linalg.norm(p[3] - want) * 6 if want is not None else 0) + mp * .02
                if e < best[0]: best = (e, p)
    return best[1]

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def cone(P, a, b, ra, rb, flat=1.0):
    ab = b - a; L = ab @ ab; q = P - a; t = np.clip((q @ ab) / L, 0, 1); q = q - t[..., None] * ab; return np.sqrt((q ** 2).sum(-1)) - (ra + (rb - ra) * t), t
def skin(fin, th, res=.00135):
    """the glove over those bones: points, faces, and how much each point is the darker patch"""
    al = np.vstack(fin + [th, [[.03, .02, -.03], [-.035, -.03, -.03]]]); lo, hi = al.min(0) - .020, al.max(0) + .020; lo[2] = -.036; n = np.ceil((hi - lo) / res).astype(int); ax = [np.arange(q, dtype=np.float32) * res + l for q, l in zip(n, lo)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    # the hand itself: a fan of bones, thick at the heel, and the two pads of the palm
    D = None; W = [V(.013, -.001, -.02), V(.005, .001, -.02), V(-.005, .001, -.02), V(-.014, -.002, -.02)]
    for i in range(4): d, _ = cone(P, W[i], V(*KN[i]) + V(0, -.0035, -.004), .0168, .0132); D = d if D is None else smin(D, d, .012)
    d, _ = cone(P, V(-.024, -.010, .018), V(-.030, -.010, .060), .0130, .0105); D = smin(D, d, .012); d, _ = cone(P, V(0, 0, -.045), V(0, 0, -.004), .0245, .0235); D = smin(D, np.sqrt((P[..., 0] * .84) ** 2 + (P[..., 1] * 1.12) ** 2) - .0250 + np.maximum(0, P[..., 2] - .002) * 2, .010)
    d, _ = cone(P, th[0], th[1], .0172, .0142); D = smin(D, d, .014); w1, _ = cone(P, (th[0] + th[1]) / 2 + V(0, .002, .004), V(*KN[0]) + V(0, -.006, -.018), .0085, .0085); D = smin(D, w1, .016)
    # fingers, each bone swelling a little at the joint, and the leather gathered behind every bend
    dark = np.zeros(P.shape[:3], np.float32); best = np.full(P.shape[:3], 9., np.float32)
    for i, p in enumerate(fin + [th]):
        r = RAD[i] if i < 4 else .0128; F = None; fold = np.zeros(P.shape[:3], np.float32); segs = list(zip(p, p[1:])); segs = segs[1:] if i == 4 else segs
        for j, (a, b) in enumerate(segs):
            u = unit(b - a); d, t = cone(P, a, b, r * (1.03 - .05 * j), r * (.98 - .07 * j)); F = d if F is None else smin(F, d, .0035)
            s = (P - a) @ u; k = np.exp(-((s - .001) / .0085) ** 2) * np.clip(1 - np.abs(d) / .006, 0, 1); fold += k * np.sin(s * 1750 + 2.1 * np.sin(P[..., 0] * 260 + i) + 1.3 * i) * .00042
        F = F - fold; D = smin(D, F, .0075) if i < 4 else smin(D, F, .010)
    # hollows between the knuckles, and a slack pull across the back of the hand
    back = np.clip(P[..., 1] / .012, 0, 1) * np.clip((P[..., 2] - .015) / .02, 0, 1) * np.clip((.080 - P[..., 2]) / .02, 0, 1); D = D + back * .0006 * np.sin(P[..., 0] * 300 + 40 * P[..., 2] + 1.5 * np.sin(P[..., 2] * 120)); D = D + .00035 * np.sin(P[..., 0] * 210 + P[..., 2] * 330 + 2 * np.sin(P[..., 1] * 190)) * np.sin(P[..., 2] * 260 - P[..., 0] * 140)
    # a thicker patch sewn over the knuckles, and one in the palm
    kn = np.mean([V(*q) for q in KN], 0); mk = 1 - np.clip((np.maximum(np.abs(P[..., 0] - kn[0]) / .0365, np.abs(P[..., 2] - kn[2] + .006 + (P[..., 0]) ** 2 * 8) / .0135) - 1) / .05, 0, 1); mk *= P[..., 1] > -.001
    pm = 1 - np.clip((np.sqrt(((P[..., 0] + .002) / .031) ** 4 + ((P[..., 2] - .050) / .034) ** 4) - 1) / .05, 0, 1); pm *= P[..., 1] < -.010; patch = np.maximum(mk, pm * .8); D = D - .0013 * patch
    D[:, :, 0] = np.maximum(D[:, :, 0], .001); v, f, nn, _ = marching_cubes(D, 0.0, spacing=(res,) * 3); ii = np.clip(np.round(v / res).astype(int), 0, n - 1); return v + lo, f[:, ::-1], patch[ii[:, 0], ii[:, 1], ii[:, 2]], (D, lo, res)

def thin(v, f, a, want):
    """fewer triangles where nothing happens"""
    m = bpy.data.meshes.new('g'); m.from_pydata(v.tolist(), [], f.tolist()); at = m.attributes.new('a', 'FLOAT', 'POINT'); at.data.foreach_set('value', a.astype(np.float32)); o = bpy.data.objects.new('g', m); bpy.context.scene.collection.objects.link(o); k = o.modifiers.new('d', 'DECIMATE'); k.ratio = want / len(f); q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V_ = np.array([p.co[:] for p in q.vertices]); F_ = [p.vertices[:] for p in q.polygons]; bpy.data.objects.remove(o); from scipy.spatial import cKDTree; return V_, F_, a[cKDTree(v).query(V_)[1]]
def on(field, p, d, lift=.0004):
    """walk from p along d to the surface"""
    D, lo, res = field
    for _ in range(60):
        i = np.clip(np.round((p - lo) / res).astype(int), 0, np.array(D.shape) - 1); h = D[tuple(i)]
        if abs(h) < res * .4: break
        p = p - d * min(h, .004) if h > 0 else p + d * res * .5
    return p + d * lift
def stitches(path, d, mat='toolstitch', step=.0034, w=.00042):
    """thread, over and under"""
    p = np.array(path); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; out = []
    for t in np.arange(step, L[-1] - step, step): a, b = (np.array([np.interp(q, L, p[:, k]) for k in range(3)]) for q in (t, t + step * .58)); out.append(sweep([a - d * .0004, a + (b - a) * .25 + d * .0004, a + (b - a) * .75 + d * .0004, b - d * .0004], w, mat, 4, caps=False))
    return out

def glove(fin, th, want=4600):
    v, f, a, fld = skin(fin, th); V_, F_, A_ = thin(v, f, a, want); g = Part(V_, F_, 'toolglove'); g.dark = A_; g.smooth = True; parts = [g]; up = V(0, 1, 0)
    for x0, x1 in ((.0200, .0115), (.0000, .0000), (-.0200, -.0120)):     # three points on the back
        pa = [on(fld, V(x0 + (x1 - x0) * q, .032, .066 - .044 * q), up, .0002) for q in np.linspace(0, 1, 12)]; parts.append(sweep(pa, .00075, 'toolglove', 5)); parts += stitches([p + V(.0014, 0, 0) for p in pa], up)
    pa = [on(fld, V(x, .032, .0705 - x * x * 8), up, .0002) for x in np.linspace(.030, -.032, 26)]; parts += stitches(pa, up); pa = [on(fld, V(x, .032, .0950 - x * x * 8), up, .0002) for x in np.linspace(.034, -.034, 26)]; parts += stitches(pa, up)
    # the strap at the wrist and its buckle
    c = [(math.cos(t) * .0338, math.sin(t) * .0264, -.0020 + .0016 * math.sin(t * 2)) for t in np.arange(34) / 34 * TAU]; parts.append(bevel(sweep(c, 1, 'toolstrap', closed=True, shape=[(-.0011, -.0075), (.0011, -.0075), (.0011, .0075), (-.0011, .0075)], up=(0, 0, 1)), .0007, 1, rim=0))
    bk = [(-.0085, .0282, -.0110), (.0085, .0282, -.0110), (.0085, .0282, .0070), (-.0085, .0282, .0070)]; parts.append(bevel(sweep(bk, .0013, 'toolbrass', 6, True, up=(0, 1, 0)), .0004, 1, 50, rim=0)); parts.append(sweep([(-.0085, .0288, -.002), (.002, .0296, -.002), (.0095, .0286, -.002)], .0010, 'toolbrass', 6)); parts.append(bevel(slab([(.010, -.0085), (.0225, -.0075), (.0250, -.002), (.0225, .0035), (.010, .0045)], (.0248, .0262), 'toolstrap', 'y'), .0005, 1))
    # the short cuff behind it, open at the end, rolled at its edge
    R = [(.0305, .0236, -.009), (.0318, .0250, -.016), (.0345, .0282, -.030), (.0352, .0290, -.034), (.0342, .0280, -.036), (.0325, .0262, -.030)]; P, F = [], []; n = 34
    for rx, ry, z in R: P += [(math.cos(t) * rx * (1 + .018 * math.sin(5 * t + z * 90)), math.sin(t) * ry * (1 + .018 * math.sin(5 * t + z * 90)), z) for t in np.arange(n) / n * TAU]
    for i in range(len(R) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    parts.append(Part(P, F, 'toolglove')); return parts

def sleeve():
    """a duster's sleeve: a turned cuff with two rows of thread and a button, and canvas that has been bent at the elbow every day for years"""
    n = 44; parts = []; P, F, A = [], [], []; Z = np.r_[np.linspace(-.066, -.23, 44), np.linspace(-.24, -.46, 24)]
    for z in Z:
        k = (-.066 - z) / .394; rx, ry = .0475 + .026 * k, .0500 + .034 * k; cy = -.004 * k - .014 * k * k
        for t in np.arange(n) / n * TAU:
            s = z * 118 + 1.7 * math.sin(t + .6) + .9 * math.sin(2 * t + z * 23); f = (abs(math.sin(s * .5 + .4 * math.sin(3 * t))) ** .55 - .62) * .0062 * (.35 + .9 * math.exp(-((z + .135) / .055) ** 2) + .5 * math.exp(-((z + .30) / .07) ** 2)); f += .0022 * math.sin(4 * t + z * 40) + .0011 * math.sin(9 * t - z * 75); P.append((math.cos(t) * (rx + f), cy + math.sin(t) * (ry + f), z)); 
    m = len(Z); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]; g = Part(P, F, 'toolcanvas'); g.smooth = True; parts.append(g)
    prof = [(.0480, -.018), (.0525, -.0165), (.0560, -.0180), (.0572, -.022), (.0580, -.050), (.0585, -.078), (.0570, -.0815), (.0530, -.080)]; P, F = [], []; n = 48
    def cf(t, r, z): w = 1 + .020 * math.sin(3 * t + 1) + .012 * math.sin(7 * t + z * 60); return (math.cos(t) * r * .97 * w, math.sin(t) * r * 1.02 * w, z + .0016 * math.sin(2 * t + .5) + .0008 * math.sin(11 * t))
    for r, z in prof: P += [cf(t, r, z) for t in np.arange(n) / n * TAU]
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]; g = Part(P, F, 'toolcanvas'); g.smooth = True; parts.append(g)
    for r, z in ((.0578, -.0225), (.0588, -.0745)):      # thread, one stitch at a time
        for i in range(92): t0, t1 = i / 92 * TAU, (i + .6) / 92 * TAU; parts.append(sweep([cf(t0, r - .0003, z), cf((t0 + t1) / 2, r + .0006, z), cf(t1, r - .0003, z)], .00050, 'toolstitch', 3, caps=False))
    t = .35 * math.pi; c = V(*cf(t, .0594, -.036)); q = V(math.cos(t), math.sin(t), 0); parts.append(face(bevel(lathe([(0, -.001), (.0078, -.001), (.0078, .0016), (.0058, .0022), (.0050, .0014), (0, .0014)], 'toolbrass', 20), .0005, 1), c, q)); return parts

def seat(contact, along, palm, at=(0, -.0200, .056)):
    """where the wrist goes so that this spot of the palm lies on that spot of the thing"""
    z = unit(along); y = -unit(np.asarray(palm, float) - (np.asarray(palm, float) @ z) * z); x = np.cross(y, z); R = np.stack([x, y, z], 1); return np.array(contact, float) - R @ V(*at), R
def held(parts, contact, along, palm, left=False, at=(0, -.0200, .056), fixed={}, want=None, **k):
    m = V(-1 if left else 1, 1, 1); T, R = seat(V(*contact) * m, V(*along) * m, V(*palm) * m, at); loc = []
    for p in parts: q = Part((p.P * m - T) @ R, [f[::-1] for f in p.F] if left else p.F, p.mat); loc.append(q)
    S = Solid(loc); fin = close(S, fixed=fixed, **k); th = thumb_on(S, None if want is None else R.T @ (V(*want) * m - T)); g = glove(fin, th)
    # a mirrored hand: the game draws it with scale.x = -1 under this turn
    M = np.diag(m); R2 = M @ R @ np.diag(V(-1, 1, 1)) if left else R; q = Matrix(R2.tolist()).to_quaternion(); return g, loc, T * m, (q.x, q.y, q.z, q.w)

def raw(which):
    """the plain shapes of a tool, all of it"""
    keep = []; f0 = tools.finish; g0 = globals()['finish']; tools.finish = lambda parts, *a, **k: keep.extend(q for q in parts if q.mat != 'toolink') or {}; getattr(tools, which)(); tools.finish = f0; return keep
def done(parts, extra=()): 
    s = tree(parts + list(extra)); out = finish(parts, s, 28, .03, 60); return out

def build(k):
    if k == 'sleeve': g = sleeve(); return {'sleeve': ((0, 0, 0), done(g))}
    if k == 'open': return {'hand_open': ((0, 0, 0), done(glove([finger(0, (.10, .22, .16), .09), finger(1, (.06, .20, .14), .01), finger(2, (.10, .24, .16), -.08), finger(3, (.16, .28, .18), -.20)], thumb(.72, .20, .18, .20))))}
    if k in ('fist', 'stick'):
        r = .0205 if k == 'stick' else .0125; bar = lathe([(r, -.09), (r, .09)], 'x', 24, (0, -.0165 - r, .078 if k == 'stick' else .080), 'x'); S = Solid([bar]); fin = close(S); th = thumb_on(S, V(.012, -.050, .092) if k == 'stick' else V(-.002, -.050, .098)); return {'hand_' + k: ((0, 0, 0), done(glove(fin, th), [bar] if k == 'stick' else []))}
    if k == 'rifleR': g, l, T, q = held(raw('rifle'), (-.0155, .004, -.132), (.36, -.38, .85), (.92, .34, -.14), fixed={0: ((.42, .95, .55), .06)}, want=(.012, .034, -.085))
    if k == 'rifleL': g, l, T, q = held(raw('rifle'), (.002, .0120, .285), (-.66, .12, .74), (-.06, .97, -.20), True, want=(.020, .040, .335))
    if k == 'hookR': g, l, T, q = held(raw('hook'), (-.0170, -.052, -.066), (.30, -.30, .90), (.96, .06, -.28), fixed={0: ((.45, .85, .50), .05)}, want=(.018, -.020, -.050))
    if k == 'hookL': g, l, T, q = held(raw('hook'), (.002, -.0185, .124), (-.66, .12, .74), (-.06, .97, -.20), True, want=(.036, .030, .160))
    return {'hand_' + k: (T, done(g, l), q)}

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); N = {}
    for w in sys.argv[1:] or ['open', 'fist', 'stick', 'rifleR', 'rifleL', 'hookR', 'hookL', 'sleeve']: N.update(build(w))
    write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gloves.glb'), N, COL)
