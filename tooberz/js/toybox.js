// THE TOYBOX: what the canyon's toys look like. The four that last, and how worn they are; the
// plunger's cord and its cup; whatever is adrift on the water; and the bits that fly when one goes.
// It reads the sim (toys.js, plunger.js) and never writes to it. Only there when sim.scuffle is.
import * as THREE from '../vendor/three.module.min.js';
import { COLORS } from './palette.js?v=42';
import { cord, belly } from './holding.js?v=42';

const INK = '#2b2229', WOOD = '#c98a45', RED = '#ee2f2f', PINK = '#ff7ad1', WATER = '#2a9dff';
const V = () => new THREE.Vector3(), a = V(), b = V(), d = V(), q = new THREE.Quaternion(), OUT = new THREE.Vector3(0, -1, 0);
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const N = 22, SIDES = 5, LONG = 2.3, RINGS = 18;

// a noodle that can bend: a round rod down -y whose middle line is an arc
function rod() {
  const g = new THREE.CylinderGeometry(.085, .085, LONG, 8, RINGS); g.translate(0, -LONG / 2, 0);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), white = new THREE.Color('#ffffff'), pink = new THREE.Color(PINK);
  for (let i = 0; i < p.count; i++) { const y = -p.getY(i); (Math.abs(y - .42) < .12 || Math.abs(y - LONG + .25) < .12 ? white : pink).toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.rest = p.array.slice(); p.setUsage(THREE.DynamicDrawUsage); return g;
}
function bend(g, by, gx, gz) {
  const p = g.attributes.position.array, r = g.userData.rest, k = Math.max(.001, by) / LONG;
  for (let i = 0; i < p.length; i += 3) {
    const s = -r[i + 1], th = k * s, c = Math.cos(th), sn = Math.sin(th), along = r[i] * gx + r[i + 2] * gz, far = (1 - c) / k + along * c;      // out along the droop, and the ring turned with it
    p[i] = r[i] + (far - along) * gx; p[i + 2] = r[i + 2] + (far - along) * gz; p[i + 1] = -sn / k + along * sn;
  }
  g.attributes.position.needsUpdate = true; g.computeVertexNormals();
}

