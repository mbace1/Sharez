// LEVEL LOOK — how a World Tour level is drawn on a desktop and on a phone, from its data alone.
//
// Grey box in the game's own materials: every part list (parts.js) becomes one mesh lit by the
// same light table as the canyon, scattered things are instanced a reach at a time, and set
// pieces are put wherever pieces.js says they are. It knows no level by name. Compatible draws
// the same lists in level-lite.js.
//
// A level may bring a drawing of its own (`look: () => import('./<id>-look.js?v=60')`, manual in LOOKS.md).
// What it draws is drawn instead, at the same place every frame; what it leaves out stays as it is here.
import * as THREE from '../vendor/three.module.min.js';
import { placed, quat } from './parts.js?v=60';
import { Buf, boulder, leafMat, rockMat, toned, ridges, ridgeMat, U, UNI } from './gorge.js?v=60';
import { LookKit, CARVE } from './look-kit.js?v=60';
import { ropeTree } from './rope-tree.js?v=60';
import { PoolLook } from './pool-look.js?v=60';

// ── fetching a level's own drawing ─────────────────────────────────────────
const LOOKS = new Map(), COMING = new Map(), PATIENCE = 8000;
/** the drawing of this river, if it has one and it is here */
export const lookOf = R => LOOKS.get(R.id) || null;
/** is there nothing left to wait for? Asking starts the fetch */
export const lookReady = R => !R.level?.look || LOOKS.has(R.id) || (fetchLook(R), false);
/** it never fails: no drawing in time means the simple one, and the next river gets it if it came late */
export function fetchLook(R) {
  if (!R.level?.look || LOOKS.get(R.id)) return Promise.resolve();
  if (!COMING.has(R.id)) COMING.set(R.id, Promise.race([
    Promise.resolve().then(() => R.level.look()).then(m => { LOOKS.set(R.id, m); }),
    new Promise((_, no) => setTimeout(() => no(Error('took too long')), PATIENCE)),
  ]).catch(e => { if (!LOOKS.get(R.id)) { console.warn('Tooberz draws ' + R.id + ' the simple way:', e); LOOKS.set(R.id, null); } COMING.delete(R.id); }));
  return COMING.get(R.id);
}
/** something of a level's own drawing: if it breaks, the simple one is drawn */
const tryLook = (what, f) => { try { return f(); } catch (e) { console.warn('Tooberz look, ' + what + ':', e); return undefined; } };

