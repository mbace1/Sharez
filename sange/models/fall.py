# fall.py - how the dead go down. Our own skeleton, with weight in it, is let go of in MuJoCo (mujoco.org),
# and what happens is saved the way moves.py saves a clip.
#   python fall.py              -> every fall worked out again, into $WORK;  python moves.py -p  then packs moves.bin
#   python fall.py Flung Spun   -> only those
# Needs `pip install mujoco numpy scipy`. Nothing of it is in the game: the game only ever plays the clip.
import sys, os, json, numpy as np, mujoco
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import moves, solve
from motion import *
from kit import J, V, nrm, smooth
B = [b for b in BODY if b != 'root']
D = np.pi / 180; DT = .001
X_, Y_, Z_ = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)
MASS = dict(hips=9, spine=6, chest=13, neck=1.2, head=5, clavL=.8, clavR=.8, armL=2, armR=2, foreL=1.2, foreR=1.2, handL=.5, handR=1.4, thighL=7.5, thighR=7.5, shinL=3.4, shinR=3.4, footL=.9, footR=.9, toeL=.2, toeR=.2)
RAD = dict(neck=.045, clav=.045, arm=.045, fore=.038, hand=.036, thigh=.066, shin=.046, foot=.030, toe=.020)
def base(b): return b[:-1] if b[-1] in 'LR' and b[:-1] in RAD else b
def axes(b):
    """three hinges a joint: the one it is made for, sideways, and round its own length; with what each will bear, in degrees"""
    s = 1 if b[-1] == 'L' else -1; k = base(b); d = RD[b]
    if k == 'thigh': return (-X_, Y_, d), ((-22, 118), (-32, 32), (-35, 35))                      # + brings the knee up in front
    if k == 'shin': return (X_, Y_, d), ((-1, 140), (-4, 4), (-14, 14))                             # + bends the knee
    if k in ('foot', 'toe'): a = X_; return (a, nrm(np.cross(d, a)), d), ((-35, 45), (-14, 14), (-14, 14)) if k == 'foot' else ((-35, 20), (-3, 3), (-3, 3))
    if k == 'fore': a = nrm(np.cross(d, V(0, -1, 0))); return (a, nrm(np.cross(d, a)), d), ((-2, 135), (-5, 5), (-75, 75))
    if k == 'hand': a = nrm(np.cross(d, V(0, -1, 0))); return (a, nrm(np.cross(d, a)), d), ((-55, 55), (-25, 25), (-10, 10))
    if k == 'arm': a = nrm(np.cross(d, V(0, -1, 0))); return (a, nrm(np.cross(d, a)), d), ((-55, 150), (-70, 70), (-60, 60))
    if k == 'clav': return (Z_, Y_, X_), ((-15, 15), (-18, 18), (-10, 10))
    if k == 'spine': return (X_, Y_, Z_), ((-14, 38), (-18, 18), (-20, 20))
    if k == 'chest': return (X_, Y_, Z_), ((-14, 34), (-16, 16), (-24, 24))
    if k == 'neck': return (X_, Y_, Z_), ((-26, 32), (-22, 22), (-32, 32))
    if k == 'head': return (X_, Y_, Z_), ((-24, 26), (-18, 18), (-32, 32))
JB = [b for b in B if b not in ('hips', 'sword')]
def rights(b):
    (a, _, _), _ = axes(b); t = axes(b)[0]; M = np.stack(t, 1); return M if np.linalg.det(M) > 0 else np.stack([t[0], -t[1], t[2]], 1)
FR = {b: rights(b) for b in JB}
def angles(b, L):                                                                                    # local turn -> the three hinges
    return Ro.from_matrix(FR[b].T @ L @ FR[b]).as_euler('XYZ')
def limits(b):
    lo = np.array([r[0] for r in axes(b)[1]], float); hi = np.array([r[1] for r in axes(b)[1]], float); return lo * D, hi * D
