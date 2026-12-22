// Puppets: what a fighter looks like. The game decides (where he stands, what he is
// doing, how far through it he is); a puppet reads that and never decides anything.
//
// One rule holds it together: a strike lands when the rules say, so the clock of a
// blow is the game's and the body is told which moment of its move to show.
import * as THREE from './vendor/three.module.min.js';
import { LIE, ground } from './place.js?v=8';
import { loadWardrobe, loadMoves, teach, Body } from './body.js?v=8';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u), lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], some = p => Math.random() < p;

let stuff = null;
export async function loadPuppets(base, light) {
  const at = n => globalThis.SANGE_MODELS?.[n] || base + n;                       // the single-file build carries them inside
  const [moves, [ronin, , crowd, troll]] = await Promise.all([loadMoves(at('moves.bin')), loadWardrobe(['ronin.glb', 'dead.glb', 'crowd.glb', 'troll.glb'].map(at), { size: light ? 256 : 512, aniso: light ? 1 : 8 })]);
  Object.assign(moves.clips.Hurl, { load: 1.24, live: [1.33, 1.42] });
  for (const m of [ronin, crowd, troll]) teach(m, moves); return stuff = { ronin, crowd, troll, moves };
}

// ---------- what they wear ----------
// Red belongs to the living. The dead are bone, rust, indigo gone grey.
const RIBS = ['bone', 'bonein', 'sinew'], BONES = [...RIBS, 'ember', 'void', 'skull', 'jaw'], SWORD = ['blade', 'ito'], HAT = ['straw', 'strawin'], HELM = ['helm', 'neckguard'], ARMOUR = ['lame', 'iron', 'leather'];
const RUST = { blade: [.42, .34, .28] }, GREY = () => { const g = rand(.5, .95); return [g, g * .97, g * .88]; };
const BIG = ['hide', 'bone', 'void', 'ember', 'tusk', 'skirt', 'rope'];
const DEAD = {
  zombie: () => ({ wear: [...BONES, 'hakama', ...some(.5) ? ['sash'] : [], ...some(.3) ? ['kimono'] : [], ...some(.4) ? ['wrap'] : []], torn: rand(.62, .86) }),
  bandit: () => ({ wear: [...BONES, ...SWORD, 'hakama', 'sash', ...some(.7) ? ['kimono'] : [], ...some(.10) ? HAT : [], ...some(.5) ? ['wrap', 'zori'] : []], torn: rand(.45, .72) }),
  ronin: () => ({ wear: [...BONES, ...SWORD, 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', ...ARMOUR, ...some(.85) ? HELM : [], ...some(.3) ? ['crest'] : []], torn: rand(.35, .6) }),
  spear: () => ({ wear: [...BONES, 'haft', 'spike', 'hakama', 'kimono', 'sash', 'wrap', 'zori', ...some(.55) ? ['helm'] : [], ...some(.6) ? ['lame'] : []], torn: rand(.4, .65) }),
  archer: () => ({ wear: [...BONES, 'bow', 'hakama', 'sash', 'wrap', ...some(.3) ? HAT : [], ...some(.5) ? ['kimono'] : []], torn: rand(.5, .7) }),
  shinobi: () => ({ wear: [...BONES, 'sai', 'saiwrap', 'cowl', 'hakama', 'wrap', 'collar', 'sash', 'tabi', ...some(.45) ? ['kimono'] : []], torn: rand(.3, .55), dark: .5, dye: { tabi: [.6, .6, .8] } }),
  glaive: () => ({ wear: [...BONES, 'haft', 'glaive', 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', 'helm', ...some(.5) ? ['lame', 'leather', 'iron'] : []], torn: rand(.35, .55) }),
  monk: () => ({ wear: [...RIBS, 'skull', 'jaw', 'basket', 'basketin', 'staff', 'rings', 'beads', 'coat', 'kimono', 'hakama', 'sash', 'wrap', 'zori'], torn: rand(.35, .5), dark: .7 }),
  headless: () => ({ wear: [...RIBS, 'nodachi', 'longito', 'tsuba', 'trophy', 'trophyeye', 'trophyvoid', 'trophyhair', 'wisp', 'hakama', 'kimono', 'sash', 'wrap', 'tabi', ...ARMOUR], torn: rand(.35, .5), dye: { lame: [.75, .22, .16] } }),
  gaki: () => ({ wear: [...BONES, 'gskin', ...some(.7) ? ['sash'] : []], torn: rand(.5, .8), dye: { hide: [[.95, .9, .8], [.72, .78, .70], [.85, .72, .66]][Math.random() * 3 | 0] } }),
  ghost: () => ({ wear: [...RIBS, 'skull', 'shroud', 'shroudbelt', 'longhair'], torn: .4, dye: { sash: [1.25, 1.32, 1.4], collar: [.7, .75, .8], hair: [.55, .6, .7] } }),
  troll: () => ({ of: 'troll', wear: [...BIG, 'moss', 'twig', 'bloom', 'stuck', 'log'], torn: 0, dye: { hide: [.86, .9, .86] } }),
  oni: () => ({ of: 'troll', wear: [...BIG, 'horn', 'mane', 'kanabo', 'kstud', 'kgrip'], torn: 0, dye: { hide: some(.5) ? [.92, .40, .32] : [.42, .52, .74] } }),
  lord: () => ({ of: 'troll', wear: [...BIG, 'horn', 'mane', 'kanabo', 'kstud', 'kgrip', 'stuck'], torn: 0, dye: { hide: [.98, .30, .22] } }),
  marked: () => ({ wear: [...BONES, ...SWORD, 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', ...ARMOUR, ...HELM, 'crest'], torn: .3, eyes: 3 }),
};
// the players: the same man in four coats, told apart by the cloth that moves
const LIVE = [
  {}, { scarf: [.34, .62, .95], coat: [1.15, .95, .8], hakama: [.7, .6, .55], kimono: [1.1, .9, .75] },
  { scarf: [.30, .95, .62], coat: [.72, 1.05, .9], hakama: [.62, .72, .66], kimono: [.7, 1, .85] },
  { scarf: [1.35, 1.6, .5], coat: [1.35, 1.2, .8], hakama: [.95, .85, .6], kimono: [1.3, 1.1, .7] }];
// the last of them wears what you wear, and has worn it longer
const PALE = { coat: [2.6, 2.5, 2.4], hakama: [.45, .42, .42], kimono: [1.7, 1.6, 1.5], scarf: [.22, .2, .24], straw: [.5, .46, .44], strawin: [.4, .4, .4], lame: [.35, .32, .35], collar: [.5, .5, .5] };

// ---------- which move is which strike ----------
const MOVE = { cut: ['Cut', 'Cut2', 'Cut3'], sweep: ['Sweep', 'Cut2', 'Sweep'], thrust: ['Thrust', 'Thrust', 'Thrust'], kiai: ['Sweep'], smash: ['Cut3'], swipe: ['Sweep'], claw: ['Cut'], pike: ['Thrust'] };
const DMOVE = { cut: ['DCut', 'DSweep', 'DClaw'], sweep: ['DSweep', 'DCut', 'DSweep'], thrust: ['DCut'], claw: ['DClaw'], smash: ['DClaw'], swipe: ['DSweep'], pike: ['DPike'], kiai: ['DSweep'] };
// the ones with a way of their own: how they stand, how they go, what each blow is
const OWN = {
  shinobi: { stand: 'SaiIdle', run: 'SaiRun', from: 1.5, block: 'SaiIdle', caught: 'SaiCatch', saix: ['SaiX'], stab: ['SaiStab'], leap: ['SaiLeap'], edge: 'sai' },
  headless: { stand: 'NodIdle', nodsweep: ['NodSweep'], nodcut: ['NodCut'], edge: 'nodachi' }, glaive: { stand: 'PikeIdle', reap: ['PikeSweep'], pike: ['DPike'], edge: 'glaive' },
  monk: { stand: 'MonkIdle', edge: 'staff' }, ghost: { stand: 'Float', walk: 'Float', wail: ['Wail'], fell: 'Wail', edge: 'blade' },
  gaki: { stand: 'CrawlIdle', walk: 'Crawl', run: 'Crawl', from: 9, hit: 'CrawlIdle', pounce: ['Pounce'], fell: 'DieLow', edge: 'blade' },
  ...Object.fromEntries(['troll', 'oni', 'lord'].map(k => [k, { stand: 'Hulk', walk: 'Tread', smash: ['Slam'], swipe: ['Haul'], hurl: ['Hurl'], big: true, edge: k === 'troll' ? 'log' : 'kanabo' }])),
};
const WALKS = ['Shamble1', 'Shamble2', 'Shamble3'];
const FELL = { back: ['DieBack'], front: ['DieFront', 'DieKnees'], sweep: ['DieKnees', 'DieFront', 'DieBack'] };

// ---------- the light a blade leaves ----------
const HIST = 12, SUB = 4, ROWS = (HIST - 1) * SUB + 1;
class Trail {
  constructor(scene, mine) {
    const n = ROWS * 3, g = this.g = new THREE.BufferGeometry(), idx = []; this.scene = scene; this.mine = mine;
    this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 3));
    for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; scene.add(this.m);
    this.h = Array.from({ length: HIST }, () => ({ a: new V3(), b: new V3(), v: 0 })); this.on = 0; this.fresh = true;
  }
  step(dt, base, tip, want) {
    this.on += (want - this.on) * (1 - Math.exp(-(want ? 70 : 20) * dt)); if (this.on < .01 && !want) { this.m.visible = false; this.fresh = true; return; }
    const h = this.h; if (this.fresh) { for (const p of h) { p.a.copy(base); p.b.copy(tip); p.v = 0; } this.fresh = false; }
    if (dt > 0) { const p = h.pop(); p.a.copy(base); p.b.copy(tip); p.v = want; h.unshift(p); }
    const tone = this.mine ? [[.10, .015, .02], [1.5, 1.15, 1.05]] : [[.04, .02, .015], [.62, .44, .34]], P = this.P, C = this.C;
    for (let r = 0; r < ROWS; r++) {
      const x = r / SUB, i = Math.min(HIST - 2, x | 0), t = x - i, q = [h[Math.max(0, i - 1)], h[i], h[i + 1], h[Math.min(HIST - 1, i + 2)]], t2 = t * t, t3 = t2 * t, w = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2];
      const o = r * 9, v = this.on * (1 - r / (ROWS - 1)) ** 1.7 * lerp(q[1].v, q[2].v, t);
      for (let c = 0; c < 3; c++) {
        const k = 'xyz'[c], a = w[0] * q[0].a[k] + w[1] * q[1].a[k] + w[2] * q[2].a[k] + w[3] * q[3].a[k], b = w[0] * q[0].b[k] + w[1] * q[1].b[k] + w[2] * q[2].b[k] + w[3] * q[3].b[k];
        P[o + c] = a; P[o + 3 + c] = lerp(a, b, .84); P[o + 6 + c] = b; C[o + c] = 0; C[o + 3 + c] = v * tone[0][c]; C[o + 6 + c] = v * tone[1][c];
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.m.visible = true;
  }
  free() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

// ---------- one puppet ----------
const _a = new V3(), _b = new V3(), blob = new THREE.RingGeometry(0, 1, 20, 3).rotateX(-Math.PI / 2);
const blobM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: LIE + 'varying vec2 u; void main(){ u = position.xz; gl_Position = projectionMatrix * viewMatrix * lie(modelMatrix * vec4(position, 1.), .03); }', fragmentShader: 'varying vec2 u; void main(){ float d = 1. - length(u); gl_FragColor = vec4(.01, .012, .02, .55 * d * d); }' });
export class Puppet {
  constructor(scene, f) {
    this.f = f; this.scene = scene; const kind = f.isPlayer || f.display ? 'live' : f.kind; this.hero = kind === 'live' || kind === 'master' || kind === 'marked';
    if (kind === 'live' || kind === 'master') this.body = new Body(stuff.ronin, { dye: kind === 'master' ? PALE : LIVE[f.slot || 0], old: kind === 'master' ? [.4, .32, .55, .35] : [0, 0, 0, 0], rim: kind === 'master' ? [1, .3, .2, .5] : [.62, .7, .92, .30] });
    else { const d = (DEAD[kind] || DEAD.bandit)(), k = d.dark || 1, g = GREY(); this.body = new Body(stuff[d.of || 'crowd'], { wear: d.wear, old: [Math.random(), d.torn, rand(.55, .9), rand(.1, .4)], rim: [.5, .58, .75, .4], dye: { ...RUST, hakama: g.map(v => v * k), kimono: GREY().map(v => v * k), coat: GREY().map(v => v * .85), wrap: [.62 * k, .58 * k, .5 * k], straw: [.62, .56, .5], strawin: [.6, .55, .5], bone: [.86, .8, .7], lame: [.8, .72, .7], ...d.dye } }); this.eyes = d.eyes || 1; }
    this.eye = kind === 'live' ? 0 : ({ oni: 2.2, lord: 3.6, marked: 2.6, master: 2 })[kind] || 1; if (this.eye) this.body.u.uLit.value = (this.lit = this.body.model.lit).map(v => v.clone().multiplyScalar(this.eye)); this.veil = f.state === 'lurk' ? 1 : 0; if (this.veil) this.body.u.uAsh.value.set(0, 0, 0);
    const b = this.body, own = this.own = kind === 'live' || kind === 'master' ? {} : OWN[kind] || {}, w = this.weapon = kind === 'spear' ? 'spear' : own.edge || 'blade'; this.kind = kind; b.root.scale.setScalar(f.S); scene.add(b.root);
    const tip = b.model.edge[w] || new V3(0, 1, 0); this.tip = tip.clone(); this.base = tip.clone().multiplyScalar(w === 'spear' ? .84 : w === 'glaive' ? .74 : .36);
    this.high = new Set([...Array(b.B).keys()].filter(j => !b.low.has(j)));
    this.shadow = new THREE.Mesh(blob, blobM); this.shadow.scale.setScalar((own.big ? .9 : .62) * f.S); scene.add(this.shadow);
    this.trail = ['zombie', 'archer', 'monk', 'ghost', 'gaki'].includes(kind) ? null : new Trail(scene, f.isPlayer || f.display);
    this.walk = pick(WALKS); this.off = rand(0, 5); this.T = 0; this.key = ''; this.clock = rand(0, 3); this.vel = new V3(); this.last = null; this.yawV = 0; this.lean = 0; this.look = 0; this.hip = 0; this.evT = 0; this.evA = 9; this.stag = 0; this.n = 0; this.up = 9; this.up0 = false; this.rise = f.kind === 'zombie' && !f.isPlayer ? pick(['Rise1', 'Rise3', 'Rise2']) : 'Rise1'; this.fell = null; this.step = 0;
    if (kind === 'archer') this.string = this.strung();
  }
  strung() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xb8ae9a, transparent: true, opacity: .8 })); l.frustumCulled = false; this.scene.add(l); return l; }
  bone(n) { return this.body.bone(n); }
  // the clip, the moment in it, and how long to take getting there
  choose(dt) {
    const f = this.f, a = f.atk, b = this.body, C = b.model.clips, hero = this.hero, own = this.own, S = f.S, sp = this.speed;
    const go = (key, fade, rate = 1) => { if (key !== this.key) { this.key = key; this.T = 0; this.fade = fade; } else this.T += dt * rate; return this.T; };
    const say = (clip, t, extra) => ({ clip, t, ...extra });
    if (f.dead) {
      if (!this.fell) this.fell = hero ? 'Die' : own.fell || pick(own.big ? FELL.sweep : FELL[f.fall] || FELL.front);
      if (this.fell === 'Wail') return say('Wail', Math.min(.7, go('dead', .15, .8)));
      if (own.big) return say(this.fell, go('dead', .22, .8) + .05);
      return say(this.fell, go('dead', .10, hero ? 1.1 : 1.15) + (hero ? .12 : .1));
    }
    if (f.down) { this.up0 = true; const t = go('down', .12, 1); return t < C.Fall.T ? say('Fall', t) : say('Down', t - C.Fall.T); }
    if (this.up0) { this.up0 = false; this.up = 0; }
    this.up += dt; if (this.up < 1 && !a && f.evT <= 0 && (sp < .6 || this.up < .3)) return say('Stand', go('stand', .1, 1.1));
    if (f.state === 'rise') { const c = C[this.rise]; go('rise', 0); return say(this.rise, c.T * (1 - clamp(f.riseT / (f.riseN ||= f.riseT), 0, 1)) ** .9); }
    if (a) {
      if (a !== this.a) { this.a = a; this.n++; }
      const set = own[a.type] || (hero ? MOVE : DMOVE)[a.type] || MOVE.cut, clip = a.dash && a.type === 'cut' ? 'Cut3' : set[Math.min(a.ch, set.length - 1)], c = C[clip], quick = f.isPlayer || a.ch > 0 || a.dash; go('a' + this.n, quick ? .075 : .18);
      const from = f.isPlayer ? c.load - .04 : a.ch ? Math.max(0, c.load - .35) : Math.min(.12, c.load); let t;
      if (a.phase === 'w') { const u = clamp(a.t / a.dw, 0, 1); t = f.isPlayer ? lerp(from, c.live[0], u * u * .4 + u * .6) : u < .8 ? lerp(from, c.load, ease(u / .8)) : lerp(c.load, c.live[0], (u - .8) / .2); }     // the dead raise it, hold it there a moment, and then
      else if (a.phase === 'a') t = lerp(c.live[0], c.live[1], clamp(a.t / a.da, 0, 1));
      else t = c.live[1] + a.t * clamp((c.T - c.live[1]) / Math.max(.2, a.dr), .9, f.isPlayer ? 1.15 : 1.5);
      return say(clip, t);
    }
    if (f.evT > 0 || this.evA < .5) {
      const back = f.evDir === 'back'; if (f.evT > 0 || sp < 1.2 && this.evA < .5) { const t = this.evA; go('e' + this.evN, .06); return say(back ? 'DodgeB' : 'DodgeF', t < f.evTot ? t / f.evTot * .44 : .44 + (t - f.evTot) * 1.2); }
    }
    if (f.stagger > 0) { const clip = hero ? 'Hit' : own.hit || 'DHit', t = go('h' + this.hits, .05); return say(clip, t * clamp(C[clip].T / Math.max(.3, this.stagN), .45, 1.5)); }
    if (f.riposteT > .75 && f.isPlayer) return say('Parry', go('parry', .04) + .1);
    if (f.state === 'busy' && f.busyKeys) return say('Flick', go('flick', .2, 1.25));
    if (f.drawT > 0) return say('Draw', (go('draw', .2), f.drawT)); if (this.key === 'draw' && this.T < .7) return say('Draw', 1.15 + (this.T += dt));
    if (f.ringT > 0) return say('Ring', (go('ring', .2), f.ringT));
    const guard = f.guarding, bow = !!this.string, stand = own.stand || (this.weapon === 'spear' ? 'PikeIdle' : bow ? 'BowIdle' : null);
    if (guard && f.guardT < (own.caught ? .5 : .28)) return own.caught ? say(own.caught, go('bh' + f.guardP.toFixed(2), .03)) : say('BlockHit', go('bh' + f.guardP.toFixed(2), .03));
    if (sp > (guard ? .12 : .22)) {
      const run = hero ? sp > 2.5 && !guard : sp > (own.from || 2.7), clip = hero ? run ? 'Run' : 'Walk' : run ? own.run || 'Lope' : own.walk || this.walk, c = C[clip], rev = Math.abs(this.hip) > 1.9 || this.backwards ? -1 : 1;
      this.step += dt * (c.speed ? clamp(sp / (c.speed * S), .45, hero ? 2.3 : 2.6) : 1) * rev; go(clip + (guard ? 'g' : ''), run ? .16 : .24);
      return say(clip, this.step + this.off, { top: guard ? own.block || 'Block' : own.walk || run && own.run ? null : stand, moving: !own.walk || own.big });
    }
    if (guard && !own.block) return say('Block', go('block', hero ? .07 : .22)); this.step = 0;
    return say(hero ? 'Guard' : stand || 'Sway', go('stay', .3) + this.off);
  }
  update(dt, wind) {
    const f = this.f, b = this.body, S = f.S; if (this.still) return;
    if (!this.last || this.last.distanceToSquared(f.pos) > 9) { this.last = f.pos.clone(); this.vel.set(0, 0, 0); this.yaw0 = f.yaw; b.wet = null; }
    if (dt > 0) { _a.subVectors(f.pos, this.last).divideScalar(dt); if (_a.lengthSq() < 400) this.vel.lerp(_a, 1 - Math.exp(-14 * dt)); } this.last.copy(f.pos);
    // what the game walked him at, not what a crowd shoved him by
    this.speed = Math.min(Math.hypot(this.vel.x, this.vel.z), (f.speedNow || 0) + .5) * (f.speedNow > .05 || f.isPlayer || f.display ? 1 : 0);
    if (f.evT > this.evT + .05) { this.evA = 0; this.evN = (this.evN || 0) + 1; } else this.evA += dt; this.evT = f.evT;
    if (f.stagger > this.stag + .08) { this.hits = (this.hits || 0) + 1; this.stagN = f.stagger; } this.stag = f.stagger;
    const p = this.choose(dt), quick = 1 - Math.exp(-10 * dt); let top = null;
    b.read(p.clip, p.t); if (p.top) { top = p.top; b.read(top, this.clock, 1, this.high); }
    b.settle(dt, this.key + (top || ''), this.fade);
    // ---- where he faces, and where his hips go when he does not walk where he faces
    let yaw = f.yaw + (f.spin || 0), hip = 0; this.backwards = false;
    if (this.key[0] === 'e' && f.evT + .12 > 0 && this.evA < .5) { const to = Math.atan2(f.evV.x, f.evV.z) + (f.evDir === 'back' ? Math.PI : 0); this.turn = angDiff(to, f.yaw); } else this.turn = (this.turn || 0) * Math.exp(-9 * dt); yaw += this.turn;
    if (p.moving && this.speed > .15) { hip = angDiff(Math.atan2(this.vel.x, this.vel.z), f.yaw); if (Math.abs(hip) > 1.75) { hip = angDiff(hip, Math.PI); this.backwards = true; } hip = clamp(hip, -1.15, 1.15); }
    this.hip += (hip - this.hip) * quick;
    b.root.position.set(f.pos.x, ground(f.pos.x, f.pos.z), f.pos.z); b.root.rotation.y = yaw; b.root.updateMatrixWorld(true);
    if (Math.abs(this.hip) > .02 && !f.dead) { b.bend('hips', 0, this.hip, 0); b.bend('spine', 0, -this.hip * .55, 0); b.bend('chest', 0, -this.hip * .45, 0); }
    // ---- he leans into a turn and a start, and looks at whoever matters
    if (dt > 0) { const w = clamp(angDiff(f.yaw, this.yaw0) / dt, -8, 8); this.yaw0 = f.yaw; this.yawV += (w - this.yawV) * quick; }
    const calm = !f.atk && !f.dead && !f.down && f.stagger <= 0 && f.state !== 'rise' ? 1 : 0; this.lean += (clamp(-this.yawV * this.speed * .012, -.22, .22) * calm - this.lean) * quick;
    if (Math.abs(this.lean) > .01) b.bend('spine', 0, 0, this.lean);
    const o = calm ? f.lock : null; let look = 0; if (o && !o.dead) { look = angDiff(Math.atan2(o.pos.x - f.pos.x, o.pos.z - f.pos.z), yaw); look = Math.abs(look) > 1.9 ? 0 : clamp(look, -.75, .75); }
    this.look += (look - this.look) * (1 - Math.exp(-5 * dt)); if (Math.abs(this.look) > .03) { b.bend('neck', 0, this.look * .45, 0); b.bend('head', 0, this.look * .45, 0); }
    if (f.flinch > .05 && !f.dead) b.bend('chest', -.28 * f.flinch, .22 * f.flinch * f.stagSide, 0);
    this.clock += dt; b.swing(dt, wind);
    // ---- steel
    const sword = this.bone('sword'), a = f.atk; sword.updateWorldMatrix(false, false); this.tipW = sword.localToWorld((this.tipW || new V3()).copy(this.tip)); this.baseW = sword.localToWorld((this.baseW || new V3()).copy(this.base));
    if (this.trail) this.trail.step(dt, this.baseW, this.tipW, a && (a.phase === 'a' || a.phase === 'w' && a.t > a.dw - .05 || a.phase === 'r' && a.t < .05) ? 1 : this.key === 'flick' && this.T > .3 && this.T < .52 ? .5 : 0);
    if (this.string) this.draw();
    this.bone('hips').getWorldPosition(_a); this.shadow.position.set(_a.x, .018, _a.z); this.shadow.visible = f.state !== 'rise';
    // ---- light from inside: a blow, the kiai, the last few in the row
    const u = b.u; u.uGlow.value.w = f.flinch ** 3 * (f.isPlayer ? .3 : .34); if (f.isPlayer) u.uGlow.value.w += f.ki >= 100 ? .05 + .03 * Math.sin(this.clock * 5) : 0;
    // ---- some are not there, and then are
    if (this.veil > 0 && !f.dead) { if (f.state !== 'lurk' || f.riseN) this.veil = Math.max(0, this.veil - dt * .8); u.uGone.value = this.veil; if (!this.veil) u.uAsh.value.set(...this.kind === 'ghost' ? [.10, .20, .30] : [1.5, .40, .13]); this.shadow.visible = this.veil < .5; } else if (!f.dead) { u.uGone.value = f.fade; if (f.fade > 0) this.shadow.visible = f.fade < .5; }
    // ---- the eyes: brighter as the arm goes back
    if (this.eye) { const a = f.atk, k = this.eye * (f.dead ? Math.max(0, 1 - f.deadT * 1.6) : a && a.phase === 'w' ? 1 + 2.6 * a.t / a.dw : f.state === 'lurk' ? .8 + .3 * Math.sin(this.clock * 2) : 1); if (Math.abs(k - this.lk) > .02 || this.lk === undefined) { this.lk = k; u.uLit.value.forEach((v, i) => v.copy(this.lit[i]).multiplyScalar(k)); } }
    if (f.dead && !f.isPlayer) { const g = clamp((f.deadT - (f.lie ?? 4.5)) / 1.5, 0, 1); u.uGone.value = g; this.shadow.visible = g < .4; if (f.deadT > 2.4 && g === 0) this.rest = true; }
  }
  // the bowstring, from tip to tip by way of the hand that draws it
  draw() {
    const h = this.bone('handL'), P = this.string.geometry.attributes.position, S = this.f.S, W = this.body.model.W[this.body.i.handL];
    this.ends ||= bowEnds(this.body.model).map(e => e.clone().sub(W.p).applyQuaternion(W.q.clone().invert()));
    h.updateWorldMatrix(false, false); const [p, q] = this.ends.map(e => h.localToWorld(e.clone())), drawn = this.f.drawT > .3 && !this.f.dead, m = drawn ? this.bone('handR').getWorldPosition(_b).addScaledVector(_a.set(Math.sin(this.f.yaw), 0, Math.cos(this.f.yaw)), .06 * S) : _b.lerpVectors(p, q, .5);
    P.setXYZ(0, p.x, p.y, p.z); P.setXYZ(1, m.x, m.y, m.z); P.setXYZ(2, q.x, q.y, q.z); P.needsUpdate = true; this.string.visible = !(this.f.dead && this.f.deadT > 3);
  }
  free() { this.scene.remove(this.body.root, this.shadow); this.body.free(); if (this.trail) this.trail.free(); if (this.string) { this.scene.remove(this.string); this.string.geometry.dispose(); this.string.material.dispose(); } }
}
function bowEnds(m) {
  if (m.bowEnds) return m.bowEnds; const r = m.parts.bow, P = m.geo.attributes.position, I = m.geo.index.array, lo = new V3(0, 9, 0), hi = new V3(0, -9, 0), v = new V3();
  // the ends are the two points farthest from the grip, either side
  const g = m.W[m.at.handL].p, w = new V3(0, 0, 0); let best = 0; for (let i = r[0]; i < r[0] + r[1]; i++) { v.fromBufferAttribute(P, I[i]); const d = v.distanceToSquared(g); if (d > best) { best = d; hi.copy(v); } }
  best = 0; for (let i = r[0]; i < r[0] + r[1]; i++) { v.fromBufferAttribute(P, I[i]); if (w.subVectors(v, g).dot(_a.subVectors(hi, g)) > 0) continue; const d = v.distanceToSquared(g); if (d > best) { best = d; lo.copy(v); } }
  return m.bowEnds = [hi.clone(), lo.clone()];
}
