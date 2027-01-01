# dot.py - Dot, at her table. She has sat there forty years, so she is built sitting down:
# distance fields for the soft things (cloth, face, hair, hands), the bench's own shapes for the
# hard ones (spectacles, headphones, buttons). Seat space: the floor under the chair is the origin,
# she looks along +z, x is her left. Pieces that move are their own: the head turns on her neck,
# each arm from the shoulder, each forearm from the elbow.
#   python dot.py        writes ../dot.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import *
import gloves as G
from gloves import cone, smin, thin
from skimage.measure import marching_cubes

COL = dict(dotcard=((.52, .25, .055), 0, .95), dotblouse=((.62, .56, .44), 0, .9), dotskirt=((.085, .155, .165), 0, .95), dotskin=((.56, .335, .235), 0, .62), dothair=((.58, .56, .53), 0, .55), dotshoe=((.12, .045, .03), 0, .5), dotstock=((.30, .19, .135), 0, .8), dotframe=((.17, .02, .025), 0, .25), dotphone=((.045, .042, .040), 0, .45), dotmetal=((.72, .66, .55), 1, .3), doteye=((.80, .77, .72), 0, .15), dotiris=((.06, .13, .15), 0, .1), dotlip=((.45, .10, .075), 0, .5), dotpencil=((.78, .44, .05), 0, .5))
NECK, SHO, ELB, WRI = V(0, 1.045, -.015), V(.158, .985, -.025), V(.232, .745, .035), V(.150, .812, .265)

def grid(lo, hi, res):
    n = np.ceil((V(*hi) - V(*lo)) / res).astype(int); ax = [np.arange(q, dtype=np.float32) * res + l for q, l in zip(n, lo)]; return np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
def blob(P, c, r):
    """an egg: nearly a distance"""
    r = V(*r); q = (P - V(*c)) / r; k = np.sqrt((q ** 2).sum(-1)); return (k - 1) * r.min() * np.clip(k, .6, 1.5)
def surf(P, D, res, want, mat, lo, dark=None):
    v, f, _, _ = marching_cubes(D, 0.0, spacing=(res,) * 3); v = v + V(*lo); a = np.zeros(len(v)); v, f, a = thin(v, f[:, ::-1], a, want); p = Part(v, f, mat); p.smooth = True; print('  ', mat, len(f)); return p
def lump(lo, hi, res, fn, want, mat):
    P = grid(lo, hi, res); return surf(P, fn(P), res, want, mat, lo)
def bone(P, pts, rs, k=.02):
    D = None
    for i in range(len(pts) - 1): d, _ = cone(P, V(*pts[i]), V(*pts[i + 1]), rs[i], rs[i + 1]); D = d if D is None else smin(D, d, k)
    return D
def folds(P, a, b, n, amp, ph=0, tw=2.0):
    """cloth pulled along from a to b: creases going round it, never two alike"""
    a, b = V(*a), V(*b); u = G.unit(b - a); s = (P - a) @ u; w = np.cross(u, V(.3, .2, .9)); w = G.unit(w); q = (P - a) @ w; L = np.linalg.norm(b - a); return amp * np.sin(s / L * n * TAU + tw * np.sin(q * 30 + ph) + ph) * (0.6 + 0.4 * np.sin(q * 47 + s * 21 + ph * 3))

# ── cloth ──
def trunk(P, fat=0.0):
    D = blob(P, (0, .575, -.035), (.172 + fat, .115 + fat, .150 + fat)); D = smin(D, blob(P, (0, .70, -.020), (.140 + fat, .150 + fat, .115 + fat)), .05); D = smin(D, blob(P, (0, .855, -.012), (.146 + fat, .140 + fat, .110 + fat)), .05)
    for s in (-1, 1): D = smin(D, blob(P, (s * .062, .845, .062), (.066 + fat, .062 + fat, .058 + fat)), .035); d, _ = cone(P, V(s * .04, .985, -.022), V(s * .140, .968, -.026), .052 + fat, .048 + fat); D = smin(D, d, .04)
    return D
