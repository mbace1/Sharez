# solve.py - how a fighter moves. Poses are written in their own frame (x his right, y forward, z up) and
# solved to every bone: hips lead, the trunk follows, the blade comes last. Cloth is simulated.
import numpy as np
from scipy.spatial.transform import Rotation as Ro
from kit import J, CHAINS, V, nrm, GRIP0, smooth
FPS = 60; M = np.diag([-1., -1., 1.])                     # his frame -> model space
def rot(ax, deg):
    a = np.radians(deg); x, y, z = nrm(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def euler(yaw, pitch, roll): return rot((0, 0, 1), yaw) @ rot((1, 0, 0), -pitch) @ rot((0, 1, 0), roll)       # +yaw turns left, +pitch bows forward, +roll leans right
def frame(d, ref): x = nrm(d); y = nrm(ref - x * (ref @ x)); return np.stack([x, y, np.cross(x, y)], 1)

# a pose: pel (x,y,z), hip (yaw,pitch,roll), tr trunk relative to hips, hd head yaw/pitch (and tilt, if it is there) in the world,
# fL/fR ball of foot (x,y,z) yaw heel-lift, g right-hand grip, b blade direction, e edge direction
G0 = {}                                               # the character's guard; set by use()
DEF = dict(root=(0,), lo=(-.165,), lh=None, ld=(0, 1, 0), lb=None, hw=(0,))
#   lo: where the LEFT hand holds the weapon, metres along the blade from the right hand (minus = toward the pommel)
#   lh: set it (x,y,z) and the left hand lets go and reaches there instead; ld: which way the free hand points
#   lb: with lh, the way a second weapon in that hand points; the wrist then finds itself, as the right one does
#   hw: with lh and lb, how much that hand has hold of the hilt after all: 1 it is on it, 0 it is where lh says. So a hand can let go and take hold again
def use(guard): G0.clear(); G0.update({**DEF, **guard})
def P(t, **k): d = {**G0, **k}; return t, d
KEYS = ('pel', 'hip', 'tr', 'hd', 'fR', 'fL', 'g', 'b', 'e', 'root', 'lo', 'lh', 'ld', 'lb', 'hw')
LEAD = dict(pel=.05, hip=.07, tr=.035, hd=.05, root=.05)                       # seconds each layer runs ahead of the blade
def pchip(t, y, x):
    t = np.asarray(t, float); y = np.asarray(y, float); h = np.diff(t)[:, None]; d = np.diff(y, axis=0) / h; m = np.zeros_like(y)
    s = d[1:] * d[:-1] > 0; w1 = 2 * h[1:] + h[:-1]; w2 = h[1:] + 2 * h[:-1]
    with np.errstate(divide='ignore', invalid='ignore'): m[1:-1] = np.where(s, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0)
    x = np.clip(x, t[0], t[-1]); i = np.clip(np.searchsorted(t, x, 'right') - 1, 0, len(t) - 2); hh = t[i + 1] - t[i]; u = (x - t[i]) / hh
    return (2 * u**3 - 3 * u**2 + 1) * y[i] + (u**3 - 2 * u**2 + u) * hh * m[i] + (-2 * u**3 + 3 * u**2) * y[i + 1] + (u**3 - u**2) * hh * m[i + 1]

def home(d, **k):                                                              # the guard again, d metres further on
    o = {q: None if G0[q] is None else list(G0[q]) for q in KEYS}
    for q in ('pel', 'fR', 'fL', 'g'): o[q][1] += d
    o['root'] = (d,); o.update(k); return o
def H(t, d, **k): return t, home(d, **k)
def steel(keys):
    """the sword at each key as one rotation, each the short way from the last. Two directions mixed as arrows pass through
    nothing at all when they point apart, and the blade turns over between one frame and the next; a rotation does not"""
    out = []
    for _, k in keys: b = nrm(np.array(k['b'], float)); e = np.array(k['e'], float); e = nrm(e - b * (e @ b)); v = Ro.from_matrix(np.stack([b, e, np.cross(b, e)], 1)).as_quat(); out.append(-v if out and v @ out[-1] < 0 else v)
    return out
def sample(keys, t):
    T = [k[0] for k in keys]; o = {}
    q = nrm(pchip(T, steel(keys), np.clip(t, 0, T[-1]))); m = Ro.from_quat(q).as_matrix(); o['b'], o['e'] = m[:, 0], m[:, 1]
    for q in KEYS:
        if q in 'be': continue
        if keys[0][1][q] is None: o[q] = None; continue
        o[q] = pchip(T, [np.atleast_1d(k[1][q]) for k in keys], np.clip(t + LEAD.get(q, 0) * float(smooth(0, .15, t)), 0, T[-1]))
    if o['lh'] is not None and o['lb'] is not None and o['hw'][0] > 0:
        w = min(1., float(o['hw'][0])); on = o['g'] + o['b'] * o['lo'][0] - o['e'] * .006; o['lh'] = o['lh'] * (1 - w) + on * w; o['lb'] = nrm(nrm(o['lb']) * (1 - w) + o['b'] * w); o['ld'] = nrm(nrm(o['ld']) * (1 - w) - o['e'] * w)
    return o
ARM = {s: (np.linalg.norm(J['arm' + s][1] - J['arm' + s][0]), np.linalg.norm(J['fore' + s][1] - J['fore' + s][0]), np.linalg.norm(J['hand' + s][1] - J['hand' + s][0])) for s in 'LR'}
LEG = {s: (np.linalg.norm(J['thigh' + s][1] - J['thigh' + s][0]), np.linalg.norm(J['shin' + s][1] - J['shin' + s][0])) for s in 'LR'}
def share(tw):
    """how much of the hand's twist its forearm takes: half, and less and less when the hand is nearly the other way up, where
    half of it would be a quarter turn one way and, a hair further, a quarter turn the other way"""
    a = abs(tw); return .5 * tw * (1 - float(smooth(110, 180, a)))
over = {}
def two(a, c, l1, l2, pole, tag):
    d = c - a; L = np.linalg.norm(d); mx = (l1 + l2) * .9985
    if L > mx: over[tag] = max(over.get(tag, 0), L - mx); c = a + d / L * mx; L = mx
    x = (l1**2 - l2**2 + L**2) / (2 * L); u = nrm(c - a); p = nrm(pole - u * (pole @ u)); return a + u * x + p * np.sqrt(max(l1**2 - x**2, 1e-6)), c
def solve(o):
    """-> {bone: (head position, 3x3 rotation taking rest to posed)} in model space, cloth left out"""
    R = {}; X = {}
    def put(b, pos, r): X[b] = pos; R[b] = r
    def follow(b, p, r=None): r = R[p] if r is None else r; put(b, X[p] + R[p] @ (J[b][0] - J[p][0]), r)
    hipR = M @ euler(*o['hip']) @ M; put('root', M @ V(0, o['root'][0], 0), np.eye(3)); put('hips', M @ o['pel'], hipR)
    tr = o['tr']; half = M @ euler(*(tr * .45)) @ M; full = M @ euler(*tr) @ M; follow('spine', 'hips', hipR @ half); follow('chest', 'spine', hipR @ full)
    hd = M @ euler(*o['hd'][:2], o['hd'][2] if len(o['hd']) > 2 else 0) @ M; ch = R['chest']; U, _, Vt = np.linalg.svd(ch + hd); follow('neck', 'chest', U @ Vt); follow('head', 'neck', hd)
    blade = nrm(M @ o['b']); edge = M @ o['e']; edge = nrm(edge - blade * (edge @ blade)); gr = M @ o['g']; F0 = frame(GRIP0, nrm(J['handR'][1] - J['handR'][0])); SW = frame(blade, edge) @ F0.T
    for s, sx in (('R', -1), ('L', 1)):
        free = s == 'L' and o['lh'] is not None; c = gr if s == 'R' else M @ o['lh'] if free else gr + blade * o['lo'][0] - edge * .006; l1, l2, lh = ARM[s]; cl = 'clav' + s
        sh0 = X['chest'] + ch @ (J['arm' + s][0] - J['chest'][0]); cp = X['chest'] + ch @ (J[cl][0] - J['chest'][0]); reach = nrm(c - sh0); d0 = nrm(sh0 - cp); amt = .30 * float(smooth(.30, .62, np.linalg.norm(c - sh0))) + .16 * max(0., reach[2])
        d1 = nrm(d0 + reach * amt); follow(cl, 'chest', frame(d1, ch[:, 2]) @ frame(d0, ch[:, 2]).T @ ch); a = X[cl] + R[cl] @ (J['arm' + s][0] - J[cl][0])
        pole = ch @ nrm(V(.50 * sx, .26, -.90)); 
        if reach[2] > .1: pole = nrm(pole + ch @ V(.35 * sx, -.45, .35) * min(1, reach[2] * 1.6))
        own = free and o['lb'] is not None; bl = nrm(M @ o['lb']) if own else blade
        if free: hdv = nrm(M @ o['ld'])
        else: hdv = -edge
        for _ in range(0 if free and not own else 5):
            w = c - hdv * lh; el, w2 = two(a, w, l1, l2, pole, 'arm' + s); f = nrm(w2 - el); k = np.clip(f @ bl, -.55, .55); pr = nrm(f - bl * (f @ bl)); hdv = nrm(pr * np.sqrt(1 - k * k) + bl * k)
        el, w2 = two(a, c - hdv * lh, l1, l2, pole, 'arm' + s)
        rest = nrm(V(0, 1, -.35)); fa = lambda b, d, ref: put(b[0], b[1], frame(d, ref) @ frame(J[b[0]][1] - J[b[0]][0], rest).T)
        pl = nrm(el - (a + w2) / 2); fa(('arm' + s, a), el - a, pl); 
        hf0 = frame(J['hand' + s][1] - J['hand' + s][0], nrm(np.cross(nrm(J['hand' + s][1] - J['hand' + s][0]), V(0, 1, 0))) * (1 if np.cross(nrm(J['hand' + s][1] - J['hand' + s][0]), V(0, 1, 0))[2] > 0 else -1)); hR = (frame(hdv, nrm(np.cross(hdv, V(sx, 0, .3)))) if free and not own else frame(hdv, bl)) @ hf0.T
        fR = frame(w2 - el, pl) @ frame(J['fore' + s][1] - J['fore' + s][0], rest).T
        # let the forearm share the twist of the hand
        fd = nrm(w2 - el); rl = fR.T @ hR; ax = nrm(J['fore' + s][1] - J['fore' + s][0]); q = np.array([rl[2, 1] - rl[1, 2], rl[0, 2] - rl[2, 0], rl[1, 0] - rl[0, 1]]) / 2; tw = np.degrees(np.arctan2(q @ ax, (np.trace(rl) - ax @ rl @ ax) / 2)); put('fore' + s, el, fR @ rot(ax, share(tw))); put('hand' + s, w2, hR)
    put('sword', gr, SW)
    for s, k, sx in (('R', 'fR', -1), ('L', 'fL', 1)):
        fx, fy, fz, yaw, lift = o[k]; ball0 = J['toe' + s][0] * V(1, 1, 0); yR = M @ rot((0, 0, 1), yaw) @ M; fr = yR @ rot((1, 0, 0), lift); ball = M @ V(fx, fy, fz)
        an = ball + fr @ (J['foot' + s][0] - ball0); h = X['hips'] + R['hips'] @ (J['thigh' + s][0] - J['hips'][0]); l1, l2 = LEG[s]; toe = yR @ V(0, -1, 0); pole = nrm(toe + R['hips'] @ V(.25 * sx, -.8, 0)); kn, an2 = two(h, an, l1, l2, pole, 'leg' + s)
        rest = V(0, -1, 0); pl = nrm(kn - (h + an2) / 2); put('thigh' + s, h, frame(kn - h, pl) @ frame(J['thigh' + s][1] - J['thigh' + s][0], rest).T); put('shin' + s, kn, frame(an2 - kn, pl) @ frame(J['shin' + s][1] - J['shin' + s][0], rest).T)
        put('foot' + s, an2, fr); follow('toe' + s, 'foot' + s, yR @ rot((1, 0, 0), min(lift, 0)))
    return X, R

SOFT = {'hair': (.03, .978, .22), 'scL': (.012, .985, 1.), 'scR': (.012, .985, 1.), 'slvL': (.05, .96, .3), 'slvR': (.05, .96, .3)}     # pull back to shape, drag, wind
class Cloth:
    def __init__(s, wind=1.): s.p = {}; s.v = {}; s.t = 0; s.w = wind
    def step(s, X, R, dt):
        s.t += dt; sub = 4; h = dt / sub; wind = s.w * V(.45, .75, .05) * (.55 + .45 * np.sin(s.t * 1.3) + .3 * np.sin(s.t * 3.1 + 1))
        cap = [(X['thigh' + q], X['shin' + q], .120) for q in 'LR'] + [(X['shin' + q], X['foot' + q], .078) for q in 'LR'] + [(X['hips'] - R['hips'] @ V(0, 0, .02), X['chest'] + R['chest'] @ V(0, 0, .16), .150)]
        rest = {}
        for n, (bs, par) in CHAINS.items():
            pts = [J[b][0] for b in bs] + [J[bs[-1]][1]]; rest[n] = np.array([X[par] + R[par] @ (p - J[par][0]) for p in pts])
            if n not in s.p: s.p[n] = rest[n].copy(); s.v[n] = np.zeros_like(rest[n]); s.r0 = getattr(s, 'r0', {}); 
        old = getattr(s, 'last', rest)
        for q in range(sub):
            f = (q + 1) / sub
            for n, (bs, par) in CHAINS.items():
                tas = n.startswith('tas'); pull, drag, wk = SOFT.get(n, (.16, .93, .1) if tas else (.022, .975, .8)); p, v = s.p[n], s.v[n]; tgt = old[n] + (rest[n] - old[n]) * f; L = [np.linalg.norm(J[b][1] - J[b][0]) for b in bs]
                vv = v * drag ** (h * 60) + h * V(0, 0, -9.81); vv += h * (wind * (1 + .5 * np.sin(s.t * 5 + len(n) + tgt[0, 0] * 9))) * wk; x = p + vv * h; x[0] = tgt[0]
                for _ in range(3):
                    for i in range(1, len(x)):
                        d = x[i] - x[i - 1]; dl = np.linalg.norm(d) + 1e-9; x[i] = x[i - 1] + d / dl * L[i - 1]
                    # stay near the shape it was cut to, in the frame of the link above
                    for i in range(1, len(x)):
                        up = nrm(tgt[1] - tgt[0]) if i == 1 else nrm(x[i - 1] - x[i - 2]) ; x[i] += (x[i - 1] + (up if i > 1 else nrm(tgt[1] - tgt[0])) * L[i - 1] - x[i]) * pull * (1.6 if i == 1 else 1)
                    if n[0] in 'cts':
                        for A, Bb, r in cap:
                            if n[:3] == 'slv' : continue
                            ab = Bb - A
                            for i in range(1, len(x)):
                                k = np.clip((x[i] - A) @ ab / (ab @ ab), 0, 1); c = A + ab * k; d = x[i] - c; dl = np.linalg.norm(d); rr = r + (.012 if n[0] != 's' else .03)
                                if dl < rr: x[i] = c + d / (dl + 1e-9) * rr
                    x[1:, 2] = np.maximum(x[1:, 2], .03)
                if n[0] == 'h' or n[:2] == 'sc':                       # hair and scarf stay outside his back
                    bk = R['chest'] @ V(0, 1, 0)
                    for i in range(2, len(x)): d = (x[i] - X['chest']) @ bk; x[i] += bk * max(0, .15 - d) * (x[i][2] < X['neck'][2] + .05)
                v[:] = (x - p) / h; sp = np.linalg.norm(v, axis=1, keepdims=True); v *= np.minimum(1, 14 / (sp + 1e-9)); p[:] = x
            # neighbours in the coat hold together
            for a, b in (('cA', 'cB'), ('cB', 'cC'), ('cD', 'cE'), ('cE', 'cF')):
                pa, pb = s.p[a], s.p[b]; r0 = np.linalg.norm(np.array([J[q][1] for q in CHAINS[a][0]]) - np.array([J[q][1] for q in CHAINS[b][0]]), axis=1); d = pb[1:] - pa[1:]; dl = np.linalg.norm(d, axis=1); k = np.where(dl > r0 * 1.15, (dl - r0 * 1.15) / dl, np.where(dl < r0 * .6, (dl - r0 * .6) / dl, 0))[:, None] * .3; pa[1:] += d * k; pb[1:] -= d * k
        s.last = rest
        for n, (bs, par) in CHAINS.items():
            ref = R[par]
            for i, b in enumerate(bs):
                d0 = J[b][1] - J[b][0]; d1 = s.p[n][i + 1] - s.p[n][i]; rf = V(0, 1, 0) if abs(nrm(d0)[1]) < .8 else V(1, 0, 0); R[b] = frame(d1, ref @ rf) @ frame(d0, rf).T; X[b] = s.p[n][i].copy(); ref = R[b]
def run(mod, name):
    """every frame of a clip, cloth settled first. A clip is a key list, or a function of t with .T seconds for a loop"""
    if hasattr(mod.CLIPS[name], 'npz'): z = np.load(mod.CLIPS[name].npz); names = list(J); return [(dict(zip(names, x)), dict(zip(names, r))) for x, r in zip(z['X'], z['R'])]   # captured, already solved
    c = mod.CLIPS[name]; cl = Cloth(getattr(mod, 'WIND', 1.)); out = []; A = lambda o: {q: None if o[q] is None else np.array(o[q], float) for q in KEYS}
    if callable(c): T = c.T; pre = 2 * T; f = lambda t: A(c(t))
    else: T = c[-1][0]; pre = 2.; f = lambda t: sample(c, t) if t > 0 else A(c[0][1])
    for i in range(-int(pre * FPS), int(round(T * FPS)) + 1):
        X, R = solve(f(i / FPS)); cl.step(X, R, 1 / FPS)
        if i >= 0: out.append((X, R))
    return out
if __name__ == '__main__':
    import sys, importlib
    mod = importlib.import_module(sys.argv[1]); import solve                     # the module's own copy of this file, not __main__
    fr = solve.run(mod, sys.argv[2]); names = list(J); np.savez(sys.argv[3], X=np.array([[x[n] for n in names] for x, _ in fr]), R=np.array([[r[n] for n in names] for _, r in fr])); print(sys.argv[2], len(fr), 'frames', {k: round(v * 1000) for k, v in solve.over.items() if v > .02}, 'mm out of reach')
