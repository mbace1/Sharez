// THE ROOM. Reads the run and draws it; never changes it. The table lies in the
// x-y plane exactly as table.js has it, z is up off the playfield.
import * as THREE from 'three';
import { T, buildTable } from './table.js?v=2';
import { VAULTS } from './data.js?v=2';
import { Post } from './post.js?v=2';
import { buildSkull, EYES, height } from './skull.js?v=2';
import * as A from './art.js?v=2';

const { MathUtils: M, Vector3: V3 } = THREE, TAU = Math.PI * 2, clamp = M.clamp;
const rnd = (a, b) => a + Math.random() * (b - a);
const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); };
const std = (color, metalness = 0, roughness = 0.5, o = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
const glow = (color, k = 1, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, ...o }); m.color.multiplyScalar(k); return m; };
const COINS = 460;

export class View {
  constructor(canvas, { low = false } = {}) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.shadowMap.enabled = !low; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
    this.low = low; this.sharp = 1; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#050109'); this.scene.fog = new THREE.Fog('#050109', 150, 330);
    this.camera = new THREE.PerspectiveCamera(36, 1, 5, 700); this.camera.up.set(0, 0.6, 0.8);
    this.post = new Post(r, !low); this.bed = new THREE.Group(); this.scene.add(this.bed);
    this.inset = [70, 0, 120, 0]; this.calm = false; this.time = 0; this.shake = 0; this.flash = 0; this.pop = 0; this.fade = 1; this.fadeTo = 1; this.lens = 'title'; this.mix = 0; this.drop = 0; this.door = 0;
    this.nudge = new THREE.Vector2(); this.mult = 1; this.pull = 0; this.dark = 0;
    this.env(); this.lights(); this.room(); this.cabinet(); this.setTable({}); this.setVault(0); this.parts(); this.resize();
  }

  // a little box of coloured lamps, for the steel to see itself in
  env() {
    const s = new THREE.Scene(), add = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#0b0414'); add(0, 6, 9, 9, 3, '#fff1d6', 9); add(-9, 0, 5, 3, 12, '#ff3aa8', 5); add(9, 0, 5, 3, 12, '#2ad8ff', 5); add(0, -9, 3, 12, 2, '#ffb347', 3); add(0, 10, -2, 14, 4, '#7a2cff', 2); add(3, 1, 10, 1.4, 1.4, '#ffffff', 26);
    const p = new THREE.PMREMGenerator(this.renderer); this.scene.environment = p.fromScene(s, 0.03).texture; this.scene.environmentIntensity = 0.55; p.dispose();
  }
  lights() {
    const s = this.scene; this.hemi = new THREE.HemisphereLight('#b9a4ff', '#1a0612', 0.5); s.add(this.hemi);
    const k = this.key = new THREE.DirectionalLight('#ffe8c8', 2.1); k.position.set(-66, 52, 92); k.target.position.set(2, 46, 0); k.castShadow = !this.low;
    Object.assign(k.shadow.camera, { left: -48, right: 48, top: 62, bottom: -58, near: 20, far: 230 }); k.shadow.mapSize.set(1536, 1536); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.12; k.shadow.radius = 3; s.add(k, k.target);
    const pt = (x, y, z, d) => { const p = new THREE.PointLight('#fff', 0, d, 1.6); p.position.set(x, y, z); s.add(p); return p; };
    this.lampL = pt(-50, 40, 44, 150); this.lampR = pt(54, 62, 44, 150); this.maw = pt(0, 46, 7, 60); this.hit = pt(0, 60, 8, 40); this.backLamp = pt(0, 126, 62, 170);
  }

  room() {
    const s = this.scene, stone = this.stone = std('#3a2a52', 0, 0.95);
    const [c, g] = A.mk(1024, 1024); g.fillStyle = '#0c0813'; g.fillRect(0, 0, 1024, 1024);
    for (let y = 0, r = 0; y < 1024; y += 128, r++) for (let x = r % 2 ? -110 : 0; x < 1024; x += 220) { const v = Math.random(); g.fillStyle = `hsl(265,8%,${34 + v * 22}%)`; g.beginPath(); g.roundRect(x + 5, y + 5, 210, 118, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 14, y + 7, 190, 5); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 9; i++) g.fillRect(x + rnd(10, 190), y + rnd(12, 100), rnd(3, 24), rnd(2, 6)); }
    stone.map = tex(c, { wrapS: 1000, wrapT: 1000 }); stone.map.repeat.set(3, 1.5); stone.bumpMap = stone.map; stone.bumpScale = 3;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(420, 210), stone); wall.position.set(2, 152, 40); wall.rotation.x = Math.PI / 2 - 0.12; s.add(wall);
    const sh = new THREE.Shape([[-210, -160], [210, -160], [210, 160], [-210, 160]].map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path([[-25, -121], [-25, -71], [25, -71], [25, -121]].map(p => new THREE.Vector2(...p))));
    const floor = new THREE.Mesh(new THREE.ShapeGeometry(sh), this.floorMat = std('#1b1026', 0.1, 0.6)); floor.position.set(2, 20, -46); s.add(floor); this.trap(stone);
    // the vault door
    const D = this.vault = new THREE.Group(); D.position.set(2, 148, 44); D.rotation.x = Math.PI / 2 - 0.12; s.add(D);
    const steel = std('#8d93a6', 0.9, 0.36), brass = std('#e2a032', 1, 0.3), black = std('#0b0810', 0.4, 0.6);
    const ring = (r, t, m, z) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 56), m); o.position.z = z; return o; };
    D.add(ring(38, 4.4, steel, 0)); this.beyond = new THREE.Mesh(new THREE.CircleGeometry(36, 48), glow('#fff2c0', 0)); this.beyond.position.z = 0.6; D.add(this.beyond);
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 10), brass); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(i * TAU / 16) * 38, Math.sin(i * TAU / 16) * 38, 4.4); D.add(b); }
    const hinge = this.hinge = new THREE.Group(); hinge.position.set(-35, 0, 3); D.add(hinge); const leaf = new THREE.Group(); leaf.position.x = 35; hinge.add(leaf);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(33.5, 34.5, 6, 56), steel); plate.rotation.x = Math.PI / 2; plate.position.z = 1; leaf.add(plate, ring(26, 1.2, brass, 4.4), ring(14, 0.8, black, 4.6));
    const [fc, fg] = A.mk(512, 512); fg.translate(256, 256); A.symbol(fg, 'skull', 0, 0, 190); this.badge = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: tex(fc), transparent: true, depthWrite: false, color: '#c9a6ff' })); this.badge.position.z = 4.8; leaf.add(this.badge);
    const wheel = this.wheel = new THREE.Group(); wheel.position.z = 8; for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.3, 20, 10), brass); o.position.y = 10; const p = new THREE.Group(); p.rotation.z = i * TAU / 5; p.add(o); const k = new THREE.Mesh(new THREE.SphereGeometry(2, 14, 10), brass); k.position.y = 20.5; p.add(k); wheel.add(p); } wheel.add(ring(15.5, 0.9, brass, 0)); leaf.add(wheel);
    // two columns with a lamp on each, and what other people left behind
    this.tubes = [];
    for (const x of [-66, 70]) { const p = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 150), stone); p.position.set(x, 128, 20); s.add(p); const l = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 62, 12), glow('#fff')); l.rotation.x = Math.PI / 2; l.position.set(x + (x < 0 ? 5 : -5), 116.5, 34); s.add(l); this.tubes.push(l); }
    const heap = this.heap = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.7, 1.7, 0.42, 14), std('#ffb52e', 1, 0.28), 620), o = new THREE.Object3D();
    for (let i = 0; i < 620; i++) { const sd = i % 2 ? 1 : -1, cx = sd * (i % 4 < 2 ? 58 : 84) + 2, cy = i % 4 < 2 ? 40 : 92, d = Math.sqrt(Math.random()) * 26, a = rnd(0, TAU); o.position.set(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 1.3, -45 + Math.max(0, 26 - d) * rnd(0.72, 0.8)); o.rotation.set(Math.PI / 2 + rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.6, 0.6)); o.updateMatrix(); heap.setMatrixAt(i, o.matrix); }
    s.add(heap);
  }

  // the hatch you stand on, and the shaft under it
  trap(stone) {
    const g = this.pit = new THREE.Group(); g.position.set(2, -76, -46); this.scene.add(g); const [c, q] = A.mk(256, 512); q.fillStyle = '#d9a013'; q.fillRect(0, 0, 256, 512); q.fillStyle = '#120a14'; for (let i = -4; i < 12; i += 2) { q.beginPath(); q.moveTo(0, i * 64); q.lineTo(256, i * 64 - 256); q.lineTo(256, i * 64 - 192); q.lineTo(0, i * 64 + 64); q.fill(); } q.fillStyle = '#4b4358'; q.fillRect(34, 34, 188, 444); q.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 48; y < 470; y += 24) for (let x = 46; x < 210; x += 24) q.fillRect(x, y, 13, 5); for (let i = 0; i < 260; i++) { q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(rnd(0, 256), rnd(0, 512), rnd(2, 12), rnd(1, 4)); }
    const m = std('#ffffff', 0.4, 0.5, { map: tex(c) }); this.leaves = [-1, 1].map(k => { const h = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(24.7, 49.6, 1.6), m); h.position.x = 25 * k; b.position.set(-12.35 * k, 0, -0.4); if (k > 0) b.rotation.z = Math.PI; h.add(b); g.add(h); return h; });
    const deep = this.deep = new THREE.Group(); deep.visible = false; g.add(deep); const wall = new THREE.Mesh(new THREE.CylinderGeometry(35.4, 35.4, 760, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a2438', roughness: 0.9, side: THREE.BackSide, map: stone.map.clone() })); wall.material.map.repeat.set(3, 11); wall.position.z = -380; deep.add(wall);
    const sky = this.sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(Math.PI), glow('#ffffff', 1, { fog: false })); sky.position.z = 210; deep.add(sky);   // the room, seen from under it
    for (let i = 1; i < 11; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(34.4, 0.7, 6, 4), glow('#ff2430', 2.4 * 0.86 ** i)); r.rotation.z = Math.PI / 4; r.position.z = -i * 58; deep.add(r); }
  }
  cabinet() {
    const g = this.box = new THREE.Group(); this.bed.add(g); const wood = this.wood = std('#25102f', 0.1, 0.62), trim = this.trim = std('#b9782a', 1, 0.36, { envMapIntensity: 0.8 });
    const add = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(4.6, 112, 30, -30.9, 42, -8, wood); add(4.6, 112, 30, 34.9, 42, -8, wood); add(1.1, 112, 0.8, -30.9, 42, 7.4, trim); add(1.1, 112, 0.8, 34.9, 42, 7.4, trim);
    // the arch and what is outside it
    const sh = new THREE.Shape(); sh.moveTo(-33.2, 60); sh.lineTo(-33.2, 102); sh.lineTo(37.2, 102); sh.lineTo(37.2, 60); sh.lineTo(32, 60); sh.lineTo(32, 66); sh.absarc(2, 66, 30, 0, Math.PI, false); sh.lineTo(-28, 60); sh.closePath();
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 6.4, bevelEnabled: false, curveSegments: 40 }), wood); top.castShadow = top.receiveShadow = true; g.add(top);
    const pts = [[-28, 3], [-28, 66]]; for (let i = 1; i <= 40; i++) pts.push([2 + 30 * Math.cos(Math.PI * (1 - i / 40)), 66 + 30 * Math.sin(Math.PI * (1 - i / 40))]); pts.push([32, 3]);
    const curve = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) curve.add(new THREE.LineCurve3(new V3(...pts[i], 6.8), new V3(...pts[i + 1], 6.8)));
    this.neon = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.42, 8), glow('#fff')); g.add(this.neon);
    // the sign over the arch
    const [c, q] = A.mk(1024, 300); A.logo(q, 512, 98, 17, { lines: ['BALL SLAYER'], glow: '#ff2a7a' }); this.sign = new THREE.Mesh(new THREE.PlaneGeometry(64, 18.75), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: true })); this.sign.position.set(2, 107.6, 15.5); this.sign.rotation.x = 0.95; g.add(this.sign);
    const back = add(70.4, 2, 23, 2, 110.6, 14.6, wood); back.rotation.x = -0.62; const lip = add(70.4, 1.2, 1.2, 2, 101.6, 7.6, trim);
    // the bottom: a steel apron with a trough for the balls you still have
    const ap = add(70.4, 19, 5, 2, -7.6, 2.2, this.apron = std('#191022', 0.7, 0.34)); ap.receiveShadow = true; add(70.4, 0.8, 0.8, 2, 2, 5, trim); add(70.4, 0.8, 0.8, 2, -17, 5, trim);
    add(33, 2.9, 0.4, -6, -3, 4.75, std('#05010a', 0.2, 0.8)); add(33.6, 0.4, 1, -6, -4.6, 5, trim); add(33.6, 0.4, 1, -6, -1.4, 5, trim);
    this.rack = this.steelBalls(14); g.add(this.rack);
    // the plunger
    const p = this.plunger = new THREE.Group(); p.position.set(30, 0, 1.6); const st = std('#dfe6f2', 1, 0.16); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 12), st), knob = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), std('#ff2a5a', 0.1, 0.25)), head = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 16), st); rod.position.y = -3; knob.position.set(0, -11, 4.6); head.position.y = 4.4; const rod2 = rod.clone(); rod2.position.set(0, -9, 3.6); rod2.scale.y = 0.4; p.add(rod, rod2, knob, head); g.add(p);
    const coil = []; for (let i = 0; i <= 90; i++) coil.push(new V3(Math.cos(i * 0.62) * 1.1, i / 90 * 5.4, Math.sin(i * 0.62) * 1.1)); this.coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 180, 0.17, 6), st); this.coil.position.set(30, -1.6, 1.6); g.add(this.coil);
  }
  steelBalls(n) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(T.R, 22, 16), this.steel ??= std('#f4f7ff', 1, 0.07, { envMapIntensity: 2.1 }), n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.castShadow = true; m.frustumCulled = false; m.count = 0; return m; }

  // walls, nails, bumpers: read off the table's own shapes, so what you see is what a ball hits
  setTable(mods) {
    if (this.set) { this.bed.remove(this.set); this.set.traverse(o => o.geometry?.dispose()); }
    const L = this.L = buildTable(mods), g = this.set = new THREE.Group(); this.bed.add(g); this.mods = mods;
    const chrome = this.chrome ??= std('#c9d3e8', 1, 0.18), rubber = this.rubber ??= glow('#ff3a90', 1.4), dark = this.darkMat ??= std('#1a0d26', 0.5, 0.35);
    const bar = (s, r, z, h, m) => { const dx = s.bx - s.ax, dy = s.by - s.ay, n = Math.hypot(dx, dy), sh = new THREE.Shape(); sh.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5); sh.absarc(n, 0, r, -Math.PI / 2, Math.PI / 2); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 }), m); o.position.set(s.ax, s.ay, z); o.rotation.z = Math.atan2(dy, dx); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    this.targets = []; this.slings = []; this.teeth = [];
    for (const s of L.segs) {
      if (s.kind === 'guide' || s.kind === 'plug') { bar(s, s.r, 0, 2.6, s.kind === 'plug' ? rubber : dark); bar(s, s.r * 0.55, 2.6, 0.5, chrome); }
      if (s.kind === 'post') { bar(s, s.r, 0, 2.4, dark); bar(s, s.r * 0.6, 2.4, 0.6, chrome); }
      if (s.kind === 'gate') this.gate = bar(s, 0.16, 1, 2.2, chrome);
      if (s.kind === 'sling') { const o = bar(s, 0.45, 0.7, 1.4, glow('#ff3a90', 1.3)); this.slings[s.id] = o; o.lit = 0; const sg = Math.sign(s.ax), sh = new THREE.Shape(); sh.moveTo(20.6 * sg, 33); sh.lineTo(20.6 * sg, 24.6); sh.lineTo(14 * sg, 20.9); sh.closePath(); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.3, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2 }), dark); b.castShadow = true; g.add(b); const [c, q] = A.mk(128, 128); A.symbol(q, 'sword', 64, 64, 56); const d = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true })); d.position.set(18.7 * sg, 26.6, 2.75); d.rotation.z = -0.2 * sg; g.add(d); }
      if (s.kind === 'target') { const o = bar(s, 0.45, 0, 3.2, std('#ffffff', 0.1, 0.4, { emissive: '#ffffff', emissiveIntensity: 0.6 })); this.targets[s.id] = o; }
    }
    { const w = { ax: 28, ay: 3, bx: 28, by: 71 }; bar(w, 0.35, 0, 5.6, dark); bar(w, 0.2, 5.6, 0.5, chrome); }
    const o = new THREE.Object3D(), n = L.pins.length, brass = std('#ffd27a', 1, 0.2); const nails = this.nails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.38, 3.2, 10), brass, n), heads = this.heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 12, 8), std('#ffffff', 0.9, 0.2, { emissive: '#000' }), n); heads.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    this.nailHot = new Float32Array(n); L.pins.forEach((p, i) => { o.rotation.set(Math.PI / 2, 0, 0); o.scale.setScalar(1); if (p.r > 0.6) o.scale.set(2.3, 1, 2.3); o.position.set(p.x, p.y, 1.6); o.updateMatrix(); nails.setMatrixAt(i, o.matrix); o.position.z = 3.2; o.updateMatrix(); heads.setMatrixAt(i, o.matrix); }); nails.castShadow = true; g.add(nails, heads);
    this.bumpers = L.bumpers.map((p, i) => {
      const b = new THREE.Group(); b.position.set(p.x, p.y, 0); const base = new THREE.Mesh(new THREE.CylinderGeometry(p.r + 0.5, p.r + 0.9, 0.7, 28), dark), post = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.86, p.r * 0.94, 2.6, 28), this.bumpGlass = std('#ffffff', 0, 0.3, { emissive: '#fff', emissiveIntensity: 0.5 }).clone()), ring = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.34, 10, 32), glow('#fff')), cap = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.66, p.r * 1.08, 1, 28), dark);
      base.rotation.x = post.rotation.x = cap.rotation.x = Math.PI / 2; base.position.z = 0.35; post.position.z = 1.8; ring.position.z = 1.7; cap.position.z = 3.7; const [c, q] = A.mk(256, 256); A.symbol(q, 'coin', 128, 128, 150); const face = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.9, 28), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true })); face.position.z = 4.24;
      for (const m of [base, post, cap]) m.castShadow = true; b.add(base, post, ring, cap, face); g.add(b); return { g: b, ring, cap, face, post, hot: 0, hue: i % 2 };
    });
    // flippers
    const F = T.FLIP, len = F.len * (mods.short ? 0.84 : 1) * (mods.long ? 1.1 : 1);
    this.bats = [-1, 1].map(side => { const sh = new THREE.Shape(), a = Math.acos((F.r0 - F.r1) / len); sh.absarc(0, 0, F.r0, a, TAU - a); sh.absarc(len, 0, F.r1, -a, a); const p = new THREE.Group(); p.position.set(F.x * side, F.y, 0.5); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 2, curveSegments: 14 }), this.batMat ??= std('#fff4dc', 0.05, 0.3)); const sh2 = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 14 }), rubber); sh2.position.z = 0.5; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 16), chrome); cap.rotation.x = Math.PI / 2; cap.position.z = 2.3; b.castShadow = true; p.add(b, sh2, cap); g.add(p); return p; });
  }

  // the head, the balls, the coins in the air: made once
  parts() {
    const g = this.bed; this.head = new THREE.Group(); g.add(this.head);
    const bone = this.bone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 }), sk = new THREE.Mesh(buildSkull(), bone); sk.castShadow = sk.receiveShadow = true; this.head.add(sk);
    const strip = A.reelStrip(); this.eyes = EYES.map(([x, y, r], i_) => { const t = tex(strip.cloneNode ? strip : strip, { wrapT: 1000 }); t.repeat.set(1, 1 / A.REEL.length); const m = new THREE.Mesh(new THREE.CircleGeometry(r + 0.1, 32), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, i_ === 1 ? 4.4 : 3.9); m.rotation.x = 0.42; const lid = new THREE.Mesh(new THREE.TorusGeometry(r + 0.12, 0.26, 8, 36), glow('#ffc52e', 1)); lid.position.set(x, y, i_ === 1 ? 4.6 : 4.1); lid.rotation.x = 0.42; this.head.add(m, lid); return { m, t, lid, at: 0, v: 0, hot: 0, face: 'skull', on: false }; });
    this.eyes.forEach((e, i) => { e.at = A.REEL.indexOf(i === 1 ? 'eye' : 'skull'); });
    // horns, a gold crown rim, and teeth that drop out of the way
    const horn = std('#2a1730', 0.3, 0.35); for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new V3(10.4 * s, 72, 3), new V3(13.2 * s, 74.5, 5.4), new V3(14 * s, 78, 8), new V3(11.6 * s, 81, 10.4)]), geo = new THREE.TubeGeometry(c, 22, 1.5, 12), p = geo.attributes.position, q = new V3(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 13) / 22; c.getPoint(u, q); const k = 1 - u * 0.93; p.setXYZ(i, q.x + (p.getX(i) - q.x) * k, q.y + (p.getY(i) - q.y) * k, q.z + (p.getZ(i) - q.z) * k); } geo.computeVertexNormals(); const h = new THREE.Mesh(geo, horn); h.castShadow = true; this.head.add(h); }
    const cup = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.42, 10, 32), this.cupMat = glow('#ffc52e', 1.4)); cup.position.set(0, 76.2, 1.9); g.add(cup); this.cup = cup; const pit = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshBasicMaterial({ color: '#080005' })); pit.position.set(0, 76.2, 0.35); g.add(pit);
    this.throat = new THREE.Mesh(new THREE.PlaneGeometry(13, 7), this.throatMat = glow('#ff2a1a', 0.2)); this.throat.position.set(0, 53, 0.25); g.add(this.throat);
    const gold = std('#ffc23d', 1, 0.24), iv = std('#fff3dd', 0, 0.35); this.fangs = [];
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.56, big = i === 1 || i === 7, t = new THREE.Mesh(new THREE.ConeGeometry(big ? 1.05 : 0.82, big ? 4.2 : 3, 4), big || i === 4 ? gold : iv); t.rotation.set(0, Math.PI / 4, Math.PI); const p = new THREE.Group(); p.position.set(x, 50.7 - (big ? 0.9 : 0.3) + Math.abs(x) * 0.12, 2.4); p.add(t); t.castShadow = true; g.add(p); this.fangs.push(p); }
    // inserts: lit from the run
    const put = (kind, text, x, y, w, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: tex(A.insert(kind, text)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, 0.12); m.rotation.z = rot; g.add(m); return m; };
    this.laneLamps = [-6, 0, 6].map(x => put('arrow', '', x, 83.5, 2.7, Math.PI)); this.letters = [...'SLAYER'].map((c, i) => put('letter', c, (i < 3 ? -1 : 1) * 23.1, 45.4 - (i % 3) * 4, 3.9)); this.knocks = [0, 1, 2, 3].map(i => put('dot', '', (i - 1.5) * 2.5, 44.6 - (i % 3 ? 0.4 : 0), 1.7));
    this.orbits = [-1, 1].map(s => put('arrow', '', 25 * s, 56, 3.2, 0));
    this.balls = this.steelBalls(T.MAX); g.add(this.balls);
    const [bc, bg] = A.mk(64, 64), f = bg.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = f; bg.fillRect(0, 0, 64, 64);
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: tex(bc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), T.MAX); this.blobs.frustumCulled = false; g.add(this.blobs);
    const [tc, tg] = A.mk(16, 128), lf = tg.createLinearGradient(0, 0, 0, 128); lf.addColorStop(0, 'rgba(255,255,255,.95)'); lf.addColorStop(1, 'rgba(255,255,255,0)'); tg.fillStyle = lf; tg.fillRect(3, 0, 10, 128);
    this.trails = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ map: tex(tc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#fff' }), T.MAX); this.trails.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(T.MAX * 3).fill(1), 3); this.trails.frustumCulled = false; g.add(this.trails);
    // coins in the air
    this.coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.15, 1.15, 0.3, 14), std('#ffbe3a', 1, 0.2, { emissive: '#5a2a00', emissiveIntensity: 0.6 }), COINS); this.coins.frustumCulled = false; this.scene.add(this.coins); this.air = Array.from({ length: COINS }, () => ({ live: 0 })); this.nextCoin = 0;
    this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.sparks = []; const [sc, sg] = A.mk(128, 128), rf = sg.createRadialGradient(64, 64, 20, 64, 64, 63); rf.addColorStop(0, 'rgba(255,255,255,0)'); rf.addColorStop(0.75, 'rgba(255,255,255,.9)'); rf.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = rf; sg.fillRect(0, 0, 128, 128); const rt = tex(sc);
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; g.add(m); this.sparks.push({ m, t: 1 }); }
    this.spark = 0;
  }

  setVault(d) {
    const v = VAULTS[Math.min(d, VAULTS.length - 1)]; this.d = d; if (this.fieldMesh) { this.bed.remove(this.fieldMesh); this.fieldMesh.material.map.dispose(); this.fieldMesh.geometry.dispose(); }
    const F = A.FIELD, m = this.fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(F.x1 - F.x0, F.y1 - F.y0), std('#c9c2d6', 0, 0.78, { map: tex(A.field(v.hue, v.two)), envMapIntensity: 0.12 })); m.position.set(2, 49, 0); m.receiveShadow = true; this.bed.add(m);
    this.a = new THREE.Color().setHSL(v.hue / 360, 0.95, 0.6); this.b = new THREE.Color().setHSL(v.two / 360, 0.95, 0.58);
    this.neon.material.color.copy(this.b).multiplyScalar(1.3); this.lampL.color.copy(this.a); this.lampR.color.copy(this.b); this.backLamp.color.copy(this.a); this.tubes.forEach((t, i) => t.material.color.copy(i ? this.a : this.b).multiplyScalar(2.2));
    this.stone.color.setHSL(v.hue / 360, 0.42, 0.42); this.wood.color.setHSL(v.hue / 360, 0.55, 0.085); this.door = 0;
  }

  // ── small loud things ──
  ring(x, y, color, size = 6) { const s = this.sparks[this.spark = (this.spark + 1) % this.sparks.length]; s.t = 0; s.size = size; s.m.position.set(x, y, 3); s.m.material.color.set(color).multiplyScalar(1.6); s.m.visible = true; }
  toss(x, y, z, vx, vy, vz, delay = 0) { const c = this.air[this.nextCoin = (this.nextCoin + 1) % COINS]; Object.assign(c, { live: 1, x, y, z, vx, vy, vz, wait: delay, a: rnd(0, 6), w: rnd(-14, 14), k: rnd(0.8, 1.15) }); }
  burst(x, y, n, k = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(6, 26) * k; this.toss(x, y, 4, Math.cos(a) * v, Math.sin(a) * v - 8, rnd(22, 52) * k, i * 0.004); } }
  fountain(n) { for (let i = 0; i < n; i++) { this.toss(rnd(-5, 5), rnd(46, 53), 6, rnd(-34, 34), rnd(-46, 26), rnd(46, 138), i * 0.0068); this.air[this.nextCoin].k = rnd(1.1, 1.9); } }
  kick(s) { this.shake = Math.min(1.2, this.shake + s); }

  // ── the lens ── every view is a set of points that must fit the free part of the glass
  resize(sharp = this.sharp) {
    this.sharp = sharp; const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, this.low ? 0.5 : 2) * sharp; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.W = w; this.H = h; this.post.size(Math.round(w * dpr), Math.round(h * dpr)); this.fitted = null;
  }
  insets(...i) { if (i.some((v, k) => Math.abs(v - this.inset[k]) > 1)) { this.inset = i; this.fitted = null; } }
  fit() {
    const cam = this.camera, tall = this.H > this.W * 1.05, [t, r, b, l] = this.inset, w = Math.max(60, this.W - l - r), h = Math.max(60, this.H - t - b), slant = tall ? 0.56 : 0.8;
    const P = [[-33, tall ? -1 : -6, 5], [37, tall ? -1 : -6, 5], [-33, 60, 7], [37, 60, 7], [-33, 102, 7], [37, 102, 7], [-30, 111, 22], [34, 111, 22]].map(p => new V3(...p)), q = new V3(), look = new V3(2, 47, 0), dir = new V3(0, -Math.sin(slant), Math.cos(slant));
    cam.clearViewOffset(); cam.aspect = this.W / this.H; cam.fov = tall ? 34 : 30; cam.up.set(0, 1, 0.4); cam.updateProjectionMatrix(); let lo = 60, hi = 900, box;
    for (let i = 0; i < 22; i++) { const d = (lo + hi) / 2; cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); box = [9, -9, 9, -9]; for (const p of P) { q.copy(p).project(cam); box = [Math.min(box[0], q.x), Math.max(box[1], q.x), Math.min(box[2], q.y), Math.max(box[3], q.y)]; } if ((box[1] - box[0]) * this.W / 2 <= w && (box[3] - box[2]) * this.H / 2 <= h) hi = d; else lo = d; }
    const cx = (box[0] + box[1]) / 4 * this.W + this.W / 2, cy = this.H / 2 - (box[2] + box[3]) / 4 * this.H; this.scene.fog.near = hi + 40; this.scene.fog.far = hi + 260; this.fitted = { look, dir, d: hi, ox: cx - (l + w / 2), oy: cy - (t + h / 2) };
  }
  // where a point of the table is on the glass, for words that belong to it
  at(x, y, z = 4) { const p = new V3(x, y, z).project(this.camera); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * this.H]; }

  update(run, dt, power = 0) {
    this.time += dt; const T0 = this.time, t = run.table, o = this.o, fever = run.feverT > 0, play = run.phase === 'play', calm = this.calm;
    // balls
    const n = t.balls.length; this.balls.count = this.blobs.count = this.trails.count = n;
    t.balls.forEach((b, i) => {
      o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(b.x, b.y, T.R + 0.1); o.updateMatrix(); this.balls.setMatrixAt(i, o.matrix); this.balls.setColorAt(i, this.c.set(b.gold ? '#ffb01e' : b.last ? '#ff6a8a' : '#ffffff')); o.position.set(b.x + 0.7, b.y - 0.7, 0.16); o.updateMatrix(); this.blobs.setMatrixAt(i, o.matrix);
      const v = Math.hypot(b.vx, b.vy), hot = clamp((v - 26) / 90, 0, 1); o.position.set(b.x, b.y, 1.7); o.rotation.set(0, 0, Math.atan2(-b.vx, b.vy)); o.scale.set(1.9, Math.max(0.01, v * 0.075), 1); o.updateMatrix(); this.trails.setMatrixAt(i, o.matrix); this.trails.setColorAt(i, this.c.copy(b.gold ? this.c.set('#ffb01e') : i % 2 ? this.a : this.b).multiplyScalar(hot * (calm ? 0.5 : 1.3)));
    });
    for (const m of [this.balls, this.blobs, this.trails]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    // what is left in the trough
    this.rack.count = Math.min(14, play ? run.mag : 0); for (let i = 0; i < this.rack.count; i++) { o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(9 - i * 2.42, -3, 5.6); o.updateMatrix(); this.rack.setMatrixAt(i, o.matrix); this.rack.setColorAt(i, this.c.set(run.has('gold') && (run.shots + i + 1) % 4 === 0 ? '#ffb01e' : '#fff')); } this.rack.instanceMatrix.needsUpdate = true; if (this.rack.instanceColor) this.rack.instanceColor.needsUpdate = true;
    this.plunger.position.y = -this.pull * 5; this.coil.scale.y = 1 - this.pull * 0.42; this.coil.position.y = -1.6 - this.pull * 3; this.pull += (power - this.pull) * Math.min(1, dt * (power < this.pull ? 40 : 16));
    t.flippers.forEach((f, i) => { this.bats[i].rotation.z = f.side < 0 ? f.a : Math.PI - f.a; });
    // the eyes turn, and stop where the run says
    this.eyes.forEach((e, i) => {
      const s = run.spin, going = s && s.n <= i, want = A.REEL.indexOf(run.faces[i]), N = A.REEL.length; if (going) { e.v = s.reach && i === 2 && s.n === 2 ? M.lerp(16, 3.2, clamp((s.t - s.stops[1]) / (s.stops[2] - s.stops[1]), 0, 1)) : 15; e.at = (e.at + e.v * dt) % N; } else { let d = ((want - e.at) % N + N) % N; if (d > N / 2 && e.v < 1) d -= N; e.v = 0; e.at = (e.at + d * Math.min(1, dt * 16) + N) % N; }
      e.t.offset.y = 1 - (e.at + 1) / N; e.hot = Math.max(0, e.hot - dt * 1.6); const k = 0.75 + e.hot * 1.6 + (run.won === i ? 1 : 0) + (going ? 0.35 : 0); e.m.material.color.setScalar(k); e.lid.material.color.set(A.HUES[run.faces[i]]).multiplyScalar(going ? 0.5 + 0.5 * Math.sin(T0 * 30 + i) : 0.7 + e.hot * 2.4);
    });
    // the jaws
    this.jaw = M.lerp(this.jaw ?? 0, t.jaws ? 1 : 0, 1 - Math.exp(-dt * 14)); const J = this.jaw; this.head.position.z = J * 2.4; this.head.position.y = J * 0.8 + (calm ? 0 : Math.sin(T0 * 1.3) * 0.05); this.head.rotation.x = J * 0.045; this.fangs.forEach((f, i) => { f.position.z = 2.4 + J * 4.2; f.rotation.x = -J * 0.9; if (this.bite > 0) f.position.y += 0; }); this.throatMat.color.set('#ff3a14').multiplyScalar(0.14 + J * (1.5 + Math.sin(T0 * 14) * 0.4)); this.maw.color.set('#ff4a1a'); this.maw.intensity = 120 + J * 800;
    this.cupMat.color.set('#ffc52e').multiplyScalar(0.9 + 0.5 * Math.sin(T0 * 4)); for (const e of this.eyes) e.lid.scale.setScalar(1);
    // lamps
    const lamp = (m, on, c, k = 1.7) => m.material.color.copy(c).multiplyScalar(on ? k : 0.2); this.laneLamps.forEach((m, i) => lamp(m, run.lit[i], this.b)); this.letters.forEach((m, i) => lamp(m, !t.L.targets[i].up, this.c2 ??= new THREE.Color('#ffc52e'), 1.9)); this.knocks.forEach((m, i) => { m.visible = i < run.knocks; lamp(m, i < run.knock, this.c3 ??= new THREE.Color('#ff3b30'), 2); }); this.orbits.forEach((m, i) => lamp(m, play && Math.sin(T0 * 5 + i * 3) > 0, this.a, 1.1));
    this.targets.forEach((m, i) => { const up = t.L.targets[i].up; m.position.z += ((up ? 0 : -3.4) - m.position.z) * Math.min(1, dt * 22); m.material.emissive.copy(this.c2); m.material.color.copy(this.c2); m.material.emissiveIntensity = up ? 0.75 : 0.1; });
    this.slings.forEach(m => { m.lit = Math.max(0, m.lit - dt * 5); m.material.color.copy(this.a).multiplyScalar(0.8 + m.lit * 3); });
    this.bumpers.forEach((b, i) => { b.hot = Math.max(0, b.hot - dt * 4.5); const c = b.hue ? this.a : this.b, idle = 0.55 + 0.25 * Math.sin(T0 * 3 + i * 1.6); b.ring.material.color.copy(c).multiplyScalar(idle + 0.6 + b.hot * 3.4); b.post.material.emissive.copy(c); b.post.material.emissiveIntensity = idle * 0.7 + b.hot * 2.6; const k = 1 + b.hot * 0.16; b.ring.scale.set(1 + b.hot * 0.1, 1 + b.hot * 0.1, 1); b.cap.position.z = 3.7 - b.hot * 0.9; b.face.position.z = 4.24 - b.hot * 0.9; b.face.material.color.setScalar(0.85 + b.hot * 1.3); b.face.rotation.z = Math.sin(T0 * 0.7 + i) * 0.2; });
    let hotN = false; for (let i = 0; i < this.nailHot.length; i++) { if (this.nailHot[i] > 0) { this.nailHot[i] = Math.max(0, this.nailHot[i] - dt * 4); hotN = true; } this.heads.setColorAt(i, this.c.set('#ffd27a').lerp(this.b, Math.min(1, this.nailHot[i])).multiplyScalar(1 + this.nailHot[i] * 5)); } if (hotN || !this.nd) { this.heads.instanceColor.needsUpdate = true; this.nd = true; }
    for (const s of this.sparks) if (s.t < 1) { s.t += dt * 3.4; const k = 1 - (1 - Math.min(1, s.t)) ** 2; s.m.scale.setScalar(1 + s.size * 2 * k); s.m.material.opacity = Math.max(0, 1 - s.t); if (s.t >= 1) s.m.visible = false; }
    // coins
    this.air.forEach((c, i) => { if (!c.live) { o.scale.setScalar(0.0001); o.position.set(0, 0, -200); } else { if (c.wait > 0) { c.wait -= dt; o.scale.setScalar(0.0001); } else { c.vz -= 92 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; const in_ = Math.abs(c.x - 2) < 31 && c.y > -14 && c.y < 97; if (c.z < 0.6 && in_ && c.vz < 0) { c.z = 0.6; c.vz *= -0.38; c.vx *= 0.7; c.vy = c.vy * 0.7 - 14; if (Math.abs(c.vz) < 5) c.vy -= 90 * dt; } if (c.z < -60) c.live = 0; o.scale.setScalar(c.k); } o.position.set(c.x, c.y, c.z); o.rotation.set(c.a, c.a * 0.7, c.a * 0.3); } o.updateMatrix(); this.coins.setMatrixAt(i, o.matrix); }); this.coins.instanceMatrix.needsUpdate = true;
    // light and lens
    this.dark += ((run.phase === 'play' && run.rule?.id === 'dark' ? 1 : 0) - this.dark) * Math.min(1, dt * 3); const D = 1 - this.dark * 0.93, beat = fever && !calm ? 0.5 + 0.5 * Math.sin(T0 * 13) : 0;
    this.key.intensity = (1.75 + beat * 0.5) * D; this.hemi.intensity = 0.34 * D; this.scene.environmentIntensity = 0.42 * (0.35 + 0.65 * D); this.lampL.intensity = (900 + beat * 1300) * D; this.lampR.intensity = (900 + (1 - beat) * (fever ? 1300 : 0)) * D; this.backLamp.intensity = 1700 * (0.3 + 0.7 * D); this.hit.intensity = Math.max(0, this.hit.intensity - dt * 9000); this.fieldMesh.material.color.setScalar(0.95 * (0.12 + 0.88 * D)); this.bone.color.setScalar(0.2 + 0.5 * D);
    if (fever) this.neon.material.color.setHSL((T0 * 0.8) % 1, 1, 0.6).multiplyScalar(2.4); else this.neon.material.color.copy(this.b).multiplyScalar(1.3);
    this.shake = Math.max(0, this.shake - dt * 2.6); this.flash = Math.max(0, this.flash - dt * 2.4); this.fade += clamp(this.fadeTo - this.fade, -dt * 1.8, dt * 1.8); if (!this.fitted) this.fit(); this.shoot(run, dt);
  }
  shoot(run, dt) {
    const F = this.fitted, cam = this.camera, T0 = this.time, e = 1 - Math.exp(-dt * 3.2), calm = this.calm;
    // three places to stand: the table, the door at the end of it, and a look around from the title
    const to = this.lens === 'door' ? 1 : 0, E = this.snap ? 1 : e; this.mix += (to - this.mix) * E; this.near = (this.near ?? 1) + ((this.lens === 'title' ? 1 : 0) - (this.near ?? 1)) * E; const k = this.mix, d = F.d * (1 - k * 0.12), look = new V3().copy(F.look).lerp(new V3(2, 146, 40), k), dir = new V3().copy(F.dir).lerp(new V3(0, -0.985, 0.17), k).normalize();
    const n = this.near, tall = this.H > this.W * 1.05; if (n > 0.001) { dir.lerp(new V3(calm ? 0.1 : Math.sin(T0 * 0.3) * 0.26, -0.74, 0.66), n).normalize(); look.lerp(new V3(0, tall ? 58 : 60, 2), n); }
    const j = calm ? 0 : this.shake ** 2 * 1.5; cam.position.copy(look).addScaledVector(dir, M.lerp(k > 0.02 ? M.lerp(d, tall ? 300 : 170, k) : d, tall ? 122 : 86, n)); cam.position.x += Math.sin(T0 * 67) * j; cam.position.y += Math.cos(T0 * 59) * j; look.x += Math.sin(T0 * 67) * j * 0.6;
    cam.up.set(0, 1 - k, 0.4 + k * 0.6).normalize(); cam.lookAt(look); const q = (1 - k) * (1 - n); cam.setViewOffset(this.W, this.H, F.ox * q + n * (tall ? 0 : this.W * 0.2), F.oy * q + n * (tall ? this.H * 0.14 : -this.H * 0.02), this.W, this.H); cam.updateMatrixWorld(); this.snap = false;
    // not enough: the eye goes to the hatch, the hatch goes, and you go after it, looking up
    const f = this.drop, ez = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }; this.deep.visible = f > 0; this.sky.material.color.copy(this.a).lerp(this.b, 0.25).multiplyScalar(1.5); this.leaves.forEach((h, i) => { h.rotation.y = (i ? 1 : -1) * -1.52 * Math.min(1, Math.max(0, f - 1) / 0.2) ** 2; });
    if (f > 0) { const a = ez(f / 0.85), u = Math.max(0, f - 1.12); cam.clearViewOffset(); cam.position.lerp(new V3(2, -76, 96), a); cam.quaternion.slerp(new THREE.Quaternion(), a); cam.position.z -= 400 * u * u; if (u > 0) cam.rotation.set(Math.PI * ez((u - 0.42) / 0.5), 0, Math.sin(u * 3) * 0.16); cam.updateMatrixWorld(); }
    // the door
    this.hinge.rotation.y = -this.door * 1.9; this.wheel.rotation.z = -this.doorTurn * 5 || 0; this.beyond.material.color.set('#ffe9b0').multiplyScalar(this.door * 2.6);
  }
  render() { this.post.render(this.scene, this.camera, { split: this.calm ? 0 : Math.min(1.4, this.shake * 0.8), flash: this.flash ** 2 * (this.calm ? 0.2 : 1.1), fade: this.fade }); }
}