def body():
    out = []
    def skirt(P):
        D = blob(P, (0, .565, -.035), (.183, .118, .160))
        for s in (-1, 1): D = smin(D, bone(P, [(s * .085, .560, .0), (s * .092, .572, .20), (s * .088, .560, .385), (s * .090, .36, .405)], [.098, .090, .078, .092]), .05)
        lap = np.abs(P[..., 0]) - .10; D = smin(D, np.maximum(np.maximum(lap, np.abs(P[..., 1] - .565) - .045), np.maximum(-P[..., 2], P[..., 2] - .42)), .05)       # stretched between her knees
        D = D + .0045 * np.sin(P[..., 0] * 62 + 3 * np.sin(P[..., 1] * 13)) * np.clip((.54 - P[..., 1]) / .1, 0, 1) + .003 * np.sin(P[..., 2] * 48 + 40 * np.abs(P[..., 0])) * np.clip(P[..., 1] / .55 - .85, 0, 1) * 4; return np.maximum(D, .345 + .008 * np.sin(P[..., 0] * 40) - P[..., 1])
    out.append(lump((-.24, .32, -.24), (.24, .72, .53), .0055, skirt, 5200, 'dotskirt'))
    for s in (-1, 1):
        out.append(lump((s * .09 - .07, .07, .33), (s * .09 + .07, .42, .50), .005, lambda P: bone(P, [(s * .090, .40, .405), (s * .090, .27, .402), (s * .090, .09, .415)], [.050, .046, .030]), 700, 'dotstock'))
        def shoe(P): D = smin(blob(P, (s * .092, .045, .43), (.036, .040, .055)), blob(P, (s * .097, .034, .505), (.041, .034, .062)), .03); return np.maximum(np.maximum(D, .008 - P[..., 1]), np.minimum(P[..., 1] - .062, .47 - P[..., 2]) * .9 if False else D)
        out.append(lump((s * .095 - .06, 0, .36), (s * .095 + .06, .10, .59), .004, shoe, 1100, 'dotshoe')); out.append(sweep([(s * .055, .062, .455), (s * .092, .079, .462), (s * .131, .060, .455)], .006, 'dotshoe', 6))
    def blouse(P): D = trunk(P, .002); D = D + .0022 * np.sin(P[..., 1] * 70 + 60 * np.abs(P[..., 0])) * np.clip(P[..., 2] / .08, 0, 1); d, _ = cone(P, V(0, .99, -.018), V(0, 1.040, -.012), .056, .047); return smin(D, d, .02)
    out.append(lump((-.21, .60, -.19), (.21, 1.09, .17), .0055, blouse, 3200, 'dotblouse'))
    def card(P):
        D = trunk(P, .013); hem, _ = cone(P, V(0, .52, -.045), V(0, .60, -.035), .188, .168); D = smin(D, np.sqrt((P[..., 0] * .92) ** 2 + ((P[..., 2] + .035) * 1.12) ** 2) - .178 + np.maximum(0, np.abs(P[..., 1] - .57) - .06), .03)
        D = D - folds(P, (0, .55, 0), (0, 1.0, 0), 5, .0042, 1.0) * np.clip((1.0 - P[..., 1]) / .1, 0, 1); rib = np.clip((.565 - P[..., 1]) / .01, 0, 1); D = D + rib * .0022 * np.sin(np.arctan2(P[..., 0], P[..., 2] + .035) * 90)
        inside = trunk(P, .0035); D = np.maximum(D, -inside); w = .030 + .075 * np.clip((P[..., 1] - .72) / .28, 0, 1) - .012 * np.clip((.72 - P[..., 1]) / .1, 0, 1) + .003 * np.sin(P[..., 1] * 40); gap = np.where(P[..., 2] > -.02, w - np.abs(P[..., 0]), -1); D = np.maximum(D, gap); D = np.maximum(D, .515 - P[..., 1]); nk = np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .012) ** 2); return np.maximum(D, np.where(P[..., 1] > .97, .066 - nk, -1))
    c = lump((-.24, .49, -.24), (.24, 1.06, .20), .0045, card, 8500, 'dotcard'); out.append(c)
    # the band down each side of the front, buttons, a brooch, her collar
    t = tree([c])
    for s in (-1, 1):
        ys = np.linspace(.545, .985, 26); w = .030 + .075 * np.clip((ys - .72) / .28, 0, 1) - .012 * np.clip((.72 - ys) / .1, 0, 1) + .008; pts = []
        for y, x in zip(ys, w): h = t.ray_cast(Vector((s * x, y, .4)), Vector((0, 0, -1))); pts.append((s * x, y, h[0].z if h[0] else pts[-1][2]))
        out.append(sweep(pts, .0066, 'dotcard', 8))
        if s > 0:
            for i in range(3, 20, 4): q = V(*pts[i]); out.append(face(lathe([(0, 0), (.0085, 0), (.0090, .003), (.006, .0045), (0, .0035)], 'dotframe', 14), q + V(0, 0, .0062), (0, .1, 1)))
    b = tree([out[-1]]); del b; q = t.ray_cast(Vector((.112, .925, .4)), Vector((0, 0, -1)))[0]; out.append(face(lathe([(0, .006), (.010, .006), (.014, .003), (.017, .003), (.018, 0)][::-1], 'dotmetal', 18), V(*q), (.25, .15, 1)))
    for s in (-1, 1): out.append(bevel(slab([(s * .004, 1.034), (s * .014, .992), (s * .050, .984), (s * .062, 1.022), (s * .040, 1.044)][::s], (.040, .0445), 'dotblouse', 'z'), .002, 1, rim=0).turn('X', -34, (0, 1.034, .040)))
    n = lump((-.08, .96, -.08), (.08, 1.18, .08), .004, lambda P: bone(P, [(0, .95, -.022), (0, 1.02, -.018), (0, 1.150, -.010)], [.052, .042, .040]) + .0012 * np.sin(P[..., 1] * 260) * np.clip(P[..., 2] / .03, 0, 1), 900, 'dotskin'); out.append(n)
    return out