const C = new THREE.Color(), C2 = new THREE.Color(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const SHAPE = {
  box: () => new THREE.BoxGeometry(2, 2, 2), ball: fine => new THREE.IcosahedronGeometry(1, fine ? 2 : 1),
  cyl: (fine, top = 1) => new THREE.CylinderGeometry(top, 1, 2, fine ? 10 : 7), cone: (fine, top, four) => new THREE.ConeGeometry(four ? Math.SQRT2 : 1, 2, four ? 4 : fine ? 9 : 6),
};
/** a list of parts as one geometry, colours baked in, darker toward the foot */
function merged(parts, fine) { return joined([[parts, fine]]); }
/** and several lists as one, each where its matrix puts it: [[parts, fine, matrix]] */
function joined(lists) {
  const pos = [], nor = [], col = [], idx = []; let n = 0;
  for (const [parts, fine, place] of lists) for (const p of parts) {
    const g = (SHAPE[p.k] || SHAPE.box)(fine, p.top, p.four), a = g.attributes.position, b = g.attributes.normal; C.set(p.c);
    M.compose(V.set(p.x, p.y, p.z), Q.set(p.q.x, p.q.y, p.q.z, p.q.w), S.set(p.sx, p.sy, p.sz)); if (place) M.premultiply(place);
    const N = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < a.count; i++) {
      const k = p.glow ? 1 : .9 + .1 * a.getY(i);
      V.fromBufferAttribute(a, i).applyMatrix4(M); pos.push(V.x, V.y, V.z); V.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); nor.push(V.x, V.y, V.z); col.push(C.r * k, C.g * k, C.b * k);
    }
    if (g.index) for (const i of g.index.array) idx.push(n + i); else for (let i = 0; i < a.count; i++) idx.push(n + i);
    n += a.count; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
function board(p) {
  const w = 512, h = Math.max(64, Math.round(w * p.sy / p.sx)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = p.c; g.fillRect(0, 0, w, h); g.fillStyle = p.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = h * .72; do g.font = `900 ${px}px "Arial Rounded MT Bold", system-ui, sans-serif`; while (g.measureText(p.text).width > w * .9 && (px *= .92));
  g.fillText(p.text, w / 2, h * .54);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(p.sx * 2, p.sy * 2), new THREE.MeshBasicMaterial({ map: t, color: p.glow ? '#ffffff' : '#c9c9c9' }));
  Q.set(p.q.x, p.q.y, p.q.z, p.q.w); m.quaternion.copy(Q); m.position.set(p.x, p.y, p.z).add(V.set(0, 0, p.sz + .02).applyQuaternion(Q));
  return m;
}

/** The drawn ground is the collider's own grid; only its colour is the level's. */
export function levelGround(mat, geo, G, R, colr, phone) {
  const L = R.level, own = lookOf(R)?.ground, G2 = typeof own === 'function' ? { colour: own } : own || {}, paint = G2.colour || L.ground, H = new Float32Array(G.dist.length * 2);
  for (let i = 0; i < G.dist.length; i++) {
    const x = G.pos[i * 3], s = -G.pos[i * 3 + 2], d = G.dist[i], h = G.pos[i * 3 + 1] - R.surfY(s);
    H[i * 2] = d; H[i * 2 + 1] = h; const c = paint(s, d, h, x > R.cx(s) ? 1 : -1); if (Array.isArray(c)) C.setRGB(...c); else C.set(c); const k = 1 + (L.flat ? .04 : .1) * Math.sin(x * .32 + Math.sin(s * .37)) + .05 * Math.sin(x * 1.7) * Math.cos(s * 1.3); C.multiplyScalar(k).toArray(colr, i * 3);
  }
  mat.envMapIntensity = .12; geo.setAttribute('aG', new THREE.BufferAttribute(H, 2));
  if (G2.smooth) mat.flatShading = false;
  mat.onBeforeCompile = sh => {
    toned(sh, 'wn', '.25', 'vec3(0.)', '');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aG; varying vec2 vB; varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = aG; vG = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; varying vec2 vB; float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }${G2.carved ? CARVE.replaceAll('tn(', 'gn(') : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float far = smoothstep(14., 60., length(vViewPosition)); vec2 q = vG.xz + vG.y * vec2(.7, .4); diffuseColor.rgb *= mix(.80 + .30 * gn(q * 1.1) + .14 * gn(q * 5.), 1., far);${G2.glsl ? `\n  vec3 col = diffuseColor.rgb; float d = vB.x, h = vB.y;\n  ${G2.glsl}\n  diffuseColor.rgb = col;` : ''} }`);
  };
  mat.customProgramCacheKey = () => 'level-ground' + (G2.carved ? 'c' : '') + (G2.glsl || '');
}

const VEIL = 130;
export class LevelLook {
  constructor(view, add) {
    const { sim, phone } = view, R = sim.river, L = R.level, time = view.fallTime, shade = !phone;
    this.view = view; this.L = L; view.sideFalls = [];
    // its own drawing gets a group to itself, so a broken one can be taken out again whole
    const look = this.look = lookOf(R), root = this.root = look ? add(new THREE.Group()) : null, kit = this.kit = look ? new LookKit(view, o => (root.add(o), o), R) : null;
    if (look?.build) { const n = view.banks.length; this.own = tryLook('build', () => look.build(view, kit.add, R, kit) || {}); if (!this.own) { view.banks.length = n; root.clear(); } }
    const pool = this.pool = L.pool && kit ? tryLook('pool', () => new PoolLook(view, kit, R)) || null : null, POOLED = { giant: 1, board: 1 };      // a party pool is drawn the same way on every river that has one
    const thin = (g, o = {}) => !g ? g : g.isObject3D ? g : g.isBufferGeometry ? kit.mesh(g, o) : (() => { throw Error('neither an object nor a geometry'); })();
    const solid = this.solid = leafMat(phone, time, 0), lamp = this.lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
    const near = phone ? -70 : -46, far = phone ? 150 : 180, D = placed(R);
    const bank = (m, s, reach = 0) => { view.banks.push({ m, s, near: near - reach, far: far + reach }); return m; };
    // one thing, many times
    for (const [i, kind] of D.kinds.entries()) {
      const mine = look?.scatter && tryLook('scatter ' + i, () => look.scatter(i, kind, kit)); if (mine === false) continue;
      if (mine) { if (tryLook('scatter ' + i, () => kit.scatter(kind.list, mine.near || mine, mine.far, { sway: kind.sway, cast: !kind.low, ...mine }))) continue; }
      const dull = kind.parts.filter(p => !p.glow), lit = kind.parts.filter(p => p.glow), mat = kind.sway ? leafMat(phone, time, .003 * kind.sway) : solid, sets = new Map(), CHUNK = phone ? 126 : 62;
      kind.list.forEach((p, i) => { if (phone && kind.low && i % 2) return; const k = Math.floor(p.s / CHUNK); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(p); });
      for (const [parts, material] of [[dull, mat], [lit, lamp]]) if (parts.length) {
        const geo = merged(parts, false);
        for (const [k, list] of sets) {
          const m = add(new THREE.InstancedMesh(geo, material, list.length));
          list.forEach((p, i) => { m.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.yaw), S.setScalar(p.k))); if (p.tint) m.setColorAt(i, C2.set(p.tint)); });
          m.castShadow = shade && !kind.low && material !== lamp; m.receiveShadow = shade; bank(m, (k + .5) * CHUNK);
        }
      }
    }
    // the things there is one of. The simple ones along a stretch are one drawing between them
    const LEN = phone ? 126 : 62, heaps = new Map();
    for (const [i, mk] of D.marks.entries()) {
      if (mk.party && pool) continue;
      const mine = mk.rope ? kit && mk.tree && tryLook('rope tree', () => thin(ropeTree(kit, mk.tree), { soft: 1 })) : look?.marks && tryLook('mark ' + i, () => thin(look.marks(i, mk, kit))); if (kit) for (const q of mk.parts) if (q.hard && q.k === 'cyl') this._stands(mk, q);
      if (mine === false) continue;
      if (mine) { mine.position.set(mk.x, mk.y, mk.z); mine.rotation.y = mk.yaw; mine.scale.setScalar(mk.k); add(mine); bank(mine, mk.s, mk.reach || 0); continue; }
      const seen = mk.parts.filter(p => !p.hide).map(p => p.k === 'sign' ? { ...p, lamp: p.glow, glow: 0 } : p), at = new THREE.Matrix4().compose(new THREE.Vector3(mk.x, mk.y, mk.z), new THREE.Quaternion().setFromAxisAngle(Y, mk.yaw), new THREE.Vector3().setScalar(mk.k)), k = Math.floor(mk.s / LEN), fine = mk.fine ?? !phone;
      for (const lit of [0, 1]) { const parts = seen.filter(p => !p.glow === !lit); if (!parts.length) continue; const key = [k, lit, mk.reach || 0].join(); if (!heaps.has(key)) heaps.set(key, { k, lit, reach: mk.reach || 0, lists: [] }); heaps.get(key).lists.push([parts, fine, at]); }
      for (const p of seen) if (p.k === 'sign') { const b = add(board({ ...p, glow: p.lamp })); b.applyMatrix4(at); bank(b, mk.s, mk.reach || 0); }
    }
    for (const { k, lit, reach, lists } of heaps.values()) { const m = add(new THREE.Mesh(joined(lists), lit ? lamp : solid)); m.castShadow = m.receiveShadow = shade && !lit; bank(m, (k + .5) * LEN, reach + LEN / 2); }
    // the stones, exactly as big as what a tube hits
    const b = new Buf(), rnd = R.mulberry(77), rock = rockMat(phone);
    for (const k of sim.rocks) if (!k.hide) boulder(b, rnd, k.x, k.y, k.z, k.r * 1.04, k.r, k.r * 1.04, C.set(k.c || (k.isle ? L.isle : 0) || L.stones || '#7b7468').multiplyScalar(.85 + (k.spin % 1) * .3), R.surfY(k.s), k.isle ? L.isleMoss ?? .4 : L.moss ?? 1.6, phone ? 1 : 2, k.isle ? 4 : 8);
    if (b.n) { const m = add(new THREE.Mesh(b.geo(), rock)); m.castShadow = m.receiveShadow = shade; }
    if (L.ridge) { const m = add(new THREE.Mesh(ridges(R), ridgeMat())); m.renderOrder = 7; }
    // the set pieces
    this.moving = [];
    for (const p of sim.pieces.list) for (const [i, body] of p.bodies.entries()) { const mine = p.id === 'rope' ? null : pool && POOLED[p.id] ? tryLook('pool ' + p.id, () => pool.piece(p.id, body)) : look?.piece && tryLook('piece ' + p.id, () => thin(look.piece(p.id, i, body, kit), { soft: 1 })); const g = add(mine === false ? new THREE.Group() : mine || this._thing(body.parts, true)); this.moving.push({ g, body, p }); }
    for (const d of sim.pieces.party?.doors || []) d.leaves.forEach((leaf, i) => { const mine = look?.piece && tryLook('piece doors', () => thin(look.piece('doors', i, leaf, kit), { soft: 1 })); this.moving.push({ g: add(mine || this._thing(leaf.parts, true)), body: leaf, p: d }); });      // on hinges, so the physics says where
    this.rafts = sim.pieces.rafts.map(r => { const mine = pool && r.party ? tryLook('pool boat', () => pool.raft(r)) : look?.raft && tryLook('raft', () => thin(look.raft(r, kit), { soft: 1 })), g = add(mine || this._thing(r.parts, !phone)); if (!g.userData.wet?.length) g.userData.wet = [{ x: 0, y: 0, z: 0, L: r.hz, H: r.hx, dx: 0, dz: 1 }]; return { g, r }; });
    if (kit) { tryLook('water', () => kit._soak(look.wet && (map => look.wet(map, R, kit)))); this.wetOnes = [...this.moving, ...this.rafts].map(o => o.g); }
    this.update(0, time.value);
  }
  // a post that is in the collider is in the water too
  _stands(mk, q) { const c = Math.cos(mk.yaw), n = Math.sin(mk.yaw), x = q.x * mk.k, z = q.z * mk.k; this.kit.foot({ x: mk.x + c * x + n * z, z: mk.z - n * x + c * z, r: q.sx * mk.k }); }
  _thing(parts, fine) {
    const g = new THREE.Group(), seen = parts.filter(p => !p.hide), dull = seen.filter(p => !p.glow && p.k !== 'sign'), lit = seen.filter(p => p.glow && p.k !== 'sign'), boards = seen.filter(p => p.k === 'sign');
    const back = boards.map(p => ({ ...p, k: 'box', glow: 0 }));
    if (dull.length + back.length) { const m = new THREE.Mesh(merged([...dull, ...back], fine), this.solid); m.castShadow = m.receiveShadow = !this.view.phone; g.add(m); }
    if (lit.length) g.add(new THREE.Mesh(merged(lit, fine), this.lamp));
    for (const p of boards) g.add(board(p));
    return g;
  }
  /** the river changes: what the view cannot find by walking its own tree */
  free() { tryLook('free', () => this.own?.free?.()); this.kit?.free(); }
  // a thing that moves by itself: userData.tick(t, dt, the piece or raft, the body)
  _tick(g, dt, t, p, body) { const f = g.userData.tick; if (f && tryLook('tick', () => (f(t, dt, p, body), 1)) !== 1) g.userData.tick = null; }
  update(dt = 0, t = this.view.fallTime.value) {
    const { view } = this, s = -view.camera.position.z, W = view.sim.water;
    for (const { g, body, p } of this.moving) { const d = -body.at.z - s; g.visible = !p.done && d > -60 && d < VEIL + 60; g.position.copy(body.at); g.quaternion.copy(body.q); if (g.visible) this._tick(g, dt, t, p, body); }
    for (const { g, r } of this.rafts) {
      const d = r.home - s; g.visible = !r.gone && d > -34 && d < VEIL; if (!g.visible) continue;
      if (r.body) { g.position.copy(r.body.translation()); g.quaternion.copy(r.body.rotation()); }
      else { g.position.set(r.x, W.height(r.x, r.z) + .1, r.z); const q = quat(0, r.turn, 0); g.quaternion.set(q.x, q.y, q.z, q.w); }
      if (r.mind?.cross) g.rotateZ(.045 * Math.sin(t * 27));       // they are jumping up and down: a bucket is coming (folk.js)
      this._tick(g, dt, t, r, r);
    }
    if (this.own?.update && tryLook('update', () => (this.own.update(dt, t), 1)) !== 1) this.own.update = null;
    if (this.pool && tryLook('pool', () => (this.pool.update(dt), 1)) !== 1) this.pool.update = () => {};
    this.kit?._touch(this.wetOnes);
  }
}
