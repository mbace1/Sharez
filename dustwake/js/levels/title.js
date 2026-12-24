// levels/title.js — behind the menu: the name of the game, stacked on a dune in the
// last of the sun. It is made of the same stuff as everything else, and sooner or
// later something comes up under it.
import * as THREE from 'three';
import { RAPIER } from '../physics.js';
import { dunes, wall, disc, smooth, noise2 } from './land.js';

const H = (x, z) => { const d = Math.max(0, 0), k = disc(x, z, 0, 0, 9, 12); void d; return 1.7 * dunes(x, z, { seed: 4 }) * (1 - 0.92 * k) + 0.7 * k + wall(z - 74 - 10 * noise2(x * 0.02, 5), x, z, 20, 3) * smooth(20, 60, Math.abs(x + 6)); };
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
let orbit = 0, home = [], next = 16, back = 0, shiver = 0;
export default {
  id: 'title', menu: true, look: 'blood', size: [128, 128], z0: -48, key: 40, name: '', kicker: '',
  height: H, rock: (x, z) => smooth(2, 5, z - 74 - 10 * noise2(x * 0.02, 5)) * smooth(20, 60, Math.abs(x + 6)),
  build(G, W) {
    orbit = 0; next = 10; back = 0; home = []; shiver = 0; const words = ['WAKE', 'DUST'], adv = { D: 1.72, U: 1.72, S: 1.72, T: 1.66, W: 1.96, A: 1.78, K: 1.72, E: 1.62 };
    words.forEach((w, row) => { const tot = [...w].reduce((s, c) => s + adv[c], 0); let x = tot / 2; for (const c of w) { const cx = x - adv[c] / 2; x -= adv[c]; const slot = G.flock.slot('letters', [c]); const y = 0.72 + 0.82 + row * 1.74; const T = G.physics.thing({ shapes: [RAPIER.ColliderDesc.cuboid(0.76, 0.85, 0.3)], obj: slot, x: cx, y: G.land.height(cx, 0) + y - 0.72, z: 0, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), density: 300, friction: 0.95, bounce: 0.02, fixed: true, kind: 'letter', surface: 'metal', noise: 1.4, data: { type: 'letter', r: 0.7, h: 0.8, def: { loud: 1.2 } } }); home.push({ T, x: cx, y: T.p.y, q: { ...T.q } }); } });
    W.checkpoint({ id: 'a', x: 0, z: -40 }); W.scatter(5, 26, -30, -14, 30, 40, (x, z) => Math.hypot(x, z) > 9 && !(Math.abs(x) < 7 && z < 0)); W.pebbles(6, 60, -14, -14, 14, 10); W.rock('slab_b', -13, 11, { rot: 0.5 }); W.rock('boulder_b', 12, 14, { rot: 1.5 }); W.rock('pillar', 21, 30, { rot: 1 }); W.rock('arch', -27, 40, { rot: 0.4 }); W.buttes([[-150, 300, 1.0, 0.4], [40, 420, 1.3, 1.9], [210, 330, 0.9, 3.0], [-330, 420, 1.4, 4.0]]);
    W.decor('ribs', 6.4, -2.6, { s: 1.3, rot: 0.6 }); G.things.spawn('skull', -5.2, -2.4, { yaw: 2.5 }); G.things.spawn('drum', -6.6, 1.2, { lie: true, yaw: 0.7 });
    const w = G.addWorm({ home: { x: 22, z: 24, bounds: { x0: -30, x1: 30, z0: -8, z1: 44 } }, size: 0.95 }); w.script = (o) => { if (next < 1.7 && !o.act) { return { tx: 0, tz: 1.2, want: 11, turn: 3, amp: 0.6 }; } const a = Math.atan2(o.x, o.z / 0.72) + 0.55; /* round and round the name, close enough to rattle it */ return { tx: Math.sin(a) * 9.5, tz: Math.cos(a) * 6.2, want: 7, turn: 3.6, amp: 0.46 }; }; w.place(9.5, 1, 0); G.player.god = true; G.rig.show(false);
  },
  update(G, dt) {
    const w = G.worms[0]; next -= dt; if (next < 0 && !w.act && Math.hypot(w.x, w.z - 1.2) < 5) { w.breach(0.2, 1.0, { show: true, yaw: 1.2, high: 0.5 }); next = 22; back = 8; for (const h of home) h.T.release(); /* the name stands fast until then, whatever the sand does under it */ } else if (next < -5) next = 4;
    if (back <= 0 && !w.act) { shiver += (Math.max(0, 1 - (Math.hypot(w.x, w.z) - 5) / 6) - shiver) * Math.min(1, dt * 3); for (const h of home) { const d = Math.hypot(w.x - h.x, w.z), k = Math.max(0, 1 - (d - 4) / 7) * 0.035; if (k > 0.001 || h.on) { h.on = k > 0.001; q.setFromAxisAngle(Z, (Math.random() - 0.5) * k); h.T.put(h.x + (Math.random() - 0.5) * k * 0.7, h.y + Math.random() * k * 0.5, 0, q.premultiply(q2.copy(h.q))); if (Math.random() < k * dt * 90) G.fx.dust(h.x, h.y - 0.7, -0.2, 1, 0.5); } } }
    if (back > 0) { back -= dt; if (back <= 0) for (const h of home) { h.T.body.setLinvel({ x: 0, y: 0, z: 0 }, true); h.T.put(h.x, h.y, 0, h.q); h.T.body.setBodyType(RAPIER.RigidBodyType.Fixed, true); G.fx.dust(h.x, h.y - 0.8, 0, 6, 1.2); } }
  },
  /** the letters fill the width of any screen, and sit in its top half, above the menu */
  lens(G, cam, dt) { orbit += dt; const tall = cam.aspect < 1, f = tall ? 58 : 42, t = 2 * Math.tan(f * Math.PI / 360), d = Math.max(7.9 / (t * cam.aspect), tall ? 0 : 11.6), see = t * d, a = Math.PI + (0.30 * Math.sin(orbit * 0.10) + 0.10) * (tall ? 0.55 : 1), g = G.land.height(0, 0), h = tall ? 2.6 : 1.5, x = Math.sin(a) * d, z = Math.cos(a) * d; cam.position.set(x, Math.max(G.land.height(x, z) + 0.8, g + h + 0.25 * Math.sin(orbit * 0.2)), z); cam.lookAt(0, g + 1.85 - see * (tall ? 0.21 : 0.235), 0); if (Math.abs(cam.fov - f) > 0.1) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); },
};