export class Toybox {
  constructor(view, add, merge, at) {
    this.view = view; this.mat = view.vcMat; this.pts = [];
    const box = (x, y, z, w, h, k, c, rz = 0) => [new THREE.BoxGeometry(w, h, k), c, at(x, y, z, 1, 1, 1, 0, rz)], pole = (r, l, y, c) => [new THREE.CylinderGeometry(r, r, l, 7), c, at(0, y, 0)];
    // a crack goes right through, so it is on both faces: a dark zigzag, wide enough to see from the lens
    const crack = pts => merge(pts.slice(1).map(([x, y], i) => { const [u, w] = pts[i], l = Math.hypot(x - u, y - w); return box((x + u) / 2, (y + w) / 2, 0, .034, l + .02, .078, INK, -Math.atan2(x - u, y - w)); }));
    const spike = (x, y, l, c) => [new THREE.ConeGeometry(.016, l, 4), c, at(x, y, 0, 1, 1, 1, Math.PI)];
    const cup = new THREE.LatheGeometry([[.001, .02], [.075, .02], [.1, -.04], [.19, -.1], [.235, -.19], [.25, -.27], [.215, -.275], [.16, -.17], [.001, -.12]].map(([x, y]) => new THREE.Vector2(x, y)), view.phone ? 12 : 18);
    this.G = {
      shaft: merge([pole(.036, .9, -.42, WOOD), pole(.045, .1, -.02, INK), box(0, -.98, 0, .38, .3, .055, '#ff5a4d'), box(0, -.88, 0, .38, .09, .062, '#ffffff')]),
      blade: merge([box(0, -.14, 0, .38, .28, .055, '#ff5a4d'), box(0, -.25, 0, .3, .06, .058, '#d8403a')]),
      cracks: [crack([[.2, -.95], [.1, -1.0], [.12, -1.06], [.0, -1.12]]), crack([[-.2, -1.02], [-.08, -1.08], [-.1, -.97], [.03, -.93], [.02, -.84]]), crack([[-.2, -1.13], [-.1, -1.1], [-.03, -1.15], [.08, -1.11], [.2, -1.14]])],
      stub: merge([pole(.036, .34, -.14, WOOD), spike(.02, -.36, .16, '#f0c98c'), spike(-.018, -.34, .11, '#f0c98c'), spike(0, -.38, .2, WOOD)]),
      stick: merge([pole(.036, .72, -.34, WOOD), pole(.05, .07, .02, '#8d5a28'), pole(.05, .05, -.7, '#8d5a28')]),
      cup: merge([[cup, RED, null], [new THREE.TorusGeometry(.232, .026, 5, 16), '#b51c25', at(0, -.265, 0, 1, 1, 1, Math.PI / 2)], [new THREE.CylinderGeometry(.055, .075, .07, 8), '#8d5a28', at(0, .04, 0)]]),
      gun: merge([
        [new THREE.CapsuleGeometry(.105, .42, 3, 10), '#ff7a1f', at(0, -.3, 0)], box(0, -.3, 0, .225, .3, .07, '#ffd52e'), box(0, -.02, -.13, .1, .13, .24, '#2d3350'),
        [new THREE.CylinderGeometry(.062, .062, .4, 10), '#ffffff', at(0, -.76, 0)], [new THREE.CylinderGeometry(.095, .095, .2, 10), '#ffd52e', at(0, -.68, -.02)], [new THREE.CylinderGeometry(.075, .115, .13, 12), '#ff3f6e', at(0, -.98, 0)],
        [new THREE.CylinderGeometry(.165, .165, .06, 12), '#ff3f6e', at(0, -.08, .23)], [new THREE.CylinderGeometry(.165, .165, .06, 12), '#ff3f6e', at(0, -.5, .23)], [new THREE.CylinderGeometry(.06, .075, .08, 8), '#ffd52e', at(0, .0, .23)]]),      // v35: a proper soaker, twice the size of the old one
      tank: new THREE.CylinderGeometry(.155, .155, .38, 14).translate(0, -.29, .23), fill: new THREE.CylinderGeometry(.13, .13, .36, 12).translate(0, .18, 0),
      chips: { paddle: [merge([box(0, 0, 0, .38, .3, .055, '#ff5a4d'), box(0, .13, 0, .38, .07, .06, '#ffffff')]), merge([box(0, 0, 0, .05, .34, .04, WOOD)]), merge([box(0, 0, 0, .1, .2, .05, '#ff5a4d')]), merge([box(0, 0, 0, .04, .2, .04, '#f0c98c')])],
        noodle: [0, 1, 2, 3].map(i => merge([pole(.085, .42 - .06 * i, 0, i % 2 ? '#ffffff' : PINK)])),
        plunger: [merge([[cup, RED, null]]), merge([pole(.036, .5, 0, WOOD)]), merge([box(0, 0, 0, .16, .12, .04, RED)]), merge([box(0, 0, 0, .1, .1, .04, '#b51c25')])],
        squirt: [merge([box(0, 0, 0, .2, .4, .18, '#ff7a1f')]), merge([box(0, 0, 0, .13, .2, .13, '#ffd52e')]), merge([box(0, 0, 0, .1, .22, .1, '#ff3f6e')]), merge([box(0, 0, 0, .08, .12, .05, '#e9fbff')])] },
    };
    // patches: a square of tape with a cross on it, each a little further round
    this.G.patches = [[.35, .6], [2.3, -.4], [4.2, .3]].map(([turn, roll]) => merge([box(0, 0, 0, .15, .13, .016, '#ffd24a'), box(0, 0, .006, .1, .022, .016, INK, .7), box(0, 0, .006, .1, .022, .016, INK, -.7)]).applyMatrix4(new THREE.Matrix4().makeRotationZ(roll)).applyMatrix4(new THREE.Matrix4().makeRotationX(-.62)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, -.13, .212)).applyMatrix4(new THREE.Matrix4().makeRotationY(turn)));
    this.shell = new THREE.MeshStandardMaterial({ color: '#f2fcff', transparent: true, opacity: .38, roughness: .1, depthWrite: false }); this.blue = new THREE.MeshBasicMaterial({ color: WATER });
    this.rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, side: THREE.DoubleSide });
    this.chips = Array.from({ length: 8 }, () => { const m = add(new THREE.Mesh(this.G.shaft, this.mat)); m.visible = false; m.castShadow = true; m.userData = { life: 0, v: V(), w: V() }; return m; }); this.next = 0;
    this.cords = view.sim.tubers.map(t => this._cord(add, COLORS[t.color % COLORS.length]));
    this.floats = [0, 1, 2, 3, 4].map(() => this._float(add));
  }
  mesh(g, m = this.mat) { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; }

  // ── one of each, held at the origin and pointing along -y; wear(k) is what use has done to it ──
  make(kind) {
    const G = this.G, g = new THREE.Group();
    if (kind === 'brolly') { g.add(this.mesh(this.view.tourBox.G.brolly)); g.userData.wear = () => {}; }
    else if (kind === 'paddle') {
      const tip = new THREE.Group(), blade = this.mesh(G.blade), cracks = G.cracks.map(c => this.mesh(c)); tip.position.y = -1.125; tip.add(blade); g.add(this.mesh(G.shaft), tip, ...cracks);
      g.userData.wear = k => { cracks.forEach((c, i) => { c.visible = k > [.12, .4, .68][i]; }); tip.rotation.z = k > .68 ? .3 : 0; tip.position.x = k > .68 ? .03 : 0; };
    } else if (kind === 'noodle') {
      const geo = rod(), m = this.mesh(geo); m.frustumCulled = false; g.add(m); g.userData.wear = (k, gx = 0, gz = 1, wob = 0) => bend(geo, .3 + 2 * k + wob, gx, gz);
    } else if (kind === 'plunger') {
      const c = this.cup(); c.position.y = -.74; g.add(this.mesh(G.stick), c); g.userData.cup = c; g.userData.wear = k => c.userData.wear(k);
    } else {
      const fill = new THREE.Mesh(G.fill, this.blue), tank = new THREE.Mesh(G.tank, this.shell); fill.position.set(0, -.47, .23); g.add(this.mesh(G.gun), fill, tank); g.userData.wear = () => {};
      g.userData.level = k => { fill.scale.y = Math.max(.01, k); fill.visible = k > .02; };
    }
    return g;
  }
  cup() { const g = new THREE.Group(), patches = this.G.patches.map(p => this.mesh(p)); g.add(this.mesh(this.G.cup, this.rubber), ...patches); g.userData.wear = k => patches.forEach((p, i) => { p.visible = k > [.15, .35, .55][i]; }); return g; }
  /** in the weapon hand, instead of the plain ones */
  arm(hand) { const o = { stub: this.mesh(this.G.stub), stubT: 0 }; for (const k of ['paddle', 'noodle', 'plunger', 'squirt']) { o[k] = this.make(k); o[k].visible = false; } o.stub.visible = false; hand.add(o.stub, o.paddle, o.noodle, o.plunger, o.squirt); return o; }
  hold(v, tu, dt, t) {
    const o = v.toys, it = tu.item, c = tu.line; o.stubT -= dt; o.stub.visible = o.stubT > 0 && !it;
    for (const k of ['paddle', 'noodle', 'plunger', 'squirt']) o[k].visible = it?.kind === k || k === 'plunger' && !!c;
    o.plunger.userData.cup.visible = !c;                                          // it is on the end of the cord
    if (!it || it.wear === undefined || !o[it.kind]) return;
    if (it.kind === 'noodle') { a.set(0, -1, 0).applyQuaternion(q.copy(v.arms[1].quaternion).invert()); const l = Math.hypot(a.x, a.z) || 1; o.noodle.userData.wear(it.wear, a.x / l, a.z / l, .1 * Math.sin(t * 7 + tu.id) * (1 + it.wear)); }
    else if (o.shown !== it || o.wear !== it.wear) o[it.kind].userData.wear(it.wear);
    if (it.kind === 'squirt') o.squirt.userData.level(it.tank ?? 1);
    o.shown = it; o.wear = it.wear;
  }

  // ── the cord, in its owner's colour with a dark edge, and the cup on the end ──
  _cord(add, color) {
    const tube = m => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage));
      for (let i = 0; i < N; i++) for (let j = 0; j < SIDES; j++) { const p = i * SIDES + j, r = i * SIDES + (j + 1) % SIDES; ix.push(p, r, p + SIDES, r, r + SIDES, p + SIDES); } g.setIndex(ix);
      const o = add(new THREE.Mesh(g, m)); o.frustumCulled = o.visible = false; return o; };
    const cup = add(this.cup()); cup.visible = false; cup.scale.setScalar(1.2);
    return { core: tube(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })), ink: tube(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })), cup, sag: 0, twang: 0 };
  }
  _draw(o, r) {
    const A = o.geometry.attributes.position, p = this.pts; let j = 0;
    for (let i = 0; i <= N; i++) {
      const m = p[Math.max(0, i - 1)], n = p[Math.min(N, i + 1)], x = n.x - m.x, y = n.y - m.y, z = n.z - m.z, l = Math.hypot(x, z) || 1e-6, L = Math.hypot(l, y);
      const sx = z / l, sz = -x / l, ux = -y * x / l / L, uy = l / L, uz = -y * z / l / L;
      for (let k = 0; k < SIDES; k++) { const w = k / SIDES * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r; A.array[j++] = p[i].x + sx * c + ux * s; A.array[j++] = p[i].y + uy * s; A.array[j++] = p[i].z + sz * c + uz * s; }
    }
    A.needsUpdate = true;
  }
  _line(tu, dt, t) {
    const o = this.cords[tu.id], c = tu.line, on = !!c && !tu.finished; o.core.visible = o.ink.visible = o.cup.visible = on; o.on = on; o.to = on && c.to ? c.to.id : -1; if (!on) { o.sag = -1; return; }
    const v = this.view, R = v.riders[tu.id], W = v.sim.water;
    a.set(0, -1.06, 0).applyQuaternion(R.arms[1].quaternion).add(R.arms[1].position);      // off the end of the stick
    if (c.to) {
      // on the near side of them as they are drawn: the back of a life vest, or the front of one
      const T = v.riders[c.to.id].g; b.set(0, .02, 0).applyQuaternion(T.quaternion).add(T.position); d.subVectors(b, a); d.y *= .3; d.normalize(); b.addScaledVector(d, -.68);
    } else if (c.rock) { b.set(c.x, c.y, c.z); d.set(c.rock.x - c.x, c.rock.y - c.y, c.rock.z - c.z).normalize(); b.addScaledVector(d, -.36); }
    else { b.set(c.x, c.y, c.z); d.subVectors(b, a); if (d.lengthSq() < .01) d.copy(OUT); d.normalize(); if (c.phase === 'out') d.y -= .15; d.normalize(); }
    o.cup.position.copy(b); o.cup.quaternion.setFromUnitVectors(OUT, d); if (c.phase === 'back') o.cup.rotateY(t * 17);
    const hit = c.phase === 'stuck' ? Math.max(0, 1 - c.age / .25) : 0; o.cup.scale.set(1.2 + .4 * hit, 1.2 - .45 * hit, 1.2 + .4 * hit);
    o.cup.userData.wear(tu.item?.kind === 'plunger' ? tu.item.wear : 1);
    const want = belly(c), tight = c.phase === 'stuck' && c.taut > .2; if (tight && !o.tight) o.twang = 1; o.tight = tight; o.twang = Math.max(0, o.twang - dt * 2.4);
    o.sag = o.sag < 0 ? want : o.sag + (want - o.sag) * (1 - Math.exp(-dt * (want < o.sag ? 26 : 9)));
    d.multiplyScalar(-.02).add(b); cord(a, d, o.sag, W, N, this.pts);
    if (o.twang > 0 || c.phase === 'out') { const k = c.phase === 'out' ? .09 : .13 * o.twang * o.twang; for (let i = 1; i < N; i++) this.pts[i].y += k * Math.sin(i / N * Math.PI * 3) * Math.sin(t * 60 + (c.phase === 'out' ? i : 0)); }      // it hums
    const thin = c.phase === 'stuck' ? .046 - .018 * Math.min(1, c.taut * 3) : .046; this._draw(o.core, thin); this._draw(o.ink, thin + .018);
  }

  // ── adrift: half as big again as life, one end up, on a ring you can steer for ──
  _float(add) {
    const g = add(new THREE.Group()), kinds = {}, n = 30, geo = new THREE.BufferGeometry(), ix = [], col = [];
    for (const k of ['paddle', 'noodle', 'plunger', 'squirt', ...(this.view.tourBox ? ['brolly'] : [])]) { const lie = new THREE.Group(), m = this.make(k); lie.add(m); g.add(lie); kinds[k] = { lie, m }; lie.scale.setScalar(k === 'noodle' ? 1.15 : k === 'squirt' ? 1.35 : 1.5); }
    // half under, blade or cup in the air; the noodle lies along the top in a bow
    if (kinds.brolly) { kinds.brolly.lie.rotation.set(-2.2, 0, 0); kinds.brolly.m.position.y = .5; }
    kinds.paddle.lie.rotation.set(-2.25, 0, 0); kinds.paddle.m.position.y = .5; kinds.plunger.lie.rotation.set(-2.3, 0, 0); kinds.plunger.m.position.y = .3; kinds.squirt.lie.rotation.set(-1.9, 0, 0); kinds.squirt.m.position.y = .15; kinds.noodle.lie.rotation.set(-Math.PI / 2, 0, 0); kinds.noodle.m.position.set(-.35, 1, .12);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { col.push(1, .87, .3, k === 0 || k === 3 ? 0 : .6); if (k < 3) { const p = i * 4 + k, r = (i + 1) % n * 4 + k; ix.push(p, r, p + 1, r, r + 1, p + 1); } }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(ix);
    const ring = add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    ring.frustumCulled = ring.visible = g.visible = false; ring.renderOrder = 2; return { g, kinds, ring, n, id: -1 };
  }
  _adrift(t) {
    const sim = this.view.sim, W = sim.water; for (const f of this.floats) f.keep = false;
    for (const o of sim.toys) {
      let f = this.floats.find(f => f.id === o.id) || this.floats.find(f => !f.keep && !sim.toys.some(k => k.id === f.id)); if (!f) continue;
      if (f.id !== o.id) { f.id = o.id; for (const k in f.kinds) f.kinds[k].lie.visible = k === o.kind; const m = f.kinds[o.kind].m.userData; m.wear(o.wear, 1, 0); m.level?.(1); }
      f.keep = true; const blink = o.age > 8 && Math.sin(t * (o.age > 9 ? 26 : 16)) < -.1, bob = o.up ? 0 : .07 * Math.sin(t * 2.6 + o.id * 2);
      f.g.visible = !blink; f.g.position.set(o.x, o.y + .08 + bob, o.z); f.g.rotation.set(.1 * Math.sin(t * 2.1 + o.id), o.ang, .1 * Math.sin(t * 1.7 + o.id)); f.ring.visible = !o.up && !blink;
      if (!f.ring.visible) continue; const A = f.ring.geometry.attributes.position, k = 1 + .08 * Math.sin(t * 4 + o.id);
      for (let i = 0, j = 0; i < f.n; i++) { const w = i / f.n * Math.PI * 2, c = Math.cos(w) * k, s = Math.sin(w) * k, y = W.height(o.x + c * 1.15, o.z + s * 1.15) + .09; for (const r of [.86, 1.05, 1.15, 1.34]) { A.array[j++] = o.x + c * r; A.array[j++] = y; A.array[j++] = o.z + s * r; } }
      A.needsUpdate = true;
    }
    for (const f of this.floats) if (!f.keep) { f.id = -1; f.g.visible = f.ring.visible = false; }
  }

  // ── bits ──
  event(e) {
    if (e.t !== 'snapitem') return; const v = this.view.riders[e.id], tu = this.view.sim.tubers[e.id]; if (!v) return;
    if (e.kind === 'paddle') v.toys.stubT = 1.4;
    a.set(0, e.kind === 'plunger' ? -.9 : -1.2, 0).applyQuaternion(v.arms[1].quaternion).add(v.arms[1].position);
    (this.G.chips[e.kind] || this.view.tourBox.G.chips).forEach((g, i) => {
      const m = this.chips[this.next = (this.next + 1) % this.chips.length], s = i % 2 ? 1 : -1, l = tu.rider.linvel(); m.geometry = g; m.visible = true; m.position.copy(a); m.quaternion.copy(v.arms[1].quaternion);
      m.userData.life = 1.5; m.userData.v.set(l.x + tu.aim.x * 1.5 + s * tu.aim.z * (1 + i * .6), 5.5 - i * .7, l.z + tu.aim.z * 1.5 - s * tu.aim.x * (1 + i * .6)); m.userData.w.set(7 + i * 2, s * 5, 9 - i * 3);
    });
  }
  update(dt, t) {
    const v = this.view, sim = v.sim; for (const tu of sim.tubers) this._line(tu, dt, t); this._adrift(t);
    for (const m of this.chips) { const u = m.userData; if (!(u.life > 0)) continue; u.life -= dt; u.v.y -= 13 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt;
      if (u.life <= 0 || m.position.y < sim.water.height(m.position.x, m.position.z) - .1) { if (u.life > 0) v.burst(m.position.x, m.position.y + .1, m.position.z, 3, 1.6, .08); u.life = 0; m.visible = false; } }
  }
  /** cups stuck on somebody: they go to glass with whoever they are on */
  on(id) { return this.cords.filter(o => o.on && o.to === id).map(o => o.cup); }
}
