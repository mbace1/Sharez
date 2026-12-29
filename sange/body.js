// Bodies: a model file in, a figure that fights out.
//
// Every figure is one draw call. A model may arrive in twenty materials; here they
// become the layers of one texture array, and the parts of one mesh. That is also
// what lets a layer be dyed or taken off per figure: four players in four colours,
// or a dead man without his hat, from one file.
//
// Moves live in one file that every body shares (models/moves.bin, made by
// models/moves.py). They are sampled at whatever time the game says: the game owns
// the clock, a strike lands when the rules say, and the body is told where that is.
// Coats, scarves and hair are not in the moves. They hang from the body and swing.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone } from './vendor/SkeletonUtils.js';
import { thinned, veiled } from './place.js?v=19';

const MAXL = 40;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _v = Array.from({ length: 12 }, () => new THREE.Vector3()), UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u);

// one image, or a flat colour, into a square of `n`
function pixels(tex, n, cv, flat) {
  if (!tex || !tex.image) return flat;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, n, n); g.drawImage(tex.image, 0, 0, n, n);
  return g.getImageData(0, 0, n, n).data;
}

// a part that has no picture of its own wears another's
const LIKE = { bonein: 'bone', zori: 'straw', helm: 'iron', neckguard: 'lame', crest: 'gold', club: 'haft', bow: 'haft', stud: 'iron', spike: 'iron',
  skull: 'bone', jaw: 'sinew', sai: 'iron', saiwrap: 'ito', cowl: 'tabi', basket: 'straw', basketin: 'strawin', staff: 'haft', rings: 'gold', beads: 'haft', nodachi: 'blade', longito: 'ito', tsuba: 'iron', glaive: 'blade',
  trophy: 'bone', trophyeye: 'ember', trophyvoid: 'void', trophyhair: 'hair', longhair: 'hair', gskin: 'hide', shroud: 'sash', shroudbelt: 'collar',
  tusk: 'bone', horn: 'haft', log: 'haft', kanabo: 'iron', kstud: 'iron', kgrip: 'leather', skirt: 'straw', rope: 'straw', twig: 'haft', stuck: 'blade', mane: 'hair' };