# ── her head ──
C = V(0, 1.168, .016)
def head():
    out = []; c = C; at = lambda x, y, z: (x, c[1] + y, c[2] + z)
    def skull(P):
        x, y, z = P[..., 0], P[..., 1] - c[1], P[..., 2] - c[2]; X = np.abs(x); M = np.stack([X, y, z], -1); b = lambda q, r: blob(M, q, r)
        D = b((0, .028, -.012), (.073, .082, .088)); D = smin(D, b((0, -.022, .028), (.054, .060, .058)), .035); D = smin(D, b((0, -.062, .050), (.026, .021, .024)), .026); D = smin(D, b((.038, -.050, .012), (.022, .026, .034)), .03)       # skull, face, chin, jaw
        D = smin(D, b((.040, -.012, .058), (.021, .016, .019)), .022); d, _ = cone(M, V(.010, .031, .079), V(.046, .029, .064), .0075, .0065); D = smin(D, d, .012)       # cheekbone and brow
        D = -smin(-D, b((.030, .013, .084), (.0185, .0135, .0165)), .010)       # the hollow the eye lies in
        d, _ = cone(M, V(0, .016, .083), V(0, -.017, .099), .0075, .0100); D = smin(D, d, .010); D = smin(D, b((0, -.0195, .1005), (.0110, .0095, .0095)), .007); D = smin(D, b((.0105, -.0215, .0895), (.0070, .0062, .0085)), .006); D = -smin(-D, b((.0058, -.0288, .0945), (.0034, .0040, .0050)), .003)
        # lids over the eye, bags under it
        e = b((.030, .011, .0660), (.0160, .0150, .0150)); lid = np.maximum(e, np.minimum(.0135 - y + .1 * (z - .08), 9)); low = np.maximum(e, y - .0045); D = smin(D, lid, .0035); D = smin(D, low, .0035); d, _ = cone(M, V(.017, -.001, .0775), V(.043, .000, .0690), .0040, .0032); D = smin(D, d, .006)
        # mouth: lips drawn to a small smile, and the lines that forty years of talking make round it
        cv = .0060 * (X / .021) ** 2; up = np.maximum(np.maximum(X - .023, 0), 0); d = np.sqrt((y + .0405 - cv - .0008) ** 2 + (z - .0848 + X * X * 9) ** 2 + up ** 2) - .0030; D = smin(D, d, .004); d = np.sqrt((y + .0475 - cv) ** 2 + (z - .0838 + X * X * 9) ** 2 + np.maximum(0, X - .019) ** 2) - .0036; D = smin(D, d, .005)
        slit = np.sqrt(((y + .0438 - cv) * 1.0) ** 2 + (np.maximum(0, .0810 - X * X * 9 - z)) ** 2 + np.maximum(0, X - .022) ** 2) - .0011; D = np.maximum(D, -slit)
        def line(a, b2, w, dp): d, _ = cone(M, V(*a), V(*b2), w, w); return -dp * np.exp(-(np.maximum(0, d) / w) ** 2)
        D = D - line((.0165, -.018, .086), (.031, -.044, .070), .0030, .0022) - line((.033, -.049, .064), (.030, -.066, .060), .0030, .0014)
        for k in range(3): D = D - line((.051 , .010 - .004 * k, .058), (.061, .013 - .0095 * k, .045), .0016, .0009); D = D + .0008 * np.exp(-((y - .052 - .0085 * k - .002 * np.cos(x * 60)) / .0016) ** 2) * (z > .02) * (X < .045)
        D = smin(D, b((.0735, -.003, -.004), (.008, .022, .014)), .006); return D
    f = lump(at(-.092, -.092, -.115), at(.092, .125, .122), .0019, skull, 11000, 'dotskin'); out.append(f)
    ex = [V(s * .030, c[1] + .0105, c[2] + .0672) for s in (-1, 1)]
    for s, e in zip((-1, 1), ex): out.append(lathe([(0, -.0132)] + [(.0132 * math.sin(a), -.0132 * math.cos(a)) for a in np.linspace(.2, 2.9, 12)] + [(0, .0132)], 'doteye', 20, e)); out.append(face(lathe([(.0066, .0112), (.0058, .0128), (.0030, .0136), (0, .0138)], 'dotiris', 18), e, (0, -.05, 1)))
    lips = lump(at(-.03, -.056, .06), at(.03, -.032, .10), .0010, lambda P: np.minimum(np.sqrt((P[..., 1] - c[1] + .0405 - .0060 * (P[..., 0] / .021) ** 2 - .0004) ** 2 + (P[..., 2] - c[2] - .0850 + P[..., 0] ** 2 * 9) ** 2 + np.maximum(0, np.abs(P[..., 0]) - .0180) ** 2) - .0043 * (1 - .5 * (P[..., 0] / .021) ** 2), np.sqrt((P[..., 1] - c[1] + .0474 - .0060 * (P[..., 0] / .021) ** 2) ** 2 + (P[..., 2] - c[2] - .0840 + P[..., 0] ** 2 * 9) ** 2 + np.maximum(0, np.abs(P[..., 0]) - .0150) ** 2) - .0050 * (1 - .5 * (P[..., 0] / .019) ** 2)), 900, 'dotlip'); out.append(lips)
    for s in (-1, 1): out.append(sweep(smooth([at(s * .013, .0315, .0890), at(s * .028, .0390, .0850), at(s * .049, .0300, .0665)], 6), [.0022 + .0014 * math.sin(i / 12 * 3) for i in range(13)], 'dothair', 7))
    # silver, combed back and up into a bun, a pencil through it
    def hair(P):
        x, y, z = P[..., 0], P[..., 1] - c[1], P[..., 2] - c[2]; X = np.abs(x); q = np.stack([x, y, z], -1); D = blob(q, (0, .036, -.020), (.0815, .0850, .0930)); front = z - (.050 + .30 * (y - .050) * (y > .05)) + .55 * np.maximum(0, .058 - y); D = -smin(-D, -(front * .72), .012)
        D = np.maximum(D, -.050 - y + .5 * np.maximum(0, z)); g = np.arctan2(x, y - .02); D = D + .0021 * np.sin(g * 34 + 9 * z + 3 * np.sin(z * 50 + g * 3)) * np.clip((y + .02) / .05, .3, 1) + .0009 * np.sin(g * 91 + 40 * z)
        for s in (-1, 1): D = smin(D, bone(q, [(s * .030, .098, .052), (s * .052, .078, .056), (s * .070, .046, .040), (s * .076, .016, .012)], [.0125, .0135, .0120, .0080]) + .0016 * np.sin((y + X) * 260 + 60 * z), .010)       # a wave on each side
        B = q - V(0, .098, -.078); r = np.sqrt((B ** 2).sum(-1)); a = np.arctan2(B[..., 0], B[..., 1]); bun = (np.sqrt((B[..., 0] / 1.1) ** 2 + (B[..., 1] / .92) ** 2 + (B[..., 2] / .9) ** 2) - .036) + .0026 * np.sin(a * 3 + r * 330) ; return smin(D, bun, .006)
    out.append(lump(at(-.105, -.07, -.135), at(.105, .155, .085), .0021, hair, 9000, 'dothair'))
    for i, (a, b2) in enumerate([((-.055, -.03, -.075), (-.048, -.060, -.072))]): m = (V(*a) + V(*b2)) / 2 + V(.006 * (-1) ** i, 0, .005); out.append(sweep(smooth([at(*a), at(*m), at(*b2)], 5), np.linspace(.0016, .0004, 11), 'dothair', 5))
    p = lathe([(0, -.090), (.0012, -.088), (.0038, -.078), (.0038, .070), (.0040, .071), (.0040, .079), (.0036, .080), (.0036, .088), (0, .089)], 'dotpencil', 6).turn('Y', 74).turn('Z', 24); out.append(p.move(*at(0, .100, -.080)))
    # the headphones: one cup on her ear, the other pushed back off it, as they are worn by people who talk
    def cup(s, y, z, tilt): return [q.turn('Y', tilt * s).move(*at(s * .083, y, z)) for q in (lathe([(.036, -.008 * s), (.040, 0), (.036, .012 * s), (.030, .014 * s)], 'dotphone', 26, axis='x'), ring(.030, .0095, 'dotshoe', (-.008 * s, 0, 0), 'x', 26, 10), lathe([(.027, .013 * s), (.027, .0195 * s), (.022, .0225 * s), (0, .0225 * s)], 'dotmetal', 22, axis='x'), lathe([(.007, .022 * s), (.007, .027 * s), (0, .028 * s)], 'dotphone', 12, axis='x'))]
    out += cup(1, -.002, -.006, 0) + cup(-1, .010, -.040, 16); arc = smooth([at(.093, .025, -.008), at(.094, .075, -.010), at(.068, .121, -.014), at(0, .1395, -.020), at(-.068, .123, -.030), at(-.096, .080, -.038), at(-.095, .036, -.041)], 9); out.append(sweep(arc, 1, 'dotmetal', shape=[(-.0075, -.0012), (.0075, -.0012), (.0075, .0012), (-.0075, .0012)], up=None)); out.append(sweep(arc[18:37], .0085, 'dotphone', 9))
    for s, y, z in ((1, .022, -.008), (-1, .033, -.041)): out.append(bevel(box(at(s * .0935, y, z), (.006, .028, .018), 'dotphone'), .0015, 1, rim=0))
    # spectacles, up at the corners, on a string of beads
    W = lambda s, a: (s * (.0305 + .0215 * math.cos(a) * (1.04 if math.cos(a) > 0 else 1)), .0100 + (.0165 if math.sin(a) > 0 else .0160) * math.sin(a) + .0075 * max(0, math.cos(a)) ** 2 * max(0, math.sin(a) + .35), .0965 - .0105 * max(0, math.cos(a)) ** 1.5)
    for s in (-1, 1):
        lp = np.array([at(*W(s, a)) for a in np.linspace(0, TAU, 40, endpoint=False)]); out.append(sweep(lp, [.0021 + .0011 * max(0, math.sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)], 'dotframe', 8, closed=True, up=(0, 0, 1)))
        a = V(*at(*W(s, .45))); out.append(sweep(smooth([a, a + V(s * .009, .002, -.010), V(*at(s * .077, .014, .030)), V(*at(s * .081, .002, -.012))], 6), .0021, 'dotframe', 7)); out.append(face(lathe([(0, 0), (.0016, 0), (.0012, .0012), (0, .0014)], 'dotmetal', 8), a + V(s * .001, 0, .0035), (0, 0, 1)))
        bead = smooth([at(s * .081, .002, -.012), at(s * .090, -.040, -.004), at(s * .086, -.090, -.012), at(s * .050, -.118, -.062)], 9)
        for q in bead[1::1]: out.append(lathe([(0, -.0021), (.0016, -.0014), (.0021, 0), (.0016, .0014), (0, .0021)], 'dotmetal', 7, q))
    out.append(sweep([at(-.0095, .0140, .0965), at(0, .0168, .0985), at(.0095, .0140, .0965)], .0021, 'dotframe', 7)); return out

