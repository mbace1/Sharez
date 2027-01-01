# motion.py - puts captured motion on our skeleton. A frame is (hips position, {bone: local rotation}, sword).
# take() reads a capture, squares it up and locks the feet; warp() re-times it; blend() joins it to a hand-posed guard;
# hilt() puts the left hand on the weapon. The result is the same (X, R) frames solve.py makes.
import numpy as np
from scipy.spatial.transform import Rotation as Ro, Slerp
from kit import J, V, nrm, GRIP0, smooth
import solve
from solve import frame, two, rot, share, ARM, LEG
FPS = 60
BODY = ['root', 'hips', 'spine', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe')] + ['sword']
SRC = {'L': 'Left', 'R': 'Right'}
RD = {b: nrm(J[b][1] - J[b][0]) for b in BODY}
def thumb0(s): d = RD['hand' + s]; c = nrm(np.cross(d, V(0, 1, 0))); return c if c[2] > 0 else -c
def smoothn(a, sig):                                                           # gaussian over time, ends held
    if sig <= 0: return a
    r = int(3 * sig) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / sig) ** 2); k /= k.sum(); p = np.concatenate([np.repeat(a[:1], r, 0), a, np.repeat(a[-1:], r, 0)])
    return np.apply_along_axis(lambda x: np.convolve(x, k, 'valid'), 0, p)
def yawm(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])

class Take:
    """X[bone] (n,3), R[bone] (n,3,3) in the world, plus hold: 1 where that foot is planted"""
    def __init__(s, X, R, hold=None): s.X, s.R = X, R; s.n = len(X['hips']); s.hold = hold or {q: np.zeros(s.n) for q in 'LR'}
    def cut(s, a, b): return Take({k: v[a:b] for k, v in s.X.items()}, {k: v[a:b] for k, v in s.R.items()}, {k: v[a:b] for k, v in s.hold.items()})
    def frames(s): return [({b: s.X[b][i] for b in BODY}, {b: s.R[b][i] for b in BODY}) for i in range(s.n)]
def of(frames): return Take({b: np.array([f[0][b] for f in frames]) for b in BODY}, {b: np.array([f[1][b] for f in frames]) for b in BODY})

def fk(hp, L):                                                                  # local rotations -> world, limb lengths ours
    X, R = {'root': np.zeros_like(hp)}, {'root': np.tile(np.eye(3), (len(hp), 1, 1))}; X['hips'] = hp; R['hips'] = L['hips']
    for b in BODY[2:]:
        p = J[b][2]; R[b] = R[p] @ L[b]; X[b] = X[p] + np.einsum('nij,j->ni', R[p], J[b][0] - J[p][0])
    return X, R
def local(T): return {b: T.R[b] if b in ('hips', 'root') else np.swapaxes(T.R[J[b][2]], 1, 2) @ T.R[b] for b in BODY}

def leg(X, R, s, i, ankle, fr, tr, pole):
    h = X['hips'][i] + R['hips'][i] @ (J['thigh' + s][0] - J['hips'][0]); kn, an = two(h, ankle, *LEG[s], pole, 'leg' + s); pl = nrm(kn - (h + an) / 2 + pole * 1e-3); f0 = V(0, -1, 0)
    for b, a, c in (('thigh', h, kn), ('shin', kn, an)): X[b + s][i] = a; R[b + s][i] = frame(c - a, pl) @ frame(RD[b + s], f0).T
    X['foot' + s][i] = an; R['foot' + s][i] = fr; X['toe' + s][i] = an + fr @ (J['toe' + s][0] - J['foot' + s][0]); R['toe' + s][i] = tr
