// COVERS — every program's 160×100 picture, in CGA mode 4, palette 1.
//
// A cover lives IN its game's folder as `cover.js`, exporting one function:
//
//   export default function cover(g, { W, H, CGA }) { ... }   // g: a 2D context
//
// Four colours on a 160×100 grid (half of CGA's 320×200, so a pixel stays a
// pixel on a phone), with dithering for anything in between. The smoke gate
// fails a cover that uses a fifth colour. A folder with no cover.js gets the
// test card below.

export const CGA = { k: '#000000', c: '#55ffff', m: '#ff55ff', w: '#ffffff' };
export const W = 160, H = 100;

export function testCard(g) {
  const bars = [CGA.w, CGA.c, CGA.m, CGA.k];
  bars.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 40, 0, 40, 70); });
  for (let y = 70; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = (x + y) & 1 ? CGA.c : CGA.k; g.fillRect(x, y, 1, 1); }
}

const cache = new Map();
/** Load a folder's cover.js (once) and paint it; the test card if it has none or it throws. */
export async function drawCover(canvas, dir) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  if (!cache.has(dir)) cache.set(dir, import(new URL(`../${dir}cover.js`, import.meta.url).href).then((m) => m.default).catch(() => null));
  const fn = await cache.get(dir);
  if (canvas.dataset.dir !== dir) return;          // another entry was selected while this loaded
  try { (fn || testCard)(g, { W, H, CGA }); } catch (e) { console.warn(`[sharez] ${dir}cover.js threw`, e); testCard(g); }
}