// Several files become one wardrobe: the same layers, the same two pictures on the card,
// whoever is wearing what. The first file that has a picture for a name gives it.
export async function loadWardrobe(urls, { size = 512, aniso = 4 } = {}) {
  const files = await Promise.all(urls.map(async u => (await new GLTFLoader().loadAsync(u)).scene)), mats = [], names = [];
  const found = files.map(scene => { const l = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh) l.push(o); }); if (!l.length) throw Error('a body without a skin'); return l; });
  for (const l of found) for (const { material: m } of l) {
    if (LIKE[m.name]) continue; const i = names.indexOf(m.name);
    if (i < 0) { names.push(m.name); mats.push(m); } else if (!mats[i].map && m.map) mats[i] = m;
  }
  if (mats.length > MAXL) throw Error(`${mats.length} materials; ${MAXL} is the most`);
  // ---- the layers. colour + metal in one array, slope + roughness in the other
  const n = size, L = mats.length, col = new Uint8Array(n * n * 4 * L), nrm = new Uint8Array(n * n * 4 * L), cv = document.createElement('canvas'); cv.width = cv.height = n;
  mats.forEach((m, l) => {
    const at = l * n * n * 4, c = m.color.clone().convertLinearToSRGB(), k = [c.r, c.g, c.b], base = pixels(m.map, n, cv, null);
    const C = base && new Uint8Array(base), N = (d => d && new Uint8Array(d))(pixels(m.normalMap, n, cv, null)), Q = (d => d && new Uint8Array(d))(pixels(m.roughnessMap, n, cv, null));
    for (let i = 0; i < n * n * 4; i += 4) {
      for (let j = 0; j < 3; j++) col[at + i + j] = (C ? C[i + j] : 255) * k[j];
      col[at + i + 3] = m.metalness * 255; nrm[at + i] = N ? N[i] : 128; nrm[at + i + 1] = N ? N[i + 1] : 128; nrm[at + i + 2] = (Q ? Q[i + 1] : 255) * m.roughness; nrm[at + i + 3] = 255;
    }
  });
  for (const l of found) for (const { material: m } of l) for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.dispose();
  const tex = (data, srgb) => { const t = new THREE.DataArrayTexture(data, n, n, L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const lit = Array.from({ length: MAXL }, (_, i) => mats[i] ? new THREE.Vector3().setFromColor(mats[i].emissive).multiplyScalar(mats[i].emissiveIntensity) : new THREE.Vector3()), shared = { layers: names, lit, col: tex(col, true), nrm: tex(nrm, false) };
  return files.map((scene, i) => sew(urls[i], scene, found[i], shared));
}
export const loadModel = async (url, o) => (await loadWardrobe([url], o))[0];
// the parts of one file as one mesh, each vertex knowing which layer it wears
function sew(url, scene, meshes, shared) {
  const total = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0), tris = meshes.reduce((n, m) => n + m.geometry.index.count, 0);
  const put = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), uv: new Float32Array(total * 2), shade: new Float32Array(total), layer: new Float32Array(total), skinIndex: new Uint16Array(total * 4), skinWeight: new Float32Array(total * 4) };
  const index = new Uint32Array(tris), parts = {}; let v0 = 0, i0 = 0;
  for (const m of [...meshes].sort((a, b) => a.material.name < b.material.name ? -1 : 1)) {
    const name = m.material.name, l = shared.layers.indexOf(LIKE[name] || name), a = m.geometry.attributes, n = a.position.count;
    for (let i = 0; i < n; i++) {
      const j = v0 + i;
      put.position.set([a.position.getX(i), a.position.getY(i), a.position.getZ(i)], j * 3); put.normal.set([a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], j * 3);
      if (a.uv) put.uv.set([a.uv.getX(i), a.uv.getY(i)], j * 2);
      put.shade[j] = a.color ? a.color.getX(i) : 1; put.layer[j] = l;
      put.skinIndex.set([a.skinIndex.getX(i), a.skinIndex.getY(i), a.skinIndex.getZ(i), a.skinIndex.getW(i)], j * 4); put.skinWeight.set([a.skinWeight.getX(i), a.skinWeight.getY(i), a.skinWeight.getZ(i), a.skinWeight.getW(i)], j * 4);
    }
    const ix = m.geometry.index; for (let i = 0; i < ix.count; i++) index[i0 + i] = ix.getX(i) + v0;
    const p = parts[name]; if (p) p[1] = i0 + ix.count - p[0]; else parts[name] = [i0, ix.count];
    v0 += n; i0 += ix.count;
  }
  const geo = new THREE.BufferGeometry(), sizes = { uv: 2, shade: 1, layer: 1, skinIndex: 4, skinWeight: 4 };
  for (const k in put) geo.setAttribute(k, new THREE.BufferAttribute(put[k], sizes[k] || 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  // ---- one mesh where there were many
  const first = meshes[0], one = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  one.name = 'body'; one.position.copy(first.position); one.quaternion.copy(first.quaternion); one.scale.copy(first.scale); first.parent.add(one); one.updateMatrixWorld(true); one.bind(first.skeleton, first.bindMatrix);
  for (const m of meshes) { m.parent.remove(m); m.geometry.dispose(); }
  // ---- the rest pose, from the skin itself: where every bone was when the mesh was made for it
  const bones = first.skeleton.bones, names = bones.map(b => b.name), at = Object.fromEntries(names.map((b, i) => [b, i]));
  const W = first.skeleton.boneInverses.map(m => { const w = m.clone().invert(), p = new THREE.Vector3(), q = new THREE.Quaternion(); w.decompose(p, q, new THREE.Vector3()); return { p, q }; });
  const up = bones.map(b => at[b.parent.name] ?? -1), rest = { q: new Float32Array(names.length * 4), p: new Float32Array(names.length * 3) };
  names.forEach((n, i) => {
    const p = W[up[i]], q = W[i].q.clone(), x = W[i].p.clone(); if (p) { q.premultiply(p.q.clone().invert()); x.sub(p.p).applyQuaternion(p.q.clone().invert()); }
    q.toArray(rest.q, i * 4); x.toArray(rest.p, i * 3);
  });
  const model = { url, scene, names, at, up, W, rest, ...shared, parts, geo, cuts: {}, tris: tris / 3, tall: W[at.hips].p.y / .97, clips: {} };
  model.chains = hang(model); model.edge = edgeOf(model, put.position); return model;
}
// which bone each vertex goes with most
const holds = m => m.holds ||= (() => { const I = m.geo.attributes.skinIndex.array, W = m.geo.attributes.skinWeight.array, o = new Uint16Array(I.length / 4); for (let i = 0; i < o.length; i++) { let b = i * 4; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[b]) b = i * 4 + k; o[i] = I[b]; } return o; })();
// the triangles of a part. 'ito-sword' is that part without what of it hung from the sword bone
function* cloth(m, part, only) { const [p, ...no] = part.split('-'), r = m.parts[p]; if (!r) return; const all = m.geo.index.array, H = no.length || only !== undefined ? holds(m) : null, skip = no.map(b => m.at[b]); for (let i = r[0]; i < r[0] + r[1]; i += 3) { if (H) { const h = H[all[i]]; if (skip.includes(h) || only !== undefined && h !== only) continue; } yield all[i]; yield all[i + 1]; yield all[i + 2]; } }
// a straw hat and straw sandals are one part
const shod = (m, p) => { const r = m.parts[p.split('-')[0]], all = m.geo.index.array, H = holds(m), feet = [m.at.footL, m.at.footR]; for (let i = r[0]; i < r[0] + r[1]; i += 3) if (feet.includes(H[all[i]])) return true; return false; };
// the same vertices with only these parts drawn. Every man who wears the same things shares it
function outfit(m, wear) {
  const key = [...wear].sort().join(); return m.cuts[key] ||= (() => {
    const g = new THREE.BufferGeometry(), all = m.geo.index.array, ix = []; for (const p of wear) { const r = m.parts[p]; if (r) for (let i = r[0]; i < r[0] + r[1]; i++) ix.push(all[i]); else for (const i of cloth(m, p)) ix.push(i); }
    for (const k in m.geo.attributes) g.setAttribute(k, m.geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g;
  })();
}
// what sits on a head or is held in a hand, by itself, turning about its own middle. `half`: how far it reaches along
// its height, and out. A thing that is held also knows its two ends, and which way it is flat
function off(m, parts, bone = 'head') {
  const key = 'off ' + bone + parts.join(); return m.cuts[key] ||= (() => {
    const A = m.geo.attributes, was = new Map(), ix = [], put = { position: [], normal: [], uv: [], shade: [], layer: [] }, h = m.W[m.at[bone]], q = h.q.clone().invert(), v = new THREE.Vector3(), up0 = UP.clone().applyQuaternion(q), mid = new THREE.Vector3(), box = new THREE.Box3(), held = bone !== 'head';
    for (const p of parts) for (const o of cloth(m, p, held || shod(m, p) ? m.at[bone] : undefined)) { if (!was.has(o)) { was.set(o, was.size); box.expandByPoint(v.fromBufferAttribute(A.position, o)); for (const k in put) for (let j = 0; j < A[k].itemSize; j++) put[k].push(A[k].array[o * A[k].itemSize + j]); } ix.push(was.get(o)); }
    if (!ix.length) return null; const P = put.position, n = P.length, size = box.getSize(new THREE.Vector3()), g = new THREE.BufferGeometry(); box.getCenter(mid);
    if (held) {                                                                                        // the two points farthest from each other, and the thinnest way across
      const from = (c, out) => { let b = -1; for (let i = 0; i < n; i += 3) { v.fromArray(P, i); const d = v.distanceToSquared(c); if (d > b) { b = d; out.copy(v); } } return out; }, e = from(mid, new THREE.Vector3()), f = from(e, new THREE.Vector3()); if (f.distanceToSquared(h.p) > e.distanceToSquared(h.p)) { v.copy(e); e.copy(f); f.copy(v); }       // e is the far end
      const u = e.clone().sub(f).normalize(), x = new THREE.Vector3(Math.abs(u.x) < .8 ? 1 : 0, Math.abs(u.x) < .8 ? 0 : 1, 0).cross(u).normalize(), y = u.clone().cross(x); let xx = 0, xy = 0, yy = 0, a = 0, b = 0; for (let i = 0; i < n; i += 3) { v.fromArray(P, i).sub(f); a += v.dot(x); b += v.dot(y); } a /= n / 3; b /= n / 3;
      mid.copy(f).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(u, e.distanceTo(f) / 2); for (let i = 0; i < n; i += 3) { v.fromArray(P, i).sub(f); const p = v.dot(x) - a, r = v.dot(y) - b; xx += p * p; xy += p * r; yy += r * r; }
      const t = .5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2, flat = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)), D = []; for (let i = 0; i < n; i += 3) D.push(Math.abs(v.fromArray(P, i).sub(mid).dot(flat))); D.sort((p, r) => p - r);
      g.hold = { u: u.clone().applyQuaternion(q), flat: flat.applyQuaternion(q), half: e.distanceTo(f) / 2, thick: D[D.length * .9 | 0], round: Math.min(xx, yy) / Math.max(xx, yy) > .5 && D[D.length * .9 | 0] > .05 };
    }
    for (let i = 0; i < n; i += 3) { v.fromArray(P, i).sub(mid).applyQuaternion(q).toArray(P, i); v.fromArray(put.normal, i).applyQuaternion(q).toArray(put.normal, i); }
    for (const k in put) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(put[k]), A[k].itemSize)); g.setIndex(ix); g.half = [size.y / 2, Math.max(size.x, size.z) / 2]; g.up0 = up0;
    return { g, mid: mid.sub(h.p).applyQuaternion(q) };
  })();
}
// the same man with another sword: the blade drawn out or cut down from the guard, and the scabbard it goes home in with it. Everything else is shared
export function forged(m, id, long, wide) {
  if (long === 1 && wide === 1 || !m.parts.blade) return m; return (m.swords ||= {})[id] ||= (() => {
    const A = m.geo.attributes, P = A.position.array.slice(), all = m.geo.index.array, w = m.W[m.at.sword], u = m.edge.blade.clone().applyQuaternion(w.q), far = u.length(), v = new THREE.Vector3(); u.divideScalar(far);
    const pull = (ids, o, d, from) => { for (const i of ids) { v.fromArray(P, i * 3).sub(o); const on = v.dot(d); if (on < from) continue; v.addScaledVector(d, -on).multiplyScalar(wide).addScaledVector(d, from + (on - from) * long).add(o).toArray(P, i * 3); } };
    const of = part => [...new Set(all.subarray(m.parts[part][0], m.parts[part][0] + m.parts[part][1]))].sort((a, b) => a - b); pull(of('blade'), w.p, u, far * .078);
    if (m.parts.saya) {          // two of them at his hip, and the long one is the first
      const S = of('saya'), mine = S.slice(0, S.length / 2), end = n => { const c = new THREE.Vector3(), l = n > 0 ? mine.slice(0, n) : mine.slice(n); for (const i of l) c.add(v.fromArray(P, i * 3)); return c.divideScalar(l.length); }, a = end(14), b = end(-14), d = b.sub(a).normalize(), w0 = wide; wide = 1 + (wide - 1) * .5; pull(mine, a, d, 0); wide = w0; }
    const geo = new THREE.BufferGeometry(); for (const k in A) geo.setAttribute(k, k === 'position' ? new THREE.BufferAttribute(P, 3) : A[k]); geo.setIndex(m.geo.index); const out = { ...m, geo, cuts: {}, swords: null }; out.edge = edgeOf(out, P); return out;
  })();
}
// where a blade starts and ends, measured in the sword bone
function edgeOf(m, P) {
  const w = m.W[m.at.sword], q = w.q.clone().invert(), out = {};
  for (const [name, part] of [['blade', 'blade'], ['spear', 'haft'], ['club', 'club'], ['nodachi', 'nodachi'], ['glaive', 'glaive'], ['sai', 'sai'], ['staff', 'staff'], ['log', 'log'], ['kanabo', 'kanabo']]) {
    const r = m.parts[part]; if (!r) continue; const v = new THREE.Vector3(), far = new THREE.Vector3(); let best = 0;
    for (let i = r[0]; i < r[0] + r[1]; i++) { v.fromArray(P, m.geo.index.array[i] * 3).sub(w.p).applyQuaternion(q); if (v.y > best && Math.hypot(v.x, v.z) < .45) { best = v.y; far.copy(v); } } out[name] = far;
  }
  return out;
}
// everything that is not body hangs from it, in chains
const BODY = new Set(['root', 'hips', 'spine', 'chest', 'neck', 'head', 'sword', ...['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'].flatMap(b => [b + 'L', b + 'R'])]);
//            pull back to shape, what is kept of its speed, wind, how far it stands off the body
const HANG = { hair: [.10, .90, .25, .05], sc: [.04, .93, 1, .05], slv: [.30, .86, .3, 0], tas: [.40, .84, .1, .02], c: [.075, .91, .8, .02] };
const DIGIT = /^(f[LR]\d\d|th[LR]\d)$/;      // the joints of his fingers: f, hand, which finger from the thumb, which joint
const LIMP = [.012, .93, .7, .02];      // a drowned woman's sleeves: nothing sewn stiff in them, so they hang from the wrist whatever the arm does
function hang(m) {
  const out = [];
  m.names.forEach((n, i) => {
    if (BODY.has(n) || !BODY.has(m.names[m.up[i]]) || DIGIT.test(n)) return;
    const ids = [i]; for (let k; (k = m.names.findIndex((b, j) => m.up[j] === ids[ids.length - 1] && !BODY.has(b))) >= 0;) ids.push(k);
    const len = ids.map((b, j) => j + 1 < ids.length ? m.W[b].p.distanceTo(m.W[ids[j + 1]].p) : 0); len[len.length - 1] = len[len.length - 2] || .19 * m.tall;
    out.push({ ids, len, name: n, how: HANG[Object.keys(HANG).find(k => n.startsWith(k))] || HANG.c });
  });
  return out;
}

