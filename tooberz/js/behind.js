// WHO IS BEHIND YOU (v38): the lens looks down the river, and half of what happens to you comes from the other way.
// Under your own tube, on the side they are on, a mark for each rival close enough to matter who is not in the
// picture: their colour, what they are holding, and red when it is a duck that has your name on it.
// It only reads the sim. One player only: in a couch picture everybody can see everybody.
import { icon } from './icons.js?v=52';

const NEAR = 10, MOST = 3, DUCK = 26;                 // metres; how many marks at once; how far off a homing duck is said

/** who gets a mark: pure, so that a gate can ask it. me: {x,z}, yaw: the lens's, others: [{id,x,z,kind,duck}] */
export function marksFor(me, yaw, others) {
  const c = Math.cos(yaw), q = Math.sin(yaw);
  return others.map(o => { const dx = o.x - me.x, dz = o.z - me.z; return { ...o, d: Math.hypot(dx, dz), side: dx * c + dz * q, back: dz * c - dx * q }; })
    .filter(o => !o.seen && o.back > -.5 && o.d < (o.duck ? DUCK : NEAR)).sort((a, b) => !!b.duck - !!a.duck || a.d - b.d).slice(0, MOST);
}

/** a duck that is swimming at you, not past you */
export const coming = (s, p) => { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1, v = Math.hypot(s.vx, s.vz) || 1; return (dx * s.vx + dz * s.vz) / d / v > .86; };

export class Behind {
  constructor(root) { this.root = root; this.pool = []; this.at = { x: 0, y: 0, on: false }; }
  see(view, sim, me, colors, owed) {
    const list = [], { at } = this;
    if (me && view.chasing && sim.phase === 'run' && !me.finished && !me.out) {
      const seen = p => { view.toScreen(p.x, p.y + .6, p.z, at); return at.on; }, p = me.rider.translation();
      for (const t of sim.tubers) if (t !== me && !t.finished && !t.out) { const q = t.rider.translation(); list.push({ id: t.id, x: q.x, z: q.z, kind: t.item?.kind || '', owed: !!owed?.has(t.id), color: colors[t.color % colors.length], seen: seen(q) }); }
      for (const s of sim.shots) if (s.kind === 'homing' && s.owner !== me && coming(s, p)) list.push({ id: 'd', x: s.x, z: s.z, kind: 'homing', duck: true, color: '#ff3b30', seen: seen(s) });
      const show = marksFor(p, view.yaw || 0, list); view.toScreen(p.x, p.y - .3, p.z, at);
      const w = innerWidth, rx = Math.min(w * .36, Math.max(120, innerHeight * .3)), ok = at.on; list.length = 0;
      if (ok) for (const m of show) { const a = Math.atan2(m.back + .8, m.side); list.push({ ...m, a, px: at.x + Math.cos(a) * rx, py: Math.min(innerHeight - 30, at.y + rx * (.16 + Math.sin(a) * .5)), k: m.duck ? 1 : 1 - .45 * m.d / NEAR }); }
      // two on one spot stand side by side
      list.sort((a, b) => a.px - b.px); for (let i = 1; i < list.length; i++) list[i].px = Math.max(list[i].px, list[i - 1].px + 46);
    }
    for (let i = 0; i < Math.max(list.length, this.pool.length); i++) {
      const m = list[i], e = this.pool[i] ||= this.root.appendChild(Object.assign(document.createElement('div'), { className: 'behind', innerHTML: '<i></i><b></b>' }));
      if (!e.isConnected) this.root.appendChild(e); e.hidden = !m; if (!m) continue;
      if (e.kind !== m.kind) { e.kind = m.kind; e.lastChild.innerHTML = m.kind ? icon(m.kind) : ''; }
      e.classList.toggle('bare', !m.kind); e.classList.toggle('owed', !!m.owed); e.classList.toggle('duck', !!m.duck); e.style.setProperty('--c', m.color); e.style.opacity = m.k.toFixed(2); e.style.transform = `translate(${m.px.toFixed(1)}px, ${m.py.toFixed(1)}px) translate(-50%, -50%) scale(${(.75 + .3 * m.k).toFixed(2)})`; e.firstChild.style.rotate = (m.a * 57.3).toFixed(0) + 'deg';
    }
  }
}
