// NODE_PATH=$(npm root -g) node tools/icons.cjs — draws hub/icons/: the S of the logo, in the
// launcher's own four colours, for a phone's home screen. Run it again only to change the icon.
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path');
const S = ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], BAND = ['#55ffff', '#55ffff', '#ffffff', '#ffffff', '#ff55ff', '#ff55ff', '#ff55ff'];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, px, mask] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-mask-512', 512, 1], ['icon-180', 180, 0]]) {
    const url = await p.evaluate(([S, BAND, px, mask]) => {
      const n = mask ? 80 : 64, small = document.createElement('canvas'); small.width = small.height = n; const g = small.getContext('2d'), o = (n - 64) / 2; g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
      g.strokeStyle = '#55ffff'; g.lineWidth = 1; for (const k of [3, 6]) g.strokeRect(o + k + .5, o + k + .5, 63 - 2 * k, 63 - 2 * k);
      for (const [dy, col] of [[3, '#0000aa'], [0, null]]) S.forEach((r, y) => [...r].forEach((c, x) => { if (c === '1') { g.fillStyle = col || BAND[y]; g.fillRect(o + 17 + x * 6, o + 11 + y * 6 + dy, 6, 6); } }));
      const c = document.createElement('canvas'); c.width = c.height = px; const q = c.getContext('2d'); q.imageSmoothingEnabled = px % n > 0; q.drawImage(small, 0, 0, px, px); return c.toDataURL('image/png');
    }, [S, BAND, px, mask]);
    fs.writeFileSync(path.join(__dirname, '../hub/icons', name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