// ---------- moves ----------
export async function loadMoves(url) {
  const buf = await (await fetch(url)).arrayBuffer(), d = new DataView(buf); if (d.getUint32(0, false) !== 0x4d4f5645) throw Error(`${url} is not a moves file`);
  const n = d.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); return { ...head, rows: new Int16Array(buf, 8 + n) };
}
// a move is written against the body's own frame; here it is turned into this model's bones
export function teach(model, moves, only) {
  const N = moves.bones.length, S = N * 4 + 6, ids = moves.bones.map(b => model.at[b]), a = new THREE.Quaternion(), b = new THREE.Quaternion(), v = new THREE.Vector3();
  const pair = moves.bones.map(b => moves.bones.indexOf(/[LR]$/.test(b) ? b.slice(0, -1) + (b.endsWith('L') ? 'R' : 'L') : b));      // a move done the other way round takes each bone's turn from the other side
  const W = model.W, inv = ids.map(i => W[model.up[i]].q.clone().invert()), root = W[model.at.root], ri = root.q.clone().invert(), hi = W[model.at.handR].q.clone().invert();
  for (const name in moves.clips) {
    if (only && !only.includes(name) || model.clips[name]) continue;
    const c = moves.clips[name], q = new Float32Array(c.n * N * 4), hip = new Float32Array(c.n * 3), sword = new Float32Array(c.n * 3);
    for (let f = 0; f < c.n; f++) {
      const o = (c.at + f) * S;
      for (let j = 0; j < N; j++) { const r = o + (c.flip ? pair[j] : j) * 4, y = c.flip && moves.bones[j] !== 'sword' ? -1 : 1; b.set(moves.rows[r], moves.rows[r + 1] * y, moves.rows[r + 2] * y, moves.rows[r + 3]).normalize(); a.copy(inv[j]).multiply(b).multiply(W[ids[j]].q).toArray(q, (f * N + j) * 4); }
      const h = o + N * 4; v.set(moves.rows[h] * (c.flip ? -1 : 1), moves.rows[h + 1], moves.rows[h + 2]).multiplyScalar(model.tall / 8192).sub(root.p).applyQuaternion(ri).toArray(hip, f * 3);
      v.set(moves.rows[h + 3], moves.rows[h + 4], moves.rows[h + 5]).multiplyScalar(model.tall / 8192).applyQuaternion(hi).toArray(sword, f * 3);
    }
    model.clips[name] = { ...c, name, T: c.sec, q, hip, sword, ids, ...c.down && walks(model, moves, c.flip ? { ...c, down: [c.down[1], c.down[0]] } : c, S, ids) };
  }
  return model;
}

// how fast this body goes with that walk: short legs cover less ground with the same swing of them
function walks(model, moves, c, S, ids) {
  const W = model.W, at = model.at, q = new THREE.Quaternion(), all = new THREE.Quaternion(), v = new THREE.Vector3(), t = new THREE.Vector3(), j = Object.fromEntries(moves.bones.map((b, i) => [b, i])); let way = 0, time = 0;
  const toe = (f, s) => { const o = (c.at + (f % (c.n - 1))) * S, h = o + moves.bones.length * 4, row = moves.rows; t.set(row[h], row[h + 1], row[h + 2]).multiplyScalar(model.tall / 8192); all.identity(); for (const [a, b] of [['hips', 'thigh' + s], ['thigh' + s, 'shin' + s], ['shin' + s, 'foot' + s], ['foot' + s, 'toe' + s]]) { const k = o + j[a] * 4; q.set(row[k], row[k + 1], row[k + 2], row[k + 3]).normalize(); all.multiply(q); t.add(v.subVectors(W[at[b]].p, W[at[a]].p).applyQuaternion(all)); } return t; };
  c.down.forEach((spans, i) => { for (const [on, off] of spans) { const N = c.n - 1, a = Math.ceil((on + .06) * N), b = Math.floor((off - .10) * N); if (b - a < 2) continue; const s = i ? 'R' : 'L', z0 = toe(a + N, s).z, z1 = toe(b + N, s).z; way += z0 - z1; time += (b - a) / N * c.sec; } });
  return time ? { speed: way / time } : null;
}

// ---------- the cloth and steel ----------
const CLOTH = { coat: 1, hakama: .9, kimono: .6, scarf: .8, collar: .2, wrap: .25, sash: .2 };      // what can be torn, and how far up
const HIDE = `
  uniform vec3 uDye[${MAXL}]; attribute float layer; varying float vLayer;`;
