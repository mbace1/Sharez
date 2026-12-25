// What Dinosaur Valley looks like up close. The animals are in dinosaur-valley-beasts.js, the river in dinosaur-valley.js.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, U, UNI, clamp, mix } from '../look-kit.js?v=24';
import { placed, smooth } from '../parts.js?v=24';
import { T, HERDS, FEET, STRIDE, SPEED, foot, TAIL, STAND, HERD } from './dinosaur-valley.js?v=24';
import { longNeck, flyer, shadow, tail, armoured, free, hide, lin, blend } from './dinosaur-valley-beasts.js?v=24';
const { CLAY, CLOTH, WOOD, LOG, STONE, NEON, PAINT, PLANK, TRIM } = KIND, PI = Math.PI;
const near = (s, a, b, w) => smooth(a - w / 2, a + w / 2, s) * (1 - smooth(b - w / 2, b + w / 2, s)), LAVA = s => near(s, 306, 436, 20), POOLS = s => near(s, 178, 300, 16), HOT = s => near(s, 178, 311, 16);

// ── the ground: lime moss and black mud, then painted terraces, then black rock with fire in the cracks ──
export const ground = {
  colour(s, d, h, side) {
    if (d < -.6) return LAVA(s) > .5 ? '#1f1a2a' : HOT(s) > .5 ? '#c47a3e' : '#4a4a30';
    if (LAVA(s) > .5) return d < 4 ? '#352a40' : '#4a3850';
    if (HOT(s) > .5) return h > 5.4 ? '#e0793a' : h > 4.6 ? '#fff0d0' : h > 3.4 ? '#f2a03c' : h > 2.4 ? '#d9582e' : h > 1.5 ? '#fff2d8' : h > .9 ? '#e8662e' : '#ffc45a';
    return d < 1.1 ? '#5a4a30' : d < 6 ? '#8fc83e' : h > 3 ? '#4f9a48' : '#6fb040';
  },
  glsl: `float hot = smoothstep(300., 312., -vG.z) * (1. - smoothstep(424., 440., -vG.z)), pool = smoothstep(176., 188., -vG.z) * (1. - smoothstep(300., 312., -vG.z));
  { float a = gn(vG.xz * .55 + vG.y * .5), b = gn(vG.xz * 1.7 + 9.); if (hot < .5 && pool < .5 && h > .15) { col = mix(col, col * vec3(.55, .72, .55), smoothstep(.45, .7, a)); col = mix(col, vec3(.62, .72, .12), smoothstep(.68, .8, b) * .6); }
    if (pool > .5) { float r = sin(h * 7. + a * 4.); col *= .74 + .34 * smoothstep(-.25, .1, r); col = mix(col, vec3(1., .86, .62), smoothstep(.55, .8, r) * .55); float e = gn(vG.xz * vec2(.22, .3) + 5.); if (h > .3) { col = mix(col, vec3(1., .9, .7), smoothstep(.60, .625, e) * .9); col = mix(col, vec3(.03, .50, .52), smoothstep(.635, .655, e)); col = mix(col, vec3(.02, .24, .42), smoothstep(.69, .74, e)); } }
    if (hot > .5) { float c = abs(gn(vG.xz * .7 + vG.y * .9) - .5), k = d < -.2 ? 0. : smoothstep(.055, .012, c) * smoothstep(.3, .6, gn(vG.xz * .16 + 3.)); col = mix(col, vec3(4.2, .75, .06), k * smoothstep(.0, .5, h)); col = mix(col, vec3(5., 2.2, .3), k * smoothstep(.018, .004, c)); } }`,
};

// ── plants, all in the one paint ──
const frond = (b, x, y, z, a, len, up, w, c0, c1, n = 5, droop = 1) => {
  const ca = Math.cos(a), sa = Math.sin(a), A = lin(c0), B = lin(c1); let last = null;
  for (let k = 0; k <= n; k++) { const f = k / n, d = len * (f - .12 * f * f), Y = y + len * (up * f - .75 * droop * f * f), W = w * Math.sin(Math.min(1, f * 1.6 + .1) * 1.57) * (1 - f ** 2.4) * (k % 2 ? 1 : .72), X = x + ca * d, Zz = z + sa * d; b.col(blend(A, B, f)); const l = b.v(X - sa * W, Y - W * .45, Zz + ca * W, CLOTH, 0, 0), m = b.v(X, Y + .04, Zz, CLOTH, 0, 0, 1.15), r = b.v(X + sa * W, Y - W * .45, Zz - ca * W, CLOTH, 0, 0, .82); if (last) b.i.push(last[0], last[1], l, last[1], m, l, last[1], last[2], m, last[2], r, m); last = [l, m, r]; }
};
const ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)];
/** a clump of leaves: flat faces, light on top, dark underneath */
const clump = (b, rnd, x, y, z, r, c, hi, lo, fine = 1, flat = .7) => { const P = ICO[fine].attributes.position, A = lin(c), H = lin(hi), L = lin(lo), j = Array.from({ length: 7 }, rnd); for (let i = 0; i < P.count; i += 3) { const up = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, col = up > .25 ? blend(A, H, (up - .25) * (.8 + .5 * j[i % 7])) : blend(A, L, (.25 - up) * .8); b.col(col); const n = b.n; for (let k = 0; k < 3; k++) { const X = P.getX(i + k), Y = P.getY(i + k), Zz = P.getZ(i + k), q = 1 + .22 * Math.sin(X * 5 + j[0] * 9) * Math.sin(Zz * 4 + Y * 6 + j[1] * 7); b.v(x + X * r * q, y + Y * r * flat * q, z + Zz * r * q, TRIM, 0, 0); } b.i.push(n, n + 1, n + 2); } };
function fernBush(b, rnd, k = 1, tone = 0) { const n = 8, C = [['#2f7a34', '#9fd84a'], ['#1f6a4a', '#5fc46a'], ['#5a8a1e', '#d8e850']][tone]; b.sway({ dir: [.07, 0, .05], from: [0, 0, 0], to: [0, 1.2, 0], hz: .35, ph: rnd() }, () => { for (let i = 0; i < n; i++) frond(b, 0, .05, 0, i / n * 2 * PI + rnd() * .5, (1.25 + rnd() * .5) * k, .95 + rnd() * .3, .22 * k, ...C, 4); }); }
function treeFern(b, rnd, phone) { const H = 3.4 + rnd() * 2.4, lx = (rnd() - .5) * 1.2, lz = (rnd() - .5) * 1.2, n = phone ? 3 : 5; let last = [0, -.4, 0]; for (let i = 1; i <= n; i++) { const f = i / n, q = [lx * f * f, H * f, lz * f * f]; b.pole(last, q, .27 - .1 * f, .3 - .1 * f, i % 2 ? '#5a3f34' : '#7a5642', WOOD, phone ? 5 : 7); last = q; }
  const lit = rnd() < .4, N = phone ? 8 : 12; b.sway({ dir: [.16, 0, .1], from: [0, H - .5, 0], to: [0, H + 1.5, 0], hz: .28, ph: rnd() }, () => { for (let i = 0; i < N; i++) frond(b, lx, H, lz, i * 2.4 + rnd() * .3, 2.5 + rnd() * .7, i < N * .4 ? 1.05 : .5, .38, lit ? '#4f8f22' : '#1f7038', lit ? '#dcec5a' : '#7fd04e', phone ? 4 : 6); for (let i = 0; i < 3; i++) b.tube([[lx, H, lz], [lx + Math.cos(i * 2.1) * .3, H + .7, lz + Math.sin(i * 2.1) * .3], [lx + Math.cos(i * 2.1) * .7, H + .85, lz + Math.sin(i * 2.1) * .7]], [.06, .06, .09], '#b8d84a', CLAY, 5); }); }
