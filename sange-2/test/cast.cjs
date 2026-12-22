// node sange-2/test/cast.cjs [out-dir] — everybody in the wood, through the real renderer.
// Each of them stands, walks, throws every blow they own, is hit, and falls: nothing may
// come out as not-a-number, nothing may get stuck, and no picture may cost too much.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { launch, open } = require('./kit.cjs');
const out = process.argv[2] ? path.resolve(process.argv[2]) : null;
const SEAM = `window.cast = {
  kinds: Object.keys(SPAWN), atk: k => [...new Set([...(KIND[k].atk || []), ...(KIND[k].far || [])])].filter(t => ATK[t]),
  clear() { for (const e of enemies) e.remove(); enemies.length = 0; for (const c of corpses) c.remove(); corpses.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; players[0].mercy = 1e9; players[0].hp = 5; players[0].pos.set(0, 0, 6); },
  bring(k, x = 0, z = 0) { const e = SPAWN[k](x, z); e.state = 'fight'; e.riseT = 0; e.riseN = 1; e.pup.veil = 0; e.fade = 0; e.cd = 99; return e; },
  sane(e) { let bad = 0; e.pup.body.root.traverse(o => { if (!o.matrixWorld.elements.every(Number.isFinite)) bad++; }); return bad === 0; }, die, V3 };`;
(async () => {
  const b = await launch(); if (out) fs.mkdirSync(out, { recursive: true });
  try {
    const look = async (light) => {
      const p = await open(b, { w: 720, h: 440, query: light ? '?graphics=compatible' : '', seam: SEAM, seed: 'CAST' }); await p.keyboard.press('Enter'); await p.evaluate(() => tick(10));
      const kinds = await p.evaluate(() => cast.kinds); assert(kinds.length >= 13, 'thirteen kinds of dead: ' + kinds);
      const lines = [];
      for (const k of light ? ['troll', 'shinobi', 'ghost'] : kinds) {
        const r = await p.evaluate(k => {
          cast.clear(); const e = cast.bring(k), S = e.S, got = { S, done: [], stuck: [] }; __sange.s.players[0].pos.set(0, 0, 2.6 * S);
          window.__camO = { p: [1.3 * S, 1.35 * S, 2.7 * S], l: [0, .92 * S, 0] }; tick(12); const c = paint(); got.calls = c.calls; got.tris = c.tris; return got;
        }, k);
        if (out && !light) await p.screenshot({ path: path.join(out, k + '.png') });
        Object.assign(r, await p.evaluate(k => {
          const e = __sange.s.enemies[0], done = [], stuck = []; let sane = cast.sane(e);
          for (const t of cast.atk(k)) { e.atk = null; e.stagger = 0; e.fade = 0; e.pos.set(0, 0, 0); if (!e.attack(t)) { stuck.push(t + ' refused'); continue; } let n = 0, seen = ''; while (e.atk && n++ < 200) { if (!seen.endsWith(e.atk.phase)) seen += e.atk.phase; tick(1); sane = sane && cast.sane(e); } (n < 200 && seen === 'war' ? done : stuck).push(t + ':' + seen); }
          e.stagger = .5; tick(10); sane = sane && cast.sane(e); cast.die(e, __sange.s.players[0], new cast.V3(e.pos.x, 1.1, e.pos.z), new cast.V3(0, 0, -1), { type: 'cut' }); for (let i = 0; i < 40; i++) { tick(1); sane = sane && cast.sane(e); }
          return { done, stuck, sane, fallen: !!e.dead };
        }, k));
        assert(r.tris > 0 && r.calls > 0, k + ' did not render'); assert(r.sane, k + ' came apart'); assert.deepEqual(r.stuck, [], k); assert(r.fallen, k + ' would not fall');
        assert(r.calls < (light ? 90 : 170), `${k}: ${r.calls} draw calls`); lines.push(`${k} ${r.calls}/${Math.round(r.tris / 1000)}k ${r.done.map(t => t.split(':')[0]).join(' ')}`);
      }
      assert.deepEqual(p.errors, []); await p.close(); return lines;
    };
    const [full, light] = await Promise.all([look(false), look(true)]);
    console.log(full.join('\n')); console.log('light: ' + light.join(' · '));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