def xml(start, size=1., rough=1.):
    f = lambda v: ' '.join(f'{x:.5f}' for x in v); S = []
    def geom(b):
        k = base(b); o = J[b][0]; a, c = J[b][0] - o, J[b][1] - o; m = MASS[b]
        if b == 'hips': return f'<geom type="capsule" fromto="-.07 .0 .01 .07 .0 .01" size=".095" mass="{m}"/>'
        if b == 'spine': return f'<geom type="capsule" fromto="-.045 0 .07 .045 0 .07" size=".092" mass="{m}"/>'
        if b == 'chest': return f'<geom type="capsule" fromto="-.075 .0 .08 .075 .0 .08" size=".112" mass="{m*.7}"/><geom type="capsule" fromto="-.13 .01 .175 .13 .01 .175" size=".062" mass="{m*.3}"/>'
        if b == 'head': return f'<geom type="sphere" pos="0 .005 .13" size=".103" mass="{m}"/>'
        if k == 'foot': return f'<geom type="capsule" fromto="0 .035 -.050 {f(c+V(0,0,.008))}" size=".030" mass="{m}"/>'
        return f'<geom type="capsule" fromto="{f(a)} {f(c)}" size="{RAD[k]}" mass="{m}"/>'
    def body(b):
        p = J[b][2]; pos = J[b][0] - (J[p][0] if b != 'hips' else 0); s = f'<body name="{b}" pos="{f(pos)}">'
        if b == 'hips': s += '<freejoint/>'
        else:
            lo, hi = limits(b); q = start[b]; lo, hi = np.minimum(lo, q - .02), np.maximum(hi, q + .02); big = min(1, MASS[b] / 3)
            for i in range(3): s += f'<joint name="{b}{i}" type="hinge" axis="{f(FR[b][:, i])}" range="{lo[i]:.4f} {hi[i]:.4f}" damping="{.15 + .50 * big:.3f}" armature="{.006 + .012 * big:.4f}"/>'
        s += geom(b) + ''.join(body(c) for c in JB if J[c][2] == b); return s + '</body>'
    pairs = []
    for b in JB:
        p = J[b][2]; pairs.append((p, b)); 
        if p in J and J[p][2] in B: pairs.append((J[p][2], b))
    pairs += [('chest', 'head'), ('hips', 'chest')] + [('chest', 'arm' + s) for s in 'LR'] + [('neck', 'arm' + s) for s in 'LR'] + [('head', 'clav' + s) for s in 'LR'] + [('clavL', 'clavR'), ('thighL', 'thighR')] + [('spine', 'thigh' + s) for s in 'LR'] + [('spine', 'arm' + s) for s in 'LR']
    pairs = {tuple(sorted(p)) for p in pairs}
    return f'''<mujoco><compiler angle="radian" autolimits="true"/><option timestep="{DT}" integrator="implicitfast" gravity="0 0 {-9.81/size:.4f}" cone="elliptic"/>
<default><geom friction="{.85*rough} .02 .004" solref=".008 1.1" solimp=".92 .985 .004" condim="4"/><joint solreflimit=".018 1" solimplimit=".85 .97 .05"/></default>
<worldbody><geom type="plane" size="20 20 .1"/>{body('hips')}</worldbody><contact>{''.join(f'<exclude body1="{a}" body2="{b}"/>' for a, b in pairs)}</contact></mujoco>'''

