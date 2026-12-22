# bvh.py - reads CMU motion capture and turns it into OUR frame (metres, Z up, facing -Y, left +X).
# The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
import numpy as np, os, glob
from scipy.spatial.transform import Rotation as Ro
HERE = os.path.dirname(os.path.abspath(__file__)); CMU = os.environ.get('CMU', HERE + '/cmu/data')
C = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])       # x,y,z (Y up, facing +Z) -> x,-z,y
def load(name, a=0, b=None, fps=60):
    """-> dict bone -> positions (n,3), rotations (n,3,3) from the rest pose, all in our frame, seconds a..b"""
    f = glob.glob(f'{CMU}/*/{name}.bvh')[0]; tx = open(f, encoding='latin1').read().split('MOTION'); names, par, off, ch, st = [], [], [], [], []; end = False
    for ln in tx[0].split('\n'):
        w = ln.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): names.append(w[1]); par.append(st[-1] if st else -1); off.append(None); ch.append(None); cur = len(names) - 1
        elif w[0] == 'End': end = True; names.append(names[st[-1]] + '_end'); par.append(st[-1]); off.append(None); ch.append([]); cur = len(names) - 1
        elif w[0] == '{': st.append(cur)
        elif w[0] == '}': st.pop()
        elif w[0] == 'OFFSET': off[cur] = np.array(w[1:4], float)
        elif w[0] == 'CHANNELS': ch[cur] = w[2:]
    ln = tx[1].strip().split('\n'); dt = float(ln[1].split()[-1]); D = np.array([l.split() for l in ln[2:]], float); step = max(1, round(1 / fps / dt)); i0 = max(1, int(a / dt)); D = D[i0:None if b is None else int(b / dt) + 1:step]
    P, R = [], []; k = 0
    for i, n in enumerate(names):
        c = ch[i]; loc = np.tile(off[i], (len(D), 1)); r = np.tile(np.eye(3), (len(D), 1, 1))
        if c:
            q = D[:, k:k + len(c)]; k += len(c); ps = [j for j, x in enumerate(c) if 'pos' in x]; rs = [j for j, x in enumerate(c) if 'rot' in x]
            if ps: loc = q[:, ps]
            r = Ro.from_euler(''.join(c[j][0] for j in rs), q[:, rs], degrees=True).as_matrix()
        if par[i] < 0: P.append(loc); R.append(r)
        else: P.append(P[par[i]] + np.einsum('nij,nj->ni', R[par[i]], np.tile(loc[0], (len(D), 1)))); R.append(R[par[i]] @ r)
    leg = sum(np.linalg.norm(off[names.index(x)]) for x in ('LeftLeg', 'LeftFoot')); s = .8635 / leg       # our thigh + shin
    return {n: (P[i] @ C.T * s, C @ R[i] @ C.T) for i, n in enumerate(names)}, {n: (names[par[i]] if par[i] >= 0 else None, C @ off[i] * s) for i, n in enumerate(names)}
if __name__ == '__main__':                                                      # stick-figure sheet: file step [a b] [front]
    import sys; from PIL import Image, ImageDraw
    n, stp = sys.argv[1], float(sys.argv[2]); a, b = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (0, None); m, sk = load(n, a, b, 30); N = len(m['Hips'][0]); ks = list(range(0, N, max(1, int(stp * 30)))); cw, chh, co = 120, 150, 14
    im = Image.new('RGB', (cw * co, chh * -(-len(ks) // co)), '#15181d'); d = ImageDraw.Draw(im); front = 'front' in sys.argv
    for q, k in enumerate(ks):
        ox, oy = (q % co) * cw + cw // 2, (q // co) * chh + 125; hp = m['Hips'][0][k]; pr = lambda p: (ox + ((p - hp)[0] if front else -(p - hp)[1]) * 62, oy - p[2] * 62)
        d.line([(ox - 50, oy), (ox + 50, oy)], fill='#333')
        for j, (pa, _) in sk.items():
            if pa: d.line([pr(m[pa][0][k]), pr(m[j][0][k])], fill='#e06a50' if j.startswith(('Right', 'RH', 'RT')) else '#7ab4e0' if j.startswith(('Left', 'LH', 'LT')) else '#ddd', width=2)
        g = m['RightHand'][0][k]; v = m['RightHand'][1][k] @ np.array([0, -1., 0]); d.line([pr(g), pr(g + v * .7)], fill='#e8d060'); d.text((ox - 55, oy - 122), f'{a + k / 30:.1f}', fill='#999')
    im.save(f'mc_{n}.png')
