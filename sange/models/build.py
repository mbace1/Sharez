# build.py NAME [--bare] [--game] [--blend] [--out f.glb]   --bare: the body alone, which is what the game loads (its moves are in moves.bin); --lite: thinned parts, no pictures (crowd.py)
#   --game: clips in place, cloth bones left at rest, travel and timings in NAME.clips.json
import bpy, sys, os, json, numpy as np, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
NAME = next((q for q in sys.argv[1:] if not q.startswith('-') and not q.endswith('.glb')), 'ronin'); import kit as geo, solve as anim, importlib, tempfile; mod = importlib.import_module(NAME); TMP = tempfile.mkdtemp()
from mathutils import Matrix
t0 = time.time(); import subprocess; HERE = os.path.dirname(os.path.abspath(__file__)); CL = () if '--bare' in sys.argv else tuple(mod.CLIPS); SC = getattr(mod, 'SCALE', 1.); sims = [subprocess.Popen([sys.executable, HERE + '/solve.py', NAME, c, f'{TMP}/{c}.npz']) for c in CL]; OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else NAME + '.glb'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = anim.FPS; J = geo.J
if '--bare' in sys.argv and hasattr(mod, 'joints'): mod.joints(J)          # fingers: only for the one who gets close enough to be looked at
ad = bpy.data.armatures.new('Ronin'); arm = bpy.data.objects.new('Ronin', ad); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in J.items():
    b = ad.edit_bones.new(n); b.head = h * SC; b.tail = t * SC
    if p: b.parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# materials
LITE = '--lite' in sys.argv; tex = {} if LITE else geo.textures(512); (not LITE or hasattr(mod, 'PICTURES')) and getattr(mod, 'own_textures', lambda T: None)(tex); mats = {}; mod.build()
def image(n, a, data):
    im = bpy.data.images.new(n, a.shape[1], a.shape[0]); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; q = np.ones((*a.shape[:2], 4), np.float32); q[..., :3] = a if data else np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055); im.pixels.foreach_set(q.ravel()); im.pack(); return im
STR = {**dict(lame=2.2, wrap=1.6, straw=1.8, ito=1.8, hair=1.2), **getattr(mod, 'BUMP', {})}
for m in {p['mat'] for p in geo.PARTS}:
    mt = bpy.data.materials.new(m); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; mt.use_backface_culling = m not in getattr(mod, 'DOUBLE', ('coat', 'scarf', 'lame', 'iron', 'collar')); mats[m] = mt
    src = 'straw' if m == 'strawin' else m; bs.inputs['Metallic'].default_value = geo.METAL.get(m, 0)
    if src in tex:
        c, h, r = tex[src]; k = .35 if m == 'strawin' else 1; ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = image(m + '_c', c * k, False); nt.links.new(ti.outputs[0], bs.inputs['Base Color'])
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = STR.get(m, 1.) * 1.5; N = np.dstack([-gx * s, -gy * s, np.ones_like(h)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
        if m != 'blade':
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = image(m + '_n', N * .5 + .5, True); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
        if np.ptp(r) > .12:
            tr = nt.nodes.new('ShaderNodeTexImage'); tr.image = image(m + '_r', np.dstack([r * 0 + 1, r, r * 0 + 1]), True); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tr.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness'])
        else: bs.inputs['Roughness'].default_value = float(r.mean())
    else:
        c, me_, r, *em = geo.PLAIN.get(m) or ((.5, .5, .5), 0, .8); bs.inputs['Specular IOR Level'].default_value = 0 if m == 'void' else .5; bs.inputs['Base Color'].default_value = (*c, 1); bs.inputs['Metallic'].default_value = me_; bs.inputs['Roughness'].default_value = r
        if em: bs.inputs['Emission Color'].default_value = (*em[0], 1); bs.inputs['Emission Strength'].default_value = em[1]
# one mesh
P = geo.PARTS; order = sorted(mats); off = 0; VV = []; FF = []; UV = []; MI = []; CO = []; WT = {}
for p in P:
    VV.append(p['P']); FF += [[i + off for i in f] for f in p['F']]; UV += [q for f in p['UV'] for q in f]; MI += [order.index(p['mat'])] * len(p['F']); CO.append(p['col'])
    for b, w in p['W'].items(): WT.setdefault(b, []).append((off, w))
    off += len(p['P'])
VV = np.vstack(VV) * SC; CO = np.clip(np.concatenate(CO), 0, 1); me = bpy.data.meshes.new('Ronin'); me.from_pydata(VV.tolist(), [], FF)
for m in order: me.materials.append(mats[m])
me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(FF)); ul = me.uv_layers.new(name='UV'); ul.data.foreach_set('uv', np.array(UV, np.float32).ravel())
me.validate(); me.update(); ob = bpy.data.objects.new('RoninMesh', me); sc.collection.objects.link(ob)
for b, L in WT.items():
    g = ob.vertex_groups.new(name=b)
    for o, w in L:
        for i in np.nonzero(w > .004)[0]: g.add([int(i + o)], float(w[i]), 'REPLACE')
me.set_sharp_from_angle(angle=np.radians(50))
# soft shadow where parts meet, baked into vertex colour by casting rays from each vertex in the rest pose
from mathutils.bvhtree import BVHTree
from mathutils import Vector
NS = [order.index(m) for m in getattr(mod, 'NOSHADE', ()) if m in order]; bv = BVHTree.FromPolygons(VV.tolist(), [f for f, m in zip(FF, MI) if m not in NS]); rg = np.random.default_rng(1); D = geo.nrm(rg.standard_normal((28, 3))); ao = np.ones(len(VV)); N = np.zeros(len(VV) * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
for i, (v, n) in enumerate(zip(VV, N)):
    d = geo.nrm(D + n * 1.02); o = Vector(v + n * .004); hit = 0
    for q in d:
        r = bv.ray_cast(o, Vector(q), .22)
        if r[0] is not None: hit += 1 - r[3] / .22
    ao[i] = 1 - .85 * hit / len(d)
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c4 = np.ones((len(VV), 4), np.float32); c4[:, :3] = (CO * np.clip(ao, .12, 1))[:, None]; ca.data.foreach_set('color', c4.ravel()); me.color_attributes.active_color = ca
ob.parent = arm; ob.modifiers.new('Armature', 'ARMATURE').object = arm; print('mesh', len(VV), 'verts', round(time.time() - t0, 1), 's')
if LITE:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); n = {}
    for o in [o for o in sc.objects if o.type == 'MESH']:
        m = o.data.materials[o.data.polygons[0].material_index].name if len(o.data.materials) > 1 else o.data.materials[0].name; k = mod.THIN.get(m, 1)
        if k < 1:
            d = o.modifiers.new('thin', 'DECIMATE'); d.ratio = k; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='thin', index=0); bpy.ops.object.modifier_apply(modifier='thin')
        o.data.calc_loop_triangles(); n[m] = len(o.data.loop_triangles)
    print(n, sum(n.values()))
