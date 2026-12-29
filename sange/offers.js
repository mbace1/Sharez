// ---------- what hangs in the wood ----------
// Between two fights nothing stops and nobody reads a page. A mask comes down out of the
// branches, and whichever move you strike it with is the move it goes on. A road is a gate
// with a lantern in it, and you take it by walking through. This file only knows what hangs
// where, and how it swings; what a thing is worth is run.js, what taking it does is main.js.
import * as THREE from './vendor/three.module.min.js';
import { COLS, GLOWS, RING, ground, reduceMotion, scene, snipped } from './place.js?v=19';
import { faceOf } from './faces.js?v=19';
import { MASKS, maskOf } from './run.js?v=19';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = u => u * u * (3 - 2 * u), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; t.redraw(); return t; };
const kept = {}, keep = (k, make) => kept[k] ||= make();
let brush = false; document.fonts?.load('116px Yuji', '斬').then(() => { brush = true; for (const k in kept) kept[k].redraw?.(); }, () => 0);

// a face, as big as somebody's chest: carved once and only turned after that
const faceTex = id => keep('face' + id, () => {
  const pic = new Image(), t = canvas(288, 316, g => { if (pic.ready) g.drawImage(pic, 0, 0, 288, 316); });
  pic.onload = () => { pic.ready = true; t.redraw(); }; pic.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(faceOf(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="288" height="316" ')); return t;
});
// paper that has been out in the rain
function sheet(g, w, h, tone) {
  g.fillStyle = tone; g.beginPath(); g.moveTo(3, 5); for (let i = 1; i <= 8; i++) g.lineTo(3 + (w - 6) * i / 8, 4 + (i * 7 % 3)); for (let i = 1; i <= 14; i++) g.lineTo(w - 3 - (i * 5 % 3), 5 + (h - 10) * i / 14); for (let i = 7; i >= 0; i--) g.lineTo(3 + (w - 6) * i / 8, h - 4 - (i * 11 % 6)); for (let i = 13; i >= 0; i--) g.lineTo(3 + (i * 7 % 3), 5 + (h - 10) * i / 14); g.fill();
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,46,22,${.02 + (i * 37 % 10) * .006})`; g.fillRect(i * 53 % w, i * 97 % h, 3 + i % 5, 24 + i * 13 % 60); }
}
const ink = (g, k, x, y, size, c = '#17110e') => { g.font = `${size}px Yuji, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(k, x, y); };
const slipTex = (k, hex) => keep('slip' + k + hex, () => canvas(128, 272, (g, w, h) => { sheet(g, w, h, '#e0d5bd'); ink(g, k, w / 2, h * .40, 104); g.fillStyle = hex; g.fillRect(8, h - 44, w - 16, 9); g.fillRect(8, h - 29, w - 16, 4); g.globalCompositeOperation = 'source-over'; }));
const boardTex = (k, tone = '#c9a673') => keep('board' + k + tone, () => canvas(256, 256, (g, w, h) => {
  const roof = () => { g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 8, 74); g.lineTo(w - 8, h - 10); g.lineTo(8, h - 10); g.lineTo(8, 74); g.closePath(); }; g.fillStyle = tone; roof(); g.fill(); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(66,36,14,${.03 + (i * 31 % 9) * .009})`; g.fillRect(0, i * 47 % h, w, 1 + i % 3); } g.strokeStyle = '#3a2210'; g.lineWidth = 9; roof(); g.stroke(); ink(g, k, w / 2, h * .57, 150); g.globalCompositeOperation = 'source-over'; }));
const lampTex = (k, c) => keep('lamp' + k + c, () => canvas(512, 256, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(40,8,2,.34)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,240,200,.10)'; g.fillRect(0, y + 7, w, 5); } for (const x of [.25, .75]) ink(g, k, w * x, h * .52, 168, '#1a0b07'); }));
const haloTex = () => keep('halo', () => canvas(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fffc'); r.addColorStop(.35, '#fff4'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, w, w); }));

const bent = (w, h, deep) => { const g = new THREE.PlaneGeometry(w, h, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2; p.setZ(i, deep * (1 - x * x) - deep * .25 * y * y); } g.computeVertexNormals(); return g; };
const GEO = { face: bent(.92, 1.01, .20), slip: bent(.30, .64, .015).translate(0, -.32, 0), board: bent(.84, .84, .01), cord: new THREE.CylinderGeometry(.011, .011, 1, 5).translate(0, .5, 0), post: new THREE.CylinderGeometry(.085, .11, 1, 9).translate(0, .5, 0), beam: new THREE.BoxGeometry(1, .13, .17), cap: new THREE.CylinderGeometry(.13, .13, .07, 14),
  lamp: new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const u = i / 10; return new THREE.Vector2(.13 + .17 * Math.pow(Math.sin(Math.PI * (.06 + u * .88)), .55), (u - .5) * .74); }), 22) };
const WOOD = new THREE.MeshStandardMaterial({ color: 0x4a1c14, roughness: .85 }), DARK = new THREE.MeshStandardMaterial({ color: 0x16110f, roughness: .9 }), HEMP = new THREE.MeshStandardMaterial({ color: 0x8d7448, roughness: 1, emissive: 0x3a2c16, emissiveIntensity: .5 });
const print = (map, glow = .3) => keep('mat' + map.uuid, () => snipped(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: glow, roughness: .8, alphaTest: .5, side: THREE.DoubleSide })));
const mesh = (g, m, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shade; o.receiveShadow = true; return o; };
const glow = (hex, size, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(hex), opacity: k, transparent: true, depthWrite: false, ...GLOWS })); s.scale.setScalar(size); s.k = k; return s; };

// one character standing by itself, in light: cut into a stone, sewn on a bag
const inkTex = (k, c) => keep('ink' + k + c, () => canvas(160, 160, (g, w, h) => ink(g, k, w / 2, h * .54, 138, c)));
export const written = (k, c = '#f3e7d2', lit = .5) => { const t = inkTex(k, c), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .95, color: new THREE.Color().setScalar(.55 + lit) })); m.renderOrder = 2; return m; };
export const faceMesh = id => mesh(GEO.face, print(faceTex(id), .62)), halo = glow;
export class Offers {
  constructor() { this.all = []; this.gone = []; this.kind = ''; for (const m of MASKS) faceTex(m.id); }
  // Where things hang: in front of whoever is standing there, up the screen, and on open ground. Somebody who has his back
  // to the trees gets them beside him, or on this side of him; nothing comes down inside a tree, a stone or the old gate, or behind one, or on top of any of `who` is there
  hang(kind, cards, c, yaw, tall, who = [c]) {
    for (const q of this.all) { q.end = 0; this.gone.push(q); } this.all = []; this.kind = kind; const fx = Math.sin(yaw), fz = Math.cos(yaw), road = kind === 'road', n = kind === 'moves' ? 1 : cards.length;
    const gap = road ? (tall ? 3.05 : 5.4) : tall ? 1.5 : 1.95, want = road ? (tall ? 6.1 : 6.6) : kind === 'moves' ? 3.1 : 3.3, need = road ? 1.45 : .75, far = RING - (road ? 1.8 : 2.4), least = road ? 2.5 : 1.6;
    const spots = (f, side) => Array.from({ length: n }, (_, i) => { const s = (i - (n - 1) / 2) * gap, d = f - (road ? 0 : Math.abs(s) * .22), q = s + side; return [c.x + fx * d - fz * q, c.z + fz * d + fx * q]; });
    let best = null, bs = 1e9; for (let f = want; f > -4.6; f -= .4) for (let k = 0; k < 17; k++) { const side = Math.ceil(k / 2) * (k % 2 ? .5 : -.5), at = spots(f, side); let v = (want - f) + Math.abs(side) * .8; if (v >= bs) continue;
      for (const [x, z] of at) { v += Math.max(0, Math.hypot(x, z) - far) * 9; for (const p of who) v += Math.max(0, least - Math.hypot(x - p.x, z - p.z)) * 9; for (const o of COLS) { v += Math.max(0, o.r + need - Math.hypot(o.x - x, o.z - z)) * 14; const dx = x - c.x, dz = z - c.z, u = clamp(((o.x - c.x) * dx + (o.z - c.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(c.x + dx * u - o.x, c.z + dz * u - o.z) < o.r + .4) v += 4; } } if (v < bs) { bs = v; best = at; } }
    if (kind === 'moves') { const [x, z] = best[0]; this.all.push(this.hung({ x, z, yaw, mask: cards[0].mask, slips: cards.map(q => [q.stamp, maskOf(q.mask).hex]), i: -1 })); }
    else cards.forEach((q, i) => { const [x, z] = best[i]; this.all.push(road ? this.gate({ x, z, yaw: yaw + clamp(wrap(Math.atan2(x - c.x, z - c.z) - yaw), -.4, .4), k: q.k, mask: q.mask, i }) : this.hung({ x, z, yaw, mask: q.mask, board: q.mask ? '' : q.k, slips: q.mask ? [[q.stamp, maskOf(q.mask).hex]] : [], i, late: i * .13 })); });
    for (const o of this.all) { o.age = 0; scene.add(o.g); } this.pose(0, []);
  }
  // things that have a place of their own: they stand where they are put. `swap` changes one of them for another
  place(list, yaw) { this.clear(); this.kind = 'camp'; this.yaw = yaw; for (const o of list) { o.age = 0; this.all.push(o); scene.add(o.g); } this.pose(0, []); }
  swap(o) { const j = this.all.findIndex(q => q.i === o.i), was = this.all[j]; scene.remove(was.g); was.halo.material.dispose(); o.age = 9; this.all[j] = o; scene.add(o.g); this.pose(0, []); }
  hung({ x, z, yaw, mask, board, slips, i, late = 0 }) {
    const g = new THREE.Group(), turn = new THREE.Group(), hex = mask ? maskOf(mask).hex : '#ffd08a', o = { g, turn, x, z, i, mask, yaw, r: .5, sx: 0, sz: 0, vx: 0, vz: 0, tw: 0, vt: 0, face: yaw + Math.PI, late, high: mask ? 1.74 : 1.6, slips: [], halo: glow(hex, 2.5, .34), up: 1 };
    const body = mask ? mesh(GEO.face, print(faceTex(mask), .62)) : mesh(GEO.board, print(boardTex(board), .40)); body.position.y = -.5; turn.add(body, o.halo); o.halo.position.set(0, -.5, -.16); o.body = body;
    const cord = mesh(GEO.cord, HEMP, false); cord.scale.y = 7; g.add(cord, turn); o.cord = cord;
    slips.forEach(([k, c], j) => { const s = mesh(GEO.slip, print(slipTex(k, c), .50)); s.position.set((j - (slips.length - 1) / 2) * .37, -.96 + Math.abs(j - (slips.length - 1) / 2) * .07, .05); s.base = (j - (slips.length - 1) / 2) * -.10; turn.add(s); o.slips.push(s); });
    return o;
  }
  gate({ x, z, yaw, k, mask, i }) {
    const g = new THREE.Group(), hex = mask && maskOf(mask) ? maskOf(mask).hex : k === '社' ? '#fff2d8' : '#ffb45a', o = { g, x, z, i, mask, yaw, gate: true, r: 1.15, up: 1, sx: 0, vx: 0, tw: 0, vt: 0, late: i * .15 };
    for (const s of [-1, 1]) { const p = mesh(GEO.post, WOOD); p.position.x = s * 1.18; p.scale.y = 3.35; p.rotation.z = -s * .035; const foot = mesh(GEO.cap, DARK); foot.position.set(s * 1.21, .1, 0); foot.scale.set(1.1, 5, 1.1); g.add(p, foot); }
    const beam = mesh(GEO.beam, WOOD), top = mesh(GEO.beam, DARK); beam.scale.x = 2.62; beam.position.y = 2.78; top.scale.set(3.3, .9, 1.35); top.position.y = 3.4; g.add(beam, top);
    // the lantern says what is down there, and the face beside it who hangs at the end
    const lamp = o.lamp = new THREE.Group(), shell = mesh(GEO.lamp, keep('lit' + k + hex, () => new THREE.MeshStandardMaterial({ map: lampTex(k, '#f3e3c0'), emissiveMap: lampTex(k, '#f3e3c0'), emissive: new THREE.Color(hex).lerp(new THREE.Color('#ffc070'), .45), emissiveIntensity: 1.15, roughness: .9 }))), a = mesh(GEO.cap, DARK), b = mesh(GEO.cap, DARK), cd = mesh(GEO.cord, HEMP, false);
    shell.rotation.y = Math.PI / 2; a.position.y = .39; b.position.y = -.39; cd.position.y = .4; cd.scale.y = .28; lamp.add(shell, a, b, cd, o.halo = glow(hex, 3.1, .42)); const two = mask && maskOf(mask); lamp.scale.setScalar(1.12); lamp.position.set(two ? -.50 : 0, 2.02, 0); g.add(lamp);
    if (two) { const f = o.body = mesh(GEO.face, print(faceTex(mask), .62)), c2 = mesh(GEO.cord, HEMP, false); f.scale.setScalar(.80); f.position.set(.50, 2.05, -.04); f.rotation.y = Math.PI; c2.position.set(.5, 2.42, -.02); c2.scale.y = .36; g.add(f, c2); }
    g.position.set(x, 0, z); g.rotation.y = yaw; return o;
  }
  // the middle of it, for the camera
  mid(out) { let x = 0, z = 0; for (const o of this.all) { x += o.x; z += o.z; } out.x = x / this.all.length; out.z = z / this.all.length; return out; }
  // which of them somebody at x, z is close enough to touch
  near(x, z, far) { let b = null, d = far; for (const o of this.all) { const q = Math.hypot(o.x - x, o.z - z); if (q < d) { d = q; b = o; } } return b && { o: b, d }; }
  // and which of them he means, where several stand close together: the one he is looking at
  meant(x, z, yaw, far) { let b = null, s = 9, d = 0; for (const o of this.all) { const q = Math.hypot(o.x - x, o.z - z), k = q + .8 * Math.abs(wrap(Math.atan2(o.x - x, o.z - z) - yaw)) + (o.taken ? .9 : 0); if (!o.gate && q < far && k < s) { s = k; b = o; d = q; } } return b && { o: b, d }; }
  get down() { return !!this.all.length && this.all[0].age > .85; }                  // it is hanging still enough to be struck
  // under the lantern
  through(o, x, z) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw), dx = x - o.x, dz = z - o.z, along = dx * s + dz * c; return o.age > .7 && along > -.35 && along < 1.1 && Math.abs(dx * c - dz * s) < 1.12; }
  strike(o, dx, dz, k = 1) { if (!o) return; o.vx += dx * 3.4 * k; o.vz = (o.vz || 0) + dz * 3.4 * k; o.vt += (Math.random() < .5 ? -1 : 1) * 9 * k; }
  // the cord is cut: that one goes to whoever took it, and the rest go back up into the dark
  take(o, to) { for (const q of this.all) { q.end = 0; q.to = q === o || q.i < 0 && !o ? to : null; this.gone.push(q); } this.all = []; }
  clear() { for (const o of [...this.all, ...this.gone]) { scene.remove(o.g); o.halo?.material.dispose(); } this.all = []; this.gone = []; }
  pose(dt, players) {
    const calm = reduceMotion.matches;
    for (const o of [...this.all, ...this.gone]) { const T = o.age += dt;
      if (o.still) { o.halo.material.opacity = o.halo.k * (o.lit ? 2 : 1) * (.9 + .1 * Math.sin(T * 1.7 + o.i)); continue; }
      const u = clamp((T - o.late) / (o.gate ? .75 : .95), 0, 1), y0 = ground(o.x, o.z), leave = o.end === undefined ? 0 : (o.end += dt / (o.gate ? 1.6 : o.to ? .34 : .8));
      if (o.gate) { o.g.position.y = y0 - 3.7 * (1 - ease(u)); const s = calm ? 0 : Math.sin(T * 1.3 + o.i * 2) * .05; for (const p of players) if (Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < .7) o.vx += (Math.min(2.4, p.speedNow || 0) - o.vx) * 6 * dt; o.vx += (-o.sx * 14 - o.vx * 1.1) * dt; o.sx += o.vx * dt; o.lamp.rotation.set(-o.sx, 0, s); if (o.body) o.body.rotation.set(o.sx * .8, Math.PI, -s * 1.4); o.halo.material.opacity = o.halo.k * (.92 + .08 * Math.sin(T * 9 + o.i)) * u; if (leave >= 1) { scene.remove(o.g); o.halo.material.dispose(); o.end = 2; } continue; }
      // on a cord: pushed, it comes back; and it turns to whoever is nearest
      const W = calm ? 0 : .035; o.vx += (-o.sx * 9.5 - o.vx * 1.3) * dt; o.vz += (-o.sz * 9.5 - o.vz * 1.3) * dt; o.sx += o.vx * dt; o.sz += o.vz * dt; o.vt += (-o.tw * 26 - o.vt * 2.6) * dt; o.tw += o.vt * dt;
      for (const p of players) { const dx = o.x + o.sx - p.pos.x, dz = o.z + o.sz - p.pos.z, d = Math.hypot(dx, dz); if (d < .55 && d > .01) { const k = (.55 - d) * 60 * dt; o.vx += dx / d * k; o.vz += dz / d * k; } }
      let want = 0; if (players.length) { const p = players.reduce((a, b) => Math.hypot(a.pos.x - o.x, a.pos.z - o.z) < Math.hypot(b.pos.x - o.x, b.pos.z - o.z) ? a : b); want = clamp(wrap(Math.atan2(p.pos.x - o.x, p.pos.z - o.z) - o.yaw - Math.PI), -.75, .75); } o.look = (o.look || 0) + (want - (o.look || 0)) * (1 - Math.exp(-2.5 * dt));
      const drop = 1 - u, fall = 4.6 * drop * drop - (u > 0 && u < 1 ? .16 * Math.sin(u * Math.PI) : 0), lift = o.to ? 0 : leave ? 6 * leave * leave : 0, h = o.high + .5 + y0 + fall + lift + W * Math.sin(T * 1.1 + o.x);
      let x = o.x + o.sx, z = o.z + o.sz, y = h, s = 1; if (o.to && leave) { const e = ease(Math.min(1, leave)); x += (o.to.pos.x - x) * e; z += (o.to.pos.z - z) * e; y += (1.7 + y0 - y) * e; s = 1 - .92 * e; }
      o.g.position.set(x, y, z); o.g.rotation.set(o.sz * .16, 0, -o.sx * .16); o.turn.rotation.y = o.yaw + Math.PI + o.look + o.tw + (calm ? 0 : .05 * Math.sin(T * .8 + o.z)); o.turn.scale.setScalar(s); o.cord.visible = !(o.to && leave);
      const open = clamp((T - o.late - .75) / .35, 0, 1); o.slips.forEach((q, j) => { q.scale.y = Math.max(.02, ease(open)); q.rotation.set(-.06 + (calm ? 0 : .09 * Math.sin(T * 2.1 + j * 1.9 + o.x)) + clamp(o.vz * .1, -.6, .6), 0, q.base + (calm ? 0 : .04 * Math.sin(T * 1.7 + j))); q.visible = open > 0 && !(o.to && leave); });
      o.halo.material.opacity = o.halo.k * u * (1 + .25 * Math.sin(T * 2.2)) * (o.lit ? 1.7 : 1) * (leave && !o.to ? 1 - Math.min(1, leave) : 1);
      if (leave >= 1) { scene.remove(o.g); o.halo.material.dispose(); o.end = 2; }
    }
    this.gone = this.gone.filter(o => o.end < 1.5);
  }
  update(dt, players) { if (!this.all.length && !this.gone.length) return; this.pose(dt, players); }
}