def pose_of(o): return solve.solve({k: None if v is None else np.array(v, float) for k, v in o.items()})
def state(X, R): L = {b: R[J[b][2]].T @ R[b] for b in JB}; return X['hips'], R['hips'], {b: angles(b, L[b]) for b in JB}
def fall(o):
    """o: from (two frames, a 60th apart) or pose + vel; push [(body, t0, t1, force, where)]; tone(t, bone) 0..1; want(t) {bone: angles}; size; secs"""
    size = o.get('size', 1.); X0, R0 = o['a']; X1, R1 = o.get('b', o['a']); h0, H0, q0 = state(X0, R0); h1, H1, q1 = state(X1, R1)
    m = mujoco.MjModel.from_xml_string(xml(q0, size, o.get('rough', 1.))); d = mujoco.MjData(m); adr = {b: m.jnt_qposadr[m.joint(b + '0').id] for b in JB}; dof = {b: m.jnt_dofadr[m.joint(b + '0').id] for b in JB}
    def put(h, H, q): p = np.zeros(m.nq); p[:3] = h; r = Ro.from_matrix(H).as_quat(); p[3:7] = r[[3, 0, 1, 2]]; [p.__setitem__(slice(adr[b], adr[b] + 3), q[b]) for b in JB]; return p
    d.qpos[:] = put(h0, H0, q0); q1 = {b: q0[b] + (q1[b] - q0[b] + np.pi) % (2 * np.pi) - np.pi for b in JB}; v = np.zeros(m.nv); mujoco.mj_differentiatePos(m, v, 1 / 60, d.qpos.copy(), put(h1, H1, q1)); d.qvel[:] = v * (o.get('keep', 1.) if 'b' in o else 0)
    d.qvel[:3] += np.array(o.get('vel', (0, 0, 0)), float); d.qvel[3:6] += np.array(o.get('spin', (0, 0, 0)), float)
    mujoco.mj_forward(m, d)
    low = min(float(d.geom_xpos[g][2]) - float(m.geom_size[g][0]) - (abs(float(d.geom_xmat[g].reshape(3, 3)[2, 2])) * float(m.geom_size[g][1]) if m.geom_type[g] == mujoco.mjtGeom.mjGEOM_CAPSULE else 0) for g in range(1, m.ngeom)); d.qpos[2] -= low - .001
    kp = {b: KP.get(base(b), 60.) for b in JB}; out = []; T = o.get('secs', 2.2); n = int(T / DT); step = int(round(1 / 60 / DT)); hips0 = np.array([h0[0], h0[1], 0]); every = 1 / 60; nxt = 0.; met = {}
    tone, want, bid = o.get('tone', lambda t, b: 0), o.get('want', lambda t: {}), {b: m.body(b).id for b in B if b != 'sword'}
    sw = R0['handR'].T @ R0['sword']; so = R0['handR'].T @ (X0['sword'] - X0['handR'])
    for i in range(n + 1):
        t = i * DT
        if t >= nxt - 1e-9:
            X = {'root': np.zeros(3)}; R = {'root': np.eye(3)}
            for b in bid: X[b] = d.xpos[bid[b]].copy(); R[b] = d.xmat[bid[b]].reshape(3, 3).copy()
            X['sword'] = X['handR'] + R['handR'] @ so; R['sword'] = R['handR'] @ sw; out.append((X, R)); nxt += every
        d.qfrc_applied[:] = 0; d.xfrc_applied[:] = 0; W = want(t); mujoco.mj_step1(m, d)
        for c in range(d.ncon):
            g = max(d.contact[c].geom); b = m.body(int(m.geom_bodyid[g])).name
            if min(d.contact[c].geom) == 0 and b not in met and base(b) in ('hips', 'chest', 'head', 'spine'): met[b] = t
        for b in ('shinL', 'shinR'):
            if b not in met and d.xpos[bid[b]][2] < .085: met[b] = t
        for b in JB:
            k = tone(t, b); k = min(k, 1.) if base(b) in ('foot', 'toe', 'hand', 'neck', 'head', 'clav') else k
            if k > 0:
                a, e = adr[b], dof[b]; g = W.get(b, q0[b]); d.qfrc_applied[e:e + 3] = k * (kp[b] * (g - d.qpos[a:a + 3]) - kp[b] * .09 * min(1, 1.1 / k) * d.qvel[e:e + 3])
        for b, t0, t1, F, at in o.get('push', []):
            if t0 <= t < t1:
                R_ = d.xmat[bid[b]].reshape(3, 3); r = R_ @ np.array(at, float); u = np.sin(np.pi * (t - t0) / (t1 - t0)); F = np.array(F, float) * u; d.xfrc_applied[bid[b]][:3] += F; d.xfrc_applied[bid[b]][3:] += np.cross(r - (d.xipos[bid[b]] - d.xpos[bid[b]]), F)
        for b, k, U in (o['hold'](t) if 'hold' in o else []):                                            # an unseen hand that keeps him upright for a beat
            if k > 0: R_ = d.xmat[bid[b]].reshape(3, 3); d.xfrc_applied[bid[b]][3:] += k * (260 * np.cross(R_[:, 2], nrm(U)) - 26 * d.cvel[bid[b]][:3])
        mujoco.mj_step2(m, d)
        if not np.isfinite(d.qpos).all() or any(d.warning[w].number for w in (mujoco.mjtWarning.mjWARN_BADQACC, mujoco.mjtWarning.mjWARN_BADQPOS, mujoco.mjtWarning.mjWARN_BADQVEL)): raise SystemExit(f'blew up at {t:.3f}')
    # the moments that are heard: a knee is a small one, his back is a big one. How fast it was still coming down just before
    down = lambda b, t: max([0.] + [(out[k - 1][0][b][2] - out[k][0][b][2]) * 60 for k in range(max(1, int(t * 60) - 9), min(len(out), int(t * 60) + 2))]); H = sorted((t, down(b, t) * dict(shin=.5, head=.4, spine=.8).get(base(b), 1.)) for b, t in met.items() if t > .04); hits = []
    for t, v in H:
        if hits and t - hits[-1][0] < .16: hits[-1][1] = max(hits[-1][1], v)
        else: hits.append([t, v])
    T = of(out); T.hits = [[round(t, 2), round(min(1.5, v / 2.4), 2)] for t, v in hits if v > .3]; return T