def arm(X, R, s, i, fist, blade, pole=None, hand=None):
    """fist centre at `fist`, fingers round `blade` (or hand rotation given); the elbow keeps to `pole`"""
    a = X['arm' + s][i]; l1, l2, lh = ARM[s]; el0, w0 = X['fore' + s][i], X['hand' + s][i]; pole = nrm(el0 - (a + w0) / 2) if pole is None else pole; hf0 = frame(RD['hand' + s], thumb0(s))
    if hand is None:
        hd = nrm(fist - el0)
        for _ in range(5): el, w = two(a, fist - hd * lh, l1, l2, pole, 'arm' + s); f = nrm(w - el); k = np.clip(f @ blade, -.55, .55); hd = nrm(nrm(f - blade * (f @ blade)) * np.sqrt(1 - k * k) + blade * k)
        hand = frame(hd, blade) @ hf0.T
    hd = hand @ RD['hand' + s]; el, w = two(a, fist - hd * lh, l1, l2, pole, 'arm' + s); pl = nrm(el - (a + w) / 2); rest = nrm(V(0, 1, -.35))
    X['fore' + s][i] = el; X['hand' + s][i] = w; R['arm' + s][i] = frame(el - a, pl) @ frame(RD['arm' + s], rest).T; fR = frame(w - el, pl) @ frame(RD['fore' + s], rest).T
    rl = fR.T @ hand; ax = RD['fore' + s]; q = np.array([rl[2, 1] - rl[1, 2], rl[0, 2] - rl[2, 0], rl[1, 0] - rl[0, 1]]) / 2; tw = np.degrees(np.arctan2(q @ ax, (np.trace(rl) - ax @ rl @ ax) / 2))
    R['fore' + s][i] = fR @ rot(ax, share(tw)); R['hand' + s][i] = hand
def sword(X, R, i, tilt=28):                                                    # the blade leans out of the fist, edge along the knuckles
    h = R['handR'][i]; d = h @ RD['handR']; th = h @ GRIP0; b = nrm(th * np.cos(np.radians(tilt)) + d * np.sin(np.radians(tilt))); X['sword'][i] = X['handR'][i] + d * ARM['R'][2]; R['sword'][i] = frame(b, d) @ frame(GRIP0, RD['handR']).T
def bladeof(R, i): return R['sword'][i] @ GRIP0

def take(name, a=0, b=None, face=None, stance=None, feet=True, tilt=28, ground=None, lay=False):
    """face: seconds (in the take) whose facing becomes straight ahead; 'path' uses the direction of travel"""
    import bvh; m, sk = bvh.load(name, a, b, FPS); n = len(m['Hips'][0]); P = {k: v[0].copy() for k, v in m.items()}; Q = {k: v[1] for k, v in m.items()}
    full, _ = bvh.load(name, 0, None, 30); zz = np.minimum(full['LeftToeBase'][0][:, 2], full['RightToeBase'][0][:, 2]); g = np.percentile(zz, 4) - J['toeL'][0][2] if ground is None else ground
    if face == 'path': d = P['Hips'][-1] - P['Hips'][0]
    else: k = int(np.clip(((face or a) - a) * FPS, 0, n - 1)); d = Q['Hips'][k] @ V(0, -1, 0) + (Q['Spine1'][k] @ V(0, -1, 0))
    Z = yawm(-np.pi / 2 - np.arctan2(d[1], d[0])); o = P['Hips'][0] * V(1, 1, 0) + V(0, 0, g)
    for k in P: P[k] = (P[k] - o) @ Z.T; Q[k] = Z @ Q[k]
    R = {b: np.tile(np.eye(3), (n, 1, 1)) for b in BODY}; X = {b: np.zeros((n, 3)) for b in BODY}
    R['hips'] = Q['Hips'].copy(); X['hips'] = (P['LeftUpLeg'] + P['RightUpLeg']) / 2 + np.einsum('nij,j->ni', R['hips'], J['hips'][0] - V(0, 0, J['thighL'][0][2]))
    for b, src in (('spine', 'Spine'), ('chest', 'Spine1'), ('neck', 'Neck1'), ('head', 'Head'), ('clavL', 'LeftShoulder'), ('clavR', 'RightShoulder')): R[b] = Q[src].copy()
    for b in ('spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR'): p = J[b][2]; X[b] = X[p] + np.einsum('nij,j->ni', R[p], J[b][0] - J[p][0])
    hold = {}
    for s in 'LR':
        S = SRC[s]; sx = 1 if s == 'L' else -1; tb = P[S + 'ToeBase']; ball = np.zeros((n, 3)); an = P[S + 'Foot']; fr = Q[S + 'Foot']; tr = Q[S + 'ToeBase']; ball = an + np.einsum('nij,j->ni', fr, J['toe' + s][0] - J['foot' + s][0]); sp = np.linalg.norm(np.gradient(smoothn(tb, 2), axis=0), axis=1) * FPS
        c = ((sp < .32) & (tb[:, 2] < J['toeL'][0][2] + .055)).astype(float) if feet else np.zeros(n); tgt = ball.copy(); w = np.zeros(n); i = 0
        while i < n:
            if not c[i]: i += 1; continue
            j = i
            while j < n and c[j]: j += 1
            if j - i > 5: q = ball[i:j].mean(0); q[2] = J['toeL'][0][2]; ww = np.ones(n); k = np.arange(n); ww = smooth(i - 7, i + 1, k) * (1 - smooth(j - 1, j + 7, k)); ww = np.where((i == 0) & (k <= i), 1, ww); ww = np.where((j == n) & (k >= j - 8), 1, ww); tgt = tgt * (1 - ww[:, None]) + q * ww[:, None]; w = np.maximum(w, ww)
            i = j
        hold[s] = w
        for i in range(n):
            f = fr[i]; t = tr[i]
            if w[i] > 0:                                                        # a planted sole lies flat, keeping only its heading and heel lift
                y = f @ V(0, -1, 0); yy = nrm(y * V(1, 1, 0)); pitch = np.degrees(np.arcsin(np.clip(-y[2], -1, 1))); lift = max(0, pitch - 9); base = frame(yy, V(0, 0, 1)) @ frame(V(0, -1, 0), V(0, 0, 1)).T; fl = base @ rot((1, 0, 0), lift)
                f = Ro.from_matrix([f, fl]); f = Slerp([0, 1], f)(w[i]).as_matrix(); t = Slerp([0, 1], Ro.from_matrix([t, base]))(w[i]).as_matrix()
            b_ = tgt[i].copy(); b_[2] = max(b_[2], J['toeL'][0][2] - .004) if not lay else max(b_[2], .03); ankle = b_ - f @ (J['toe' + s][0] - J['foot' + s][0]); ankle[2] = max(ankle[2], .055); kn = P[S + 'Leg'][i]; hj = P[S + 'UpLeg'][i]; pole = kn - (hj + an[i]) / 2; ref = Q[S + 'UpLeg'][i] @ V(0, -1, 0); pole = nrm(pole * 8 + ref * .25); leg(X, R, s, i, ankle, f, t, pole)
        for i in range(n):
            da = Q[S + 'Arm'][i] @ V(sx, 0, 0); df = Q[S + 'ForeArm'][i] @ V(sx, 0, 0); l1, l2, lh = ARM[s]; X['fore' + s][i] = X['arm' + s][i] + da * l1; X['hand' + s][i] = X['fore' + s][i] + df * l2
            mid = (X['arm' + s][i] + X['hand' + s][i]) / 2; pole = nrm((X['fore' + s][i] - mid) * 8 + Q[S + 'Arm'][i] @ V(0, 1, -.2) * .25); H = Q[S + 'Hand'][i]; hand = frame(H @ V(sx, 0, 0), H @ V(0, -1, 0)) @ frame(RD['hand' + s], thumb0(s)).T
            arm(X, R, s, i, X['hand' + s][i] + hand @ RD['hand' + s] * lh, None, pole, hand)
    for i in range(n): sword(X, R, i, tilt)
    return Take(X, R, hold)

