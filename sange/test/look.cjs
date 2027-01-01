// The small ceremonies: the blade put away and drawn again, the walk through the mist, what
// comes off a head, the breath of ink and paper, the pause, the crows. And that every
// character written with the brush is in the brush's own font.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { launch, open, root } = require('./kit.cjs');
const SEAM = `
Object.assign(window, { crows, onPaper, die, V3, setPause, clearStage, enterStage, roadsFor, pall: __place.pall, lens, ground, corpses2: () => corpses, toTitle, scene, ink: () => paper, at: () => time });
window.alone = (sheathed) => { __sange.start({ kind: 'kb' }, 'horde'); for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.phase = 'fight'; window.P = players[0]; window.calm = () => { run.pulse = 1e9; run.t = 1; P.mercy = 9; }; tick(40, 16, calm); };`;
const seam = { w: 320, h: 200, seed: 'LOOK', seam: SEAM };
(async () => {
  const b = await launch(), said = [];
  await Promise.all([
    // ---- away, and out again; and off into the mist
    (async () => {
      const p = await open(b, seam), r = await p.evaluate(() => {
        alone(); const s = __sange.s, R = {}; clearStage(9); R.busy = P.state; tick(75, 16); R.first = P.pup.key; R.home = false; for (let i = 0; i < 170; i++) { tick(1, 16); R.home ||= P.notoT >= 1.93; } R.key = P.pup.key;
        s.run.next = roadsFor(s.run.seed, 1)[0]; s.run.phase = 'travel'; s.run.t = 0; const from = P.pos.clone(); let most = 0, cover = 0, walked = 0, steps = 0;
        while (s.run.phase === 'travel' && steps++ < 400) { const was = P.pos.clone(); tick(1, 16); const d = P.pos.distanceTo(was); if (d < 1) walked += d; most = Math.max(most, pall.k); cover = Math.max(cover, s.run.fade); if (s.run.t < .9 && s.run.next) R.top = P.pup.key; }
        Object.assign(R, { most, cover, walked, secs: steps * .016, stage: s.run.stage, clear: pall.k, fade: +document.getElementById('fade').style.opacity }); s.run.queue.length = 0; s.run.queue.push('zombie'); let nuki = 0; tick(60, 16, () => { s.run.pulse = 1e9; P.mercy = 9; }); R.kept = P.pup.key; s.run.t = 7; for (let i = 0; i < 130; i++) { tick(1, 16, () => { s.run.pulse = 1e9; P.mercy = 9; }); if (P.pup.key === 'nuki') nuki++; } R.nuki = nuki; R.end = P.pup.key;
        // a boss waits until you are there; and leaving in the middle of it leaves no mist behind
        s.run.next = { type: 'boss', view: 0 }; s.run.stage = 10; s.run.phase = 'travel'; s.run.t = 0; steps = 0; while (s.run.next && steps++ < 200) tick(1, 16); const e = __sange.s.enemies[0], stood = e.pos.clone(); while (s.run.phase === 'travel' && steps++ < 400) tick(1, 16); R.waited = e.pos.distanceTo(stood); R.mercy = P.mercy;
        s.run.next = roadsFor(s.run.seed, 1)[0]; s.run.phase = 'travel'; s.run.t = .8; tick(2, 16); R.mid = pall.k; toTitle(); tick(3, 16); R.title = [pall.k, +document.getElementById('fade').style.opacity]; return R; });
      assert.equal(r.busy, 'busy'); assert.equal(r.key, 'noto', 'the blade goes home when a place is quiet'); assert.ok(r.home); assert.equal(r.top, 'way', 'he walks');
      assert.ok(r.most > .99 && r.cover > .98, 'the mist closes: ' + JSON.stringify(r)); assert.ok(r.walked > 2.5, 'and he walked through it'); assert.ok(r.secs < 3, 'without keeping anybody waiting'); assert.equal(r.stage, 1); assert.equal(r.clear, 0); assert.equal(r.fade, 0);
      assert.equal(r.kept, 'noto', 'it stays in while nobody is near'); assert.ok(r.nuki > 20, 'and draws again'); assert.equal(r.end, 'stay'); assert.ok(r.waited < .05, 'the boss waits: ' + r.waited); assert.ok(r.mercy > .8); assert.ok(r.mid > .5); assert.deepEqual(r.title, [0, 0], 'no mist left on the title'); assert.deepEqual(p.errors, []); said.push(`the blade away, ${r.secs.toFixed(1)}s through the mist, and drawn`);
    })(),
    // ---- a hurry is a hurry: the first key takes the blade out again at once
    (async () => {
      const p = await open(b, { ...seam, query: '?graphics=compatible' }), r = await p.evaluate(() => {
        alone(); const early = () => { calm(); __sange.s.run.t = .1; }; P.sheath = P.sheathed = true; tick(5, 16, early); const was = P.pup.key; P.acts.push('cut'); tick(1, 16, early); const R = { was, atk: P.atk && P.atk.type, sheath: P.sheath };
        // ---- what comes off, comes down, and goes
        const off = []; for (const [k, want] of [['archer', 'straw'], ['monk', 'basket'], ['ronin', 'helm']]) for (let i = 0; i < 40; i++) {
          const e = __sange.spawn[k](1, -2); if (!e.pup.body.wear.includes(want)) { e.remove(); __sange.s.enemies.length = 0; continue; } e.state = 'fight'; const n0 = scene.children.length; tick(3, 16, calm); die(e, P, new V3(1, 1.2, -2), new V3(0, 0, -1), { type: 'cut' }); tick(2, 16, calm); const l = e.pup.loose; if (!l) { if (k !== 'ronin') { off.push([k, 'kept it']); break; } continue; }
          let top = 0; for (let n = 0; n < 170; n++) { tick(1, 16, calm); top = Math.max(top, l.mesh.position.y); } const m = l.mesh, still = e.pup.body.wear.includes(want); tick(40, 16, calm);
          off.push([k, top > 1.6, m.position.y < 1 && m.position.y > ground(m.position.x, m.position.z), still]); for (let n = 0; n < 600 && corpses2().includes(e); n++) tick(1, 16, calm); off.at(-1).push(!!m.parent); break; }
        R.off = off; return R; });
      assert.equal(r.was, 'noto'); assert.equal(r.atk, 'cut'); assert.equal(r.sheath, false); assert.deepEqual(r.off, [['archer', true, true, false, false], ['monk', true, true, false, false], ['ronin', true, true, false, false]]); assert.deepEqual(p.errors, []); said.push('a hat, a basket and a helmet come off, land and go');
    })(),
    // ---- ink and paper: not too often, not for eyes that asked for less; the pause; the crows
    (async () => {
      const p = await open(b, seam), r = await p.evaluate(() => {
        alone(); const R = {}, at = new V3(0, 1, 0); tick(150, 16, calm); onPaper(at); const t0 = ink(); tick(8, 16, calm); R.on = lens.paper; tick(40, 16, calm); const mid = ink(); onPaper(at); R.again = ink() >= mid && mid > t0; tick(120, 16, calm); R.off = lens.paper;
        setPause(true); tick(60, 16); R.pause = lens.paper; R.hud = document.body.classList.contains('still'); setPause(false); tick(120, 16, calm); R.back = lens.paper;
        crows.settle(0); crows.land(P.pos.x, P.pos.z); tick(380, 16, calm); R.crows = crows.near ? crows.near(P.pos.x, P.pos.z, 2.6) : -1; return R; });
      assert.ok(r.on > .5, 'a breath of paper'); assert.ok(r.again, 'and not another straight after'); assert.ok(r.off < .01); assert.ok(r.pause > .99 && r.hud, 'the pause is on paper'); assert.ok(r.back < .01); assert.equal(r.crows, 2, 'two crows beside him');
      await p.emulateMedia({ reducedMotion: 'reduce' }); const calm = await p.evaluate(() => { tick(200, 16, () => calm()); onPaper(new V3(0, 1, 0)); tick(8, 16, () => calm()); return lens.paper; }); assert.ok(calm < .01, 'less motion: no flash of paper');
      // ---- the brush
      const text = ['index.html', 'main.js', 'run.js', 'looks.js'].map(f => fs.readFileSync(path.join(root, 'sange', f), 'utf8').replace(/^\s*\/\/.*$/gm, '')).join(''), chars = [...new Set(text.match(/[\u3005\u3040-\u30ff\u4e00-\u9fff]/g))];
      const missing = await p.evaluate(async chars => {
        await document.fonts.load('40px Yuji', chars.join('')); const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true });
        const draw = (font, ch) => { g.clearRect(0, 0, 48, 48); g.font = font; g.fillText(ch, 4, 40); return g.getImageData(0, 0, 48, 48).data.join(); }; return chars.filter(ch => draw('40px Yuji, monospace', ch) === draw('40px monospace', ch)); }, chars);
      assert.deepEqual(missing, [], 'not in the font: run font.py again'); assert.deepEqual(p.errors, []); said.push(`paper, pause and crows · ${chars.length} characters, all in the brush`);
    })(),
    // ---- whoever hangs between the lens and you has a window in them, right there: the dragon's head, a loop of her, and the biggest of the dead
    (async () => {
      const p = await open(b, { ...seam, w: 412, h: 760, phone: true, seam: SEAM + 'window.wyrm = () => dragon; window.burst = spirits.blooms; window.__hue = { HUE };' }), r = await p.evaluate(() => {
        alone(); const R = {}, S = __sange.s, cam = __sange.camera.cam, gl = document.querySelector('#c'), c = document.createElement('canvas'), at = u => new V3(cam.position.x + (P.pos.x - cam.position.x) * u, cam.position.y + (P.pos.y + 1 - cam.position.y) * u, cam.position.z + (P.pos.z - cam.position.z) * u); c.width = 60; c.height = 110; const g = c.getContext('2d', { willReadFrequently: true });
        const look = () => { const v = new V3(P.pos.x, P.pos.y + 1, P.pos.z).project(cam), k = gl.width / innerWidth; paint(); g.drawImage(gl, ((v.x + 1) / 2 * innerWidth - 30) * k, ((1 - v.y) / 2 * innerHeight - 55) * k, 60 * k, 110 * k, 0, 0, 60, 110); return g.getImageData(0, 0, 60, 110).data; };
        // how much of him comes through: what changes in that patch when he is not drawn
        const seen = () => { paint(); const a = look(); P.pup.body.root.visible = false; const b = look(); P.pup.body.root.visible = true; let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 18) n++; return n; };
        tick(60, 16, calm); R.free = seen(); const { HUE } = __hue; for (const id of ['hare', 'crane', 'fox']) burst.put(new V3(P.pos.x, 1.2, P.pos.z), HUE[id], HUE.deer, 3); tick(6, 16, calm); R.burst = seen(); tick(60, 16, calm); const t = __sange.spawn.troll(0, 0); t.state = 'fight'; t.riseT = 0; t.fade = 0; t.ai = () => 0; const near = at(.62); t.pos.set(near.x, 0, near.z); tick(1, 16, calm); t.pos.set(near.x, 0, near.z); R.troll = seen(); t.remove(); S.enemies.length = 0;
        S.run.stage = 7; enterStage({ type: 'boss', host: 'dragon', view: 0 }); tick(200, 16, () => { P.mercy = 9; }); const D = wyrm(); D.update = () => 0; for (const [k, o] of [['head', D.head], ['loop', D.look.bones[6]]]) { D.look.group.position.set(0, 0, 0); D.look.group.updateMatrixWorld(true); D.look.group.position.copy(at(.55).sub(o.getWorldPosition(new V3()))); D.look.group.updateMatrixWorld(true); R[k] = seen(); } return R; });
      if (process.env.SHOW) console.log(r); for (const k of ['burst', 'troll', 'head', 'loop']) assert.ok(r[k] > r.free * (k === 'burst' ? .6 : .3), `he cannot see himself behind the ${k}: ` + JSON.stringify(r)); assert.deepEqual(p.errors, []); said.push('a window in whatever stands in the way');
    })(),
  ]);
  await b.close(); for (const s of said) console.log(s);
})().catch(e => { console.error(e); process.exit(1); });