# ── an arm, and the hand on the end of it ──
def arms(s):
    m = V(s, 1, 1); sh, el, wr = SHO, ELB, WRI
    def up(P): Q = P; D = bone(Q, [sh + V(-.020, .002, 0), sh + V(.012, -.020, 0), (sh + el) / 2, el], [.050, .056, .051, .046], .02); return D - folds(Q, sh, el, 4.5, .0046, 2.0) - .0035 * np.exp(-((Q - el) ** 2).sum(-1) / .0012)
    def low(P): u = G.unit(wr - el); q = (P - el) @ u; L = np.linalg.norm(wr - el); D = bone(P, [el, el + (wr - el) * .45, wr - u * .012], [.0465, .0420, .0340], .02) - folds(P, el, wr, 4, .0040 , 4.0) * np.clip((L * .82 - q) / .05, 0, 1); a = np.arctan2((P - el) @ G.unit(np.cross(u, V(0, 1, 0))), (P - el) @ V(0, 1, 0)); D = D + np.clip((q - L * .84) / .008, 0, 1) * .0018 * np.sin(a * 30); hole, _ = cone(P, wr - u * .05, wr + u * .05, .0245, .0265); return np.maximum(np.maximum(D, q - L + .010), -hole)
    U = lump(np.minimum(sh, el) - .08, np.maximum(sh, el) + .08, .0045, up, 2400, 'dotcard'); F = lump(np.minimum(el, wr) - .07, np.maximum(el, wr) + .07, .0040, low, 2800, 'dotcard'); return [U.size(s)], [F.size(s)] + [q.size(s) for q in hand(wr, G.unit(wr - el))]