def resample(T, src):
    """frames of T at fractional indices src"""
    src = np.clip(np.asarray(src, float), 0, T.n - 1); L = local(T); k = np.arange(T.n); hp = np.stack([np.interp(src, k, T.X['hips'][:, c]) for c in range(3)], 1)
    L2 = {b: Slerp(k, Ro.from_matrix(L[b]))(src).as_matrix() if T.n > 1 else np.repeat(L[b], len(src), 0) for b in BODY}; X, R = fk(hp, L2); return Take(X, R, {q: np.interp(src, k, T.hold[q]) for q in 'LR'})
def warp(T, keys):
    """keys: (seconds out, seconds in the take). Monotone and smooth, so a hold really holds and a cut really snaps"""
    k = np.array(keys, float); t = np.arange(int(round(k[-1, 0] * FPS)) + 1) / FPS; return resample(T, np.array([solve.pchip(k[:, 0], k[:, 1:2], x)[0] for x in t]) * FPS)
def shift(T, d): return Take({b: v + (d if b != 'root' else 0) for b, v in T.X.items()}, T.R, T.hold)
def blend(A, B, w):
    """A and B the same length; w (n,) from 0 = A to 1 = B. Feet are blended in space, so a planted one stays put"""
    w = np.asarray(w, float); LA, LB = local(A), local(B); hp = A.X['hips'] * (1 - w)[:, None] + B.X['hips'] * w[:, None]; L = {}
    for b in BODY: d = Ro.from_matrix(np.swapaxes(LA[b], 1, 2) @ LB[b]).as_rotvec(); L[b] = LA[b] @ Ro.from_rotvec(d * w[:, None]).as_matrix()
    X, R = fk(hp, L); O = Take(X, R, {q: A.hold[q] * (1 - w) + B.hold[q] * w for q in 'LR'})
    for s in 'LR':
        for i in range(O.n):
            if w[i] <= 0 or w[i] >= 1: src = A if w[i] <= 0 else B; an = src.X['foot' + s][i]; f = src.R['foot' + s][i]; t = src.R['toe' + s][i]
            else: far = np.linalg.norm((B.X['foot' + s][i] - A.X['foot' + s][i])[:2]); an = A.X['foot' + s][i] * (1 - w[i]) + B.X['foot' + s][i] * w[i]; an = an + V(0, 0, min(.10, far * .35) * np.sin(np.pi * w[i])); f = R['foot' + s][i]; f = Slerp([0, 1], Ro.from_matrix([A.R['foot' + s][i], B.R['foot' + s][i]]))(w[i]).as_matrix(); t = Slerp([0, 1], Ro.from_matrix([A.R['toe' + s][i], B.R['toe' + s][i]]))(w[i]).as_matrix()
            pole = nrm(X['shin' + s][i] - (X['thigh' + s][i] + X['foot' + s][i]) / 2 + (R['hips'][i] @ V(0, -1, 0)) * .02); leg(X, R, s, i, an, f, t, pole)
    return O
