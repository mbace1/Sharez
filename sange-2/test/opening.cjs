// node sange-2/test/opening.cjs — the title: it loops without a jump, holds still when asked
// to, offers one way in, and that way starts the night. And every season draws.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { launch, open } = require('./kit.cjs');
const out = process.env.SANGE_OPENING_MEDIA;
const SEAM = 'window.stage = () => ({ t: openT, pos: titleF.pos.toArray(), cam: camPos.toArray(), crowd: titleF.crowd.map(f => f.kind), ok: [titleF, ...titleF.crowd].every(f => { let k = true; f.pup.body.root.traverse(o => { if (!o.matrixWorld.elements.every(Number.isFinite)) k = false; }); return k; }) });';
(async () => {
  const b = await launch(); if (out) fs.mkdirSync(out, { recursive: true });
  try {
    const title = async phone => {
      const p = await open(b, { w: 960, h: 540, phone, query: phone ? '?graphics=compatible' : '', seam: SEAM });
      const m = await p.evaluate(() => { tick(3); const r = { jump: 0, wraps: 0, ok: true }; let a = stage(); r.crowd = a.crowd; for (let i = 0; i < 1200; i++) { tick(1); const z = stage(); r.ok = r.ok && z.ok; if (z.t < a.t) r.wraps++; r.jump = Math.max(r.jump, Math.hypot(...z.cam.map((v, k) => v - a.cam[k]))); a = z; } r.cost = paint(); return r; });
      assert(m.ok); assert(m.wraps >= 2, 'it comes round again'); assert(m.jump < .03, 'the lens never jumps: ' + m.jump); assert(m.crowd.length >= 8 && m.crowd.includes('troll')); assert(m.cost.tris > 1e4);
      if (out) await p.screenshot({ path: path.join(out, phone ? 'title-phone.png' : 'title.png') });
      await p.emulateMedia({ reducedMotion: 'reduce' }); const [t0, t1] = await p.evaluate(() => { tick(1); const a = stage().t; tick(40); return [a, stage().t]; }); assert.equal(t0, t1, 'it holds still with reduced motion');
      const btn = p.locator('.modeBtn:visible'); assert.equal(await btn.count(), 1, 'one way in'); const box = await btn.boundingBox(); assert(box.height >= 44 && box.x >= 0 && box.x + box.width <= (phone ? 410 : 960)); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const how = p.getByText('How to play', { exact: true }); await how.focus(); await p.keyboard.press('Enter'); assert(await p.locator('.titleControls').evaluate(e => e.open)); assert.match(await p.locator('.titleControls').innerText(), /mocap\.cs\.cmu\.edu.*NSF EIA-0196217/s, 'the people whose movements these are get their line'); await p.keyboard.press('Enter');
      for (const k of ['u', 'w']) await p.keyboard.press(k);                    // the resting modes have no back door
      if (await p.evaluate(() => __sange.s.mode) === 'title') { if (phone) await btn.tap(); else { await btn.focus(); await p.keyboard.press('Enter'); } }
      assert.deepEqual(await p.evaluate(() => [__sange.s.mode, __sange.s.gameMode]), ['play', 'horde']); await p.evaluate(() => { tick(5); paint(); }); assert.deepEqual(p.errors, []); await p.close();
    };
    const all = async () => { const p = await open(b, { query: '?modes=all&graphics=compatible' }); assert.equal(await p.locator('.modeBtn:visible').count(), 3, '?modes=all brings the other two back'); await p.close(); };
    const season = async (look, light) => { const p = await open(b, { w: 480, h: 270, query: `?look=${look}${light ? '&graphics=compatible' : ''}` }); await p.keyboard.press('Enter'); const c = await p.evaluate(() => { tick(20); return paint(); }); assert(c.tris > 1e4); assert.deepEqual(p.errors, [], look); await p.close(); };
    await Promise.all([title(false), title(true), all()]);
    const looks = [...fs.readFileSync(path.join(__dirname, '../looks.js'), 'utf8').matchAll(/^  (\w+): \{/gm)].map(m => m[1]); assert.equal(looks.length, 6);
    await Promise.all(looks.slice(1, 4).map(l => season(l, false))); await Promise.all(looks.slice(4).map(l => season(l, false)).concat(season('snow', true)));
    console.log('title: two loops with no jump, still when asked, one button, on a desk and on a phone · seasons: ' + looks.join(' '));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
