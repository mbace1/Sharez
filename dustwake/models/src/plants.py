# plants.py — what grows out here, for standing right in front of: a saguaro with its ribs,
# corky feet and a woodpecker's hole, a yucca with last year's leaves hanging under it, a
# dead tree and a bush. Writes plants.glb.   python plants.py [out.glb]
import sys, math, numpy as np
from toolkit import *
rg = np.random.default_rng(11); TAU = math.pi * 2

def tubes(path, R, prof, mat, n, up=(0.3, 0, 1)):
    """a skin round a path: radius prof(i / rows, angle) * R"""
    T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = V(*up); P, F, A = [], [], []
    for j, (c, t) in enumerate(zip(path, T)):
        u = u - t * u.dot(t); u /= np.linalg.norm(u); w = np.cross(t, u)
        for k in range(n): a = k / n * TAU; r = prof(j, a) * R[j]; P.append(c + (u * math.cos(a) + w * math.sin(a)) * r)
    m = len(path)
    for j in range(m - 1):
        for k in range(n): F.append([j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k])
    P.append(path[-1] + T[-1] * R[-1] * 0.4); F += [[(m - 1) * n + k, (m - 1) * n + (k + 1) % n, len(P) - 1] for k in range(n)]
    p = Part(np.array(P), F, mat); p.smooth = True; return p

# ── saguaro ──
def stem(path, r, ribs, base=0.0, per=4):
    """a ribbed stem, round at the tip. Returns skin and where its spines sit"""
    d = path[-1] - path[-2]; d /= np.linalg.norm(d); cut = [q for q in path if np.dot(path[-1] - q, d) > r * 1.3]; path = np.array(cut + [path[-1] - d * r * k for k in (1.2, 0.8, 0.45, 0.2, 0.05)])
    m = len(path); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; left = L[-1] - L; R = np.array([r * math.sqrt(max(0.02, 1 - max(0, 1 - q / (r * 1.25)) ** 2)) for q in left])
    if base: R *= 1 - 0.16 * np.exp(-L / 0.35)
    R *= 1 + 0.045 * np.sin(L * 5.1 + r * 40) + 0.03 * np.sin(L * 11.7)
    deep = lambda j: 0.20 * min(1, left[j] / (r * 1.2) + 0.25) * (1 - 0.55 * math.exp(-L[j] / 0.4) * bool(base)); tw = lambda j: 0.10 * math.sin(L[j] * 0.9 + r * 9)
    fold = lambda a: 1 - abs(math.sin((a) * ribs / 2)) ** 0.75      # 1 on the crest of a rib, 0 down between two
    n = ribs * per; p = tubes(path, R, lambda j, a: 1 - deep(j) * (1 - (1 - fold(a)) ** 0.0 * fold(a)), 'cactus', n)
    p.rise = np.array([fold(k / n * TAU) for _ in range(m) for k in range(n)] + [0.5]); p.dark = np.array([(math.exp(-L[j] / 0.55) if base else 0.5 * math.exp(-L[j] / 0.10)) for j in range(m) for _ in range(n)] + [0.0])
    S = []; T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); Q = np.array(p.P[:-1]).reshape(m, n, 3); step = 0.058
    for k in range(ribs):
        q = 0.02 + step * rg.random() + (0.5 if base else 0.0)
        while q < L[-1] - 0.01: j = min(m - 2, int(np.searchsorted(L, q)) - 1); f = (q - L[j]) / max(1e-6, L[j + 1] - L[j]); c = Q[j, k * per] * (1 - f) + Q[j + 1, k * per] * f; o = c - (path[j] * (1 - f) + path[j + 1] * f); S.append((c, o / np.linalg.norm(o), T[j])); q += step * (0.9 + 0.2 * rg.random())
    return p, S
def spines(S, size=0.040):
    """a star of thorns on every bump"""
    P, F = [], []
    for c, o, t in S:
        s = np.cross(o, t); s /= np.linalg.norm(s)
        for i in range(5):
            a = i / 5 * TAU + rg.random(); d = o * (0.55 + 0.5 * rg.random()) + (s * math.cos(a) + t * math.sin(a)) * 0.9; d /= np.linalg.norm(d); w = np.cross(d, o + 0.01); w /= np.linalg.norm(w); l = size * (0.6 + 0.7 * rg.random()); k = len(P); P += [c - w * 0.0011, c + w * 0.0011, c + d * l]; F.append([k, k + 1, k + 2])
    return Part(np.array(P), F, 'spine')
