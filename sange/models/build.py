import bpy, sys, os, numpy as np, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
NAME = next((q for q in sys.argv[1:] if not q.startswith('-') and not q.endswith('.glb')), 'ronin'); import kit as geo, solve as anim, importlib, tempfile; mod = importlib.import_module(NAME); TMP = tempfile.mkdtemp()
from mathutils import Matrix
t0 = time.time(); import subprocess; HERE = os.path.dirname(os.path.abspath(__file__)); CL = tuple(mod.CLIPS); SC = getattr(mod, 'SCALE', 1.); sims = [subprocess.Popen([sys.executable, HERE + '/solve.py', NAME, c, f'{TMP}/{c}.npz']) for c in CL]; OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else NAME + '.glb'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = anim.FPS; J = geo.J
ad = bpy.data.armatures.new('Ronin'); arm = bpy.data.objects.new('Ronin', ad); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in J.items():
    b = ad.edit_bones.new(n); b.head = h * SC; b.tail = t * SC
    if p: b.parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# materials
tex = geo.textures(512); getattr(mod, 'own_textures', lambda T: None)(tex); mats = {}; mod.build()
IM = {}
def image(n, a, data):
    if n in IM: return IM[n]
    im = bpy.data.images.new(n, a.shape[1], a.shape[0]); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; q = np.ones((*a.shape[:2], 4), np.float32); q[..., :3] = a if data else np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055); im.pixels.foreach_set(q.ravel()); im.pack(); IM[n] = im; return im