/** an old swamp tree on its own roots. r is the trunk at the water, and it stays that thick (the ones in the river are solid) */
function swampTree(b, rnd, phone, H = 11 + rnd() * 5, r = .9, wet = 0) {
  const lx = wet ? 0 : (rnd() - .5) * 2, n = phone ? 8 : 12, top = [lx, H, 0], S = lin('#6a4a42'), K = lin('#3a2830'), M = lin('#6f9a34'), Y = [-.6, .3, 1.1, 2.4, 4.5, H * .6, H], first = b.n;
  Y.forEach((y, i) => { const f = clamp(y / H, 0, 1), flare = 1 + (wet ? .0 : .8) * Math.exp(-Math.max(0, y) * .9), R = r * flare * (1 - .5 * f); for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI, fin = 1 - .16 * (k % 2) * (1 - f); b.col(k % 2 ? K : y < 2.2 && k % 4 === 0 ? blend(S, M, .7) : S); b.v(lx * f * f + Math.cos(a) * R * fin, y, Math.sin(a) * R * fin, WOOD, a * R, y); } });
  for (let i = 0; i < Y.length - 1; i++) for (let k = 0; k < n; k++) { const a = first + i * (n + 1) + k, c = a + n + 1; b.i.push(a, c, a + 1, a + 1, c, c + 1); }
  // roots stepping out of the trunk and down into the wet
  const m = wet ? 6 : phone ? 5 : 7, out = wet ? 1.25 : 2.5; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI + rnd() * .5, c = Math.cos(a), s = Math.sin(a), q = out * (wet ? 1 : .8 + rnd() * .5), h = 2 + rnd() * 1.6; b.tube([[c * r * .5, h + .5, s * r * .5], [c * q * .62, h * .72, s * q * .62], [c * q * .92, h * .1, s * q * .92], [c * q, wet ? -2 : -.7, s * q]], [.3, .25, .2, .16], i % 2 ? '#5a4038' : '#74523f', WOOD, 6); b.oval(c * q * .62, h * .72 + .16, s * q * .62, .3, .12, .3, '#86b83a', CLOTH, 6, 4); }
  const N = phone ? 5 : 8; for (let i = 0; i < N; i++) { const a = i * 2.4 + rnd(), q = i ? 2.2 + rnd() * 2 : 0, R = i ? 1.9 + rnd() * 1 : 2.9, y = H + (i ? -.9 + rnd() * 1.6 : .8); if (i) b.pole([lx * .7, H - 2.4, 0], [lx + Math.cos(a) * q, y - .5, Math.sin(a) * q], .26, .14, '#5a4038', WOOD, 5); b.sway({ dir: [.09, .03, .06], hz: .2, ph: rnd() }, () => clump(b, rnd, lx + Math.cos(a) * q, y, Math.sin(a) * q, R, ['#2f8a44', '#3f9a3a', '#22784a'][i % 3], '#c4e052', '#123f3a', 1, .6)); }
  // beards of moss
  if (!phone || wet) for (let i = 0; i < 7; i++) { const a = i * .9 + rnd(), q = 1.6 + rnd() * 2.6, L = 1.5 + rnd() * 2.6, x = lx + Math.cos(a) * q, z = Math.sin(a) * q, y = H - .9 + rnd() * .5; b.sway({ dir: [.3, 0, .2], from: [0, y, 0], to: [0, y - L, 0], hz: .3, ph: rnd() }, () => { b.tri([x - .28, y, z], [x + .28, y, z + .1], [x + .03, y - L, z], i % 2 ? '#9fb84a' : '#7fa03e', CLOTH); b.tri([x, y, z - .26], [x, y, z + .26], [x, y - L * .8, z], '#8aac44', CLOTH); }); }
}
function mushroom(b, rnd, big = 1, c = 0) { const H = (1.2 + rnd() * 1.3) * big, R = (.75 + rnd() * .4) * big, l = (rnd() - .5) * .5, [cap, dot] = [['#e8402e', '#fff4dc'], ['#8f4fd0', '#ffd25a'], ['#ff9a2e', '#fff4dc'], ['#1fa8a0', '#d8f6b0']][c]; b.gloss = .5; b.tube([[0, -.2, 0], [l * .3, H * .5, 0], [l, H, 0]], [.24 * big, .17 * big, .19 * big], '#f4e2c0', CLAY, 7);
  b.loft([[.05, .5], [.55, .42], [.92, .16], [1, -.02], [.86, -.1], [.2, -.02]].map(([r, y]) => Array.from({ length: 11 }, (_, i) => [l + Math.cos(i / 11 * 2 * PI) * r * R, H + y * R, Math.sin(i / 11 * 2 * PI) * r * R])), [0, 0, 0, 0, 1, 1].map(k => lin(k ? '#ffd9b0' : cap)), CLAY); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? .3 + .09 * i : 0; b.oval(l + Math.cos(a) * q * R, H + R * (.51 - q * q * .42), Math.sin(a) * q * R, .13 * R, .06 * R, .13 * R, dot, CLAY, 6, 4); } b.gloss = 0; }
