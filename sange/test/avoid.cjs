// node sange/test/avoid.cjs - the dead see a blow coming: they step aside, hop back, go under it; where they land they are open; and they stand round you, not in a heap.
const assert = require('node:assert/strict'), { launch, open } = require('./kit.cjs');
(async () => {
  const b = await launch(); try {
    const p = await open(b, { w: 640, h: 360, query: '?seed=ASH7&skip&graphics=compatible', seed: 'avoid', seam: 'window.T = { SPAWN, run, enterStage, NIMBLE, aimFor };' }); await p.keyboard.press('Enter');
    const R = await p.evaluate(() => {
      const S = __sange.s, out = {}, me = () => S.players[0], clear = () => { for (const e of [...S.enemies]) e.remove(); S.enemies.length = 0; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; };
      T.enterStage({ type: 'rout', host: 'dead', view: 0 }); tick(160); T.run.stage = 6; for (const k in T.NIMBLE) T.NIMBLE[k] = 9;
      // one man, two paces off, facing you. You strike; what does he do?
      const one = (kind, type, o = {}) => {
        clear(); const q = me(); tick(50, 16, () => { q.mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; }); Object.assign(q, { state: 'fight', atk: null, buffer: null, stagger: 0, chainT: 9, missT: 0, mercy: 9, evT: 0 }); q.pos.set(0, 0, 0); q.yaw = 0;
        const e = T.SPAWN[kind](0, 2); Object.assign(e, { state: 'fight', cd: 9, guards: false, clad: 0, iron: false, bound: true, hp: 2, maxHp: 2, yaw: Math.PI, itch: 99, seenAtk: null, windT: 0 }); e.pos.set(0, 0, 1.9); tick(4, 16, () => { q.mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; });
        const x0 = e.pos.x, z0 = e.pos.z, hp = e.hp, clips = new Set(); Object.assign(q, o); q.attack(type, T.aimFor(q, type)); let most = 0, evs = 0, was = 0; const st = [];
        for (let i = 0; i < 26; i++) { tick(1, 16, () => { q.mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; }); if (e.evT > was) evs++; was = e.evT; if (e.evT > 0 || e.offT > 0) clips.add(e.pup.key[0]); most = Math.max(most, Math.hypot(e.pos.x - x0, e.pos.z - z0)); st.push(e.evDir); }
        return { evs, dir: e.evDir, hurt: hp - e.hp, moved: +most.toFixed(2), side: +(e.pos.x - x0).toFixed(2), back: +(e.pos.z - z0).toFixed(2), e, q };
      };
      const thin = ({ e, q, ...r }) => r;
      out.point = thin(one('ronin', 'thrust')); out.edge = ['ronin', 'spear', 'gaki', 'shinobi'].map(k => thin(one(k, 'cut'))); out.under = thin(one('ronin', 'sweep'));
      out.second = thin(one('ronin', 'cut', { missT: 1e9 }));                    // somebody has just dodged him: not again so soon
      // and what follows finds him: two petals in one cut, on one foot
      { const r = one('ronin', 'thrust'), { e, q } = r; for (let i = 0; i < 60 && !(e.offT > 0); i++) tick(1); out.landed = e.offT > 0; const hp = e.hp; q.atk = null; q.stagger = 0; q.chainT = 9; e.seenAtk = null; e.windT = 1e9; q.pos.set(e.pos.x, 0, e.pos.z - 1.5); q.yaw = 0; e.offT = 0.42; e.hp = 3; q.attack('cut', T.aimFor(q, 'cut')); for (let i = 0; i < 20 && e.hp === 3; i++) tick(1, 16, () => { q.mercy = 9; }); out.paid = 3 - e.hp; }
      // six in a heap on one side of you, none of them allowed to strike: a few seconds later they are all round you
      clear(); const q = me(); q.atk = null; q.pos.set(0, 0, 0); for (const k in T.NIMBLE) T.NIMBLE[k] = 0; const six = Array.from({ length: 6 }, (_, i) => { const e = T.SPAWN.bandit(3 + i * .3, 1); Object.assign(e, { state: 'fight', bound: true, cd: 99, itch: 99 }); e.pos.set(3.2 + (i % 2) * .8, 0, -1.4 + i * .55); return e; });
      const gap = () => { const a = six.map(e => Math.atan2(e.pos.x - q.pos.x, e.pos.z - q.pos.z)).sort((x, y) => x - y); return Math.max(...a.map((v, i) => i ? v - a[i - 1] : v + 6.283 - a[5])); };
      out.gap0 = gap(); tick(420, 16, () => { q.mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; six.forEach(e => { e.cd = 99; }); }); out.gap1 = gap();
      // everybody who waits gives ground, whether or not he has a run in him
      out.lost = []; for (const k of ['ghost', 'monk', 'archer', 'bandit', 'spear', 'glaive', 'gaki', 'shinobi', 'ronin', 'marked']) { clear(); q.pos.set(0, 0, 0); const e = k === 'marked' ? null : T.SPAWN[k](0, 3); if (!e) continue; Object.assign(e, { state: 'fight', bound: true, cd: 9, backT: .8 }); tick(40, 16, () => { q.mercy = 9; T.run.pulse = 1e9; e.itchF = -.2; }); if (!Number.isFinite(e.pos.x + e.pos.z)) out.lost.push(k); }
      return out;
    });
    console.log(JSON.stringify(R));
    assert(R.point.evs === 1 && !R.point.hurt && Math.abs(R.point.side) > .7, 'aside from a point');
    for (const r of R.edge) assert(r.evs === 1 && !r.hurt && r.moved > .7, 'out of the way of an edge');
    assert(R.under.evs === 1 && !R.under.hurt && R.under.dir === 'low' && R.under.moved < .5, 'under a sweep, and he stays where he is');
    assert(R.second.evs === 0 && R.second.hurt > 0, 'one man at a time');
    assert(R.landed && R.paid >= 2, 'where he lands he is open');
    assert(R.gap0 > 4.5 && R.gap1 < 3.2, 'they go round you');
    assert.deepEqual(R.lost, [], 'nobody walks off the world');
    assert.deepEqual(p.errors, []); console.log('ok: aside, back, under; open where he lands; and all round you');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