KP = dict(spine=260, chest=240, neck=40, head=30, clav=120, arm=60, fore=36, hand=14, thigh=300, shin=220, foot=90, toe=20)
def rest(T, secs=.45, at=None):                                                                      # let the last of it come to nothing
    n = T.n; k = int(secs * 60); w = smooth(n - k, n - 1, np.arange(n)); L = local(T); E = {b: L[b][-1:].repeat(n, 0) for b in BODY}; Q = {}
    for b in BODY: Q[b] = L[b] @ Ro.from_rotvec(Ro.from_matrix(np.swapaxes(L[b], 1, 2) @ E[b]).as_rotvec() * w[:, None]).as_matrix()
    X, R = fk(T.X['hips'] * (1 - w)[:, None] + T.X['hips'][-1] * w[:, None], Q); return Take(X, R)

# x his left +, forward is -y, z up. forces in newtons, a half-sine over their time
def fade(t, a, b, lo=0.): return lo + (1 - lo) * (1 - float(smooth(a, b, t)))
def on2(clip, t):
    fr, _ = moves.CLIPS[clip][0](); T = fr if isinstance(fr, Take) else of(fr); k = int(t * 60); F = T.frames(); return F[k], F[k + 1]
LEG_ = lambda b, s: b in ('thigh' + s, 'shin' + s, 'foot' + s, 'toe' + s)
SLUMPP = lambda: pose_of(moves.SLUMP)
def crumple(): return dict(a=SLUMPP(), vel=(.05, -.25, 0), secs=2.0, tone=lambda t, b: fade(t, .02, .22, .03), push=[('head', 0, .06, (60, 160, 0), (0, 0, .13))])
def spun():                                                                                          # a cut across the chest from his left: it turns him round and lays him on his side
    return dict(a=SLUMPP(), vel=(0, -.5, 0), secs=2.2, tone=lambda t, b: fade(t, .10, .45, .05) * (.6 if base(b) in ('arm', 'fore') else 1),
        push=[('chest', 0, .08, (-1500, 500, 0), (.12, -.10, .18)), ('armL', 0, .08, (-250, 100, 60), (0, 0, 0))])
