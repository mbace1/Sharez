# toolkit.py - the bench tools.py and gloves.py work at: shapes with bevels, a pass that finds out what
# is worn and what is grimy, and a .glb writer. Everything is in the game's own axes:
# x to the left of the man holding it, y up, z away from him. Metres.
#
# Every point carries _tool: how open it is to the sky (0 in a corner, 1 out in the light),
# how proud an edge it is on, and two spares the part can use. js/materials.js paints from it.
import json, math, struct
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

TAU = math.tau
def V(*a): return np.array(a, float)

class Part:
    def __init__(s, P, F, mat, aux=(0, 0), round=False): s.round = round; s.P, s.F, s.mat, s.aux = np.asarray(P, float).reshape(-1, 3), [tuple(f) for f in F], mat, aux
    def move(s, x=0, y=0, z=0): s.P = s.P + V(x, y, z); return s
    def turn(s, axis, deg, at=(0, 0, 0)): M = np.array(Matrix.Rotation(math.radians(deg), 3, axis)); s.P = (s.P - at) @ M.T + at; return s
    def size(s, x=1, y=1, z=1): s.P = s.P * V(x, y, z); s.F = [f[::-1] for f in s.F] if x * y * z < 0 else s.F; return s

def bm_of(p):
    b = bmesh.new(); v = [b.verts.new(q) for q in p.P]; b.verts.ensure_lookup_table()
    for f in p.F:
        try: b.faces.new([v[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); return b
def of_bm(b, mat, aux): b.verts.index_update(); return Part([v.co[:] for v in b.verts], [[v.index for v in f.verts] for f in b.faces], mat, aux)

def bevel(p, w, seg=2, sharp=28, rim=1.0):
    """round every hard edge, and leave a narrow band beside it for the wear to live in"""
    b = bm_of(p); e = [x for x in b.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > math.radians(sharp)]
    if e: bmesh.ops.bevel(b, geom=e, offset=w, offset_type='OFFSET', segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    if rim and not p.round:
        big = [f for f in b.faces if f.calc_area() > (w * 5) ** 2 and min(x.calc_length() for x in f.edges) > w * 1.2]
        if big: bmesh.ops.inset_individual(b, faces=big, thickness=w * rim, use_even_offset=True)
    r = of_bm(b, p.mat, p.aux); r.round = p.round; b.free(); return r
def cut(a, *bs):
    """a with the others taken out of it"""
    def ob(p): m = bpy.data.meshes.new('m'); b = bm_of(p); b.to_mesh(m); b.free(); o = bpy.data.objects.new('o', m); bpy.context.scene.collection.objects.link(o); return o
    A = ob(a)
    for q in bs: k = A.modifiers.new('b', 'BOOLEAN'); k.operation = 'DIFFERENCE'; k.solver = 'EXACT'; k.object = ob(q)
    d = bpy.context.evaluated_depsgraph_get(); m = A.evaluated_get(d).to_mesh(); r = Part([v.co[:] for v in m.vertices], [f.vertices[:] for f in m.polygons], a.mat, a.aux)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    return r

# ── shapes ──
def slab(poly, hw, mat, axis='x', **k):
    """a flat outline with a thickness. axis x: the outline is (z, y); axis z: (x, y); axis y: (x, z)"""
    n = len(poly); at = {'x': lambda a, b, t: (t, b, a), 'z': lambda a, b, t: (a, b, t), 'y': lambda a, b, t: (a, t, b)}[axis]; lo, hi = (-hw, hw) if np.isscalar(hw) else hw
    return Part([at(a, b, lo) for a, b in poly] + [at(a, b, hi) for a, b in poly], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, **k)
def box(c, s, mat, **k): x, y, z = c; a, b, d = (q / 2 for q in s); return slab([(z - d, y - b), (z + d, y - b), (z + d, y + b), (z - d, y + b)], (x - a, x + a), mat, **k)
def lathe(prof, mat, seg=24, at=(0, 0, 0), axis='z', phase=0.0, loop=False, **k):
    """prof: (radius, how far along). loop: a hoop, open through the middle"""
    P, F, R = [], [], []
    for r, t in prof:
        if r < 1e-6: R.append([len(P)] * seg); P.append((0, 0, t)); continue
        R.append(list(range(len(P), len(P) + seg))); P += [(math.cos((i + phase) / seg * TAU) * r, math.sin((i + phase) / seg * TAU) * r, t) for i in range(seg)]
    for a, b in zip(R, R[1:] + R[:1] if loop else R[1:]):
        for i in range(seg):
            j = (i + 1) % seg; f = []; [f.append(q) for q in (a[i], a[j], b[j], b[i]) if q not in f]
            if len(f) > 2: F.append(tuple(f))
    if prof[0][0] > 1e-6 and not loop: F.append(tuple(R[0][::-1]))
    if prof[-1][0] > 1e-6 and not loop: F.append(tuple(R[-1]))
    P = np.array(P, float); P = {'z': P, 'x': P[:, [2, 0, 1]], 'y': P[:, [1, 2, 0]]}[axis]; return Part(P + V(*at), F, mat, round=True, **k)
def smooth(pts, n=8, closed=False):
    """a curve through the points"""
    p = np.array(pts, float); N = len(p); out = []
    for i in range(N if closed else N - 1):
        a, b, c, d = (p[(i + q) % N] if closed else p[min(N - 1, max(0, i + q))] for q in (-1, 0, 1, 2))
        for t in np.arange(n) / n: out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)
def sweep(path, r, mat, seg=8, closed=False, shape=None, up=None, caps=True, **k):
    """a section carried along a path. r: a number or one for each point. shape: (x, y) points instead of a circle; up: which way its y looks"""
    p = np.array(path, float); n = len(p); r = np.broadcast_to(np.asarray(r, float), (n,)); T = (np.roll(p, -1, 0) - np.roll(p, 1, 0)) if closed else np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    S = np.array(shape if shape is not None else [(math.cos(i / seg * TAU), math.sin(i / seg * TAU)) for i in range(seg)], float); m = len(S); P, F = [], []; u = V(0, 1, 0) if up is None else V(*up)
    if up is None and abs(T[0] @ u) > 0.9: u = V(1, 0, 0)
    for i in range(n):
        s = np.cross(u, T[i]); s /= np.linalg.norm(s) + 1e-12; w = np.cross(T[i], s); u = w if up is None else V(*up); P += [p[i] + (a * s + b * w) * r[i] for a, b in S]
    for i in range(n if closed else n - 1):
        for j in range(m): a, b = i * m, ((i + 1) % n) * m; F.append((a + j, a + (j + 1) % m, b + (j + 1) % m, b + j))
    if caps and not closed: F += [tuple(range(m - 1, -1, -1)), tuple(range((n - 1) * m, n * m))]
    return Part(P, F, mat, **k)
def loft(rings, mat, seg=24, **k):
    """rings: (z, y, half width, half height, squareness 2 = round, twist down) one after another"""
    P, F = [], []
    for z, y, w, h, q in rings:
        for i in range(seg): a = i / seg * TAU; c, s = math.cos(a), math.sin(a); P.append((math.copysign(abs(c) ** (2 / q), c) * w, y + math.copysign(abs(s) ** (2 / q), s) * h, z))
    n = len(rings)
    for i in range(n - 1):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    return Part(P, F + [tuple(range(seg - 1, -1, -1)), tuple(range((n - 1) * seg, n * seg))], mat, **k)
def ring(R, r, mat, at=(0, 0, 0), axis='z', n=28, seg=8, **k):
    c = [(math.cos(i / n * TAU) * R, math.sin(i / n * TAU) * R, 0) for i in range(n)]; c = np.array(c); c = {'z': c, 'x': c[:, [2, 0, 1]], 'y': c[:, [1, 2, 0]]}[axis]; return sweep(c + V(*at), r, mat, seg=seg, closed=True, up={'z': (0, 0, 1), 'x': (1, 0, 0), 'y': (0, 1, 0)}[axis], **k)
def face(part, at, n):
    """something made pointing up +z, set down at a place looking along n"""
    q = Vector((0, 0, 1)).rotation_difference(Vector(n)); part.P = part.P @ np.array(q.to_matrix()).T + V(*at); return part
def screw(at, n, r, mat='toolsteel', spin=0.4):
    h = r * 0.42; d = bevel(cut(lathe([(0, -r * 0.2), (r, -r * 0.2), (r, h * 0.5), (r * 0.8, h * 0.92), (0, h)], mat, 12), box((0, 0, h), (r * 0.30, r * 2.4, h * 1.3), mat)), r * 0.06, 1, rim=0); return [face(d.turn('Z', math.degrees(spin)), at, n)]
def hexbolt(at, n, r, mat='toolsteel', spin=0.0): return [face(bevel(lathe([(r, 0), (r, r * 0.8)], mat, 6, phase=spin), r * 0.16, 1, rim=0), at, n), face(lathe([(r * 1.35, 0), (r * 1.35, r * 0.16), (r * 1.2, r * 0.22)], mat, 10), at, n)]
def rivet(at, n, r, mat): return [face(lathe([(r, -r * 0.2), (r * 0.94, r * 0.25), (r * 0.62, r * 0.6), (0, r * 0.72)], mat, 10), at, n)]
def ribbon(pts, w, x, mat='toolink'):
    """a line cut into the side of something: pts are (z, y), at x"""
    p = np.array(pts, float); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; N = np.stack([-T[:, 1], T[:, 0]], 1); t = np.minimum(1, np.minimum(np.arange(len(p)), np.arange(len(p))[::-1]) / 3 + 0.15)[:, None]; a, b = p + N * w * t, p - N * w * t; n = len(p)
    P = [(x, q[1], q[0]) for q in a] + [(x, q[1], q[0]) for q in b]; F = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; return Part(P, F if x > 0 else [f[::-1] for f in F], mat)
def words(text, high, mat='toolink', fine=None):
    """letters lying in the x-y plane, looking along +z, in the middle"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.size = high; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    r = Part([v.co[:] for v in m.vertices], [f.vertices[:] for f in m.polygons], mat); bpy.data.objects.remove(o)
    if fine:                                   # to be bent round something: cut it into strips first
        b = bm_of(r); lo, hi = r.P[:, 1].min(), r.P[:, 1].max()
        for y in np.arange(lo + fine, hi, fine): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0), dist=1e-6)
        r = of_bm(b, mat, (0, 0)); b.free()
    return r

# ── what is worn, what is grimy ──
def finish(parts, sky, rays=36, far=0.05, split=38):
    """one mesh a material: corners split where the shape is sharp, and _tool worked out. sky: everything that can shade it"""
    out = {}; rg = np.random.default_rng(4); D = rg.standard_normal((rays, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
    for p in parts:
        b = bm_of(p) if p.mat != 'toolink' else None
        if b is None:
            b = bmesh.new(); v = [b.verts.new(q) for q in p.P]; [b.faces.new([v[i] for i in f]) for f in p.F]
        bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); b.normal_update(); P, N, X, I, seen = [], [], [], [], {}
        ed = {}; dk = getattr(p, 'dark', None)
        if dk is not None: from scipy.spatial import cKDTree; dk = np.asarray(dk)[cKDTree(p.P).query(np.array([v.co[:] for v in b.verts]))[1]]
        up = getattr(p, 'rise', None)
        if up is not None: from scipy.spatial import cKDTree; up = np.asarray(up)[cKDTree(p.P).query(np.array([v.co[:] for v in b.verts]))[1]]
        for v in b.verts:
            k = 0.0
            for e in v.link_edges:
                if len(e.link_faces) == 2: k = max(k, e.calc_face_angle_signed(0) if e.is_manifold else 0)
            ed[v.index] = min(1.0, max(0.0, k - 0.27) / 0.32)
        for f in b.faces:
            for L in f.loops:
                n = Vector((0, 0, 0))
                for g in L.vert.link_faces:
                    if getattr(p, 'smooth', False) or g.normal.dot(f.normal) > math.cos(math.radians(split)): n += g.normal * g.calc_area()
                n = n.normalized() if n.length > 1e-12 else Vector((0, 0, 1)); key = (L.vert.index, tuple(round(q, 2) for q in n))
                if key not in seen:
                    seen[key] = len(P); P.append(L.vert.co[:]); N.append(n[:]); o = L.vert.co + n * 0.0006; hit = 0.0; w = 0.0
                    for d in D:
                        q = Vector(d); c = q.dot(n)
                        if c < 0: q = -q; c = -c
                        r = sky.ray_cast(o, q, far); w += c; hit += c * (1 - r[3] / far) if r[0] is not None else 0
                    X.append((1 - hit / max(w, 1e-6), up[L.vert.index] if up is not None else 0.0 if getattr(p, 'smooth', False) else ed[L.vert.index], *(p.aux if dk is None else (dk[L.vert.index], p.aux[1]))))
                I.append(seen[key])
        g = out.setdefault(p.mat, [[], [], [], []]); base = sum(len(q) for q in g[0]); g[0].append(np.array(P, np.float32)); g[1].append(np.array(N, np.float32)); g[2].append(np.clip(np.array(X, np.float32), 0, 1)); g[3].append(np.array(I, np.uint32) + base); b.free()
    return {m: [np.vstack(q) if i < 3 else np.concatenate(q) for i, q in enumerate(g)] for m, g in out.items()}
def tree(parts):
    P, F, o = [], [], 0
    for p in parts: P += p.P.tolist(); F += [[i + o for i in f] for f in p.F]; o += len(p.P)
    return BVHTree.FromPolygons(P, F)

def write(file, nodes, colours):
    """nodes: name -> (pivot, {material: [points, normals, tool, corners]})"""
    B = bytearray(); V_, A, M, N, mats = [], [], [], [], []
    def put(a, ct, ty, target, norm=False, box=False):
        while len(B) % 4: B.append(0)
        V_.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes, 'target': target, **({'byteStride': a.strides[0]} if target == 34962 else {})}); B.extend(a.tobytes()); A.append({'bufferView': len(V_) - 1, 'componentType': ct, 'count': len(a), 'type': ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if box else {})}); return len(A) - 1
    tot = 0
    for name, (piv, g, *rot) in nodes.items():
        pr = []
        for m, (P, Nn, X, I) in g.items():
            if m not in mats: mats.append(m)
            n4 = np.zeros((len(Nn), 4), np.int8); n4[:, :3] = np.round(Nn * 127); tot += len(I) // 3
            v = put((P if rot else P - np.array(piv, np.float32)).astype(np.float32), 5126, 'VEC3', 34962, box=True); nn = put(n4, 5120, 'VEC3', 34962, True); x = put(np.round(X * 255).astype(np.uint8), 5121, 'VEC4', 34962, True); i = put(I.astype(np.uint16) if len(P) < 65535 else I, 5123 if len(P) < 65535 else 5125, 'SCALAR', 34963)
            pr.append({'attributes': {'POSITION': v, 'NORMAL': nn, '_TOOL': x}, 'indices': i, 'material': mats.index(m)})
        M.append({'primitives': pr, 'name': name}); N.append({'name': name, 'mesh': len(M) - 1, 'translation': [float(q) for q in piv], **({'rotation': [float(q) for q in rot[0]]} if rot else {})})
        print(f'{name:14s}', sum(len(g[m][3]) for m in g) // 3, 'triangles')
    while len(B) % 4: B.append(0)
    mt = [{'name': m, 'pbrMetallicRoughness': {'baseColorFactor': [*colours[m][0], 1], 'metallicFactor': colours[m][1], 'roughnessFactor': colours[m][2]}, **({'emissiveFactor': colours[m][3]} if len(colours[m]) > 3 else {})} for m in mats]
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'dustwake tools.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(N)))}], 'nodes': N, 'meshes': M, 'materials': mt, 'accessors': A, 'bufferViews': V_, 'buffers': [{'byteLength': len(B)}], 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization']}, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4); open(file, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print(file, 28 + len(j) + len(B), 'bytes', tot, 'triangles')