def hand(at, u):
    """hers: narrower, the bones showing, a ring"""
    k = .86; fin = [G.finger(i, a, sp) * k for i, (a, sp) in enumerate([((.26, .36, .22), .07), ((.30, .42, .26), .01), ((.36, .48, .30), -.05), ((.44, .52, .34), -.13)])]; th = G.thumb(.55, .30, .22, .25) * k; lo, hi = V(-.058, -.075, -.055), V(.085, .035, .175); res = .0017; P = grid(lo, hi, res); D = None
    for i, x in enumerate((.013, .005, -.005, -.014)): d, _ = cone(P, V(x, -.001, -.015) * k, V(*G.KN[i]) * k + V(0, -.003, -.003), .0128, .0098); D = d if D is None else smin(D, d, .009)
    d, _ = cone(P, V(0, 0, -.05), V(0, 0, 0), .0205, .0195); D = smin(D, np.sqrt((P[..., 0] * .86) ** 2 + (P[..., 1] * 1.2) ** 2) - .0200 + np.maximum(0, P[..., 2]) * 2, .008); d, _ = cone(P, th[0], th[1], .0135, .0110); D = smin(D, d, .011); d, _ = cone(P, (th[0] + th[1]) / 2, V(*G.KN[0]) * k + V(0, -.004, -.012), .0060, .0060); D = smin(D, d, .012)
    for i, p in enumerate(fin + [th]):
        r = (.0082, .0084, .0081, .0073, .0094)[i]; F = None
        for j, (a, b) in enumerate(list(zip(p, p[1:]))[1 if i == 4 else 0:]): d, _ = cone(P, a, b, r * (1.05 - .05 * j), r * (.98 - .08 * j)); F = d if F is None else smin(F, d, .003); F = F - .0010 * np.exp(-((P - a) ** 2).sum(-1) / .00006)
        D = smin(D, F, .006)
    for i in range(4): d, _ = cone(P, V(.010 - .007 * i, .0135, .010) * k, V(*G.KN[i]) * k + V(0, .0085, -.004), .0016, .0016); D = D - .0011 * np.exp(-(np.maximum(0, d) / .0016) ** 2) * (P[..., 1] > 0)       # tendons
    h = surf(P, D, res, 3600, 'dotskin', lo); a, b = fin[2][0], fin[2][1]; q = a + (b - a) * .42; out = [h, face(ring(.0088, .0011, 'dotmetal', n=20, seg=6), q, G.unit(b - a))]
    for i, p in enumerate(fin + [th]): t = G.unit(p[-1] - p[-2]); up = G.unit(V(0, 1, 0) - t * t[1]) if i < 4 else G.unit(V(.5, .8, 0)); out.append(face(lathe([(.0046, 0), (.0042, .0010), (0, .0016)], 'dotlip', 12).size(1, 1.35, 1), p[-1] + up * .0066 - t * .001, up + t * .12))
    # palm down on the table, fingers forward and a little in
    z = G.unit(V(-.28, -.06, .95)); y = G.unit(V(0, 1, 0) - z * z[1]); R = np.stack([np.cross(y, z), y, z], 1)
    for q in out: q.P = q.P @ R.T + at
    return out

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); B, H = body(), head(); uL, fL = arms(1); uR, fR = arms(-1); every = tree(B + H + uL + fL + uR + fR); m = V(-1, 1, 1); f = lambda p: finish(p, every, 24, .10, 45)
    write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dot.glb'), {'dot_body': ((0, 0, 0), f(B)), 'dot_head': (NECK, f(H)), 'dot_upL': (SHO, f(uL)), 'dot_lowL': (ELB, f(fL)), 'dot_upR': (SHO * m, f(uR)), 'dot_lowR': (ELB * m, f(fR))}, COL)