STR = {**dict(lame=2.2, wrap=1.6, straw=1.8, ito=1.8, hair=1.2), **getattr(mod, 'BUMP', {})}
for m in {p['mat'] for p in geo.PARTS}:
    mt = bpy.data.materials.new(m); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; mt.use_backface_culling = m not in getattr(mod, 'DOUBLE', ('coat', 'scarf', 'lame', 'iron', 'collar')); mats[m] = mt
    own = m; m = m.split('_')[-1]                                      # hat_rust is the rust of the hat: same picture, own switch
    mt.use_backface_culling = m not in getattr(mod, 'DOUBLE', ('coat', 'scarf', 'lame', 'iron', 'collar')); src = 'straw' if m == 'strawin' else m; bs.inputs['Metallic'].default_value = geo.METAL.get(m, 0)
    if src in tex:
        c, h, r = tex[src]; k = .35 if m == 'strawin' else 1; ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = image(m + '_c', c * k, False); nt.links.new(ti.outputs[0], bs.inputs['Base Color'])
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = STR.get(m, 1.) * 1.5; N = np.dstack([-gx * s, -gy * s, np.ones_like(h)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
        if m != 'blade':
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = image(m + '_n', N * .5 + .5, True); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
        if np.ptp(r) > .12:
            tr = nt.nodes.new('ShaderNodeTexImage'); tr.image = image(m + '_r', np.dstack([r * 0 + 1, r, r * 0 + 1]), True); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tr.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness'])
        else: bs.inputs['Roughness'].default_value = float(r.mean())
    else:
        c, me_, r, *em = geo.PLAIN[m]; bs.inputs['Specular IOR Level'].default_value = 0 if m == 'void' else .5; bs.inputs['Base Color'].default_value = (*c, 1); bs.inputs['Metallic'].default_value = me_; bs.inputs['Roughness'].default_value = r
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
bv = BVHTree.FromPolygons(VV.tolist(), FF); rg = np.random.default_rng(1); D = geo.nrm(rg.standard_normal((28, 3))); ao = np.ones(len(VV)); N = np.zeros(len(VV) * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
for i, (v, n) in enumerate(zip(VV, N)):
    d = geo.nrm(D + n * 1.02); o = Vector(v + n * .004); hit = 0
    for q in d:
        r = bv.ray_cast(o, Vector(q), .22)
        if r[0] is not None: hit += 1 - r[3] / .22
    ao[i] = 1 - .85 * hit / len(d)
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c4 = np.ones((len(VV), 4), np.float32); c4[:, :3] = (CO * np.clip(ao, .12, 1))[:, None]; ca.data.foreach_set('color', c4.ravel()); me.color_attributes.active_color = ca
if '--light' in sys.argv:                                                # the game's copy: each material thinned on its own, shading and weights carried over
    LI = getattr(mod, 'LIGHT', {}); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); obs = [o for o in sc.collection.objects if o.type == 'MESH']; tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); say = {}
    for o in obs:
        n = o.data.materials[o.data.polygons[0].material_index].name; k = LI.get(n, LI.get('*', .5)); a = tri(o); k = k if k <= 1 else k / a; bpy.context.view_layer.objects.active = o
        if k < 1: d = o.modifiers.new('D', 'DECIMATE'); d.ratio = k; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='D')
        say[n] = (a, tri(o))
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = 'RoninMesh'; me = ob.data; me.set_sharp_from_angle(angle=np.radians(50)); print('light', sum(b for _, b in say.values()), 'tris', say)
ob.parent = arm; ob.modifiers.new('Armature', 'ARMATURE').object = arm; print('mesh', len(VV), 'verts', round(time.time() - t0, 1), 's')
# animation
RL = {b.name: np.array(b.matrix_local) for b in ad.bones}; IRL = {n: np.linalg.inv(m) for n, m in RL.items()}; names = list(J); arm.animation_data_create()
for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
def T4(x, r, n): m = np.eye(4); m[:3, :3] = r; m[:3, 3] = (x - r @ J[n][0]) * SC; return m @ RL[n]
for clip, pr in zip(CL, sims):
    assert pr.wait() == 0; z = np.load(f'{TMP}/{clip}.npz'); fr = [(dict(zip(names, x)), dict(zip(names, r))) for x, r in zip(z['X'], z['R'])]; act = bpy.data.actions.new(clip); act.use_fake_user = True; slot = act.slots.new('OBJECT', 'Ronin'); ly = act.layers.new('L'); st = ly.strips.new(type='KEYFRAME'); bag = st.channelbag(slot, ensure=True)
    Q = {n: [] for n in names}; L = {n: [] for n in names}
    for X, R in fr:
        W = {n: T4(X[n], R[n], n) for n in names}
        for n in names:
            p = J[n][2]; loc = np.linalg.inv(IRL[p] @ RL[n]) @ (np.linalg.inv(W[p]) @ W[n]) if p else IRL[n] @ W[n]; q = Matrix(loc.tolist()).to_quaternion()
            if Q[n] and q.dot(Q[n][-1]) < 0: q.negate()
            Q[n].append(q.copy()); L[n].append(loc[:3, 3])
    f = np.arange(len(fr), dtype=np.float32)
    def curve(path, i, y, grp):
        fc = bag.fcurves.new(path, index=i); fc.keyframe_points.add(len(f)); co = np.empty(2 * len(f), np.float32); co[::2] = f; co[1::2] = y; fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * len(f)); fc.update()
    for n in names:
        for i in range(4): curve(f'pose.bones["{n}"].rotation_quaternion', i, [q[i] for q in Q[n]], n)
        l = np.array(L[n])
        if n in ('root', 'hips', 'sword') or np.ptp(l, axis=0).max() > 1e-4 or np.abs(l).max() > 1e-3:
            for i in range(3): curve(f'pose.bones["{n}"].location', i, l[:, i], n)
    arm.animation_data.action = act; arm.animation_data.action_slot = slot; tr = arm.animation_data.nla_tracks.new(); tr.name = clip; s = tr.strips.new(clip, 0, act); tr.mute = True
arm.animation_data.action = None
if '--blend' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT.replace('.glb', '.blend')))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=False, export_optimize_animation_size=True, export_vertex_color='ACTIVE', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_influence_nb=4, export_tangents=False)
print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', round(time.time() - t0, 1), 's')