/** hot water standing in steps, each spilling into the next */
function basin(b, rnd, phone) { const n = phone ? 8 : 11, C = ['#ff9a3e', '#e8662e', '#ffc45a']; b.gloss = .7; let x = 0, z = 0; for (let i = 0; i < 3; i++) { const R = 2.1 - i * .5, y = i * .55, w = .5 + .1 * i; b.cyl(x, y - 1.8, z, R * .9, y + w - .1, R, n, C[i], STONE, false); b.tor(x, y + w, z, R * .95, .13, '#fff4dc', CLAY, PI / 2, 5, n); b.cyl(x, y + w - .3, z, R * .93, y + w - .05, R * .93, n, ['#28c4cc', '#1fb0c8', '#5fe0cc'][i], CLAY);
  if (i) { const a = 2.2 + i; for (let k = 0; k < 3; k++) b.pole([x + Math.cos(a + k * .5) * R, y + w - .05, z + Math.sin(a + k * .5) * R], [x + Math.cos(a + k * .5) * (R + .12), y - .35, z + Math.sin(a + k * .5) * (R + .12)], .12, .2, '#fff4dc', CLAY, 5); } x -= .55 + rnd() * .4; z += (rnd() - .5) * 1.1; } b.gloss = 0; }
/** a banded cone with a hole in the top: the steam comes out of here */
function geyser(b, rnd) { const C = ['#c9502c', '#f08a34', '#ffcf6a', '#fff2d8', '#e8662e', '#fff2d8']; for (let i = 0; i < 6; i++) { const y = i * .42, R = 1.9 * (1 - i / 6) ** 1.25 + .5; b.cyl(0, y - (i ? .05 : .8), 0, R * 1.08, y + .42, 1.9 * (1 - (i + 1) / 6) ** 1.25 + .5, 10, C[i], STONE, false); } b.tor(0, 2.55, 0, .48, .14, '#fff4dc', CLAY, PI / 2, 5, 10); b.cyl(0, 2.3, 0, .44, 2.5, .44, 9, '#7a2f2a', CLAY); }
function deadTree(b, rnd) { const H = 3.6 + rnd() * 2, l = (rnd() - .5) * 1.4, c = '#f4e4cc'; b.tube([[0, -.5, 0], [l * .2, H * .4, 0], [l, H, .3]], [.34, .24, .09], c, WOOD, 6); for (let i = 0; i < 4; i++) { const f = .42 + i * .14, a = i * 2.3 + rnd(), L = 1.7 - i * .28, x = l * f * f, y = H * f; b.tube([[x, y, 0], [x + Math.cos(a) * L * .6, y + .35, Math.sin(a) * L * .6], [x + Math.cos(a) * L, y + 1.1, Math.sin(a) * L]], [.14, .1, .03], c, WOOD, 5); } }
function crag(b, rnd) { for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(), q = i ? 1 : 0, h = i ? .9 : 1.8, x = Math.cos(a) * q, z = Math.sin(a) * q; b.chunk(x, h * .3, z, .9 - i * .15, h * .55, .85 - i * .15, '#b8442a', STONE, .55, 7, 5); b.chunk(x, h * .8, z, .72 - i * .12, h * .22, .68 - i * .12, i % 2 ? '#ffd27a' : '#fff0d0', STONE, .6, 7, 4); } }
function reed(b, rnd) { b.sway({ dir: [.16, 0, .07], from: [0, 0, 0], to: [0, 2, 0], hz: .5, ph: rnd() }, () => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, q = rnd() * .6, x = Math.cos(a) * q, z = Math.sin(a) * q, h = 1.1 + rnd() * 1.1, l = rnd() * .5; b.tri([x - .06, -.4, z], [x + .06, -.4, z], [x + l, h, z + .1], i % 2 ? '#7fae34' : '#b8d04a', CLOTH); if (i % 4 === 0) { b.pole([x, -.4, z], [x, h + .2, z], .02, .02, '#6f8a30', CLOTH, 4); b.oval(x, h + .3, z, .07, .24, .07, '#7a3f22', CLAY, 6, 4); } } }); }
function egg(b, x, y, z, r, c, d, tilt = .2) { b.move(x, y, z, 0, 0, tilt); b.gloss = .7; b.oval(0, r, 0, r * .78, r * 1.08, r * .78, c, CLAY, 10, 8); for (let i = 0; i < 6; i++) { const a = i * 2.2, h = -.6 + i * .24, q = Math.sqrt(1 - h * h); b.oval(Math.cos(a) * q * r * .74, r + h * r * 1.05, Math.sin(a) * q * r * .74, r * .16, r * .16, r * .16, d, CLAY, 5, 4); } b.gloss = 0; b.pop(); }
function nest(b, rnd, baby) { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .1 + (i % 4) * .16, R = 1.35 + .1 * (i % 3); b.beam([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(a + 1) * R, y + .15 * (rnd() - .3), Math.sin(a + 1) * R], .13, i % 3 ? '#a9743e' : '#d8a85a', WOOD); } b.cyl(0, 0, 0, 1.3, .3, 1.2, 9, '#7a5230', WOOD);
  egg(b, -.55, .25, .2, .55, '#fff0d0', '#ff8f4a'); egg(b, .5, .25, .45, .5, '#c8f0e4', '#2f9ad0', -.3); if (!baby) egg(b, .1, .25, -.55, .55, '#ffd9e4', '#c04f9a', .1);
  else { b.gloss = .4; const c = ['#ff8f3a', '#4fb8e8', '#9fd040'][baby % 3]; b.oval(.1, .8, -.5, .45, .6, .42, c, CLAY, 10, 8); b.oval(.1, 1.55, -.35, .42, .38, .4, c, CLAY, 10, 8); b.chunk(.1, 1.4, .05, .3, .18, .28, '#ffe6b0', CLAY, .7, 8, 6); for (const s of [-1, 1]) { b.gloss = 1; b.oval(.1 + s * .2, 1.72, -.08, .17, .18, .15, '#fffdf2', CLAY, 8, 6); b.oval(.1 + s * .19, 1.72, .05, .09, .1, .05, '#141018', CLAY, 6, 5); } b.gloss = 0; } }
