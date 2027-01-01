// node sange/test/run.cjs — a bot plays whole nights through real key presses.
//
// The gate: three nights with the bot kept on its feet must reach dawn, through
// every boss, blessing and fork, with no page error and nothing that gets
// stuck; and somebody who hardly ever dodges must still get past stage one.
//
// The ruler: `node sange/test/run.cjs --measure 8 good` plays 8 nights with no
// help and prints how far each one got. Skills: new, ok, good. SWORD=long and OATH=cup in front of it give it those,
// and KEEP='{"roots":{"life":[3,0]},"dark":2}' what it would have brought from the nights before.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');

// ---- in the page: the bot sees what a player sees, and presses keys ----
function bot(skill, assist) {
  const S = { new: { late: .75, miss: .75, every: 15, parry: 0 }, ok: { late: .62, miss: .3, every: 7, parry: 0 }, good: { late: .55, miss: .12, every: 5, parry: .7 } }[skill];
  const held = new Set(), seen = new Map(); let n = 0;
  const send = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, key: code }));
  const hold = (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); send(on ? 'keydown' : 'keyup', code); };
  const tap = code => { send('keydown', code); send('keyup', code); }, drop = () => { for (const c of [...held]) hold(c, false); };
  const notices = key => { if (!seen.has(key)) seen.set(key, Math.random() >= S.miss); return seen.get(key); };
  return () => {
    const s = __sange.s, p = s.players[0]; n++;
    if (!p || p.dead || s.mode !== 'play') return drop();
    const fx = Math.sin(s.view.yaw), fz = Math.cos(s.view.yaw), walk = (x, z, k = 1) => { const l = Math.hypot(x, z) || 1, up = (x * fx + z * fz) / l * k, right = (z * fx - x * fz) / l * k; hold('KeyW', up > .38); hold('KeyS', up < -.38); hold('KeyD', right > .38); hold('KeyA', right < -.38); };
    if (s.panel) { // go and take it: the rest when it is needed, else the first of them. A mask is struck, a gate is walked through
      if (s.panel.lock > 0) return drop(); const P = s.panel, want = P.kind === 'road' ? p.hp <= 2 && 'The shrine' : p.hp <= 3 && 'Rest', i = Math.max(0, P.cards.findIndex(c => c.name === want));
      const o = s.offers.all.find(o => o.i === i) || s.offers.all[0], round = p.speedNow < .5 && P.shown > 20 ? n % 60 < 30 ? 1.2 : -1.2 : 0, ax = o.x - p.pos.x, az = o.z - p.pos.z, d = Math.hypot(ax, az), dx = ax + az * round, dz = az - ax * round, how = P.moves ? P.cards[i].move : 'cut'; window.hung = Math.max(window.hung || 0, P.shown = (P.shown || 0) + 1);
      if (P.kind === 'road') return walk(dx + Math.sin(o.yaw) * .8, dz + Math.cos(o.yaw) * .8);
      if (d > (how === 'dodge' ? 1.8 : 1.5)) return walk(dx, dz); if (!s.offers.down || n % 10) return; if (how === 'dodge') { walk(dx, dz); return tap('KeyV'); } drop();
      return tap({ cut: 'KeyJ', sweep: 'KeyK', thrust: 'KeyL', parry: 'Space', kiai: 'KeyG' }[how]);
    }
    if (assist) { p.hp = Math.max(p.hp, 4); }
    const near = (o, x, z, less = 0) => ({ e: o, x, z, d: Math.hypot(x - p.pos.x, z - p.pos.z) - less });
    const foes = s.enemies.filter(e => !e.dead && !(e.state === 'rise' && e.riseT > .5)).map(e => near(e, e.pos.x, e.pos.z));
    const D = s.dragon && !s.dragon.dead ? s.dragon : null, head = D && D.head.position; if (D && head.y < 3) foes.push(near(D, head.x, head.z, .8));
    foes.sort((a, b) => a.d - b.d);
    const first = foes[0];
    const roll = (x, z) => { walk(x, z); if (p.evCD <= 0) tap('KeyV'); };
    // the dragon: out of the ring, across the dive
    if (D && D.state === 'breathe' && D.spot && D.phase !== 'fly' && Math.hypot(D.spot.x - p.pos.x, D.spot.z - p.pos.z) < 2.7) return walk(p.pos.x - D.spot.x || 1, p.pos.z - D.spot.z);
    if (D && D.state === 'swoop' && head.y < 3.6 && p.evCD <= 0 && Math.hypot(head.x - p.pos.x, head.z - p.pos.z) < 5 && !seen.has('dive' + D.cycle) && notices('dive' + D.cycle)) return roll(p.pos.z - head.z, head.x - p.pos.x);
    for (const a of s.arrows) {
      const hx = p.pos.x - a.m.position.x, hz = p.pos.z - a.m.position.z, along = hx * a.v.x + hz * a.v.z;
      if (a.by || along <= 0 || along >= 4 || Math.abs(hx * a.v.z - hz * a.v.x) > .7 || seen.has(a)) continue;
      if (notices(a)) return roll(-a.v.z, a.v.x);
    }
    // what is drawn on the ground: out of a ring that is filling, aside from a lane, through the one that runs
    for (const o of s.omens) { const x = p.pos.x - o.x, z = p.pos.z - o.z, along = o.yaw === undefined ? 0 : x * Math.sin(o.yaw) + z * Math.cos(o.yaw), off = o.yaw === undefined ? Math.hypot(x, z) - o.r : Math.abs(x * Math.cos(o.yaw) - z * Math.sin(o.yaw)) - 1.1; if (o.t / o.T < S.late * .7 || off > .2 || along < 0 || !notices(o)) continue; return o.yaw === undefined ? walk(x || 1, z) : walk(Math.cos(o.yaw), -Math.sin(o.yaw)); }
    for (const q of s.quakes.list) { const x = p.pos.x - q.x, z = p.pos.z - q.z, gap = Math.hypot(x, z) - q.r; if (gap > 0 && gap < .9 && notices(q)) return roll(-x, -z); }
    for (const c of s.crescents) { if (c.mine) continue; const x = p.pos.x - c.m.position.x, z = p.pos.z - c.m.position.z, along = x * Math.sin(c.yaw) + z * Math.cos(c.yaw); if (along > 0 && along < 2.2 && Math.abs(x * Math.cos(c.yaw) - z * Math.sin(c.yaw)) < 1.2 && notices(c)) return roll(Math.cos(c.yaw), -Math.sin(c.yaw)); }
    for (const r of s.rocks) if (r.at && !seen.has(r) && Math.hypot(r.at.x - p.pos.x, r.at.z - p.pos.z) < 2.3 && notices(r)) return walk(p.pos.x - r.at.x || 1, p.pos.z - r.at.z);
    for (const o of foes) { // a red shape on the ground that covers it, late in its wind-up
      const a = o.e.atk; if (!a || a.phase === 'r' || !a.dw || (a.phase === 'w' && a.t / a.dw < S.late) || !notices(a)) continue;
      const reach = ['smash', 'wail'].includes(a.type) ? 4.2 * (o.e.S * .55 + .45) : a.spec.reach + a.lunge + o.e.S - .3, off = Math.abs(((Math.atan2(p.pos.x - o.x, p.pos.z - o.z) - o.e.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (o.d > reach || off > Math.max(.5, a.arc + .25)) continue;
      const left = a.phase === 'a' ? 0 : a.dw - a.t, bx = p.pos.x - o.x, bz = p.pos.z - o.z;
      if (!['smash', 'wail'].includes(a.type) && left && left < .12 && Math.random() < S.parry) return tap('Space');
      if (left < .2) return Math.hypot(p.pos.x, p.pos.z) > 10 ? roll(bz * .8 - p.pos.x, -bx * .8 - p.pos.z) : roll(bz + bx * .6, bz * .6 - bx);
      break;
    }
    if (p.ki >= 100 && (foes.filter(o => o.d < 4.5).length >= 3 || first && first.d < 4 && first.e.K && first.e.K.poise)) return tap('KeyG');
    if (first) {
      walk(first.x - p.pos.x, first.z - p.pos.z);
      if (n % S.every === 0 && first.d < 3.5) tap(first.e.guarding || foes.filter(o => o.d < 3.2).length >= 3 ? 'KeyK' : first.d > 2.6 ? 'KeyL' : 'KeyJ');
    } else if (D && Math.hypot(p.pos.x, p.pos.z) > 3) walk(-p.pos.x, -p.pos.z); else drop();
  };
}

// a stage is over when its reason to exist is: nobody walks in on the reward
async function endings(p) {
  return p.evaluate(() => {
    const s = __sange.s, still = () => { for (const q of s.players) q.mercy = 9; }, out = {};
    const fell = e => T.die(e, s.players[0], e.pos.clone(), new T.V3(0, 0, 1));
    T.run.stage = 5; T.enterStage({ type: 'hunt', host: 'war', view: 0 });
    for (let i = 0; i < 60 && !T.run.marked; i++) play(10, still);
    play(20, still); out.others = s.enemies.filter(e => !e.dead).length - 1; const one = T.run.marked; fell(one); play(8, still); if (T.run.marked !== one && !T.run.marked.dead) fell(T.run.marked); play(75, still);          // he may have brought his brother: then it is over with the second of them
   
    out.hunt = [T.run.phase, s.enemies.filter(e => !e.dead).length, T.run.queue.length];
    T.run.stage = 3; T.enterStage({ type: 'boss', view: 0 }); T.run.adds = 0; play(4, still); out.due = T.timers.length;   // one helper is here, the rest are due
    for (const e of [...s.enemies]) if (!e.dead) fell(e);
    play(60, still); out.boss = [T.run.phase, s.enemies.filter(e => !e.dead).length]; return out;
  });
}

async function night(seed, skill, assist, limit = 240000) {
  const b = await launch();
  try {
    const log = [], p = await open(b, { w: 480, h: 270, seed, query: `?seed=${seed}&graphics=compatible`, seam: `
      window.panels = { bless: 0, road: 0 }; window.T = { enterStage, die, V3, run, timers, wield, keep(o) { Object.assign(TUNE, o.tune || {}); Object.assign(NIGHT, o); Object.assign(run, { typed: false, dark: o.dark || 0, charm: o.charm || '' }); for (const q of players) { q.hp = petalsMax(); if (o.sword) wield(q, o.sword); } } };
      window.lost = []; window.back = []; 
      window.ledger = {}; window.play = (n, act) => { for (let i = 0; i < n && __sange.s.mode === 'play'; i++) { tick(1, 1000 / 30, act); { const L = window.ledger, q = __sange.s.players[0], h = Math.max(0, q ? q.hp : 0), m = petalsMax(), at = run.stage; if (m === L.most) { if (h < L.was) window.lost[at] = (window.lost[at] || 0) + L.was - h; if (h > L.was) back[at] = (back[at] || 0) + h - L.was; } L.was = h; L.most = m; } const k = __sange.s.panel; if (k && k !== window.seenPanel) panels[k.kind]++; window.seenPanel = k; } };` }), errors = p.errors;
    await p.keyboard.press('Enter');
    if (skill === 'endings') return { ...await endings(p), errors };
    await p.evaluate(`window.act = (${bot})(${JSON.stringify(skill)}, ${assist})`);
    if (process.env.SWORD || process.env.OATH) await p.evaluate(([s, o]) => { if (s) T.wield(__sange.s.players[0], s); if (o) T.run.oath = o; }, [process.env.SWORD, process.env.OATH]);
    if (process.env.KEEP) await p.evaluate(o => T.keep(o), JSON.parse(process.env.KEEP));
    const t0 = Date.now(); let at = -1, from = 0, line = '', still = 0, time = -1, r;
    for (;;) {
      r = await p.evaluate(() => { play(40, act); const s = __sange.s, q = s.players[0], r = s.run; return { mode: s.mode, won: s.won, stage: r.stage, type: r.road.type, host: r.road.host, hp: q ? q.hp : 0, time: r.time, kills: s.kills, panel: s.panel ? s.panel.kind : '', held: Object.keys(s.held).length, foes: s.enemies.length, phase: r.phase, hung: window.hung, lost: [...window.lost].map(v => v || 0), back: [...back].map(v => v || 0), panels, where: q && JSON.stringify({ at: [q.pos.x, q.pos.z, q.yaw].map(v => +v.toFixed(2)), hp: q.hp, ki: q.ki | 0, t: +r.t.toFixed(1), cards: s.panel && [s.panel.lock, s.panel.moves, ...s.panel.cards.map(c => c.name)], off: s.offers.all.map(o => [o.i, +o.x.toFixed(1), +o.z.toFixed(1)]), down: s.offers.down, foes: s.enemies.map(e => [e.kind, e.state, e.dead]).slice(0, 4) }) }; });
      still = r.time === time ? still + 1 : 0; time = r.time;
      if (r.stage !== at) { if (line) log.push(line); at = r.stage; from = r.time; }
      line = `${r.stage + 1} ${r.type}${r.host ? '/' + r.host : ''} ${Math.round(r.time - from)}s`;
      if (r.mode !== 'play' || errors.length || still > 45 || Date.now() - t0 > limit) break;          // a minute of the game in which nothing goes on: he is stuck
    }
    log.push(line);
    return { seed, ...r, errors, log, over: r.mode === 'play' ? '' : await p.locator('#over').innerText(), saved: await p.evaluate(() => JSON.parse(localStorage.getItem('sange-night') || '{}')) };
  } finally { await b.close(); }
}

(async () => {
  const m = process.argv.indexOf('--measure');
  if (m > 0) {
    const count = +process.argv[m + 1] || 8, skill = process.argv[m + 2] || 'good', left = Array.from({ length: count }, (_, i) => 'M' + (i + 1)), got = [];
    await Promise.all(Array.from({ length: +process.env.LANES || 4 }).map(async () => { while (left.length) { const r = await night(left.shift(), skill, false); got.push(r); console.log(`${r.seed} ${r.won ? 'DAWN' : r.mode === 'play' ? `STUCK (${r.phase}, ${r.foes} foes, panel "${r.panel}", ${r.where})` : 'fell'} · ${Math.round(r.time)}s · ${r.kills} felled · ${r.saved.souls || 0} home · lost ${r.lost.join(' ')} · back ${r.back.join(' ')}`); } }));
    const mean = k => Array.from({ length: 12 }, (_, i) => { const l = got.filter(r => r[k].length > i || r.stage >= i); return l.length ? (l.reduce((a, r) => a + (r[k][i] || 0), 0) / l.length).toFixed(1) : '-'; }).join(' '); console.log(`petals lost, stage by stage: ${mean('lost')}\n             and come back: ${mean('back')}`);
    const far = got.map(r => r.won ? 13 : r.stage + 1).sort((a, b) => a - b);
    return console.log(`${skill}: ${got.filter(r => r.won).length} of ${count} saw dawn · stages reached ${far.join(' ')} · brought home ${Math.round(got.reduce((a, r) => a + (r.saved.souls || 0), 0) / got.length)} a night`);
  }
  const [end, a, b, c, fresh] = await Promise.all([night('ENDS', 'endings'), night('DUSK1', 'good', true), night('NIGHT2', 'ok', true), night('DAWN3', 'good', true), night('FIRST', 'new', false)]);
  for (const r of [a, b, c]) {
    assert.deepEqual(r.errors, [], r.seed + ' threw');
    assert.ok(r.won, `${r.seed} stopped at stage ${r.stage + 1} (${r.phase}, ${r.foes} foes, panel "${r.panel}"): ${r.log.join(', ')}`);
    assert.equal(r.log.length, 12, 'twelve stages: ' + r.log.join(', '));
    for (const [i, boss] of [[3, 'oni'], [7, 'dragon'], [11, 'master']]) assert.match(r.log[i], new RegExp('boss/' + boss), r.log[i]);
    assert.equal(r.panels.bless, 11, 'a blessing or a shrine after every stage but the last');
    assert.ok(r.panels.road >= 8, 'a fork before every stage that is not a boss: ' + r.panels.road);
    assert.ok(r.held >= 5, 'the blessings add up'); assert.ok(r.hung < 30 * 20, `nothing hangs there that a key cannot take: ${r.hung} frames`);
    assert.ok(r.time > 180 && r.time < 900, 'a night is minutes, not an hour: ' + Math.round(r.time));
    assert.equal(r.saved.wins, 1); assert.equal(r.saved.far, 12); assert.match(r.over, new RegExp(r.seed, 'i'), 'the results name the seed');
  }
  assert.deepEqual(end.errors, []); assert.ok(end.others > 0, 'the marked one does not come alone'); assert.deepEqual(end.hunt, ['won', 0, 0], 'the hunt ends with the marked one');
  assert.ok(end.due > 0, 'company was on its way'); assert.deepEqual(end.boss, ['won', 0], 'nobody arrives after the boss has fallen');
  assert.deepEqual(fresh.errors, []); assert.equal(fresh.mode, 'over', 'somebody who does not dodge falls'); assert.ok(fresh.stage >= 1, 'but not on the first stage');
  for (const r of [a, b, c, fresh]) console.log(`${r.seed}: ${r.won ? 'dawn' : 'fell at ' + (r.stage + 1)} · ${Math.round(r.time)}s · ${r.kills} felled`);
  console.log('run: three whole nights and one short one');
})().catch(e => { console.error(e.message); process.exit(1); });
