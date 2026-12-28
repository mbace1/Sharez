// Everybody is in the picture, from the feet to the hat, wherever the two or four of you have wandered off to; and nobody is a speck.
//   NODE_PATH=$(npm root -g) node sange/test/frame.cjs
const { launch, open } = require('./kit.cjs'), assert = require('node:assert');
(async () => {
  const b = await launch(), said = [];
  await Promise.all([[960, 540, false, 0.24, 0.17], [412, 915, true, 0.09, 0.07]].map(async ([w, h, phone, two, four]) => {
    const p = await open(b, { w, h, phone, query: '?seed=ASH7&skip&graphics=compatible', seed: 'fr', seam: 'window.X = { joinPlayer };' }); await p.keyboard.press('Enter');
    const o = await p.evaluate(() => {
      blind = true; const S = __sange.s, cam = __sange.camera.cam, v = new __sange.V3(), out = {}; let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
      for (const e of [...S.enemies]) e.remove(); S.enemies.length = 0; tick(240, 16, () => { S.run.pulse = 1e9; S.run.t = 1; });          // the opening move of the camera is over
      for (const n of [2, 4]) {
        while (S.players.length < n) { X.joinPlayer({ kind: 'pad', index: S.players.length }); tick(2); }
        const tall = [], cut = [];
        for (let k = 0; k < 24; k++) {
          const at = S.players.map(() => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 7; return [Math.sin(a) * r, Math.cos(a) * r]; });
          tick(150, 16, () => { S.run.pulse = 1e9; S.run.t = 1; S.players.forEach((p, i) => { p.pos.set(at[i][0], 0, at[i][1]); p.mercy = 9; }); }); cam.updateMatrixWorld();
          for (const p of S.players) { const y = e => { v.set(p.pos.x, e, p.pos.z).project(cam); return [v.x, v.y]; }, a = y(0), t = y(2); tall.push((t[1] - a[1]) / 2); if (Math.abs(a[0]) > .97 || a[1] < -1.02 || t[1] > 1) cut.push([k, +a[0].toFixed(2), +a[1].toFixed(2), +t[1].toFixed(2)]); }
        }
        tall.sort((a, b) => a - b); out[n] = { cut, middle: +tall[tall.length >> 1].toFixed(3) };
      }
      return out;
    });
    const name = phone ? 'phone' : 'wide'; if (process.env.LOG) console.log(name, JSON.stringify(o)); assert.deepEqual(p.errors, []);
    for (const n of [2, 4]) assert.deepEqual(o[n].cut, [], `${name}, ${n} of you: somebody is out of the picture`);
    assert(o[2].middle > two && o[4].middle > four, `${name}: too far away to see yourselves ${JSON.stringify([o[2].middle, o[4].middle])}`); said.push(`${name} ${Math.round(o[2].middle * 100)}% and ${Math.round(o[4].middle * 100)}% of the height`);
  }));
  await b.close(); console.log(`frame: two and four of you always in the picture: ${said.join(', ')}`); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 1200)); process.exit(1); });