const spike = (b, rnd, k = 1) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(), q = i ? .9 : 0, h = (i ? 1.4 : 2.8) * (.7 + rnd() * .6) * k, r = (i ? .5 : .8) * k, n = 5, x = Math.cos(a) * q * k, z = Math.sin(a) * q * k, tx = x + (rnd() - .5) * h * .4, tz = z + (rnd() - .5) * h * .3; for (let j = 0; j < n; j++) { const u = j / n * 2 * PI, v = (j + 1) / n * 2 * PI; b.tri([x + Math.cos(u) * r, -.4, z + Math.sin(u) * r], [x + Math.cos(v) * r, -.4, z + Math.sin(v) * r], [tx, h, tz], j % 2 ? '#4a3a58' : '#2c2238', STONE); } } };

// ── lava: thick, slow and in three flat colours, like a poster of lava ──
function lava(kit, list) {
  const P = [], Q = [], I = []; for (const [a, b] of list) for (let i = 0; i < a.length; i++) { const n = P.length / 3; P.push(...a[i], ...b[i]); Q.push(0, i, 1, i); if (i) I.push(n - 2, n - 1, n, n - 1, n + 1, n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: kit.time }, vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; varying vec3 w; uniform float uTime; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ vec2 p = vec2((w.x + w.z) * .8, q.y * 1.3 - uTime * 1.1); float k = n(p * vec2(1.1, .8)) * .62 + n(p * vec2(2.7, 1.7) + 4.) * .38, e = abs(q.x - .5) * 2.; k += .16 - .5 * e * e * e; vec3 c = vec3(.32, .03, .03); c = mix(c, vec3(1.5, .20, .02), smoothstep(.27, .31, k)); c = mix(c, vec3(2.4, .75, .06), smoothstep(.43, .47, k)); c = mix(c, vec3(3., 1.8, .35), smoothstep(.62, .66, k)); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
}

// ── the volcano: behind the finish from the first metre, and hotter all the way there ──
function volcano(kit, R) {
  const P = [], C = [], H = [], n = 40, rnd = kit.rnd(5), X = R.cx(600) + 34, Zv = -800, tall = 128, ring = [[118, -14], [92, 8], [66, 34], [44, 66], [28, 98], [17, 122], [12, tall], [9, 116]];
  const at = (i, k) => { const [r, y] = ring[i], a = (k % n) / n * 2 * PI, w = 1 + .10 * Math.sin((k % n) * 2.1) * (1 - i / 9) + .05 * Math.sin((k % n) * 5.3 + i); return [Math.cos(a) * r * w, y + (i > 4 ? 3 * Math.sin((k % n) * 1.7) : 0), Math.sin(a) * r * w]; };
  const streams = [8, 11, 14, 5, 17], face = (a, b, c, col, hot) => { for (const v of [a, b, c]) { P.push(...v); C.push(...col); H.push(hot); } };
  for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < n; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1), hot = i === ring.length - 2 ? 1 : 0, lit = .5 + .5 * Math.sin((k + .5) / n * 2 * PI + 1.2), col = blend(lin('#3a1f48'), lin('#a85a5a'), lit * (.5 + .4 * rnd())); face(a, b, c, col, hot); face(b, d, c, col, hot); }
  for (const s of streams) { let k = s; const pts = []; for (let i = 6; i >= (s % 2 ? 1 : 0); i--) for (const f of [0, .5]) { if (!i && f) continue; const A = at(i, k), B = at(Math.max(0, i - 1), k); pts.push(A.map((v, j) => mix(v, B[j], f))); pts.at(-1)[0] += Math.sin(i * 3 + f * 5 + s) * 3 * (1 - i / 7); } for (let i = 0; i < pts.length - 1; i++) { const w = 1.1 + i * .42, [a, b] = [pts[i], pts[i + 1]].map(p => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] / l, p[2] / l, p]; }), q = (o, sg, W) => [o[2][0] + o[0] * 1.4 - o[1] * sg * W, o[2][1] + 1, o[2][2] + o[1] * 1.4 + o[0] * sg * W]; const A = q(a, -1, w), B = q(a, 1, w), E = q(b, -1, w + .4), F = q(b, 1, w + .4); face(A, B, E, [1, .3, .05], 1.2); face(B, F, E, [1, .3, .05], 1.2); } }
  // its smoke: fat curls leaning downwind
  const I = new THREE.IcosahedronGeometry(1, 1).attributes.position; for (let i = 0; i < 15; i++) { const f = i / 14, r = 11 + 26 * f, x = 6 + 95 * f ** 1.4 + 8 * Math.sin(i * 2.4), y = tall + 6 + 82 * f ** .8 + 5 * Math.sin(i * 1.9), z = 9 * Math.cos(i * 2.4); for (let k = 0; k < I.count; k += 3) { const up = (I.getY(k) + I.getY(k + 1) + I.getY(k + 2)) / 3, col = blend(lin('#3a2450'), lin(i < 4 ? '#ff7a3a' : '#c8708a'), clamp(i < 4 ? .55 - up * .8 : .3 + up * .6, 0, 1)); face(...[0, 1, 2].map(j => [x + I.getX(k + j) * r, y + I.getY(k + j) * r * .8, z + I.getZ(k + j) * r]), col, i < 3 && up < 0 ? .25 : -1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('hot', new THREE.Float32BufferAttribute(H, 1));
  const near = { value: 0 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { near, uTime: kit.time, ...U }, vertexShader: 'attribute vec3 color; attribute float hot; varying vec3 c; varying float H, y; uniform float uTime; void main(){ c = color; H = hot; y = position.y; vec3 p = position; if (hot < -.5) p += vec3(sin(uTime * .3 + p.y * .05), cos(uTime * .24 + p.x * .06), 0.) * 2.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: UNI + `varying vec3 c; varying float H, y; uniform float near, uTime; void main(){ float air = mix(.80, .22, near) + .25 * smoothstep(40., -10., y); vec3 k = c * mix(vec3(.9), vec3(1.3, 1., 1.05), near); k = mix(k, uFogC, clamp(air, 0., .94) * (H < -.5 ? .8 : 1.)); if (H > 0.) k = mix(k, vec3(1.8, .42, .05) + vec3(.6, .5, .1) * sin(uTime * 1.3 + y * .11), min(1., H) * mix(.42, 1., near)); gl_FragColor = vec4(k, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
  // too far for the lens: drawn nearer and smaller, so it fills the same piece of sky
  const O = new THREE.Vector3(X, R.surfY(600) - 6, Zv), E = new THREE.Vector3(); m.frustumCulled = false; m.renderOrder = 7; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
  m.onBeforeRender = (r, sc, cam) => { E.setFromMatrixPosition(cam.matrixWorld); const d = E.distanceTo(O), k = Math.min(1, 118 / d); near.value = smooth(80, 470, -E.z); m.matrixWorld.makeScale(k, k, k).setPosition(E.x + (O.x - E.x) * k, E.y + (O.y - E.y) * k, E.z + (O.z - E.z) * k); };
  return m;
}

let own = [];
export function build(view, add, R, kit) {
  own = []; const { phone } = kit, D = placed(R);
  const board = (id, c, ink, edge) => ({ id, w: 640, h: 170, draw(g, w, h, text) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = edge; g.lineWidth = 14; g.strokeRect(12, 12, w - 24, h - 24); text(id, 48, w / 2, h / 2 + 4, ink); } });
  kit.signs([board('MIND THE TAIL', '#ffc93a', '#3a1f48', '#6f3aa8'), board('MIND THE FEET', '#ffc93a', '#3a1f48', '#2f8fd8'), board('LOOK UP', '#ff5fa2', '#fff6e0', '#54208c')]);

  // everything that lines the banks, one drawing for each stretch
  // nothing tall in front of the armoured one or the big mouth: you see them from far off
  const TALL = { tree: 1, treefern: 1, shroom: 1, bush: 1, spike: 1 }, stage = p => { const d = Math.abs(p.x - R.cx(p.s)) - R.halfW(p.s); return p.x > R.cx(p.s) ? p.s > 470 && p.s < 510 && d < 15 : p.s > 538 && p.s < 574 && d < 13; };
  const G = [], put = (kind, o) => { for (const p of kit.along(o)) if (!TALL[kind] || !stage(p)) G.push({ ...p, kind }); }, thin = phone ? 1.95 : 1, wild = s => 1 - Math.max(LAVA(s), POOLS(s));
  const green = { chance: s => .85 * (wild(s) > .7) };
  put('tree', { ...green, every: 10 * thin, d: [1.4, 17], k: [.75, 1.25], seed: 3 }); put('treefern', { ...green, every: 5.5 * thin, d: [1.4, 13], k: [.7, 1.3], seed: 5 });
  put('fern', { ...green, every: 1.7 * thin, d: [.5, 7], k: [.6, 1.25], seed: 7 }); put('reed', { ...green, every: 3 * thin, d: [-.5, .7], k: [.7, 1.2], seed: 9 }); put('shroom', { chance: s => .6 * (wild(s) > .7), every: 6.5 * thin, d: [.8, 6], k: [.6, 1.5], seed: 11 });
  put('bush', { ...green, every: 5 * thin, d: [3, 14], k: [.7, 1.6], seed: 13 }); put('spike', { chance: s => .8 * (LAVA(s) > .6), every: 4 * thin, d: [.9, 9], k: [.7, 1.9], seed: 15 }); put('fern', { chance: s => .35 * (POOLS(s) > .5), every: 4 * thin, d: [2, 12], k: [.7, 1.2], seed: 17 });
  put('treefern', { chance: s => .5 * (POOLS(s) > .5), every: 11 * thin, d: [7, 16], k: [.9, 1.4], seed: 19 }); put('rim', { chance: s => +(POOLS(s) > .6), every: 3.4, d: [.35, 1.1], k: [.6, 1.3], seed: 21 });
  put('basin', { chance: s => .85 * (HOT(s) > .6 && s < 289), every: 9.5 * thin, d: [2.6, 9], k: [.8, 1.6], seed: 23 }); put('bone', { chance: s => .7 * (HOT(s) > .6), every: 13 * thin, d: [4, 15], k: [.8, 1.4], seed: 25 }); put('crag', { chance: s => .8 * (HOT(s) > .6), every: 7 * thin, d: [6, 24], k: [.8, 2], seed: 27 });
  const one = (kind, s, side, d, o = {}) => { const x = o.u !== undefined ? R.cx(s) + o.u : R.cx(s) + side * (R.halfW(s) + d); G.push({ kind, s, side, x, y: o.wet ? R.surfY(s) : R.ground(x, -s), z: -s, yaw: -Math.atan(R.dcx(s)) + (o.yaw || 0), k: o.k || 1, ...o }); };
  STAND.forEach(([s, u]) => one('stand', s, 1, 0, { u, wet: 1 }));
  for (const [s, side, d, baby] of [[26, 1, 2.4, 0], [47, -1, 2.6, 1], [92, 1, 2.6, 2], [174, -1, 2.4, 0], [447, -1, 2.6, 1], [470, 1, 2.6, 2], [516, -1, 2.2, 3], [548, 1, 2.6, 0]]) one('nest', s, side, d, { baby, yaw: side * -.5, k: 1.1 });
  for (const [s, side] of [[30, -1], [58, 1], [84, -1], [150, 1], [452, 1], [532, -1]]) one('giant', s, side, 1.9, { k: 1.4 });
  one('sign', 198, 1, 1.7, { text: 'MIND THE FEET', yaw: .25 }); one('sign', 440, -1, 1.7, { text: 'LOOK UP', yaw: -.2 }); one('sign', 470, -1, 1.7, { text: 'MIND THE TAIL', yaw: -.2 });
  for (let i = 0; i < 7; i++) one('rib', 139 + i * 4.4, 1, 0, { u: 0, wet: 1, i });
  const GEYSERS = [[192, 1, 3.2, 1.2], [226, -1, 3.4, 1.4], [249, 1, 3.6, 1.6], [276, -1, 3.4, 1.7], [290, 1, 3.4, 1.4]]; for (const [s, side, d, k] of GEYSERS) one('geyser', s, side, d, { k });
  one('skull', 131.5, -1, 3.4, { yaw: .5 });
  for (const m of D.marks) if (m.s === 109 || m.s === 100) G.push({ kind: 'log', s: m.s, x: m.x, y: m.y, z: m.z, yaw: m.yaw, k: m.k, parts: m.parts });
  for (const k of kit.sim.rocks) if (k.isle && (k.s * 7 | 0) % 3 !== 0) G.push({ kind: 'isle', s: k.s, x: k.x, y: k.y + k.r * .72, z: k.z, yaw: k.s, k: Math.min(1.1, k.r * .42) });
  let seed = 0; const rnds = kit.rnd(71);
  kit.stretch('bank', G, (b, p) => { const r = rnds;
    if (p.kind === 'tree') swampTree(b, r, phone); else if (p.kind === 'treefern') treeFern(b, r, phone); else if (p.kind === 'fern') fernBush(b, r, 1, r() * 3 | 0); else if (p.kind === 'reed') reed(b, r); else if (p.kind === 'shroom') { mushroom(b, r, 1, r() * 4 | 0); if (r() < .6) { b.move(.8, 0, .4, 0, 0, 0, .5); mushroom(b, r, 1, r() * 4 | 0); b.pop(); } }
    else if (p.kind === 'giant') { mushroom(b, r, 2.1, (p.s | 0) % 4); b.move(1.6, 0, 1.4); mushroom(b, r, 1.1, (p.s | 0) % 4); b.pop(); } else if (p.kind === 'bush') { clump(b, r, 0, .5, 0, 1.1, '#3f9a3a', '#cbe452', '#164a3a', 1, .8); clump(b, r, 1.1, .35, .3, .7, '#57a83a', '#dcec5a', '#1a5a3a', 0, .8); }
    else if (p.kind === 'spike') spike(b, r); else if (p.kind === 'stand') swampTree(b, r, phone, 14, 1, 1); else if (p.kind === 'nest') nest(b, r, p.baby);
    else if (p.kind === 'rim') { const n = 9, c = lin('#fff0d4'), o = lin('#1fb8c0'), R1 = 1.2; b.gloss = .8; b.cyl(0, -.5, 0, R1 * 1.05, .3, R1, n, '#ff9a3e', STONE, false); b.tor(0, .3, 0, R1 * .93, .13, '#fff4dc', CLAY, PI / 2, 5, n * 2); b.cyl(0, .1, 0, R1 * .9, .24, R1 * .9, n, '#28c4cc', CLAY); b.gloss = 0; }
    else if (p.kind === 'basin') basin(b, r, phone); else if (p.kind === 'geyser') geyser(b, r); else if (p.kind === 'bone') deadTree(b, r); else if (p.kind === 'crag') crag(b, r);
    else if (p.kind === 'isle') { if (r() < .5) mushroom(b, r, 1, r() * 4 | 0); fernBush(b, r, 1.1, r() * 3 | 0); }
    else if (p.kind === 'log') b.parts(p.parts, WOOD);
    else if (p.kind === 'sign') { for (const x of [-1.3, 1.3]) b.pole([x, -.5, 0], [x * 1.04, 2.6, .03], .13, .1, '#7a5230', WOOD, 7); b.box(-2, 1.75, -.02, 2, 2.85, .1, '#5a3a28', PLANK); b.sign(p.text, -1.92, 1.82, 1.92, 2.78, .12); }
    else if (p.kind === 'rib') { const W = R.halfW(p.s) + 1.8, H = 5.2 + 2.2 * Math.sin((p.i + .6) / 7.2 * PI), c = p.i % 2 ? '#fff0cc' : '#f2dcae'; b.gloss = .25; for (const s of [-1, 1]) { const pts = [[s * (W + .2), -.8, 0], [s * (W + .7), 1.6, .1], [s * W * .98, H * .55, 0], [s * W * .72, H * .86, -.1], [s * W * .36, H, -.1], [0, H + .15, 0]]; b.tube(pts, [.2, .3, .36, .36, .34, .4], c, CLAY, phone ? 6 : 9); }
      b.chunk(0, H + .45, 0, .75, .6, 1.5, '#fff4d8', CLAY, .7, 9, 6); b.pole([0, H + .8, .2], [0, H + 2, -.5], .3, .1, c, CLAY, 6); b.oval(1.4, H + .55, .5, .7, .16, .5, '#86b83a', CLOTH, 7, 4); if (p.i % 2) for (const x of [-.55, .3, .7]) { const y = H * (1 - .35 * x * x); b.sway({ dir: [.25, 0, .1], from: [0, y, 0], to: [0, y - 2, 0], hz: .3, ph: x }, () => b.tri([x * W - .3, y, .1], [x * W + .3, y, -.1], [x * W, y - 1.9, 0], '#8fc03e', CLOTH)); } b.gloss = 0; }
    else if (p.kind === 'skull') { b.gloss = .25; b.chunk(0, 1.5, 0, 1.9, 1.5, 2, '#fff0cc', CLAY, .75, 14, 9); b.chunk(0, 1, 2.4, 1.3, .9, 1.7, '#fff0cc', CLAY, .7, 12, 8); for (const s of [-1, 1]) { b.oval(s * .95, 1.9, 1.35, .62, .68, .5, '#2a1f2c', CLAY, 9, 7); b.oval(s * .4, 1.5, 3.85, .2, .28, .2, '#2a1f2c', CLAY, 7, 5); b.pole([s * 1.2, 2.5, -.6], [s * 2, 4.2, -.2], .36, .06, '#f2dcae', CLAY, 7); } for (let i = -3; i <= 3; i++) b.loft([[[i * .33 - .15, .55, 3.9 - Math.abs(i) * .14], [i * .33 + .15, .55, 3.9 - Math.abs(i) * .14], [i * .33, .55, 3.65]], [[i * .33 - .02, -.05, 3.95 - Math.abs(i) * .14], [i * .33 + .02, -.05, 3.95 - Math.abs(i) * .14], [i * .33, -.05, 3.9 - Math.abs(i) * .14]]], '#fffbe8', CLAY); b.gloss = 0; b.move(-.6, 2.8, 0); fernBush(b, r, .7, 0); b.pop(); }
  });

  // the big mouth at the last drop: it leans out over the bank and yawns at everybody
  const big = mouth(kit, R); if (big) own.push(big);

  // lava down the rock wall, and what it does to the river
  const L = [], air = [], fire = [], falls = [[322, 8], [339, 6], [356, 9], [374, 7], [392, 10], [408, 7], [424, 8]];
  for (const [s, h] of falls) { const a = [], b = [], e = R.cx(s) + R.halfW(s), w = 1.1 + (s % 3) * .35; for (const [d, up] of [[15, 0], [9, 0], [6, 0], [4, 0], [3, 0], [2.2, 0], [1.6, 0], [1, 0], [.4, 0], [-.2, 0]]) { const x = e + d, y = Math.max(R.ground(x, -s) + .22, R.surfY(s) + .02); a.push([x, y, -s - w * (1 + .25 * Math.sin(d * 2))]); b.push([x, y, -s + w * (1 + .25 * Math.cos(d * 1.7))]); } L.push([a, b]); const y = R.surfY(s); air.push(...kit._air(e - .2, y + .2, -s, 6, i => ({ go: [.8, 4 + i % 3, -.3], r0: .4, r1: 1.7, a: .5, col: [1.25, .95, .9], life: 3.4 }))); if (s === 339 || s === 356 || s === 374 || s === 392) fire.push({ at: [e + .5, y, -s], w: .8, h: .9, k: .9 }); }
  kit.place(lava(kit, L), 374, 66);
  for (const [s, side, d, k] of [[186, 1, 2.4, 1], [204, -1, 3, 1.3], [216, 1, 4, 1.5], [230, -1, 3, 1.2], [246, 1, 3, 1.3], [256, -1, 2.6, 1.5], [268, 1, 2.6, 1.4], [280, -1, 2.6, 1.5], [294, 1, 2.6, 1.4]]) { const x = R.cx(s) + side * (R.halfW(s) + d); air.push(...kit.steam(x, R.ground(x, -s) + .2, -s, k, 8)); }
  for (const [s, side, d, k] of GEYSERS) { const x = R.cx(s) + side * (R.halfW(s) + d); air.push(...kit._air(x, R.ground(x, -s) + 2.6 * k, -s, phone ? 6 : 11, i => ({ go: [.7, (6 + i % 3 * 1.4) * k, -.5], r0: .3 * k, r1: 1.5 * k, a: .8, col: [1.2, 1.2, 1.2], life: 2.6 }))); }
  for (let i = 0; i < 16; i++) { const s = 318 + i * 7, x = R.cx(s) + R.halfW(s) * .9 + (i % 4), y = R.surfY(s); air.push({ at: [x, y + 1, -s], go: [-3 - i % 3, 7 + i % 4, -1], r0: .05, r1: .09, a: 1, col: [9, 3, .5], life: 2.6 + i % 3 * .5, seed: i * .37 }); }
  kit.puffs(air).flames(fire); kit.add(volcano(kit, R));

  // footfalls: every one is known beforehand, so its splash can wait there for it
  const falling = []; HERDS.forEach(H => FEET.forEach(([, dz], j) => { let was = foot(H, j, 0).n; for (let q = 1; q <= T * 30; q++) { const t = q / 30, f = foot(H, j, t); if (f.n === was + 1) { const s = H[0] - dz * H[2]; if (Math.abs(f.u) < R.halfW(s) + .5) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + j, k = H[2]; falling.push({ at: [R.cx(s) + f.u + Math.cos(a) * .8 * k, R.surfY(s) + .1, -s + Math.sin(a) * .8 * k], go: [Math.cos(a) * 1.7 * k, (1.5 + i % 2) * k, Math.sin(a) * 1.7 * k], r0: .35 * k, r1: .95 * k, a: .8, col: [1.25, 1.3, 1.3], life: 1, birth: t % T, every: T }); } } was = f.n; } }));
  const herd = kit.sim.pieces.list.find(p => p.id === 'herd'), tau = { value: 0 }; if (falling.length) kit.puffs(falling, tau);

  // dragonflies over the reeds
  const n = phone ? 5 : 9, fly = kit.keep('fly', () => kit.build(b => { b.gloss = 1; b.tube([[0, 0, .35], [0, 0, -.1], [0, .02, -.9]], [.1, .11, .04], '#18d0e0', NEON, 6); b.oval(0, .02, .45, .13, .12, .12, '#ff5fa2', CLAY, 7, 5); for (const s of [-1, 1]) for (const z of [.12, -.14]) b.tri([0, .06, z], [s * .85, .16, z + .16], [s * .8, .16, z - .14], '#e8fff8', CLAY); }, { at: 'land' })), flies = kit.add(new THREE.InstancedMesh(fly, kit.paint(), n)), M = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion(), V = new THREE.Vector3(), one1 = new THREE.Vector3(1, 1, 1); flies.frustumCulled = false;
  // the flyers' whole family goes round high over the valley, from the start on: wings flap by the height of the instance
  const m = phone ? 5 : 8, wings = kit.keep('flock', () => kit.build(b => { b.gloss = 0; hide(b, [[-1.6, 0, .05, .05], [-.6, 0, .4, .42], [.6, .1, .42, .44], [1.4, .5, .25, .26], [2, .7, .34, .34]], (x, y, up) => up < -.2 ? lin('#ffd9a8') : lin('#7a35c0'), { n: 7, sub: 1 }); b.pole([2.1, .7, 0], [3.7, .55, 0], .2, .03, '#ffb52e', CLAY, 5); b.tri([1.7, .9, 0], [.6, 1.7, 0], [1.9, 1.2, .1], '#ff5fa2', CLAY);
    for (const s of [1, -1]) for (const [A, B, C, c] of [[[.7, .1, s * .3], [1.3, 1, s * 2.4], [-1.1, .1, s * .3], '#ff5fa2'], [[1.3, 1, s * 2.4], [-.7, .8, s * 2.2], [-1.1, .1, s * .3], '#ff8a4a'], [[1.3, 1, s * 2.4], [-.6, 1.7, s * 5.2], [-.7, .8, s * 2.2], '#c93f9a']]) { b.tri(A, B, C, c, CLAY); b.tri(A, C, B, c, CLAY); } }, { at: 'land' })), flock = kit.add(new THREE.InstancedMesh(wings, kit.paint(), m)), S1 = new THREE.Vector3(); flock.frustumCulled = false; flock.castShadow = false;
  const circle = t => { const c = -view.camera.position.z; for (let i = 0; i < m; i++) { const a = t * (.2 + .02 * (i % 3)) + i * 2.4, R1 = 15 + 5 * (i % 4), s = c + 82 + 9 * Math.sin(i * 3) + R1 * Math.sin(a), k = .8 + .22 * (i % 3), y = R.surfY(c + 80) + 25 + 4.5 * (i % 4) + 2 * Math.sin(t * .5 + i), beat = Math.sin(t * (5.2 - k) + i * 2) * (Math.sin(t * .37 + i * 1.7) > -.1 ? 1 : .15); flock.setMatrixAt(i, M.compose(V.set(R.cx(s) + (i % 2 ? 10 : -14) + R1 * Math.cos(a), y, -s), q.setFromEuler(E.set(.35, a + PI, 0, 'YXZ')), S1.set(k, k * (.25 + .85 * beat), k))); } flock.instanceMatrix.needsUpdate = true; };
  return { update(dt, t) { circle(t); tau.value = herd ? herd.tau : 0; for (const o of own) o.tick?.(t, dt); const c = -view.camera.position.z; flies.visible = c < 190 || c > 420; if (!flies.visible) return;
    for (let i = 0; i < n; i++) { const S = Math.floor((c + 40 - i * 7) / 63) * 63 + i * 7 + 9, z = -S - 2 * Math.sin(t * .7 + i), side = i % 2 ? 1 : -1, x = R.cx(S) + side * (R.halfW(S) - 1.6) + 1.3 * Math.sin(t * .9 + i * 2), y = R.surfY(S) + 1.5 + .5 * Math.sin(t * 1.7 + i) + .06 * Math.sin(t * 40 + i); flies.setMatrixAt(i, M.compose(V.set(x, y, z), q.setFromEuler(E.set(0, Math.sin(t * .6 + i) * 2, .35 * Math.sin(t * 37 + i))), one1)); } flies.instanceMatrix.needsUpdate = true; }, free() { free(); for (const o of own) o.free?.(); own = []; } };
}
function mouth(kit, R) {
  const s = 566, x = R.cx(s) - R.halfW(s) - 5.4, y = R.ground(x, -s), S = lin('#e8543a'), K = lin('#8a2440'), B = lin('#ffe0a0');
  const [body, jaw] = ['mouth', 'jaw'].map((n, i) => kit.keep(n, () => kit.build(b => { b.gloss = .35;
    const paint = (X, Y, up) => up < -.45 ? B : Math.sin(X * 1.9 + Y * .8) > .45 && up > .1 ? K : S;
    if (!i) { hide(b, [[-7.5, 2.4, .3, .3], [-5, 2.6, 1, .9], [-2.4, 3.6, 2, 1.9], [0, 5, 2.4, 2.2], [1.8, 7, 2, 1.8], [2.7, 9, 1.6, 1.5], [3.3, 10.4, 1.4, 1.4]], paint, { n: 16 });
      for (const q of [-1, 1]) { b.chunk(-.6, 2.4, q * 1.8, 1.4, 2.2, .95, '#e8543a', CLAY, .8, 12, 8); b.chunk(.2, .3, q * 1.9, 1.5, .45, .8, '#8a2440', CLAY, .7, 10, 6); b.tube([[2.6, 6.6, q * 1.7], [3.6, 5.9, q * 2], [4.1, 6.5, q * 1.9]], [.3, .22, .2], '#e8543a', CLAY, 7); for (const a of [-.2, .2]) b.pole([4.1, 6.5, q * 1.9 + a], [4.4, 6.9, q * 1.9 + a * 1.6], .1, .03, '#fff0c8', CLAY, 5); }
      b.chunk(4.2, 11.4, 0, 1.7, 1.5, 1.6, '#e8543a', CLAY, .78, 14, 10); b.chunk(6.6, 11, 0, 2, 1, 1.35, '#e8543a', CLAY, .72, 14, 9); b.quad([4.4, 10.05, -1.2], [8.3, 10.05, -1.1], [8.3, 10.05, 1.1], [4.4, 10.05, 1.2], '#7a1f38', CLAY);
      for (const q of [-1, 1]) { b.oval(8.35, 11.5, q * .5, .2, .16, .16, '#3a1424', CLAY, 7, 5); for (let k = 0; k < 5; k++) b.pole([5 + k * .75, 10.15, q * (1.2 - .04 * k)], [5 + k * .75, 9.55, q * (1.12 - .04 * k)], .19, .03, '#fff8e0', CLAY, 5); b.gloss = 1; b.oval(4.9, 12.5, q * .95, .62, .62, .55, '#fffdf2', CLAY, 12, 9); b.oval(5.25, 12.4, q * 1.28, .32, .34, .24, '#141018', CLAY, 9, 7); b.gloss = .35; b.move(4.9, 13.05, q * .95, 0, q * .2, -.25); b.chunk(0, 0, 0, .75, .2, .65, '#8a2440', CLAY, .7, 9, 5); b.pop(); }
      for (let k = 0; k < 7; k++) { const [X, Y] = [[-4, 3.8], [-2.4, 5.6], [-.6, 7.1], [.7, 8.7], [1.4, 10.2], [2.4, 12], [3.6, 13]][k]; b.pole([X, Y - .3, 0], [X - .5, Y + .8, 0], .42, .06, '#ffc93a', CLAY, 6); } }
    else { b.chunk(2.2, -.4, 0, 2.3, .42, 1.2, '#ffe0a0', CLAY, .7, 12, 7); b.chunk(2.5, -.02, 0, 1.6, .16, .7, '#ff7a9a', CLAY, .8, 10, 6); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) b.pole([1.3 + k * .8, -.15, q * 1.05], [1.3 + k * .8, .5, q * 1], .17, .03, '#fff8e0', CLAY, 5); }
  }, { at: 'land' })));
  const g = new THREE.Group(), j = kit.mesh(jaw), m = kit.mesh(body); g.add(m, j); j.position.set(4.1, 9.9, 0); g.position.set(x, y - .4, -s); g.rotation.y = -.75; kit.place(g, s, 12);
  return { tick(t) { const w = smooth(.2, .8, Math.sin(t * .9)); j.rotation.z = -.12 - .5 * w; g.rotation.z = .03 * Math.sin(t * .9 + .6); g.rotation.y = -.75 + .08 * Math.sin(t * .5); } };
}

export const scatter = () => false;
export function marks(i, m, kit) { if (m.s === TAIL) return armoured(kit); return false; }
const SLOTS = 5;
export function piece(id, i, body, kit) {
  if (id === 'herd') { if (i % SLOTS === 0) return longNeck(kit, i / SLOTS, HERDS[i / SLOTS]); const g = new THREE.Group(); g.userData.wet = [{ x: 0, y: 1.9, z: 0, r: .8 * HERDS[Math.floor(i / SLOTS)][2] }]; return g; }
  if (id === 'tail') { if (i) return false; const g = kit.mesh(tail(kit), { soft: 1 }), o = new THREE.Group(); o.add(g); o.userData.wet = [{ x: 5, y: -.3, z: 0, L: 5.5, H: .6, dx: 1, dz: 0 }]; return o; }
  if (id === 'flyer' || id === 'ptero') { if (!i) return flyer(kit); const g = shadow(kit); own.push({ free: g.userData.free }); return g; }
}
export function wet(map, R) { for (const [s] of [[322], [339], [356], [374], [392], [408], [424]]) map.post(R.cx(s) + R.halfW(s) - .2, -s, 1.1); }