def calm(T, loop=False, sig=2.):
    """Every frame of an arm is worked out by itself, and where an elbow or a wrist could as well be the other way round it changes
    its mind between two frames. The fists and the steel stay where they are; the wrist and the elbow get there in their own time"""
    def soft(a):
        if loop: k = int(6 * sig); b = a[:-1]; return smoothn(np.concatenate([b[-k:], b, b[:k + 1]]), sig)[k:k + len(a)]
        return smoothn(a, sig)
    def turns(M):
        q = Ro.from_matrix(M).as_quat()
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0: q[i] = -q[i]
        if loop and q[0] @ q[-1] < 0: return M
        q = soft(q); return Ro.from_quat(q / np.linalg.norm(q, axis=1)[:, None]).as_matrix()
    X, R = T.X, T.R; ch = R['chest']; sw = R['sword']; tr = lambda M: np.swapaxes(M, 1, 2)
    for s in 'RL':
        fist = X['hand' + s] + np.einsum('nij,j->ni', R['hand' + s], RD['hand' + s]) * ARM[s][2]; bl = sw @ GRIP0; d = fist - X['sword']; on = np.linalg.norm(d - bl * np.einsum('ni,ni->n', d, bl)[:, None], axis=1).max() < .03; ref = sw if on else ch
        hand = ref @ turns(tr(ref) @ R['hand' + s]); u = np.einsum('nji,nj->ni', ch, X['hand' + s] - X['arm' + s]); u /= np.linalg.norm(u, axis=1)[:, None]; pole = np.einsum('nji,nj->ni', ch, X['fore' + s] - X['arm' + s]); pole -= u * np.einsum('ni,ni->n', pole, u)[:, None]; pole /= np.linalg.norm(pole, axis=1)[:, None] + 1e-9
        if loop: pole = soft(pole)
        else:
            # the elbow goes round the line from shoulder to wrist: how far, counted from where that line itself carried it
            car = lambda p, a, b: nrm((lambda v: v - b * (v @ b))(Ro.align_vectors([b], [a])[0].apply(p))); w = np.zeros(T.n); at = pole.copy()
            for i in range(1, T.n): c = car(pole[i - 1], u[i - 1], u[i]); w[i] = w[i - 1] + np.arctan2(np.cross(c, pole[i]) @ u[i], c @ pole[i])
            w = soft(w[:, None])[:, 0]
            for i in range(1, T.n): c = car(at[i - 1], u[i - 1], u[i]); a = w[i] - w[i - 1]; at[i] = c * np.cos(a) + np.cross(u[i], c) * np.sin(a)
            pole = at
        pole = np.einsum('nij,nj->ni', ch, pole)
        for i in range(T.n): arm(X, R, s, i, fist[i], None, nrm(pole[i]), hand[i])
    return T