def curve(pts, n): return np.array(smooth([V(*p) for p in pts], n))
def saguaro(far=False):      # far: the same one with a fifth of the faces, for a long way off and for its shadow
    body = curve([(0, -0.35, 0), (0.01, 0.6, 0.0), (-0.03, 1.8, 0.02), (0.0, 3.0, 0.03), (0.02, 3.95, 0.0)], 2 if far else 7); one, S = stem(body, 0.235, 15, 1.0, 2 if far else 4); out = [one]
    for pts, r, k in (([(0.13, 1.42, 0.02), (0.46, 1.40, 0.05), (0.72, 1.58, 0.07), (0.79, 2.05, 0.07), (0.77, 2.85, 0.04)], 0.150, 11), ([(-0.12, 1.95, -0.03), (-0.40, 1.93, -0.08), (-0.60, 2.10, -0.10), (-0.64, 2.55, -0.10), (-0.61, 3.02, -0.08)], 0.128, 10), ([(0.02, 2.35, 0.13), (0.05, 2.36, 0.33), (0.07, 2.52, 0.44), (0.06, 2.86, 0.45)], 0.098, 9)):
        a, s = stem(curve(pts, 2 if far else 5), r, k, 0.0, 2 if far else 4); out.append(a); S += s
    return out, spines(S)

# ── yucca: blades with a keel ──
def blade(c, yaw, rise, l, w, droop, mat, dark):
    n = 4; P, F, D, U = [], [], [], []; d = V(math.sin(yaw), 0, math.cos(yaw)); s = V(math.cos(yaw), 0, -math.sin(yaw)); p = V(*c); a = rise
    for i in range(n + 1):
        t = i / n; k = w * (0.55 + 1.2 * t) * (1 - t) ** 0.55 if t < 1 else 0.0003; f = d * math.cos(a) + V(0, 1, 0) * math.sin(a); u = np.cross(f, s) * -1; u = u if u[1] > 0 else -u
        P += [p - s * k + u * k * 0.45, p, p + s * k + u * k * 0.45]; D += [dark if t < 0.86 else 0.9] * 3; U += [1, 0, 1]; p = p + f * l / n; a -= droop / n
        if i: b = (i - 1) * 3; F += [[b, b + 1, b + 4, b + 3], [b + 1, b + 2, b + 5, b + 4]]
    q = Part(np.array(P), F, mat); q.smooth = False; q.dark = np.array(D); q.rise = np.array(U, float); return q
def yucca():
    o = []
    for i in range(74): t = i / 74; a = i * 2.39996; o.append(blade((0.035 * math.sin(a), 0.10 + 0.10 * t, 0.035 * math.cos(a)), a, 0.10 + 1.34 * t, 0.62 + 0.16 * rg.random() - 0.10 * t, 0.013, 0.42 * (1 - t) + 0.15 * rg.random(), 'yucca', 0.0 if t > 0.08 else 0.5))
    for i in range(30): a = i * 2.39996 + 1; o.append(blade((0.05 * math.sin(a), 0.05 + 0.06 * rg.random(), 0.05 * math.cos(a)), a, 0.25 - 0.5 * rg.random(), 0.34 + 0.2 * rg.random(), 0.012, 0.9 + 0.7 * rg.random(), 'yucca', 1.0))
    return o

