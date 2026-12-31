// THE TOUR'S TOYS, DRAWN. What is in the hand is stiff, so it rides in the crew's one draw (`solid`).
// What is in use costs its own draw only while it is in use: an open brolly 1, a stuck pair 2, a jet 1.
import * as THREE from '../vendor/three.module.min.js';
import { BigBox } from './big-box.js?v=60';
import { COLORS } from './palette.js?v=60';
const INK = '#2b2229', WOOD = '#c98a45', DOUGH = '#e0a05a', CRUST = '#a8622c', ICING = '#fff6ea', LEAF = '#6fae3a', TAU = Math.PI * 2;
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), S = 5, N = 8, E = 6, PUFFS = 26, one = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

export class TourBox {
  constructor(view, add, merge, at) {
    this.view = view; this.add = add; this.merge = merge; const few = view.phone, cyl = (r, R, h, n) => new THREE.CylinderGeometry(r, R, h, few ? Math.ceil(n * .66) : n), ball = r => new THREE.SphereGeometry(r, few ? 8 : 12, few ? 6 : 8);
    // a cinnamon roll as they are in Finland: a fat round bun, the cinnamon wound up in it, icing thrown across and running down
    const tube = (P, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), few ? Math.ceil(n * .6) : n, r, few ? 4 : 5), top = r => .19 - .13 * (r / .46) ** 3;
    const bun = (k, y) => { const P = (g, c) => [g, c, at(0, y, 0, k)], coil = Array.from({ length: 22 }, (_, i) => { const w = i * .74, r = .04 + .37 * i / 21; return new THREE.Vector3(Math.cos(w) * r, top(r) + .005, Math.sin(w) * r); });
      const zig = Array.from({ length: 9 }, (_, i) => { const x = -.36 + .09 * i, z = (i % 2 ? 1 : -1) * Math.sqrt(Math.max(.02, .15 - x * x)), r = Math.hypot(x, z); return new THREE.Vector3(x, top(r) + .045, z); });
      return [P(new THREE.LatheGeometry([[0, -.2], [.34, -.2], [.47, -.13], [.51, 0], [.47, .09], [.38, .15], [.2, .2], [0, .21]].map(q => new THREE.Vector2(...q)), few ? 12 : 20), DOUGH), P(tube(coil, .045, 44), CRUST), P(tube(zig, .05, 34), ICING),
        ...[.2, 1.5, 2.6, 3.7, 5.1].map((w, i) => { const g = new THREE.CapsuleGeometry(.055, .1 + .05 * (i % 3), 2, few ? 5 : 7); g.translate(Math.cos(w) * .49, .02 - .025 * (i % 3), Math.sin(w) * .49); return P(g, ICING); })]; };
    // birch: twigs with a lot of small pointed leaves hanging off them, fullest two thirds of the way down
    const birch = j => { const n = few ? 14 : 26, L = Array.from({ length: n }, (_, i) => { const f = (i + .5) / n, w = i * 2.4 + j * 2.1, r = (.05 + .2 * Math.sin(Math.PI * Math.min(1, f * .8 + .12))) * (.75 + .25 * ((i * 5 + j) % 3) / 2), g = new THREE.OctahedronGeometry(1); g.scale(few ? .105 : .085, .15, .022); g.rotateX(-.35 - .5 * ((i * 7 + j) % 4) / 3); g.rotateY(Math.PI / 2 - w);
        return [g, ['#5f9e33', '#7fb548', '#4a8029', '#93c55a'][(i + j) % 4], at(Math.cos(w) * r, -.32 - .78 * f, Math.sin(w) * r)]; });
      const tw = cyl(.014, .02, .72, 4); tw.rotateX(.13); tw.rotateY(j * 2.1); return merge([...L, [tw, '#7a4a26', at(0, -.6, 0)]]); };
    this.G = {
      // the biggest can of Fizzy Grande there is, on three paper fins with a party-hat nose
      fizz: merge([[cyl(.17, .17, .62, 16), '#ff4d3d', at(0, -.4, 0)], [cyl(.175, .175, .2, 16), '#ffffff', at(0, -.4, 0)], [cyl(.178, .178, .07, 16), '#ffd24a', at(0, -.4, 0)], [cyl(.14, .17, .05, 16), '#e4e6dc', at(0, -.08, 0)], [cyl(.17, .02, .3, 12), '#5ec8ff', at(0, -.86, 0)],
        ...[0, 1, 2].map(i => { const g = new THREE.BoxGeometry(.03, .26, .24); g.translate(0, 0, .24); g.rotateY(i * TAU / 3); return [g, '#5ec8ff', at(0, -.2, 0)]; })]),
      // furled: a striped carrot on a stick
      brolly: merge([[cyl(.03, .03, 1.5, 7), WOOD, at(0, -.62, 0)], ...[0, 1, 2, 3].map(i => [cyl(.15 - .03 * i, .12 - .03 * i, .2, 10), i % 2 ? '#ffffff' : '#ff5d8f', at(0, -.62 - .2 * i, 0)]), [ball(.05), INK, at(0, .13, 0)]]),
      bun: merge(bun(.82, -.38)), whisk: merge([[cyl(.045, .05, .34, 8), '#8d5a28', at(0, -.1, 0)], [cyl(.056, .056, .06, 8), '#f4ead0', at(0, -.22, 0)]]),
      // three bunches of birch leaves, so that it can go bald
      leaves: [0, 1, 2].map(birch),
      wad: merge(bun(1, 0)),
      chips: ['#ff5d8f', '#ffffff', '#ff5d8f'].map(c => merge([[new THREE.BoxGeometry(.5, .34, .02), c, null]])).concat(merge([[cyl(.03, .03, .7, 6), WOOD, null]])),
    };
    // the canopy: eight panels, the owner's colour and white, scalloped, a knob on top; it opens along +y
    this.top = color => { const P = [], n = few ? 4 : 6; for (let i = 0; i < 8; i++) P.push([new THREE.SphereGeometry(1.32, 3, n, i * TAU / 8, TAU / 8, 0, 1.12), i % 2 ? '#fff8ea' : color, at(0, -.62, 0, 1, .92, 1)]); P.push([cyl(.03, .03, 1.5, 6), WOOD, at(0, -.15, 0)], [ball(.07), INK, at(0, .64, 0)]); return merge(P); };
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }); this.clear = this.mat.clone(); this.clear.transparent = true; this.clear.opacity = .42; this.clear.depthWrite = false;
    this.open = view.sim.tubers.map(t => { const m = add(new THREE.Mesh(this.top(COLORS[t.color % COLORS.length]), this.mat)); m.visible = false; m.castShadow = true; m.k = 0; return m; });
    this.wads = [0, 1, 2].map(() => { const m = add(new THREE.Mesh(this.G.wad, view.vcMat)); m.visible = false; m.castShadow = true; return m; });
    // icing: six strings between the two rims, one mesh a pair
    this.strings = [0, 1, 2].map(() => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * (N + 1) * E * 3), 3).setUsage(THREE.DynamicDrawUsage));
      for (let s = 0; s < S; s++) for (let i = 0; i < N; i++) for (let j = 0; j < E; j++) { const o = s * (N + 1) * E, p = o + i * E + j, r = o + i * E + (j + 1) % E; ix.push(p, r, p + E, r, r + E, p + E); } g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(S * (N + 1) * E * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); const m = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: ICING, roughness: .35, side: THREE.DoubleSide }))); m.frustumCulled = m.visible = false; return m; });
    // the jet: fat puffs of foam that tumble out of the can and burst. Both jets there may be are one draw
    this.foam = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, few ? 6 : 9, few ? 4 : 6), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#8f8a80', roughness: .8 }), PUFFS * 2)); this.foam.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.foam.frustumCulled = false; this.foam.visible = false;
    this.big = new BigBox(view, add, merge, at);
    this.cans = [0, 1].map(() => { const m = add(new THREE.Mesh(this.G.fizz, view.vcMat)); m.visible = false; return m; });
  }
  /** what goes in the fist: stiff pieces for the crew's one draw */
  hand(armHeld) { const m = k => { const o = new THREE.Mesh(this.G[k], this.view.vcMat); o.castShadow = true; o.visible = false; armHeld.add(o); return o; }, o = { fizz: m('fizz'), brolly: m('brolly'), bun: m('bun'), whisk: m('whisk'), big: this.big.hand(armHeld) }; o.leaves = this.G.leaves.map(g => { const l = new THREE.Mesh(g, this.view.vcMat); l.visible = false; armHeld.add(l); return l; }); o.all = [o.fizz, o.brolly, o.bun, o.whisk, ...o.leaves]; return o; }
  hold(v, tu, t) {
    const o = v.tour, k = tu.item?.kind; for (const n of ['fizz', 'brolly', 'bun', 'whisk']) o[n].visible = k === n && !(n === 'brolly' && tu.brolly) && !(n === 'fizz' && tu.fizz?.phase === 'jet');
    this.big.hold(o.big, tu); o.leaves.forEach((l, i) => { l.visible = k === 'whisk' && tu.item.uses > i + (i ? .5 : 0); });
    const s = tu.fizz?.phase === 'shake' ? 1 : 0; o.fizz.position.set(s * .07 * Math.sin(t * 61), s * .16 * Math.sin(t * 47), 0);
  }
  update(dt, t) {
    const v = this.view, sim = v.sim, few = v.phone; let j = 0, w = 0; this.big.update(t);
    for (const tu of sim.tubers) {
      const m = this.open[tu.id], B = tu.brolly, p = v.riders[tu.id].g.position; m.k = B ? Math.min(1, m.k + dt * 9) : 0; m.visible = !!B;
      if (B) { const pop = m.k < 1 ? m.k * (2.2 - 1.2 * m.k) : 1 + .02 * Math.sin(t * 30); a.set(B.x, .42, B.z).normalize(); m.position.set(p.x + B.x * .95, p.y + .55, p.z + B.z * .95); m.quaternion.setFromUnitVectors(UP, a); m.scale.set(.2 + .8 * pop, .6 + .4 * pop, .2 + .8 * pop);
      }
      if (tu.fizz && j < 2) {
        const f = tu.fizz; if (f.phase === 'jet') { const C = this.cans[j]; C.visible = true;
          for (let i = 0; i < PUFFS; i++) { const k = (i / PUFFS + t * 2.6) % 1, w = i * 2.4 + t * 5, r = .05 + .42 * k * (.5 + .5 * ((i * 7) % 5) / 4), l = 1 + 2.5 * k, z = Math.min(1, tu.fizz.T * 4) * (.075 + .2 * k) * (k > .72 ? (1 - k) / .28 : 1), u = Math.cos(w) * r, h = Math.sin(w) * r; one.makeScale(z, z * .9, z).setPosition(p.x - f.x * l - f.z * u, p.y + .1 + h + .25 * k, p.z - f.z * l + f.x * u); this.foam.setMatrixAt(j * PUFFS + i, one); } j++;
          a.set(-f.x, .06, -f.z).normalize(); C.quaternion.setFromUnitVectors(UP, a); C.position.set(p.x - f.x * .72, p.y + .08, p.z - f.z * .72); const l = 1.3 + 2.6 * Math.random(); v.burst(p.x - f.x * l, p.y + .1, p.z - f.z * l, few ? 2 : 4, 1.2 + l, .1 + .05 * l, Math.random() < .6 ? '#ffffff' : '#ffe9b0'); }
        else if (Math.random() < .5) v.burst(p.x + .4, p.y + .5, p.z, 1, 1.6, .06, '#fff6d8');
      }
      if (tu.bun && tu.bun.a === tu && w < 3) this._pair(tu.bun, w++, t);
    }
    for (; w < 3; w++) this.wads[w].visible = this.strings[w].visible = false; this.foam.visible = j > 0; this.foam.count = j * PUFFS; if (j) this.foam.instanceMatrix.needsUpdate = true; for (; j < 2; j++) this.cans[j].visible = false;
    for (const h of sim.scuffle.extra?.flying || []) { const m = this.wads.find(q => !q.visible); if (m) { m.visible = true; m.position.set(h.x, h.y, h.z); m.rotation.set(t * 11, t * 7, 0); m.scale.setScalar(1); } }
  }
  /** never a wall across its owner's own lens. Once for each lens: `mine` is whose it is, or -1 when it is everybody's */
  lens(mine) { const { sim, camera } = this.view; for (const t of sim.tubers) { const m = this.open[t.id]; if (m.visible) m.material = (mine < 0 ? !t.bot : t.id === mine) || c.subVectors(camera.position, m.position).lengthSq() < 20 ? this.clear : this.mat; } }
  _pair(P, n, t) {
    const v = this.view, p = v.riders[P.a.id].g.position, q = v.riders[P.b.id].g.position, m = this.wads[n], g = this.strings[n], A = g.geometry.attributes.position, L = g.geometry.attributes.normal; m.visible = g.visible = true;
    c.subVectors(q, p); const d = Math.hypot(c.x, c.z) || 1; c.divideScalar(d); const nx = -c.z, nz = c.x, hop = Math.max(0, .35 * Math.sin(t * 9)) * (P.age < 1.5 ? 1 : .3); m.position.set((p.x + q.x) / 2, (p.y + q.y) / 2 + .5, (p.z + q.z) / 2); m.rotation.set(0, t * .4, 0); m.scale.set(1.45 + .12 * hop, 1.35 - .3 * hop, 1.45 + .12 * hop);
    let k = 0; for (let s = 0; s < S; s++) { const w = (s - 2) * .27, r = .06 + .025 * (s * 2 % 3), sag = .05 + .07 * (s * 3 % 4) / 3 + .02 * Math.sin(t * 7 + s * 2) - .04 * Math.max(0, d - 2.4);
      for (let i = 0; i <= N; i++) { const f = i / N, thin = r * (.7 + 1.5 * Math.abs(f - .5) ** 2 * 4), x = p.x + c.x * (.62 + (d - 1.24) * f) + nx * w, z = p.z + c.z * (.62 + (d - 1.24) * f) + nz * w, y = p.y + (q.y - p.y) * f + .24 - sag * 4 * f * (1 - f);
        for (let e = 0; e < E; e++, k += 3) { const o = e * TAU / E, u = Math.cos(o), h = Math.sin(o); A.array[k] = x + nx * u * thin; A.array[k + 1] = y + h * thin; A.array[k + 2] = z + nz * u * thin; L.array[k] = nx * u; L.array[k + 1] = h; L.array[k + 2] = nz * u; } } }
    L.needsUpdate = true;
    A.needsUpdate = true;
  }
}