def still(fr, n): return of([fr] * n)
def carry(T, pose, w=1., follow=.55, lag=5):
    """hold the weapon the way `pose` holds it (a solve() frame), riding on this body's chest; w weight per frame"""
    Xp, Rp = pose; w = np.broadcast_to(w, (T.n,)); hip = np.array([np.arctan2(*((T.R['chest'][i] @ V(0, -1, 0)) * V(1, -1, 0))[[0, 1]]) for i in range(T.n)]); hip = smoothn(np.unwrap(hip)[:, None], lag)[:, 0]; pel = smoothn(T.X['chest'], lag * .6)
    for i in range(T.n):
        if w[i] <= 0: continue
        Y = yawm(hip[i]); base = pel[i] * (1 - follow) + T.X['chest'][i] * follow
        gr = base + Y @ (Xp['sword'] - Xp['chest']); S = Y @ Rp['sword']; bl = S @ GRIP0
        if w[i] < 1: gr = T.X['sword'][i] * (1 - w[i]) + gr * w[i]; S = Slerp([0, 1], Ro.from_matrix([T.R['sword'][i], S]))(w[i]).as_matrix(); bl = S @ GRIP0
        arm(T.X, T.R, 'R', i, gr, bl); T.X['sword'][i] = gr; T.R['sword'][i] = S
    return T
def hilt(T, lo=-.165, w=1.):
    """the left hand on the weapon, lo metres along the blade from the right"""
    w = np.broadcast_to(w, (T.n,))
    for i in range(T.n):
        if w[i] <= 0: continue
        bl = bladeof(T.R, i); c = T.X['sword'][i] + bl * lo; own = T.X['handL'][i] + T.R['handL'][i] @ RD['handL'] * ARM['L'][2]; keep = T.R['handL'][i].copy(); arm(T.X, T.R, 'L', i, own * (1 - w[i]) + c * w[i], bl)
        if w[i] < 1: arm(T.X, T.R, 'L', i, own * (1 - w[i]) + c * w[i], None, None, Slerp([0, 1], Ro.from_matrix([keep, T.R['handL'][i]]))(w[i]).as_matrix())
    return T
def loop(T, seconds=(.8, 1.8), mix=.22):
    """the best repeating stretch of a walk, joined to itself, travel kept even. -> Take, metres per loop"""
    L = local(T); f = np.concatenate([Ro.from_matrix(L[b]).as_rotvec() * k for b, k in (('thighL', 1.5), ('thighR', 1.5), ('shinL', 1.2), ('shinR', 1.2), ('spine', .6), ('armL', .4), ('armR', .4), ('hips', .8))], 1); f = np.concatenate([f, np.gradient(f, axis=0) * 6], 1); m = int(mix * FPS); best = (1e9,)
    for a in range(m, T.n - int(seconds[0] * FPS) - 1, 2):
        for b in range(a + int(seconds[0] * FPS), min(T.n - 1, a + int(seconds[1] * FPS)), 2):
            e = np.sum((f[a] - f[b]) ** 2) + np.sum((f[a - m] - f[b - m]) ** 2) * .6
            if e < best[0]: best = (e, a, b)
    e, a, b = best; n = b - a; A = T.cut(a, b + 1); d = T.X['hips'][b] - T.X['hips'][a]; d[2] = 0; pre = shift(T.cut(a - m, a + 1), d); w = np.zeros(n + 1); w[n - m:] = smooth(0, 1, np.linspace(0, 1, m + 1)); idx = np.zeros(n + 1, int); idx[n - m:] = np.arange(m + 1)
    B = Take({k: v[idx] for k, v in pre.X.items()}, {k: v[idx] for k, v in pre.R.items()}, {k: v[idx] for k, v in pre.hold.items()}); O = blend(A, B, w); return shift(O, -A.X['hips'][0] * V(1, 1, 0)), d, dict(err=round(float(e), 3), start=a / FPS, length=n / FPS)
def inplace(T, path=None, sig=8):
    """take the travel out. -> Take, path (n,2) metres on the ground"""
    p = smoothn(T.X['hips'][:, :2], sig) if path is None else path; p = p - p[0]; d = np.concatenate([p, np.zeros((T.n, 1))], 1); return Take({b: v - (d if b != 'root' else 0) for b, v in T.X.items()}, T.R, T.hold), p
def mirror(T):
    """left for right"""
    F = np.diag([-1., 1, 1]); sw = lambda b: b[:-1] + {'L': 'R', 'R': 'L'}[b[-1]] if b[-1] in 'LR' else b; X = {}; R = {}
    for b in BODY:
        if b == 'sword': continue
        X[b] = T.X[sw(b)] @ F; R[b] = F @ T.R[sw(b)] @ F
    X['sword'] = np.zeros((T.n, 3)); R['sword'] = np.zeros((T.n, 3, 3)); O = Take(X, R, {'L': T.hold['R'], 'R': T.hold['L']})
    for i in range(T.n): sword(O.X, O.R, i)
    return O