# ── what has died standing: limbs that fork, thin out and twist ──
def limb(p, d, l, r, depth, out, wig=0.35, sides=(9, 6, 5, 4), split=(2, 3)):
    n = 7 if depth < 1 else 4 if depth < 2 else 3; q = [V(*p)]; d = d / np.linalg.norm(d)
    for _ in range(n): d = d + rg.normal(0, wig / n ** 0.5, 3) + V(0, 0.05, 0); d /= np.linalg.norm(d); q.append(q[-1] + d * l / n)
    R = np.linspace(r, r * 0.52, n + 1); ph = rg.random() * TAU; path = np.array(smooth(q, 3 if depth < 1 else 2 if depth < 2 else 1)); R = np.interp(np.linspace(0, 1, len(path)), np.linspace(0, 1, n + 1), R); k = sides[min(depth, 3)] * (2 if depth == 0 else 1)
    b = tubes(path, R, lambda j, a: 1 + (0.13 if depth < 2 else 0.05) * math.sin(3 * a + ph + j * 0.22) + (0.06 * math.sin(7 * a + j * 0.35) if depth == 0 else 0), 'bark', k); out.append(b)
    if depth < 3:
        for _ in range(rg.integers(split[0], split[1] + 1)): i = rg.integers(n // 2, n + 1); s = rg.normal(0, 1, 3); s -= d * s.dot(d); s /= np.linalg.norm(s); limb(q[i], d * 0.75 + s * 0.85 + V(0, 0.15, 0), l * (0.50 + 0.18 * rg.random()), R[-1] * (0.80 if i == n else 0.62), depth + 1, out, wig, sides, split)
def deadtree():
    o = []; limb((0, -0.3, 0), V(0.10, 1, 0.05), 2.4, 0.155, 0, o, 0.30, split=(3, 4))
    for i in range(5): a = i / 5 * TAU + 0.4; pts = [(0.03 * math.sin(a), 0.32, 0.03 * math.cos(a)), (0.16 * math.sin(a), 0.10, 0.16 * math.cos(a)), (0.42 * math.sin(a + 0.2), 0.02, 0.42 * math.cos(a + 0.2)), (0.70 * math.sin(a + 0.3), -0.10, 0.70 * math.cos(a + 0.3))]; q = curve(pts, 4); o.append(tubes(q, np.linspace(0.085, 0.018, len(q)), lambda j, t: 1 + 0.12 * math.sin(3 * t), 'bark', 8))
    return o
def scrub():
    o, L = [], []
    for i in range(7): a = i * 2.39996; limb((0.03 * math.sin(a), -0.05, 0.03 * math.cos(a)), V(math.sin(a) * 0.75, 0.85 + 0.3 * rg.random(), math.cos(a) * 0.75), 0.42 + 0.2 * rg.random(), 0.0105, 1, o, 0.45, (4, 3, 3, 3), (2, 2))
    P, F, D, U = [], [], [], []
    for q in o[::1]:
        c = np.array(q.P)
        for _ in range(14):
            p = c[rg.integers(len(c) // 2, len(c))]; d = rg.normal(0, 1, 3) + V(0, 0.8, 0); d /= np.linalg.norm(d); s = np.cross(d, rg.normal(0, 1, 3)); s /= np.linalg.norm(s); l, w = 0.032 + 0.026 * rg.random(), 0.007 + 0.005 * rg.random(); k = len(P); P += [p, p + d * l * 0.55 + s * w, p + d * l, p + d * l * 0.55 - s * w]; F += [[k, k + 1, k + 2, k + 3]]; t = rg.random(); D += [0.0 if t > 0.25 else 1.0] * 4; U += [0.2, 0.5, 1, 0.5]
    lf = Part(np.array(P), F, 'sageleaf'); lf.dark = np.array(D); lf.rise = np.array(U); lf.smooth = False
    return o, lf

# ── one of hers that did not live: a ribcage lying in the sand, the size of a cow shed door ──
def bone(pts, rad, n=9, per=6, flat=1.0, knots=(), seed=0):
    """a bone along pts. rad: (t, radius) pairs. flat: across against along. knots: (t, how far, how wide) swellings"""
    p = np.array(smooth([V(*q) for q in pts], per)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = L / L[-1]; R = np.interp(t, *zip(*rad))
    for a, k, w in knots: R = R * (1 + k * np.exp(-((t - a) / w) ** 2))
    q = tubes(p, R, lambda j, a: (math.cos(a) ** 2 + (flat * math.sin(a)) ** 2) ** 0.5 * (1 + 0.05 * math.sin(2 * a + j * 0.4 + seed) + 0.035 * math.sin(5 * a + j * 0.7 + seed * 3)), 'oldbone', n)
    q.dark = np.r_[np.repeat(0.25 + 0.55 * np.exp(-t / 0.10), n), 0.3]; q.rise = np.r_[np.repeat(t, n), 1.0]; return q
def ribs():
    o = []; N = 11; spine = lambda t: V(0.10 * math.sin(t * 4.2) + 0.05, 1.52 * math.sin(math.pi * (0.16 + 0.70 * t)) ** 0.75 - 0.02, -2.1 + 4.35 * t)
    for i in range(N):
        t0, t1 = (i + 0.05) / N, (i + 0.86) / N; a, b = spine(t0), spine(t1); m = (a + b) / 2; d = (b - a) / np.linalg.norm(b - a); up = V(0, 1, 0) - d * d[1]; up /= np.linalg.norm(up); s = np.cross(up, d); r = 0.108 * (0.55 + 0.6 * math.sin(math.pi * (0.12 + 0.76 * i / N)))
        o.append(bone([a, a + (b - a) * 0.12, a + (b - a) * 0.5, a + (b - a) * 0.88, b], [(0, r * 0.35), (0.04, r * 0.95), (0.14, r * 1.08), (0.45, r * 0.68), (0.62, r * 0.70), (0.86, r * 1.10), (0.96, r * 0.95), (1, r * 0.35)], 8, 3, 1.0, (), i))
        h = r * (2.5 + 0.9 * math.sin(i * 1.7))
        if i not in (4, 8): o.append(bone([m + up * r * 0.3 - d * r * 0.4, m + up * (r * 0.6 + h * 0.5) + d * r * 0.2, m + up * (r * 0.6 + h) + d * r * 0.9], [(0, r * 0.62), (0.4, r * 0.40), (0.85, r * 0.34), (1, r * 0.16)], 6, 2, 0.42, (), i))
        for k in (-1, 1): o.append(bone([m, m + s * k * r * 1.1 + up * r * 0.35, m + s * k * r * 2.0 + up * r * 0.25 + d * r * 0.3], [(0, r * 0.5), (0.6, r * 0.34), (1, r * 0.24)], 5, 1, 0.6, (), i + k))
        if i in (0, N - 1): continue
        for k in (-1, 1):
            g = m[1] / 1.5; w = 0.92 * (0.62 + 0.38 * g) * (1 + 0.06 * rg.normal()); lean = 0.10 * rg.normal() + 0.10 * (i - 5) / 5; cut = {(3, 1): 0.55, (6, -1): 0.42, (8, 1): 0.7}.get((i, k), 1.0); q = []
            for j in range(8): u = j / 7 * cut; a = math.pi * (0.5 - 0.70 * u); q.append(V(m[0] * (1 - u) + k * (0.05 + math.cos(a) * w), (m[1] - 0.02) * (0.5 + 0.5 * math.sin(a)) * (1 + 0.10 * math.sin(math.pi * u)) - 0.78 * u ** 3, m[2] + lean * math.sin(u * 2.6) + 0.18 * math.sin(math.pi * u)))
            e = 0.045 * (0.72 + 0.4 * g); o.append(bone(q, [(0, e * 0.9), (0.3, e * 1.12), (0.7, e * 0.86), (0.97, e * (0.72 if cut == 1 else 0.98)), (1, e * 0.3)], 8, 2, 0.58, ((0.03, 0.75, 0.035), (0.13, 0.35, 0.03)), i * 3 + k))
    return o

if __name__ == '__main__':
    N = {}
    sg, sp = saguaro(); N['saguaro'] = ((0, 0, 0), finish(sg, tree(sg), 26, 0.16)); N['saguaro_spines'] = ((0, 0, 0), finish([sp], tree(sg), 1, 0.001))
    lo, _ = saguaro(True); N['saguaro_far'] = ((0, 0, 0), finish(lo, tree(lo), 26, 0.16))
    y = yucca(); N['yucca'] = ((0, 0, 0), finish(y, tree(y), 16, 0.20)); d = deadtree(); N['deadtree'] = ((0, 0, 0), finish(d, tree(d), 16, 0.20)); s, l = scrub(); N['scrub'] = ((0, 0, 0), finish(s, tree(s), 8, 0.12)); N['scrub_leaf'] = ((0, 0, 0), finish([l], tree(s + [l]), 12, 0.14))
    rb = ribs(); N['ribs'] = ((0, 0, 0), finish(rb, tree(rb), 20, 0.16))
    write(sys.argv[1] if len(sys.argv) > 1 else '../plants.glb', N, {'cactus': ((0.060, 0.115, 0.030), 0, 0.62), 'spine': ((0.62, 0.50, 0.33), 0, 0.7), 'yucca': ((0.110, 0.150, 0.045), 0, 0.5), 'bark': ((0.21, 0.16, 0.12), 0, 0.92), 'oldbone': ((0.62, 0.54, 0.41), 0, 0.75), 'sageleaf': ((0.16, 0.17, 0.075), 0, 0.8)})