# animation
RL = {b.name: np.array(b.matrix_local) for b in ad.bones}; IRL = {n: np.linalg.inv(m) for n, m in RL.items()}; names = list(J); arm.animation_data_create()
for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
def T4(x, r, n): m = np.eye(4); m[:3, :3] = r; m[:3, 3] = (x - r @ J[n][0]) * SC; return m @ RL[n]
GAME = '--game' in sys.argv; CLOTH = {b for bs, _ in geo.CHAINS.values() for b in bs}; META = {}; keyed = [n for n in names if not (GAME and n in CLOTH)]
for clip, pr in zip(CL, sims):
    assert pr.wait() == 0; z = np.load(f'{TMP}/{clip}.npz'); fr = [(dict(zip(names, x)), dict(zip(names, r))) for x, r in zip(z['X'], z['R'])]; act = bpy.data.actions.new(clip); act.use_fake_user = True; slot = act.slots.new('OBJECT', 'Ronin'); ly = act.layers.new('L'); st = ly.strips.new(type='KEYFRAME'); bag = st.channelbag(slot, ensure=True)
    if GAME:
        tr_ = np.array([X['root'].copy() for X, _ in fr]); tip = np.array([X['sword'] + R['sword'] @ (geo.GRIP0 * .7) for X, R in fr]); sp = np.linalg.norm(np.gradient(tip, axis=0), axis=1) * anim.FPS; pk = int(sp.argmax()); lo = hi = pk
        while lo > 0 and sp[lo] > sp[pk] * .45: lo -= 1
        while hi < len(sp) - 1 and sp[hi] > sp[pk] * .45: hi += 1
        META[clip] = dict(seconds=round((len(fr) - 1) / anim.FPS, 3), loop=callable(mod.CLIPS[clip]), travel=round(float(-tr_[-1][1]) * SC, 3))
        if not META[clip]['loop']: META[clip].update(windupEnds=round(lo / anim.FPS, 3), live=[round(lo / anim.FPS, 3), round(hi / anim.FPS, 3)], peak=round(pk / anim.FPS, 3), cancelFrom=round(hi / anim.FPS + .45, 3), forwardAt10fps=[round(float(-v[1]) * SC, 3) for v in tr_[::6]])
        fr = [({n: X[n] - X['root'] for n in names}, R) for X, R in fr]
    Q = {n: [] for n in names}; L = {n: [] for n in names}
    for X, R in fr:
        W = {n: T4(X[n], R[n], n) for n in names}
        for n in keyed:
            p = J[n][2]; loc = np.linalg.inv(IRL[p] @ RL[n]) @ (np.linalg.inv(W[p]) @ W[n]) if p else IRL[n] @ W[n]; q = Matrix(loc.tolist()).to_quaternion()
            if Q[n] and q.dot(Q[n][-1]) < 0: q.negate()
            Q[n].append(q.copy()); L[n].append(loc[:3, 3])
    f = np.arange(len(fr), dtype=np.float32)
    def curve(path, i, y, grp):
        fc = bag.fcurves.new(path, index=i); fc.keyframe_points.add(len(f)); co = np.empty(2 * len(f), np.float32); co[::2] = f; co[1::2] = y; fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * len(f)); fc.update()
    for n in keyed:
        for i in range(4): curve(f'pose.bones["{n}"].rotation_quaternion', i, [q[i] for q in Q[n]], n)
        l = np.array(L[n])
        if n in ('root', 'hips', 'sword') or np.ptp(l, axis=0).max() > 1e-4 or np.abs(l).max() > 1e-3:
            for i in range(3): curve(f'pose.bones["{n}"].location', i, l[:, i], n)
    arm.animation_data.action = act; arm.animation_data.action_slot = slot; tr = arm.animation_data.nla_tracks.new(); tr.name = clip; s = tr.strips.new(clip, 0, act); tr.mute = True
arm.animation_data.action = None
if '--blend' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT.replace('.glb', '.blend')))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=bool(CL), export_animation_mode='NLA_TRACKS', export_force_sampling=False, export_optimize_animation_size=True, export_vertex_color='ACTIVE', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_influence_nb=4, export_tangents=False)
if GAME: json.dump(META, open(OUT.replace('.glb', '.clips.json'), 'w'), indent=1)
print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', round(time.time() - t0, 1), 's')
