// Low-memory Canvas2D view. Draws the same Rapier race and river from above;
// it never controls physics or advances the game clock.
import { COLORS } from './palette.js?v=9';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class ViewLite {
  constructor(host) {
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'Tooberz river, lightweight graphics');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    if (!this.ctx) throw Error('Canvas 2D is not available');
    this.focus = { z: 0 };
    this.lost = false;
    this.lite = true;
    host.replaceChildren(this.canvas);
    this.resize();
  }
  resize() {
    this.w = this.canvas.clientWidth || innerWidth;
    this.h = this.canvas.clientHeight || innerHeight;
    this.scale = clamp(this.w / 42, 4, 20);
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(this.canvas.width / this.w, 0, 0, this.canvas.height / this.h, 0, 0);
  }
  setSim(sim) {
    this.sim = sim;
    this.focus.z = -sim.river.START_S;
  }
  screenX(x, z) { return this.w * .5 + (x - this.sim.river.cx(-z)) * this.scale; }
  screenY(z) { return this.h * .69 + (z - this.focus.z) * this.scale; }
  toScreen(x, y, z, out) {
    out.x = this.screenX(x, z);
    out.y = this.screenY(z) - this.scale * .85;
    out.on = out.y >= 0 && out.y <= this.h && out.x >= 0 && out.x <= this.w;
    return out;
  }
  event() {}
  update(dt) {
    const sim = this.sim;
    if (!sim) return;
    const c = this.ctx, R = sim.river, k = this.scale, w = this.w, h = this.h;
    const humans = sim.tubers.filter(t => !t.bot && !t.finished);
    const racers = humans.length ? humans : sim.tubers;
    const s = racers.reduce((sum, t) => sum + t.s, 0) / racers.length;
    this.focus.z += (-s - this.focus.z) * (1 - Math.exp(-5 * dt));
    const top = -this.focus.z + h * .69 / k, bottom = top - h / k;
    const f = { x: 0, z: 0 };
    c.fillStyle = '#6ab68d'; c.fillRect(0, 0, w, h);
    // Short bands show current and river width; real obstacles still use sim coordinates.
    for (let y = 0; y < h; y += 6) {
      const row = top - y / k, hw = R.halfW(row) * k;
      c.fillStyle = '#dfd6a5'; c.fillRect(w / 2 - hw - 3, y, 2 * hw + 6, 6);
      c.fillStyle = R.rapid(row) > .3 ? '#248bb6' : '#258faf';
      c.fillRect(w / 2 - hw, y, 2 * hw, 6);
    }
    const start = Math.floor(bottom / 2) * 2;
    for (let row = start; row <= top; row += 2) for (let n = -2; n <= 2; n++) {
      const u = n * R.halfW(row) / 3.2;
      if (Math.abs(u) > R.halfW(row) - 1) continue;
      const x = R.cx(row) + u, z = -row;
      sim.water.flow(x, z, f);
      const shift = (sim.water.t * Math.max(.8, -f.z) + 10) % 2;
      const sx = this.screenX(x, z) + Math.sin(row + n) * k, sy = this.screenY(z - shift);
      c.fillStyle = f.z < -6 ? '#bdebf4' : '#58b6d2';
      c.fillRect(sx - k * .5, sy, k, f.z < -6 ? 3 : 1.5);
    }
    const line = (s0, a, b, ink, height = .55) => {
      if (s0 < bottom || s0 > top) return;
      c.fillStyle = ink; c.fillRect(w / 2 + a * k, this.screenY(-s0), (b - a) * k, height * k);
    };
    for (const [d] of R.DROPS) line(d, -R.halfW(d), R.halfW(d), '#bee8ed', .38);
    for (const g of R.GATES) {
      const p = R.gateState(g, sim.water.t), limit = R.halfW(g.s);
      line(g.s, -limit, 0, '#adefff'); line(g.s, 0, limit, p.open ? '#66ffb9' : '#ffae4f');
    }
    for (let b = -14; b < 14; b += 2) line(R.LENGTH, b, b + 1, '#fff', .8);
    const marker = (x,z,r,fill,outline) => {
      if (-z > top + 5 || -z < bottom - 5) return;
      c.beginPath(); c.arc(this.screenX(x,z), this.screenY(z), Math.max(2,r*k), 0, Math.PI * 2);
      c.fillStyle=fill; c.fill();
      if (outline) { c.strokeStyle=outline; c.lineWidth=Math.max(1.5,k*.15); c.stroke(); }
    };
    for (const a of sim.rocks) marker(a.x, a.z, a.r, '#626d82', '#9fa9bc');
    for (const a of sim.crates) if (a.respawn <= 0) marker(a.x, a.z, .55, '#ffd05d', '#633c37');
    for (const a of sim.mines) if (a.alive) {
      const p = a.body?.translation() ?? a;
      marker(p.x, p.z, .42, '#fff463', '#b66b2b');
    }
    for (const a of sim.floats) if (a.alive) {
      const p = a.body?.translation() ?? a;
      marker(p.x,p.z,.47,a.kind==='log' ? '#965a46' : '#ebcfa1');
    }
    for (const t of sim.tubes) {
      const p = t.body.translation();
      marker(p.x,p.z,1.08,COLORS[t.rider?.color ?? t.color] || '#fff','#173052');
      marker(p.x,p.z,.61,'#205872');
    }
    for (const t of sim.tubers) {
      const p = t.rider.translation();
      marker(p.x,p.z,t.seated ? .46 : .55, '#fffdf1', COLORS[t.color]);
    }
    for (const p of sim.pebbles) {
      const q = p.body.translation(); marker(q.x,q.z,.23,'#fff');
    }
    for (const a of sim.shots) if (a.x != null && a.z != null) marker(a.x,a.z,.3,'#ffec70');
  }
}