def leggone():                                                                                       # the sweep takes the left leg out from under him: over that side he goes
    q0 = state(*SLUMPP())[2]; K = {'spine': (0, 10, 0), 'chest': (-4, 12, 8), 'thighR': (24, 0, 0), 'shinR': (30, 0, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .3, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    def tone(t, b):
        if LEG_(b, 'L'): return .05
        if base(b) in ('arm', 'fore', 'hand', 'clav'): return fade(t, .05, .5, 0)
        return fade(t, .42, .85, .04)
    return dict(a=SLUMPP(), vel=(.25, -.35, 0), secs=2.2, want=want, tone=tone, push=[('shinL', 0, .08, (-950, 420, 40), (0, 0, -.25)), ('shinR', .02, .10, (-620, 160, 0), (0, 0, -.3)), ('chest', .02, .16, (420, 60, 0), (0, 0, .15))])
def flung():                                                                                         # off his feet and on to his back
    W = {}
    return dict(a=SLUMPP(), secs=2.2, push=[('chest', 0, .09, (160, 3300, 900), (0, -.1, .06)), ('hips', 0, .09, (0, 1200, 500), (0, 0, 0))], tone=lambda t, b: fade(t, .12, .55, .05) * (.35 if base(b) in ('arm', 'fore', 'neck', 'head') else .8))
def onface():                                                                                        # cut down running: his own speed carries him on
    a, b = on2('Lope', .30); return dict(a=a, b=b, vel=(0, -2.6, 0), secs=2.3, rough=.75, push=[('shinR', .02, .10, (0, 420, 0), (0, 0, -.2)), ('chest', 0, .08, (150, -500, 0), (0, .1, .2))], tone=lambda t, b: (fade(t, .10, .5, 0) * .5 if base(b) in ('arm', 'fore', 'hand') else fade(t, .10, .42, .05)))
def toknees():                                                                                       # knees first, a moment upright, and over
    q0 = state(*SLUMPP())[2]; K = {'thighL': (4, 0, 0), 'thighR': (0, 0, 0), 'shinL': (94, 0, 0), 'shinR': (98, 0, 0), 'footL': (34, 0, 0), 'footR': (34, 0, 0), 'spine': (3, 0, 0), 'chest': (4, 0, 2), 'neck': (16, 0, 0), 'head': (16, 6, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .30, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    def tone(t, b):
        if base(b) in ('arm', 'fore', 'hand', 'clav'): return fade(t, 0, .4, 0)
        if base(b) in ('shin', 'foot', 'toe'): return fade(t, .95, 1.2, 0) * 1.2
        return fade(t, 1.12, 1.6, 0) * (.5 if base(b) in ('neck', 'head') else 1.2)
    return dict(a=SLUMPP(), vel=(0, -.1, 0), secs=3.0, want=want, tone=tone, hold=lambda t: [('hips', 1.6 * float(smooth(.12, .3, t)) * fade(t, .82, 1.0), (.02, -.10, 1)), ('chest', 1.0 * float(smooth(.12, .3, t)) * fade(t, .80, .98), (.02, -.14, 1))], push=[('chest', .92, 1.12, (95, -100, 0), (-.1, 0, .2))])
def timber():                                                                                        # the big ones go over like a tree
    q0 = state(*pose_of(moves.HULK))[2]; K = {'thighL': (4, 8, 0), 'thighR': (8, -8, 0), 'shinL': (10, 0, 0), 'shinR': (16, 0, 0), 'spine': (-6, 0, 0), 'chest': (-8, 0, 0), 'neck': (-10, 0, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .45, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    return dict(a=pose_of(moves.HULK), size=1.85, secs=2.6, want=want, push=[('chest', 0, .16, (100, 700, 0), (0, 0, .2))], tone=lambda t, b: fade(t, 1.0, 1.35, .03) * (.35 if base(b) in ('arm', 'fore') else 2.2))
FALLS = {'Crumple': crumple, 'Spun': spun, 'LegGone': leggone, 'Flung': flung, 'OnFace': onface, 'ToKnees': toknees, 'Timber': timber}

def dies():                                                                                          # one of you: down on both knees, up a moment longer than he should be, and then forward
    q0 = state(*pose_of(moves.GUARD))[2]; K = {'thighL': (2, 0, 0), 'thighR': (-2, 0, 0), 'shinL': (92, 0, 0), 'shinR': (96, 0, 0), 'footL': (34, 0, 0), 'footR': (34, 0, 0), 'spine': (2, 0, 0), 'chest': (2, 0, 0), 'neck': (20, 0, 0), 'head': (18, -6, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .34, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    def tone(t, b):
        if base(b) in ('arm', 'fore', 'hand', 'clav'): return fade(t, .05, .75, 0)
        if base(b) in ('shin', 'foot', 'toe'): return fade(t, 1.3, 1.6, 0) * 1.2
        return fade(t, 1.42, 1.9, 0) * (.5 if base(b) in ('neck', 'head') else 1.2)
    return dict(a=pose_of(moves.GUARD), vel=(0, -.1, 0), secs=3.2, want=want, tone=tone, hold=lambda t: [('hips', 1.6 * float(smooth(.12, .3, t)) * fade(t, 1.14, 1.34), (-.02, -.10, 1)), ('chest', 1.0 * float(smooth(.12, .3, t)) * fade(t, 1.12, 1.32), (-.02, -.14, 1))], push=[('chest', 1.24, 1.46, (-60, -130, 0), (.1, 0, .2)), ('footL', 1.66, 1.86, (0, 70, 0), (0, 0, 0)), ('footR', 1.72, 1.92, (0, 70, 0), (0, 0, 0))])
def kneels():                                                                                        # down on his knees, back on his heels, and there he stays
    q0 = state(*SLUMPP())[2]; A = {'thighL': (6, 0, 0), 'thighR': (2, 0, 0), 'shinL': (94, 0, 0), 'shinR': (98, 0, 0), 'footL': (38, 0, 0), 'footR': (38, 0, 0), 'spine': (3, 0, 0), 'chest': (4, 0, 2)}; Z = {'thighL': (66, 6, 0), 'thighR': (62, -6, 0), 'shinL': (138, 0, 0), 'shinR': (138, 0, 0), 'footL': (44, 0, 0), 'footR': (44, 0, 0), 'spine': (26, 3, 0), 'chest': (24, 3, 0), 'neck': (30, 0, 0), 'head': (24, 9, 6)}
    def want(t): w, u = float(smooth(0, .30, t)), float(smooth(.62, 1.25, t)); return {b: (q0[b] * (1 - w) + np.array(A.get(b, q0[b] / D)) * D * w) * (1 - u) + np.array(Z[b]) * D * u for b in Z}
    def tone(t, b):
        if base(b) in ('arm', 'fore', 'hand', 'clav'): return fade(t, 0, .4, 0)
        return (.5 if base(b) in ('neck', 'head') else 1.1) * fade(t, 1.3, 2.2, .95)
    return dict(a=SLUMPP(), vel=(0, -.1, 0), secs=2.8, want=want, tone=tone, hold=lambda t: [('hips', 1.6 * float(smooth(.12, .3, t)) * fade(t, .9, 1.7, .25), (.0, -.12 - .5 * float(smooth(.62, 1.25, t)), 1)), ('chest', 1.0 * float(smooth(.12, .3, t)) * fade(t, .9, 1.7, .12), (.02, -.16 - .7 * float(smooth(.62, 1.25, t)), 1))])
def tumble():                                                                                        # hit by all of it: over backwards, heels past his head
    return dict(a=SLUMPP(), vel=(.15, 3.1, 1.5), spin=(-5.0, .4, 0), secs=2.4, rough=.8, tone=lambda t, b: fade(t, .2, .8, .04) * (.3 if base(b) in ('arm', 'fore', 'neck', 'head') else .6))
def folds():                                                                                         # low in the belly: he shuts like a knife and goes over sideways
    q0 = state(*SLUMPP())[2]; K = {'spine': (34, 0, 0), 'chest': (30, 4, 0), 'neck': (26, 0, 0), 'thighL': (64, 6, 0), 'thighR': (52, -4, 0), 'shinL': (70, 0, 0), 'shinR': (62, 0, 0), 'foreL': (95, 0, 0), 'foreR': (90, 0, 0), 'armL': (30, 0, 0), 'armR': (28, 0, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .22, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    return dict(a=SLUMPP(), vel=(0, .35, 0), secs=2.4, want=want, tone=lambda t, b: fade(t, .5, 1.1, .05) * (.5 if base(b) in ('arm', 'fore', 'neck', 'head') else 1), push=[('hips', 0, .09, (0, 1150, 160), (0, 0, 0)), ('chest', .3, .55, (150, 0, 0), (0, 0, .15))])
def rolls():                                                                                         # at a run, and the leg goes: head over heels
    a, b = on2('Lope', .30); return dict(a=a, b=b, vel=(.2, -2.8, .55), spin=(5.2, 1.0, 0), secs=2.6, rough=.8, tone=lambda t, b: fade(t, .15, .7, .04) * (.35 if base(b) in ('arm', 'fore', 'hand', 'neck', 'head') else .7))
def heap():                                                                                          # one of the small ones, knocked off its hands and on to its back
    return dict(a=pose_of(moves.GAKI), vel=(.5, 1.5, 1.7), spin=(-5.2, 2.0, 0), secs=1.9, tone=lambda t, b: fade(t, .25, .8, .05) * .6)
def topples():                                                                                       # the big ones, the other way: a knee, both, and then the whole hill comes down on its face
    q0 = state(*pose_of(moves.HULK))[2]; K = {'thighL': (6, 6, 0), 'thighR': (2, -6, 0), 'shinL': (96, 0, 0), 'shinR': (98, 0, 0), 'footL': (34, 0, 0), 'footR': (34, 0, 0), 'spine': (4, 0, 0), 'chest': (4, 0, 0), 'neck': (12, 0, 0)}; K = {b: np.array(v) * D for b, v in K.items()}
    def want(t): w = float(smooth(0, .5, t)); return {b: q0[b] * (1 - w) + v * w for b, v in K.items()}
    def tone(t, b):
        if base(b) in ('arm', 'fore', 'hand', 'clav'): return fade(t, .2, .9, 0)
        if base(b) in ('shin', 'foot', 'toe'): return fade(t, 1.4, 1.8, 0) * 1.6
        return fade(t, 1.6, 2.1, 0) * (.7 if base(b) in ('neck', 'head') else 2.)
    return dict(a=pose_of(moves.HULK), size=1.85, secs=3.4, want=want, tone=tone, hold=lambda t: [('hips', 1.6 * float(smooth(.15, .4, t)) * fade(t, 1.05, 1.3), (0, -.10, 1)), ('chest', 1.0 * float(smooth(.15, .4, t)) * fade(t, 1.0, 1.25), (0, -.14, 1))], push=[('chest', 1.15, 1.45, (0, -210, 0), (0, 0, .2)), ('footL', 1.82, 2.10, (0, 60, 0), (0, 0, 0)), ('footR', 1.92, 2.20, (0, 60, 0), (0, 0, 0))])
FALLS |= {'Die': dies, 'Kneels': kneels, 'Tumble': tumble, 'Folds': folds, 'Rolls': rolls, 'Heap': heap, 'Topples': topples}
if __name__ == '__main__':
    import time, subprocess
    if '-w' not in sys.argv:                                                                        # four at a time, each in a process of its own
        L = sys.argv[1:] or list(FALLS); os.makedirs(moves.WORK, exist_ok=True); sys.exit(any([p.wait() for p in [subprocess.Popen([sys.executable, os.path.abspath(__file__), '-w', *L[i::4]]) for i in range(4) if L[i::4]]]))
    sys.argv.remove('-w')
    for name in sys.argv[1:] or list(FALLS):
        t0 = time.time(); o = FALLS[name](); T = fall(o); s = T.X['hips']; spd = max(np.linalg.norm(np.diff(T.X[b], axis=0), axis=1).max() * 60 for b in B); end = max(np.linalg.norm(T.X[b][-1] - T.X[b][-20]) for b in B)
        h = T.hits; T = rest(T)
        moves.CLIPS[name] = (lambda T=T, h=h: (T, dict(hits=h, end=[round(float(s[-1][0]), 2), round(float(-s[-1][1]), 2)])), {}); moves.work(name); print('   ', name, f'{time.time()-t0:.1f}s', 'fastest', round(spd, 1), 'still moving at the end', round(end, 3), 'ends at', np.round(s[-1], 2), 'low', round(min(T.X[b][:, 2].min() for b in B if b != 'sword'), 3))