function dress(mat, u, solid) {
  if (solid) veiled(mat); mat.customProgramCacheKey = () => solid ? 'body' : 'body-shadow';
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = HIDE + (solid ? 'attribute float shade; varying float vShade; varying vec2 vU; varying vec3 vRest;\n' : '\n') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLayer = layer; ${solid ? 'vShade = shade; vU = uv; vRest = position;' : ''}
      if (uDye[int(layer + .5)].x < 0.) transformed = vec3(0., .9, 0.);`);
    if (!solid) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', ''); return; }
    sh.fragmentShader = `uniform vec3 uDye[${MAXL}], uLit[${MAXL}]; uniform mediump sampler2DArray uCol, uNrm; uniform vec4 uGlow, uRim, uOld; uniform float uGone, uHem; uniform vec3 uAsh; uniform vec4 uWho[4]; uniform float uCloth[${MAXL}];
      varying float vLayer, vShade; varying vec2 vU; varying vec3 vRest; vec4 bCol, bNrm;
      float bh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(bh(i), bh(i+vec3(1,0,0)), f.x), mix(bh(i+vec3(0,1,0)), bh(i+vec3(1,1,0)), f.x), f.y),
          mix(mix(bh(i+vec3(0,0,1)), bh(i+vec3(1,0,1)), f.x), mix(bh(i+vec3(0,1,1)), bh(i+vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `
        // whoever stands between you and yourself is thin, just there, and only for as long as he stands there
        for (int i = 0; i < 4; i++) { if (uWho[i].w < .5) continue; vec3 ry = vFogW - cameraPosition, to = uWho[i].xyz - cameraPosition; float rl = length(ry), al = dot(to, ry / rl); if (rl > al - .55) continue; vec3 off = cameraPosition + ry / rl * al - uWho[i].xyz; float el = length(vec2(length(off.xz) / .62, off.y / 1.25));
          if (el < 1.) thin(.78 * smoothstep(1., .55, el)); }
        float lay = floor(vLayer + .5), eaten = 0.;
        if (uOld.y > 0. && uCloth[int(lay)] > 0.) {                                         // hems and cuffs hang in strips
          float hem = max(smoothstep(1.12, .42, vRest.y), smoothstep(.40, .60, abs(vRest.x))) * step(.3, uCloth[int(lay)]) + .16;
          if (bn(vRest * vec3(30., 5.5, 30.) + uOld.x * 37.) * .72 + bn(vRest * vec3(11., 4., 11.) - uOld.x * 19.) * .28 < uOld.y * hem) discard; }
        float gone = uHem > 0. ? max(uGone, uHem * smoothstep(.62, .06, vRest.y)) : uGone; if (gone > 0.) { eaten = bn(vRest * 21.) * .55 + bn(vRest * 74.) * .45; if (eaten < gone) discard; }
        bCol = texture(uCol, vec3(vU, lay)); bNrm = texture(uNrm, vec3(vU, lay));
        diffuseColor.rgb *= bCol.rgb * uDye[int(lay)] * (vShade * .82 + .18);
        diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(.78)) * 1.12, .85);          // dark cloth is still cloth: lifted, and the blackest most
        if (uOld.z > 0.) {                                                                  // years in the ground, and what came with them
          float muck = bn(vRest * 7. + uOld.x * 11.) * .6 + bn(vRest * 23. + uOld.x * 5.) * .4;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.30, .27, .21) + vec3(.012, .011, .007), uOld.z * smoothstep(.30, .72, muck + .16 * (1. - vShade)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.055, .006, .004) + diffuseColor.rgb * vec3(.24, .02, .01), uOld.w * smoothstep(.56, .70, bn(vRest * vec3(6., 3., 6.) - uOld.x * 23.) * .72 + bn(vRest * 31.) * .28)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.16, bNrm.z);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bCol.a;')
      .replace('#include <normal_fragment_maps>', `
        { vec3 dp1 = dFdx(vViewPosition), dp2 = dFdy(vViewPosition); vec2 d1 = dFdx(vU), d2 = dFdy(vU);
          vec3 a = cross(dp2, normal), b = cross(normal, dp1); vec3 T = a * d1.x + b * d2.x, Bt = a * d1.y + b * d2.y;
          float k = inversesqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-12)); vec2 s = bNrm.xy * 2. - 1.;
          normal = normalize(normal * sqrt(max(.05, 1. - dot(s, s))) - (T * s.x + Bt * s.y) * k * faceDirection); }`)
      .replace('#include <emissivemap_fragment>', `
        float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
        // the lit fog behind him comes round his edges, most of all when he stands between you and the light
        vec3 seen = normalize(vFogW - cameraPosition); float toward = max(dot(seen, airSun), 0.), high = .45 + .55 * (vec4(normal, 0.) * viewMatrix).y, brim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.4);
        vec3 halo = brim * max(high, .0) * (.35 + .65 * vShade) * (airGlow * (.10 + 1.15 * toward * toward) + fogColor * .34) * (.35 + .65 * min(vec3(1.), diffuseColor.rgb * 5.));
        float line = smoothstep(.50, .86, 1. - abs(dot(normal, normalize(vViewPosition)))) * (.40 + .60 * smoothstep(-.35, .55, (vec4(normal, 0.) * viewMatrix).y));
        halo += diffuseColor.rgb * (fogColor * 1.15 + airGlow * .22) * (.35 + .65 * high) * (.3 + .7 * vShade);                  // and what light the fog has, it gives him
        totalEmissiveRadiance += uLit[int(lay)] + uRim.rgb * (edge * .5 + line) * uRim.a * (.4 + .6 * vShade) + halo + uGlow.rgb * uGlow.a * (.09 + .5 * edge + 1.5 * line);
        if (uGone > 0.) totalEmissiveRadiance += uAsh * smoothstep(uGone + .05, uGone, eaten);`);
    thinned(mat, sh);
  };
  return mat;
}

// ---------- leaving one move for another ----------
// the turn from T to A, the short way
const _d = [0, 0, 0, 1];
function apart(A, T, o) { const x = -T[o], y = -T[o + 1], z = -T[o + 2], w = T[o + 3], X = A[o], Y = A[o + 1], Z = A[o + 2], W = A[o + 3], k = X * T[o] + Y * T[o + 1] + Z * T[o + 2] + W * w < 0 ? -1 : 1; _d[0] = k * (W * x + X * w + Y * z - Z * y); _d[1] = k * (W * y - X * z + Y * w + Z * x); _d[2] = k * (W * z + X * y - Y * x + Z * w); _d[3] = k * (W * w - X * x - Y * y - Z * z); return [..._d]; }
// a curve from `x0`, moving at `v0`, that comes to rest at nothing after `t` (a fifth-degree one: place, speed and push all end at zero)
function dying(C, i, x0, v0, t) {
  v0 = Math.min(0, v0); if (v0 < 0) t = Math.min(t, -5 * x0 / v0); if (t < 1e-3) return 0; const t2 = t * t, t3 = t2 * t, a0 = Math.max(0, (-8 * v0 * t - 20 * x0) / t2);
  C[i] = -(a0 * t2 + 6 * v0 * t + 12 * x0) / (2 * t2 * t3); C[i + 1] = (3 * a0 * t2 + 16 * v0 * t + 30 * x0) / (2 * t2 * t2); C[i + 2] = -(3 * a0 * t2 + 12 * v0 * t + 20 * x0) / (2 * t3); C[i + 3] = a0 / 2; C[i + 4] = v0; C[i + 5] = x0; return t; }
const left = (C, i, t) => Math.max(0, ((((C[i] * t + C[i + 1]) * t + C[i + 2]) * t + C[i + 3]) * t + C[i + 4]) * t + C[i + 5]);

// from the chest to each hand, and to the steel; and how far the middle of a palm is from the wrist, as a part of his height
const LEFT = ['clavL', 'armL', 'foreL', 'handL'], RIGHT = ['clavR', 'armR', 'foreR', 'handR', 'sword'], STEEL = ['hips', 'spine', 'chest', ...RIGHT], ARMS = new Set([...LEFT, ...RIGHT]), PALM = .0974;
const _g = Array.from({ length: 4 }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));

// ---------- fingers ----------
// They rest shut round a hilt. How far each joint turns to lie flat, and about what: along the shaft for a finger, and across
// the back of the hand for the thumb and for spreading them
const FLAT = [.92, 1.45, .80], SPREAD = .13, THUMB = [.42, .62];
function digitsOf(B, s) {
  const { W, at, rest } = B.model, P = n => W[at[n]].p, wrist = P('hand' + s), hd = P(`f${s}00`).clone().add(P(`f${s}30`)).multiplyScalar(.5).sub(wrist).normalize(), g = P(`f${s}00`).clone().sub(P(`f${s}30`)).normalize(); g.addScaledVector(hd, -g.dot(hd)).normalize(); const n = g.clone().cross(hd), v = new THREE.Vector3();
  const wayOf = (ax, from, to) => v.crossVectors(ax, from).dot(to) > 0 ? 1 : -1, one = (name, ax, way) => { const j = at[name]; return { b: B.bones[j], q: new THREE.Quaternion().fromArray(rest.q, j * 4), ax: ax.clone().multiplyScalar(way).applyQuaternion(W[j].q.clone().invert()) }; };
  const open = wayOf(g, P(`f${s}01`).clone().sub(P(`f${s}00`)), hd), out = wayOf(n, hd, g);
  const pn = n.clone().multiplyScalar(n.dot(P(`f${s}12`).clone().sub(P(`f${s}10`))) > 0 ? 1 : -1), base = (a, b) => { const c = a.clone().cross(b).normalize(); return new THREE.Matrix4().makeBasis(a, c.clone().cross(a), c); };
  // the palm up, and the fingers the way he is looking
  const palm = new THREE.Quaternion().setFromRotationMatrix(base(new THREE.Vector3(s === 'L' ? .3 : -.3, .16, .94).normalize(), new THREE.Vector3(0, 1, -.1)).multiply(base(hd, pn).transpose())).multiply(W[at['hand' + s]].q);
  return { palm, was: new Float32Array(5).fill(1), now: new Float32Array(5).fill(1), to: new Float32Array(5).fill(1), side: s === 'L' ? 0 : 1, f: [0, 1, 2, 3].map(k => ({ j: [0, 1, 2].map(i => one(`f${s}${k}${i}`, g, open)), side: one(`f${s}${k}0`, n, out).ax })), t: [0, 1].map(i => one(`th${s}${i}`, n, out)) };
}
// ---------- one figure ----------
const NOBODY = new Float32Array(16);
export class Body {
  constructor(model, { dye = {}, off = [], wear = null, old = [0, 0, 0, 0], rim = [0.55, 0.62, 0.8, 0.35] } = {}) {
    this.model = model; this.root = clone(model.scene); this.root.traverse(o => { if (o.isSkinnedMesh) this.mesh = o; }); this.wear = wear || Object.keys(model.parts); if (wear) this.mesh.geometry = outfit(model, wear);
    this.bones = this.mesh.skeleton.bones; this.B = this.bones.length;
    const u = this.u = { uDye: { value: Array.from({ length: MAXL }, () => new THREE.Vector3(1, 1, 1)) }, uLit: { value: model.lit }, uCol: { value: model.col }, uNrm: { value: model.nrm }, uGlow: { value: new THREE.Vector4(1, .9, .85, 0) }, uRim: { value: new THREE.Vector4(...rim) }, uGone: { value: 0 }, uHem: { value: 0 }, uWho: { value: NOBODY }, uAsh: { value: new THREE.Vector3(1.5, .40, .13) }, uOld: { value: new THREE.Vector4(...old) }, uCloth: { value: Array.from({ length: MAXL }, (_, i) => CLOTH[model.layers[i]] || 0) } };
    this.dye(dye); for (const n of off) this.layer(n, null);
    this.mesh.material = dress(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), u, true);
    this.mesh.customDepthMaterial = dress(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), u, false);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 2.1);
    const B = this.B; this.q = new Float32Array(B * 4); this.p = new Float32Array(B * 3); this.tq = new Float32Array(B * 4); this.tp = new Float32Array(B * 3);
    this.q.set(model.rest.q); this.p.set(model.rest.p); this.tq.set(model.rest.q); this.tp.set(model.rest.p); this.bones.forEach((b, j) => { b.quaternion.fromArray(model.rest.q, j * 4); b.position.fromArray(model.rest.p, j * 3); }); this.moving = model.names.map((n, j) => j).filter(j => BODY.has(model.names[j]) && model.names[j] !== 'root');
    this.wet = null; this.was = new THREE.Vector3(); this.ph = Math.random() * 9; this.key = null; this.u0 = 1; this.fade = 0.12;
    this.i = model.at; this.legs = ['L', 'R'].map(s => ({ thigh: this.bone('thigh' + s), shin: this.bone('shin' + s), foot: this.bone('foot' + s) }));
    this.arms = new Set([...ARMS].map(n => this.i[n])); this.rest = new Set([...Array(B).keys()].filter(j => !this.arms.has(j)));
    this.digits = this.i.fL00 === undefined ? null : ['L', 'R'].map(s => digitsOf(this, s));
    this.low = new Set(['hips', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'].map(n => this.i[n]));
  }
  bone(n) { return this.bones[this.i[n]]; }
  // give him another sword: the same man off another model
  arm(m) { if (this.model !== m) { this.model = m; this.mesh.geometry = outfit(m, this.wear); } return this; }
  // take these off him, and hand them back as a thing of its own. It wears the same dirt, and goes when he goes
  shed(parts, bone = 'head') {
    const mine = parts.map(p => this.wear.find(w => w.split('-')[0] === p)).filter(p => p && this.model.parts[p.split('-')[0]]); if (!mine.length) return null; const cut = off(this.model, mine, bone); if (!cut) return null;
    this.mesh.geometry = outfit(this.model, this.wear = this.wear.flatMap(p => !mine.includes(p) ? p : bone !== 'head' || shod(this.model, p) ? p + '-' + bone : []));
    const { g, mid } = cut, m = new THREE.Mesh(g, dress(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), this.u, true)); m.receiveShadow = true;
    const h = this.bone(bone); h.updateWorldMatrix(true, false); m.position.copy(mid).applyMatrix4(h.matrixWorld); h.getWorldQuaternion(m.quaternion); m.scale.copy(this.root.scale); m.half = g.half; m.up0 = g.up0; return m;
  }
  // and these are gone, wherever on him they were
  drop(parts) { this.mesh.geometry = outfit(this.model, this.wear = this.wear.filter(w => !parts.includes(w.split('-')[0]))); }
  // where the two ends of what this hand holds are, without letting go of it
  ends(parts, bone, a, b) {
    const mine = parts.map(p => this.wear.find(w => w.split('-')[0] === p)).filter(Boolean), cut = mine.length ? off(this.model, mine, bone) : null; if (!cut) return false; const { u, half } = cut.g.hold, h = this.bone(bone); h.updateWorldMatrix(true, false);
    a.copy(cut.mid).addScaledVector(u, -half).applyMatrix4(h.matrixWorld); b.copy(cut.mid).addScaledVector(u, half).applyMatrix4(h.matrixWorld); return true;
  }
  has(n) { return !!this.model.clips[n]; }
  layer(n, rgb) { const l = this.model.layers.indexOf(n); if (l >= 0) rgb ? this.u.uDye.value[l].set(...rgb) : this.u.uDye.value[l].set(-1, 0, 0); }
  dye(d) { for (const k in d) this.layer(k, d[k]); }
  // read a clip at `t` into tq/tp. `w` < 1 mixes it over what is there; `only` limits it to some bones
  read(name, t, w = 1, only = null) {
    const c = this.model.clips[name]; if (!c) return; const N = c.ids.length, Q = this.tq, X = this.tp;
    t = c.loop ? ((t % c.T) + c.T) % c.T : clamp(t, 0, c.T); const x = t * c.fps, f = Math.min(c.n - 2, x | 0), k = Math.min(1, x - f), q = c.q;
    for (let j = 0; j < N; j++) {
      const id = c.ids[j]; if (only && !only.has(id)) continue;
      const i = (f * N + j) * 4, i2 = i + N * 4, o = id * 4, s = q[i] * q[i2] + q[i + 1] * q[i2 + 1] + q[i + 2] * q[i2 + 2] + q[i + 3] * q[i2 + 3] < 0 ? -k : k;
      let q0 = q[i] * (1 - k) + q[i2] * s, q1 = q[i + 1] * (1 - k) + q[i2 + 1] * s, q2 = q[i + 2] * (1 - k) + q[i2 + 2] * s, q3 = q[i + 3] * (1 - k) + q[i2 + 3] * s;
      if (w < 1) { const e = q0 * Q[o] + q1 * Q[o + 1] + q2 * Q[o + 2] + q3 * Q[o + 3] < 0 ? -w : w; q0 = Q[o] * (1 - w) + q0 * e; q1 = Q[o + 1] * (1 - w) + q1 * e; q2 = Q[o + 2] * (1 - w) + q2 * e; q3 = Q[o + 3] * (1 - w) + q3 * e; }
      const l = 1 / Math.hypot(q0, q1, q2, q3); Q[o] = q0 * l; Q[o + 1] = q1 * l; Q[o + 2] = q2 * l; Q[o + 3] = q3 * l;
    }
    for (const [src, id] of [[c.hip, this.i.hips], [c.sword, this.i.sword]]) { if (only && !only.has(id)) continue; for (let n = 0; n < 3; n++) { const v = src[f * 3 + n] * (1 - k) + src[f * 3 + 3 + n] * k, r = id * 3 + n; X[r] = w < 1 ? X[r] * (1 - w) + v * w : v; } }
  }
  // `key` names what is being done. When it changes, the new move is shown at once, with
  // the difference to where the body just was laid over it; that difference dies away along
  // a curve which starts at the speed the limb already had. Nothing stops in order to start
  // `turn`, if there is one: how fast a blade may come round between two moves (radians a second, on the whole way) and how long
  // that may take at most. Ten degrees and two hundred are not done in the same time
  settle(dt, key, fade, turn = null, held = false, max = 0) {
    const fresh = key !== this.key;
    const q = this.q, p = this.p, T = this.tq, X = this.tp, O = this.off ||= { ax: new Float32Array(this.B * 3), c: new Float32Array(this.B * 6), t: new Float32Array(this.B), pa: new Float32Array(6), pc: new Float32Array(12), pt: new Float32Array(2) }, Q = this.qWas ||= new Float32Array(q), P = this.pWas ||= new Float32Array(p), two = [this.i.hips, this.i.sword];
    if (key !== this.key) {
      const first = this.key === null, h = Math.max(this.dtWas || .016, .004); this.home = this.key === 'noto' || this.key === 'nuki'; this.key = key; this.u0 = 0; let slow = fade;
      if (turn && !first) { const now = _q.copy(this.along(q, p, STEEL, _g[0]).q), to = this.along(T, X, STEEL, _g[0]).q; slow = clamp(now.angleTo(to) / turn.w, fade, Math.max(fade, turn.t)); }
      this.slow = slow;
      for (const j of this.moving) {
        const o = j * 4; O.t[j] = 0; if (first) continue;
        const [x, y, z, w] = apart(q, T, o), n = Math.hypot(x, y, z); if (n < 1e-4) continue; const ax = x / n, ay = y / n, az = z / n, x0 = 2 * Math.atan2(n, w), [a, b, c, d] = apart(Q, T, o);
        O.ax[j * 3] = ax; O.ax[j * 3 + 1] = ay; O.ax[j * 3 + 2] = az; O.t[j] = dying(O.c, j * 6, x0, (x0 - 2 * Math.atan2(a * ax + b * ay + c * az, d)) / h, this.arms.has(j) ? slow : fade);
      }
      two.forEach((id, k) => { const i = id * 3; O.pt[k] = 0; if (first) return; const x = p[i] - X[i], y = p[i + 1] - X[i + 1], z = p[i + 2] - X[i + 2], n = Math.hypot(x, y, z); if (n < 1e-5) return; O.pa.set([x / n, y / n, z / n], k * 3); O.pt[k] = dying(O.pc, k * 6, n, (n - ((P[i] - X[i]) * x + (P[i + 1] - X[i + 1]) * y + (P[i + 2] - X[i + 2]) * z) / n) / h, k ? slow : fade); });
    }
    this.u0 += dt; if (dt > 0) { Q.set(q); P.set(p); this.dtWas = dt; }
    for (const j of this.moving) {
      const o = j * 4; let x = T[o], y = T[o + 1], z = T[o + 2], w = T[o + 3];
      if (this.u0 < O.t[j]) { const a = left(O.c, j * 6, this.u0) / 2, s = Math.sin(a), dw = Math.cos(a), dx = O.ax[j * 3] * s, dy = O.ax[j * 3 + 1] * s, dz = O.ax[j * 3 + 2] * s, X1 = x, Y1 = y, Z1 = z, W1 = w; x = dw * X1 + dx * W1 + dy * Z1 - dz * Y1; y = dw * Y1 - dx * Z1 + dy * W1 + dz * X1; z = dw * Z1 + dx * Y1 - dy * X1 + dz * W1; w = dw * W1 - dx * X1 - dy * Y1 - dz * Z1; const l = 1 / Math.hypot(x, y, z, w); x *= l; y *= l; z *= l; w *= l; }
      q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = w; this.bones[j].quaternion.set(x, y, z, w);
    }
    two.forEach((id, k) => { const i = id * 3, r = this.u0 < O.pt[k] ? left(O.pc, k * 6, this.u0) : 0; for (let n = 0; n < 3; n++) p[i + n] = X[i + n] + O.pa[k * 3 + n] * r; this.bones[id].position.set(p[i], p[i + 1], p[i + 2]); });
    this.lead(dt, held ? this.slow : null, fresh, max);
  }
  // The steel leads and the arms go with it. Nine joints that each take their own short way from one move to the next add up to
  // a long way round for what is held at the end of them. So, seen from his chest, the sword itself is taken from where it was to
  // where this move has it, along one arc; and then the hand is put on it. `lead` before anything leans, `follow` with the arms in place
  lead(dt, t, fresh, max) {
    const B = this.blade ||= { q: new THREE.Quaternion(), p: new THREE.Vector3(), q0: new THREE.Quaternion(), p0: new THREE.Vector3(), ax: new THREE.Vector3(), dir: new THREE.Vector3(), c: new Float32Array(12), t: [0, 0], u: 9, on: false, arm: { thigh: this.bone('armR'), shin: this.bone('foreR'), foot: this.bone('handR') } }, W = this.along(this.tq, this.tp, RIGHT, _g[1]);
    if (t === null) { B.on = B.busy = false; return; }
    if (fresh && B.on) {
      const h = Math.max(this.dtWas || .016, .004), gap = (q, ax) => { _q.copy(q).multiply(_q2.copy(W.q).invert()); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); const n = Math.hypot(_q.x, _q.y, _q.z); if (ax) ax.set(_q.x, _q.y, _q.z).divideScalar(n || 1); return ax ? 2 * Math.atan2(n, _q.w) : 2 * Math.atan2(_q.x * B.ax.x + _q.y * B.ax.y + _q.z * B.ax.z, _q.w); };
      const a = gap(B.q, B.ax), l = B.dir.subVectors(B.p, W.p).length(); B.dir.divideScalar(l || 1); B.u = 0;
      B.t[0] = a > .01 ? dying(B.c, 0, a, (a - gap(B.q0)) / h, t) : 0; B.t[1] = l > .002 ? dying(B.c, 6, l, (l - _v[0].subVectors(B.p0, W.p).dot(B.dir)) / h, t) : 0;
    }
    B.u += dt; if (dt > 0) { B.q0.copy(B.q); B.p0.copy(B.p); } B.q.copy(W.q); B.p.copy(W.p); B.busy = B.on && (B.u < B.t[0] || B.u < B.t[1]); const was = B.on; B.on = true;
    if (B.busy) { if (B.u < B.t[0]) B.q.premultiply(_q.setFromAxisAngle(B.ax, left(B.c, 0, B.u))); if (B.u < B.t[1]) { const l = left(B.c, 6, B.u); B.p.addScaledVector(B.dir, l); if (this.home) { const w = Math.sin(B.u / B.t[1] * Math.PI); B.p.z += .17 * w; B.p.x += .18 * w; } else { const r = Math.hypot(B.p.x, B.p.z) || .01, out = Math.max(0, .36 - r) * clamp(Math.abs(l) / .12, 0, 1) * clamp((.42 - B.p.y) / .15, 0, 1); B.p.x += B.p.x / r * out; B.p.z += B.p.z / r * out; } } }      // from in front of him to behind his shoulder is round him, not through him. Out of the scabbard is forward and out first: the short way up from his hip is through him
    // a yard of steel has weight: unless it is being swung it does not come round faster than `max`, whatever the arm does in the move
    if (was && max && dt > 0) { const a = B.q0.angleTo(B.q); if (a > max * dt) { B.q.copy(_q.copy(B.q0).slerp(B.q, max * dt / a)); B.busy = true; } }
  }
  follow() {
    const B = this.blade; if (!B || !B.busy) return; const j = this.i.sword, chest = this.bone('chest'); chest.updateWorldMatrix(true, false); chest.getWorldQuaternion(_q3);
    const hq = _g[0].q.copy(_q3).multiply(B.q).multiply(_q.fromArray(this.q, j * 4).invert()), at = _g[0].p.fromArray(this.p, j * 3).applyQuaternion(_q2.copy(B.q).multiply(_q)).negate().add(B.p).applyMatrix4(chest.matrixWorld); B.arm.foot.updateWorldMatrix(true, false); this.plant(B.arm, at, hq);
  }
  // the hand that has the sword goes up by so much, and nothing about how it holds it changes
  lift(h) { const A = this.blade && this.blade.arm; if (!A) return; const at = _v[10].setFromMatrixPosition(A.foot.matrixWorld); at.y += h; this.plant(A, at, A.foot.getWorldQuaternion(_g[2].q)); }
  // where a chain of bones ends up in a pose nobody is standing in yet, from the chest or from the root
  along(Q, X, chain, out) {
    out.p.set(0, 0, 0); out.q.identity(); const rest = this.model.rest.p;
    for (const n of chain) { const j = this.i[n]; out.p.add(_g[2].p.fromArray(n === 'sword' || n === 'hips' ? X : rest, j * 3).applyQuaternion(out.q)); out.q.multiply(_g[2].q.fromArray(Q, j * 4)); } return out;
  }
  // The other hand. A move says where on the shaft it holds; but one move runs into the next, he leans, he is struck, and each of
  // those takes the two arms a little apart. So at the end of it the left hand is put back where this move has it. It goes
  // there from wherever it was, and when the move lets go it lets go. `butt` and `front`: how far back from the right hand, and how far ahead of it, there is anything to hold
  grip(dt, tip, butt, front) {
    const L = this.along(this.tq, this.tp, LEFT, _g[0]), W = this.along(this.tq, this.tp, RIGHT, _g[1]), G = this.held ||= { w: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), arm: { thigh: this.bone('armL'), shin: this.bone('foreL'), foot: this.bone('handL') } };
    _q3.copy(W.q).invert(); L.p.sub(W.p).applyQuaternion(_q3); L.q.premultiply(_q3); const palm = _v[0].set(0, PALM * this.model.tall, 0).applyQuaternion(L.q).add(L.p), u = _v[1].copy(tip).normalize(), al = palm.dot(u), far = palm.addScaledVector(u, -al).length(), on = al > -butt && al < front && far < .06; G.far = Math.max(far, -butt - al, al - front);
    if (!on && G.w < .01) { G.w = 0; return; }
    const sword = this.bone('sword'), hand = G.arm.foot; sword.updateWorldMatrix(true, false); hand.updateWorldMatrix(true, false); const at = _v[10].setFromMatrixPosition(hand.matrixWorld), turn = hand.getWorldQuaternion(_g[2].q), sq = sword.getWorldQuaternion(_g[3].q);
    if (on) { if (!G.w) { G.p.copy(at); sword.worldToLocal(G.p); G.q.copy(sq).invert().multiply(turn); } G.w = 1; if (G.key !== this.key) { G.key = this.key; G.t = 0; } else if (G.on) { G.p.add(L.p).sub(G.p1); G.q.premultiply(_q3.copy(G.q1).invert().premultiply(L.q)); } (G.p1 ||= new THREE.Vector3()).copy(L.p); (G.q1 ||= new THREE.Quaternion()).copy(L.q); G.t += dt; const k = 1 - Math.exp(-(24 + 96 * clamp(G.t / .13, 0, 1) ** 2) * dt); G.p.lerp(L.p, k); G.q.slerp(L.q, k); } else G.w *= Math.exp(-15 * dt); G.on = on;      // what is left of the way there is all that is eased: where the move slides or opens the hand, it goes with it
    // an arm that is too short for where he has leaned to does not let go: the sword comes to the hand, both arms with it
    const to = _g[3].p.copy(G.p).applyMatrix4(sword.matrixWorld), sh = _v[11].setFromMatrixPosition(G.arm.thigh.matrixWorld), el = _v[2].setFromMatrixPosition(G.arm.shin.matrixWorld), short = (to.distanceTo(sh) - (sh.distanceTo(el) + el.distanceTo(at)) * .995) * G.w;
    if (on && short > 0 && this.blade) { const A = this.blade.arm, R = _v[9].copy(sh).sub(to).setLength(Math.min(short, .12)); to.add(R); R.add(_v[8].setFromMatrixPosition(A.foot.matrixWorld)); this.plant(A, R, A.foot.getWorldQuaternion(this.turnR ||= new THREE.Quaternion())); at.setFromMatrixPosition(hand.matrixWorld); }
    const tq = sq.multiply(G.q); if (G.w < 1) { to.lerpVectors(at, to, G.w); tq.slerpQuaternions(turn, tq, G.w); } this.plant(G.arm, to, tq);
  }
  // his left hand held out, palm up: `w` how far it is there, `up` how it moves on his breath
  offer(w, up) {
    const A = (this.held ||= { w: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), arm: { thigh: this.bone('armL'), shin: this.bone('foreL'), foot: this.bone('handL') } }).arm, D = this.digits[0], F = this.root.getWorldQuaternion(_g[0].q); for (const k of ['thigh', 'shin', 'foot']) A[k].updateWorldMatrix(true, false);
    const S = this.root.scale.x, sh = _v[11].setFromMatrixPosition(A.thigh.matrixWorld), to = _v[10].set(.17, -.27 + up, .40).multiplyScalar(S).applyQuaternion(F).add(sh), was = _v[9].setFromMatrixPosition(A.foot.matrixWorld), q0 = A.foot.getWorldQuaternion(_g[1].q), q1 = _g[2].q.copy(F).multiply(D.palm); this.plant(A, was.lerp(to, w), q0.slerp(q1, w));
  }
  // `to` in each of `digits`: how far shut every finger is wanted, the thumb last. 1 is round a hilt, 0 is flat and spread. `quick`: how fast they get there
  hands(dt, quick) {
    if (!this.digits) return;
    for (const D of this.digits) {
      let moved = false; const k = 1 - Math.exp(-quick[D.side] * dt); for (let i = 0; i < 5; i++) { D.now[i] += (D.to[i] - D.now[i]) * k; if (Math.abs(D.now[i] - D.was[i]) > .004) moved = true; } if (!moved) continue; D.was.set(D.now);
      D.f.forEach((F, i) => { const o = 1 - D.now[i]; F.j.forEach((J, n) => { J.b.quaternion.copy(J.q); if (!n) J.b.quaternion.multiply(_q.setFromAxisAngle(F.side, (1.5 - i) * SPREAD * Math.max(0, o))); J.b.quaternion.multiply(_q.setFromAxisAngle(J.ax, o * FLAT[n])); }); });
      D.t.forEach((J, n) => J.b.quaternion.copy(J.q).multiply(_q.setFromAxisAngle(J.ax, (1 - D.now[4]) * THUMB[n])));
    }
  }
  // turn a bone about an axis given in the figure's own frame (x his left, y up, z forward)
  bend(name, x, y, z) {
    const b = this.bone(name); if (!b) return;
    b.parent.updateWorldMatrix(true, false); _q.setFromRotationMatrix(_m.extractRotation(b.parent.matrixWorld)); this.root.getWorldQuaternion(_q2); _q2.invert().multiply(_q);   // parent in the figure's frame
    _q3.setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); b.quaternion.premultiply(_q2.clone().invert().multiply(_q3).multiply(_q2));
  }
  // put an ankle at a point: the knee goes where knees go
  reach(i, at, yaw, pitch, S) {
    const L = this.legs[i], side = i ? -1 : 1, hip = L.thigh.getWorldPosition(_v[0]), knee = L.shin.getWorldPosition(_v[1]), ank = L.foot.getWorldPosition(_v[2]);
    const l1 = hip.distanceTo(knee), l2 = knee.distanceTo(ank), d = _v[3].subVectors(at, hip), D = clamp(d.length(), .2 * S, (l1 + l2) * .998); d.normalize();
    const pole = _v[4].set(Math.sin(yaw) + side * .18 * Math.cos(yaw), 0, Math.cos(yaw) - side * .18 * Math.sin(yaw)); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(1e-6, l1 * l1 - x * x)), k = _v[5].copy(hip).addScaledVector(d, x).addScaledVector(pole, h), e = _v[6].copy(hip).addScaledVector(d, D);
    this.aim(L.thigh, _v[7].subVectors(knee, hip).normalize(), _v[8].subVectors(k, hip).normalize());
    L.foot.getWorldPosition(_v[2]); L.shin.getWorldPosition(_v[1]); this.aim(L.shin, _v[7].subVectors(_v[2], _v[1]).normalize(), _v[8].subVectors(e, _v[1]).normalize());
    // the sole: level, pointing where the step points
    const f = L.foot; _q.setFromAxisAngle(UP, yaw); _q3.setFromAxisAngle(_v[9].set(1, 0, 0), pitch); _q.multiply(_q3).multiply(this.sole(i)); f.parent.getWorldQuaternion(_q2); f.quaternion.copy(_q2.invert().multiply(_q)); f.updateMatrixWorld(true);
  }
  // ---- the feet. A foot that carries him stays where it was put down, whatever the body above it
  // does; it comes along when it is lifted. `feet()` notes where the move has them, before anything
  // leans or turns on top of it. `stand()` puts them on the ground, and then the hips over them
  feet() { (this.sole2 ||= this.legs.map((L, i) => ({ L, toe: this.bone(i ? 'toeR' : 'toeL'), p: new THREE.Vector3(), t: new THREE.Vector3(), q: new THREE.Quaternion(), at: new THREE.Vector3(), o: new THREE.Vector3(), from: new THREE.Vector3(), mode: 0, u: 0, dur: .2, yaw: 0, dy: 0, dy0: 0, lift: 0 }))).forEach(F => { F.p.setFromMatrixPosition(F.L.foot.matrixWorld); F.t.setFromMatrixPosition(F.toe.matrixWorld); _q.setFromRotationMatrix(_m.extractRotation(F.L.foot.matrixWorld)); F.q.copy(_q); }); this.standing = true; }
  loose() { this.standing = false; if (this.sole2) for (const F of this.sole2) { F.mode = 0; F.o.set(0, 0, 0); F.dy = 0; } }
  // g: { S, dir: which way he goes, turn: that against the way he faces, k: how much longer than the capture his stride is, down: which feet carry him, far: how far one may be left behind } or, standing, only S
  stand(dt, g, ground) {
    const R = this.root.position, S = g.S, sx = Math.sin(g.dir || 0), sz = Math.cos(g.dir || 0), ct = Math.cos(g.turn || 0), st = Math.sin(g.turn || 0), Fs = this.sole2, floor = .022 * S; let drop = 0;
    Fs.forEach((F, i) => {
      const other = Fs[1 - i], dy = F.p.y - F.t.y; let ax = F.p.x - F.t.x, az = F.p.z - F.t.z, x = F.t.x - R.x, z = F.t.z - R.z;
      if (g.down) { [x, z] = [x * ct + z * st, z * ct - x * st]; const w = (g.turn || 0) * .55, c = Math.cos(w), s = Math.sin(w); [ax, az] = [ax * c + az * s, az * c - ax * s]; F.q.premultiply(_q.setFromAxisAngle(UP, w)); const a = (x * sx + z * sz) * (g.k - 1); x += sx * a; z += sz * a; }
      const T = _v[0].set(R.x + x, F.t.y, R.z + z), high = F.t.y - R.y - floor, on = g.free ? false : g.down ? g.down[i] : high < (F.mode ? .055 : .035) * S, yaw = Math.hypot(ax, az) > .05 * S ? Math.atan2(-ax, -az) : this.root.rotation.y, far = g.down ? .26 * S : .40 * S;
      if (F.o.lengthSq() > 1.4 * S * S) { F.o.set(0, 0, 0); F.mode = 0; }
      if (!on) { F.mode = 0; const k = Math.exp(-(g.free ? 16 : 11) * dt); F.o.multiplyScalar(k); F.dy *= k; F.lift *= k; }
      if (on && F.mode === 0) { F.mode = 1; F.at.copy(T).add(F.o); F.yaw = yaw + F.dy; F.land = true; }
      if (F.mode === 1) {
        F.o.set(F.at.x - T.x, 0, F.at.z - T.z); F.dy = Math.atan2(Math.sin(F.yaw - yaw), Math.cos(F.yaw - yaw)); F.lift *= Math.exp(-14 * dt); const e = Math.hypot(F.o.x, F.o.z);
        // standing: too far from where it should be, and the other one is down, so it takes a step
        if (!g.down && (e > (g.busy ? .24 : .11) * S || Math.abs(F.dy) > .5) && other.mode !== 2 && (e > .02 * S || Math.abs(F.dy) > .5) && !(e < Math.hypot(other.o.x, other.o.z) - .06 * S && other.mode === 1)) { F.mode = 2; F.u = 0; F.dur = g.busy ? .13 : clamp(.26 - e / S * .22, .15, .24); F.from.copy(F.o); F.dy0 = F.dy; F.up = Math.min(.085, .03 + e / S * .16) * S; }
        // going: the ground it has is no use for the way he goes now, so he picks it up and puts it where it is
        else if (g.down && (e > far || Math.abs(F.dy) > .8)) { F.mode = 2; F.u = 0; F.dur = .13; F.from.copy(F.o); F.dy0 = F.dy; F.up = .045 * S; }
        else { if (e > far) { F.o.multiplyScalar(far / e); F.at.set(T.x + F.o.x, 0, T.z + F.o.z); } if (Math.abs(F.dy) > .9) { F.dy = Math.sign(F.dy) * .9; F.yaw = yaw + F.dy; } }
      }
      if (F.mode === 2) { F.u = Math.min(1, F.u + dt / F.dur); const u = F.u, k = 1 - u * u * (3 - 2 * u); F.o.copy(F.from).multiplyScalar(k); F.dy = F.dy0 * k; F.lift = F.up * Math.sin(Math.PI * Math.min(1, u * 1.04)); if (u >= 1) { F.mode = 1; F.lift = 0; F.land = F.from.lengthSq() > .06 * S * S; F.at.set(T.x + F.o.x, 0, T.z + F.o.z); F.yaw = yaw + F.dy; } }
      const c = Math.cos(F.dy), s = Math.sin(F.dy), tx = T.x + F.o.x, tz = T.z + F.o.z, up = clamp(ground(tx, tz) - R.y, -.16 * S, .16 * S);
      F.p.set(tx + ax * c + az * s, F.t.y + dy + up + F.lift, tz + az * c - ax * s); if (Math.abs(F.dy) > 1e-3) F.q.premultiply(_q.setFromAxisAngle(UP, F.dy));
      const h = _v[1].setFromMatrixPosition(F.L.thigh.matrixWorld), D = this.legLen ||= [this.model.W[this.i.thighL].p.distanceTo(this.model.W[this.i.shinL].p) + this.model.W[this.i.shinL].p.distanceTo(this.model.W[this.i.footL].p)], len = D[0] * S * .992; this.heel(F, h, len, tx, F.t.y + up + F.lift, tz); const hx = F.p.x - h.x, hz = F.p.z - h.z, flat = Math.min(len * .94, Math.hypot(hx, hz)), y = h.y - F.p.y - Math.sqrt(len * len - flat * flat); if (y > drop) drop = y;
    });
    // a long step takes him down a little; he does not grow longer legs
    this.sink = (this.sink || 0) + (Math.min(drop, .16 * S) - (this.sink || 0)) * (1 - Math.exp(-(drop > (this.sink || 0) ? 26 : 10) * dt));
    if (this.sink > .002) { const h = this.bone('hips'); h.position.add(_v[0].set(0, -this.sink / S, 0).applyQuaternion(h.parent.getWorldQuaternion(_q2).invert())); h.updateMatrixWorld(true); }
    for (const F of Fs) this.plant(F.L, F.p, F.q);
  }
  // a leg that is behind him and out of length comes up onto the ball of the foot, which stays where it is
  heel(F, h, len, x, y, z) {
    if (F.p.distanceToSquared(h) <= len * len) return; const o = _v[2].copy(F.p); o.x -= x; o.y -= y; o.z -= z; const u = _v[3].set(h.x - x, h.y - y, h.z - z), r = o.length(), c = u.length(); if (r < .02) return; u.divideScalar(c); const now = Math.acos(clamp(o.dot(u) / r, -1, 1)), want = Math.acos(clamp((c * c + r * r - len * len) / (2 * c * r), -1, 1)), a = Math.min(now - want, .95); if (a <= 0) return;
    const ax = _v[4].crossVectors(o, u); if (ax.lengthSq() < 1e-8) return; _q.setFromAxisAngle(ax.normalize(), a); o.applyQuaternion(_q); F.p.set(x + o.x, y + o.y, z + o.z); F.q.premultiply(_q);
  }
  // an ankle to `at`, the foot turned as `q`; the knee keeps to the side it was on
  plant(L, at, q) {
    const a = _v[0].setFromMatrixPosition(L.thigh.matrixWorld), k = _v[1].setFromMatrixPosition(L.shin.matrixWorld), e = _v[2].setFromMatrixPosition(L.foot.matrixWorld), l1 = a.distanceTo(k), l2 = k.distanceTo(e), t = _v[3].subVectors(at, a), D = clamp(t.length(), .145, (l1 + l2) * .999); t.normalize();
    const pole = _v[4].subVectors(k, a); pole.addScaledVector(t, -pole.dot(t)); if (pole.lengthSq() < 1e-6) return; pole.normalize(); const u = (l1 * l1 - l2 * l2 + D * D) / (2 * D), v = Math.sqrt(Math.max(1e-6, l1 * l1 - u * u)), knee = _v[5].copy(a).addScaledVector(t, u).addScaledVector(pole, v);
    this.aim(L.thigh, _v[7].subVectors(k, a).normalize(), _v[8].subVectors(knee, a).normalize()); k.setFromMatrixPosition(L.shin.matrixWorld); e.setFromMatrixPosition(L.foot.matrixWorld); this.aim(L.shin, _v[7].subVectors(e, k).normalize(), _v[8].copy(a).addScaledVector(t, D).sub(k).normalize());
    L.foot.parent.getWorldQuaternion(_q2); L.foot.quaternion.copy(_q2.invert().multiply(q)); L.foot.updateMatrixWorld(true);
  }
  // the hips go `x` (his left), `y`, `z` (ahead) from where the move has them, and the feet do not
  shift(x, y, z) {
    if (this.standing) { const h = this.bone('hips'); this.root.getWorldQuaternion(_q); const d = _v[0].set(x, y, z).applyQuaternion(_q); h.parent.getWorldQuaternion(_q2); h.position.add(d.applyQuaternion(_q2.invert())); h.updateMatrixWorld(true); return; }      // stand() sees to the feet
    const h = this.bone('hips'), keep = this.kept ||= this.legs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })); this.root.updateMatrixWorld(true);
    this.legs.forEach((L, i) => { keep[i].p.setFromMatrixPosition(L.foot.matrixWorld); _q.setFromRotationMatrix(_m.extractRotation(L.foot.matrixWorld)); keep[i].q.copy(_q); });
    this.root.getWorldQuaternion(_q); const d = _v[0].set(x, y, z).applyQuaternion(_q).multiplyScalar(this.root.scale.x); h.parent.getWorldQuaternion(_q2); h.position.add(d.applyQuaternion(_q2.invert()).divideScalar(this.root.scale.x)); h.updateMatrixWorld(true);
    this.legs.forEach((L, i) => this.plant(L, keep[i].p, keep[i].q));
  }
  aim(b, from, to) { _q.setFromUnitVectors(from, to); b.getWorldQuaternion(_q2); _q.multiply(_q2); b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q)); b.updateMatrixWorld(true); }
  sole(i) { return this.model.W[this.i[i ? 'footR' : 'footL']].q; }
  // ---- what hangs. Points on strings, in the world, so a step or a dodge pulls them along behind
  swing(dt, wind) {
    const m = this.model, C = m.chains; if (!C.length) return; this.root.updateMatrixWorld(true);
    const s = m.tall, at = this.root.getWorldPosition(_v[0]), first = !this.wet || at.distanceToSquared(this.was) > 9;
    if (first) this.wet = C.map(c => ({ x: Array.from({ length: c.ids.length + 1 }, () => new THREE.Vector3()), o: Array.from({ length: c.ids.length + 1 }, () => new THREE.Vector3()) }));
    // half of every step is given to the cloth for nothing: a man at a dash would tear it off otherwise
    const gx = first ? 0 : (at.x - this.was.x) * .55, gz = first ? 0 : (at.z - this.was.z) * .55; this.was.copy(at); this.ph += dt;
    const caps = this.caps ||= [['thighL', 'shinL', .12], ['thighR', 'shinR', .12], ['shinL', 'footL', .08], ['shinR', 'footR', .08], ['hips', 'chest', .155], ['chest', 'neck', .15]].map(([a, b, r]) => ({ a: this.bone(a), b: this.bone(b), r: r * s, A: new THREE.Vector3(), B: new THREE.Vector3() }));
    for (const c of caps) { c.A.setFromMatrixPosition(c.a.matrixWorld); c.B.setFromMatrixPosition(c.b.matrixWorld).sub(c.A); c.n = 1 / Math.max(1e-6, c.B.lengthSq()); }
    const steps = first ? 24 : dt > .02 ? 2 : 1, h = first ? 1 / 60 : Math.min(dt, .05) / steps, d = _v[1], base = _v[2], dir = _v[3], g = -9.81 * h * h, floor = (this.bed ?? this.root.position.y) + .025;
    for (let ci = 0; ci < C.length; ci++) {
      const c = C[ci], { x, o } = this.wet[ci], par = this.bones[m.up[c.ids[0]]], [pull0, keep, wk, off] = this.limp && m.names[c.ids[0]].startsWith('slv') ? LIMP : c.how, n = x.length, drag = Math.pow(keep, h * 60), pull = pull0 * (1 - .9 * (this.slack || 0));      // cloth on a dead man is only cloth
      base.fromArray(m.rest.p, c.ids[0] * 3).applyMatrix4(par.matrixWorld);
      par.getWorldQuaternion(_q); _q2.fromArray(m.rest.q, c.ids[0] * 4); _q3.copy(_q).multiply(_q2); dir.set(0, 1, 0).applyQuaternion(_q3);          // the way it was sewn on
      if (first) { x[0].copy(base); for (let i = 1; i < n; i++) x[i].copy(x[i - 1]).addScaledVector(dir, c.len[i - 1]); for (let i = 0; i < n; i++) o[i].copy(x[i]); }
      else for (let i = 0; i < n; i++) { x[i].x += gx; x[i].z += gz; o[i].x += gx; o[i].z += gz; }
      const gust = wk * h * h * (1 + .6 * Math.sin(this.ph * 5 + ci * 1.7) + .4 * Math.sin(this.ph * 2.3 + ci));
      for (let q = 0; q < steps; q++) {
        x[0].copy(base);
        for (let i = 1; i < n; i++) { const X = x[i], O = o[i], vx = clamp((X.x - O.x) * drag, -.2, .2), vy = clamp((X.y - O.y) * drag, -.2, .2), vz = clamp((X.z - O.z) * drag, -.2, .2); O.copy(X); X.x += vx + wind.x * gust; X.y += vy + g; X.z += vz + wind.z * gust; }
        for (let r = 0; r < 2; r++) for (let i = 1; i < n; i++) {
          const X = x[i], L = c.len[i - 1]; d.copy(i > 1 ? base.subVectors(x[i - 1], x[i - 2]).normalize() : dir).multiplyScalar(L).add(x[i - 1]); X.lerp(d, i > 1 ? pull : Math.min(1, pull * 2));
          if (off) for (const k of caps) { const t = clamp(((X.x - k.A.x) * k.B.x + (X.y - k.A.y) * k.B.y + (X.z - k.A.z) * k.B.z) * k.n, 0, 1); d.copy(k.A).addScaledVector(k.B, t).sub(X).negate(); const R = k.r + off * s, l = d.lengthSq(); if (l < R * R && l > 1e-9) X.addScaledVector(d, R / Math.sqrt(l) - 1); }
          if (X.y < floor) X.y = floor;
          d.subVectors(X, x[i - 1]); X.copy(x[i - 1]).addScaledVector(d, L / Math.max(1e-6, d.length()));
        }
        base.copy(x[0]);
      }
      // and back into bones, each turned the least it can be from its parent
      for (let i = 0; i < c.ids.length; i++) { const b = this.bones[c.ids[i]]; _q2.fromArray(m.rest.q, c.ids[i] * 4); _q3.copy(_q).multiply(_q2); d.set(0, 1, 0).applyQuaternion(_q3); dir.subVectors(x[i + 1], x[i]).normalize(); _q2.setFromUnitVectors(d, dir).multiply(_q3); b.quaternion.copy(_q.invert()).multiply(_q2); _q.copy(_q2); }
    }
  }
  free() { this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.mesh.skeleton.dispose(); }
}
