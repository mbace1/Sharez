// node sange/test/score.cjs — the music, played to nobody and measured: every string is in tune, the
// fight is louder than the wood and never too loud, everything stops when it is told to, and nobody is late.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
(async () => {
  const b = await launch(); try {
    const p = await open(b, { w: 480, h: 270, query: '?seed=ASH7&skip&graphics=compatible', seed: 'SONG', seam: 'window.R = { get score(){ return score; }, get AC(){ return AC; }, run };' });
    await p.evaluate(() => { window.render = async (secs, tell) => { const { Score, grove } = await import('./score.js?v=25'), sr = 44100, C = new OfflineAudioContext(2, sr * secs, sr), m = C.createGain(); m.gain.value = .8; m.connect(C.destination); const n = C.createBuffer(1, sr, sr), d = n.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1; const s = new Score(C, m, grove(C, m), n);
      let late = 0; const was = s.play; s.play = function (B, t, ...a) { if (t < this.clock - .001) late++; return was.call(this, B, t, ...a); }; for (let t = 0; t < secs; t += 1 / 30) { s.clock = t; s.update(t, tell(t, s)); } const a = await C.startRendering(), x = a.getChannelData(0), y = a.getChannelData(1), per = []; let peak = 0, bad = 0;
      for (let i = 0; i < secs * 4; i++) { let e = 0; for (let j = 0; j < sr / 4; j++) { const v = x[i * sr / 4 + j], w = y[i * sr / 4 + j]; if (!Number.isFinite(v + w)) bad++; e += v * v; peak = Math.max(peak, Math.abs(v), Math.abs(w)); } per.push(10 * Math.log10(e / (sr / 4) + 1e-12)); } return { per, peak, bad, late, strings: Object.keys(s.bufs).length }; }; });
    const mean = (l, a, b) => l.slice(a * 4, b * 4).reduce((s, v) => s + v, 0) / ((b - a) * 4), out = {};
    for (const act of [1, 2, 3]) out[act] = await p.evaluate(act => render(16, t => ({ act, heat: t < 6 ? .2 : .9, calm: t > 11, soft: true })), act);
    for (const [boss, act] of [['oni', 1], ['dragon', 2], ['master', 3]]) out[boss] = await p.evaluate(([boss, act]) => render(12, (t, s) => { if (boss === 'master' && t >= 5 && !s.cued) { s.cued = true; s.cue('break', t); } return { act, boss, heat: .7, calm: false, half: t > 7 ? 1 : 0 }; }), [boss, act]);
    if (process.env.SHOW) for (const [k, r] of Object.entries(out)) console.log(k, r.peak.toFixed(2), r.late, r.strings, r.per.map(v => v.toFixed(0)).join(' '));
    for (const [k, r] of Object.entries(out)) { assert.equal(r.bad, 0, `${k}: something that is not a sound`); assert.equal(r.late, 0, `${k}: somebody came in late`); assert.ok(r.peak > .15 && r.peak < .95, `${k}: loudest ${r.peak}`); }
    for (const act of [1, 2, 3]) { const { per } = out[act]; assert.ok(mean(per, 7, 11) > mean(per, 1, 6) + 3, `act ${act}: a crowd is louder than two of them`); assert.ok(mean(per, 14, 16) < mean(per, 7, 11) - 5, `act ${act}: and then it is quiet`); }
    // a string is the note it says it is, to within what a player would be off by
    const cents = await p.evaluate(async () => { const { Score } = await import('./score.js?v=25'), out = []; for (const sr of [44100, 48000]) { const C = new OfflineAudioContext(1, 100, sr), g = C.createGain(), s = new Score(C, g, g, C.createBuffer(1, 100, sr)); for (const f of [146.8, 196, 293.66, 440, 587.3, 880]) for (const how of ['long', 'short']) { const x = s[how](f).getChannelData(0), N = 8000, o = 4000; let best = 0, lag = 1; for (let l = sr / f * .95; l < sr / f * 1.05; l += .04) { const i0 = Math.floor(l), k = l - i0; let q = 0; for (let i = 0; i < N; i++) q += x[o + i] * (x[o + i + i0] * (1 - k) + x[o + i + i0 + 1] * k); if (q > best) { best = q; lag = l; } } out.push(Math.round(1200 * Math.log2(sr / lag / f))); } } return out; });
    assert.ok(cents.every(c => Math.abs(c) <= 14), `out of tune by ${cents}`);
    // and the game really has one, once somebody has touched something
    await p.keyboard.press('Enter'); const live = await p.evaluate(() => { tick(60); return [!!R.score, R.score && R.score.act, R.AC.state]; }); assert.deepEqual(live.slice(0, 2), [true, 1], `in the game: ${live}`); assert.deepEqual(p.errors, []);
    console.log('score: three acts, three bosses, in tune, on time');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 1200)); process.exit(1); });
