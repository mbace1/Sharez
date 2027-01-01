// The fog. Not a colour that things fade to: a thing that is in the clearing with you.
//
// Seen from above the place is cut into squares, and every square knows three things: how
// much fog stands on it, how high it stands, and which way it is going. Thirty times a second
// each square is carried along by its own wind, runs downhill, spreads from where it is thick,
// goes round the trees, and is shouldered aside by anybody who walks through it. Air cannot
// be squeezed, so what is pushed from here has to go somewhere, and that is what makes it curl.
//
// Then, for the picture, a line goes out from the lens through each part of the screen and
// adds up what it passes through, with the light coming at it between the trunks.
//
// It lives on the graphics card from end to end. The light setting does without it.
import * as THREE from './vendor/three.module.min.js';

export const SIDE = 46;                                     // metres of ground it covers, the clearing in the middle
const MOST = 24;                                            // how many can be pushing at it at once
const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// a block of cloud, 32 to a side, that meets itself at the edges
function grain(rnd) {
  const n = 32, out = new Uint8Array(n * n * n), lat = k => { const a = new Float32Array(k * k * k); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const oct = [4, 8, 16].map(k => [k, lat(k)]), pts = Array.from({ length: 64 }, (_, i) => [(i & 3) + rnd(), (i >> 2 & 3) + rnd(), (i >> 4) + rnd()]), s = f => f * f * (3 - 2 * f);
  const val = ([k, a], x, y, z) => { const X = x * k, Y = y * k, Z = z * k, i = X | 0, j = Y | 0, l = Z | 0, u = s(X - i), v = s(Y - j), w = s(Z - l), q = (a_, b, c) => a[(a_ % k) + (b % k) * k + (c % k) * k * k], m = (p, r, t) => p + (r - p) * t; return m(m(m(q(i, j, l), q(i + 1, j, l), u), m(q(i, j + 1, l), q(i + 1, j + 1, l), u), v), m(m(q(i, j, l + 1), q(i + 1, j, l + 1), u), m(q(i, j + 1, l + 1), q(i + 1, j + 1, l + 1), u), v), w); };
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
    const X = x / n, Y = y / n, Z = z / n; let d = 9; const cx = X * 4 | 0, cy = Y * 4 | 0, cz = Z * 4 | 0;
    for (let c = 0; c < 27; c++) { const i = cx + c % 3 - 1, j = cy + (c / 3 | 0) % 3 - 1, k = cz + (c / 9 | 0) - 1, p = pts[(i + 4 & 3) + (j + 4 & 3) * 4 + (k + 4 & 3) * 16], a = i + p[0] % 1 - X * 4, b = j + p[1] % 1 - Y * 4, e = k + p[2] % 1 - Z * 4; d = Math.min(d, a * a + b * b + e * e); }
    out[o] = 255 * Math.max(0, Math.min(1, (val(oct[0], X, Y, Z) * .5 + val(oct[1], X, Y, Z) * .32 + val(oct[2], X, Y, Z) * .18) * .62 + (1 - Math.sqrt(d)) * .42));
  }
  const t = new THREE.Data3DTexture(out, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export class Fog {
  // `ground(x, z)` is the land, `trunks` is [x, z, radius…] of what it has to go round, `air` the uniforms and
  // the shader text of the rest of the air (airColor, land), so that this is lit by the same light
  constructor({ renderer, few, rnd, ground, trunks, pond, air, AIRF, sun }) {
    this.k = few ? 4 : 3; this.turns = few ? 8 : 12; const N = this.N = few ? 112 : 160, half = THREE.HalfFloatType; this.r = renderer; this.few = few; this.sun = sun; this.t = 0; this.owed = 0; this.now = []; this.last = new WeakMap(); this.tongue = { x: 0, z: -1, k: 0, want: 0, wait: 6 };
    const flat = (type = half, f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(N, N, { type, minFilter: f, magFilter: f, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.V = [flat(), flat()]; this.D = [flat(), flat()]; this.P = [flat(half, THREE.NearestFilter), flat(half, THREE.NearestFilter)]; this.div = flat(half, THREE.NearestFilter);
    // what never changes: how high the ground is, where a tree stands, and how much fog this spot makes, how tall
    const a = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat;
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
      const x = ((i + .5) / N - .5) * SIDE, z = ((j + .5) / N - .5) * SIDE, r = Math.hypot(x, z), y = ground(x, z), wood = sm(11, 18, r), wet = 1 - sm(3, 7.5, Math.hypot(x - pond[0], z - pond[1])), lane = (1 - sm(1.5, 4, Math.abs(x))) * sm(9, 14, -z); let solid = 0;
      for (let k = 0; k < trunks.length; k += 3) solid = Math.max(solid, 1 - sm(trunks[k + 2], trunks[k + 2] + .30, Math.hypot(trunks[k] - x, trunks[k + 1] - z)));
      a[o] = H(y); a[o + 1] = H(solid); a[o + 2] = H(.78 + .30 * wood + .45 * wet + .35 * lane + Math.max(0, -y) * 1.1 * (1 - wood)); a[o + 3] = H(.78 + 1.75 * wood + .25 * wet + .9 * lane);
    }
    this.S = new THREE.DataTexture(a, N, N, THREE.RGBAFormat, half); this.S.minFilter = this.S.magFilter = THREE.LinearFilter; this.S.needsUpdate = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const body = Array.from({ length: MOST }, () => new V4()), how = Array.from({ length: MOST }, () => new V4()), px = 1 / N;
    const U = this.U = { V: { value: null }, D: { value: null }, P: { value: null }, S: { value: this.S }, div: { value: this.div.texture }, body: { value: body }, how: { value: how }, n: { value: 0 }, dt: { value: 0 }, t: { value: 0 }, breeze: { value: new V2() }, tongue: { value: new V4() }, gale: { value: new V4(1, 0, -99, 0) }, pall: { value: 0 }, calm: { value: 1 } };
    const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', HEAD = `varying vec2 u; uniform sampler2D V, D, P, S, div; uniform vec4 body[${MOST}], how[${MOST}], tongue, gale; uniform int n; uniform float dt, t, pall, calm; uniform vec2 breeze; const float SIDE = ${SIDE.toFixed(1)}, PX = ${px.toFixed(6)}; const vec2 E = vec2(PX, 0.);\n`;
    const pass = fs => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: HEAD + fs, depthTest: false, depthWrite: false });
    this.flow = pass(`void main(){ vec2 p = (u - .5) * SIDE, v = texture2D(V, u).xy; v = texture2D(V, u - v * dt / SIDE).xy; vec4 s = texture2D(S, u), d = texture2D(D, u);
      // downhill, and away from where it is piled up
      vec2 g = vec2(texture2D(S, u + E.xy).r - texture2D(S, u - E.xy).r, texture2D(S, u + E.yx).r - texture2D(S, u - E.yx).r); vec4 a = texture2D(D, u + E.xy), b = texture2D(D, u - E.xy), c = texture2D(D, u + E.yx), e = texture2D(D, u - E.yx); vec2 q = vec2(a.r * a.g - b.r * b.g, c.r * c.g - e.r * e.g);
      v -= (g * .9 + q * .55) * dt / (2. * PX * SIDE);
      // the air it lies in: it leans one way, turns over slowly, and now and then something breathes it in out of the trees
      vec2 w = breeze + calm * .42 * vec2(cos(p.y * .47 - t * .21) + .8 * cos(p.y * .23 + p.x * .31 + t * .13), sin(p.x * .43 + t * .17) + .8 * sin(p.x * .27 - p.y * .33 - t * .11));
      float at = dot(p, tongue.xy), side = dot(p, vec2(-tongue.y, tongue.x)); w -= tongue.xy * tongue.z * 2.1 * exp(-side * side * .022) * smoothstep(-9., 7., at);
      v += (w - v) * (1. - exp(-.55 * dt));
      float fd = gale.z - dot(p, gale.xy); v += gale.xy * gale.w * 22. * dt * smoothstep(-2.2, .6, fd) * exp(-max(fd, 0.) * .3);
      for (int i = 0; i < ${MOST}; i++) { if (i >= n) break; vec2 r = p - body[i].xy; float k = exp(-dot(r, r) / (how[i].x * how[i].x)); v = mix(v, body[i].zw, k * how[i].w); }
      v *= 1. - s.g; float l = length(v); gl_FragColor = vec4(v * min(1., 11. / max(l, .01)), 0., 1.); }`);
    this.squeeze = pass(`void main(){ float a = texture2D(V, u + E.xy).x - texture2D(V, u - E.xy).x + texture2D(V, u + E.yx).y - texture2D(V, u - E.yx).y; a *= .5; vec2 p = (u - .5) * SIDE;
      for (int i = 0; i < ${MOST}; i++) { if (i >= n) break; if (how[i].y == 0.) continue; vec2 r = p - body[i].xy; a -= how[i].y * exp(-dot(r, r) / (how[i].x * how[i].x)) * PX * SIDE; } gl_FragColor = vec4(a, 0., 0., 1.); }`);
    this.press = pass(`void main(){ vec2 m = abs(u - .5); if (max(m.x, m.y) > .5 - PX * 1.5) { gl_FragColor = vec4(0.); return; } gl_FragColor = vec4((texture2D(P, u + E.xy).r + texture2D(P, u - E.xy).r + texture2D(P, u + E.yx).r + texture2D(P, u - E.yx).r - texture2D(div, u).r) * .25, 0., 0., 1.); }`);
    this.part = pass(`void main(){ vec2 v = texture2D(V, u).xy - .5 * vec2(texture2D(P, u + E.xy).r - texture2D(P, u - E.xy).r, texture2D(P, u + E.yx).r - texture2D(P, u - E.yx).r); gl_FragColor = vec4(v * (1. - texture2D(S, u).g), 0., 1.); }`);
    this.carry = pass(`float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float N(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(H(i), H(i + vec2(1, 0)), f.x), mix(H(i + vec2(0, 1)), H(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = (u - .5) * SIDE, v = texture2D(V, u).xy; vec4 d = texture2D(D, u - v * dt / SIDE), s = texture2D(S, u); float r = length(p), wood = smoothstep(11., 18., r);
      // it stands in banks, and the banks are on their way somewhere
      vec2 q = p * .17 - breeze * t * .17; float bank = N(q + vec2(t * .031, 7.)) * .62 + N(q * 2.3 - vec2(3., t * .05)) * .38; bank = smoothstep(.24, .76, bank);
      float at = dot(p, tongue.xy), side = dot(p, vec2(-tongue.y, tongue.x)), in_ = tongue.z * exp(-side * side * .03) * smoothstep(8., 13., at);
      float much = s.b * mix(.22, 1.6, bank) + in_ * .9, tall = s.a * mix(.55, 1.5, bank) + in_ * 1.3, rate = mix(.16, .55, wood) + in_ * .8;
      much = mix(much, 1.9, pall); tall = mix(tall, 5.2, pall); rate += pall * 5.;
      d.rg += (vec2(much, tall) - d.rg) * (1. - exp(-rate * dt));
      for (int i = 0; i < ${MOST}; i++) { if (i >= n) break; vec2 e = p - body[i].xy; d.r *= 1. - how[i].z * exp(-dot(e, e) / (how[i].x * how[i].x)); }
      gl_FragColor = vec4(d.rg, s.r, 1.); }`);
    this.first = pass('void main(){ vec4 s = texture2D(S, u); gl_FragColor = vec4(s.b, s.a, s.r, 1.); }');
    // ---- the picture of it
    const steps = few ? 11 : 18; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: half, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.look = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { ...air, V: U.V, D: U.D, Z: { value: null }, sh: { value: null }, shM: { value: new THREE.Matrix4() }, cloud: { value: grain(rnd) }, back: { value: new THREE.Matrix4() }, eye: { value: new V3() }, t: U.t, sunC: { value: new V3() }, sunD: { value: new V3(0, 1, 0) }, shade: { value: new V3(.62, .74, 1.0) }, lamp: { value: [new V4(), new V4()] }, near: { value: 6 }, far: { value: 20 }, much: { value: 1 }, him: { value: new V4() } },
      fragmentShader: `varying vec2 u; uniform sampler2D V, D, Z, sh; uniform highp sampler3D cloud; uniform mat4 back, shM; uniform vec3 eye, sunC, sunD, fogColor, shade; uniform vec4 lamp[2], him; uniform float t, near, far, much; ${AIRF}
      float puff(vec3 p){ return texture(cloud, p * vec3(.115, .19, .115)).r * .64 + texture(cloud, p * vec3(.31, .43, .31) + .37).r * .36; }
      float unpack4(vec4 v){ return dot(v, vec4(255. / 256. / (256. * 256. * 256.), 255. / 256. / (256. * 256.), 255. / 256. / 256., 255. / 256.)); }
      void main(){ vec4 q = back * vec4(u * 2. - 1., texture2D(Z, u).r * 2. - 1., 1.); vec3 ray = q.xyz / q.w - eye; float lim = length(ray); ray /= lim; lim = min(lim, 40.);
        float t0 = .4, t1 = lim; if (abs(ray.y) > 1e-4) { float a = (6.4 - eye.y) / ray.y, b = (-.8 - eye.y) / ray.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } if (t1 <= t0) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
        ivec2 ij = ivec2(gl_FragCoord.xy) & 3; int bx = ij.x ^ ij.y, by = ij.y; float jog = (float((bx & 1) << 3 | (by & 1) << 2 | (bx & 2) | (by & 2) >> 1) + .5) / 16., T = 1., old = t0; vec3 S = vec3(0.), sky = airColor(fogColor, ray); float c = max(dot(ray, airSun), 0.), ph = .30 + 1.1 * pow(c, 4.) + 1.5 * pow(c, 24.);
        float w1 = fract(t * .27), w2 = fract(t * .27 + .5), wm = abs(w1 * 2. - 1.);
        for (int i = 0; i < ${steps}; i++) { float k = (float(i) + jog) / ${steps}., x = t0 + (t1 - t0) * k * (.45 + .55 * k), st = (t1 - t0) * (.45 + 1.1 * k) / ${steps}.; vec3 p = eye + ray * x; vec2 g = p.xz / ${SIDE.toFixed(1)} + .5; vec4 d = texture2D(D, g); float h = p.y - d.b; if (h > d.g * 1.5) continue;
          vec2 v = texture2D(V, g).xy; vec3 w = vec3(p.x, p.y - t * .035, p.z), f = vec3(v.x, 0., v.y) * 3.2; float n = mix(puff(w - f * (w1 - .5)), puff(w - f * (w2 - .5) + .5), wm);
          float up = h / max(d.g, .05), body = smoothstep(0., .42, n * 1.75 - .18 - up * .92) * (1. - .35 * smoothstep(.5, 0., up)); float r = d.r * body * much * smoothstep(.8, 3.4, x); if (r < .002) continue;
          // how much light gets to it: from above through what lies on top, and from the side through the next bit of it and past the trees
          vec3 o = p + sunD * .75; vec4 d2 = texture2D(D, o.xz / ${SIDE.toFixed(1)} + .5); float thru = exp(-d2.r * max(0., 1. - (o.y - d2.b) / max(d2.g, .05)) * 1.5), top = mix(.42, 1.12, smoothstep(-.05, 1., up + (n - .5) * .7));
          vec4 sc = shM * vec4(p, 1.); vec2 e = abs(sc.xy - .5); float sun = max(e.x, e.y) < .5 && sc.z < 1. ? step(sc.z - .002, unpack4(texture2D(sh, sc.xy))) : .55;
          float lit = thru * mix(.10, 1., sun); vec3 L = sky * top * mix(shade, vec3(1.), clamp(lit * (.35 + ph), 0., 1.)) + sunC * ph * lit; for (int j = 0; j < 2; j++) { vec3 a = lamp[j].xyz - p; L += vec3(1., .44, .16) * lamp[j].w / (.35 + dot(a, a)); }
          float wall = 1. - exp(-pow(max(x - near, 0.) / (far - near) * 2.05, 1.5)); L = mix(L, sky, wall * .85);
          float a = 1. - exp(-r * .62 * st); S += T * a * L; T *= 1. - a; if (T < .02) break; }
        gl_FragColor = vec4(S, T); }` });
    this.rt2 = this.rt.clone(); this.soft = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { f: { value: null }, Z: this.look.uniforms.Z, px: { value: new V2() }, zp: { value: new V3() } }, fragmentShader: `varying vec2 u; uniform sampler2D f, Z; uniform vec2 px; uniform vec3 zp; float zl(vec2 p){ return zp.x / (zp.y - texture2D(Z, p).r * zp.z); }
      void main(){ float z = zl(u), w = 0.; vec4 s = vec4(0.); for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 q = u + vec2(x, y) * px; float e = 1. / (.06 + abs(zl(q) - z) / z); s += texture2D(f, q) * e; w += e; } gl_FragColor = s / w; }` });
    this.blit(this.first, this.D[0]);
  }
  blit(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // one shove, for one beat: a cut, a landing, a shout. `push` is outward, `eat` is how much of it is simply gone
  stir(x, z, r, { vx = 0, vz = 0, push = 0, eat = 0, grip = 0 } = {}) { if (this.now.length < MOST) this.now.push([x, z, vx, vz, r, push, eat, grip]); }
  // everybody who is in it, every frame: the fog goes with whoever goes through it
  wade(list, dt) { if (dt < 1e-4) return; this.crowd = this.crowd || []; this.crowd.length = 0; for (const f of list) { const p = f.pos || f, q = this.last.get(f) || { x: p.x, z: p.z, vx: 0, vz: 0 }; let vx = (p.x - q.x) / dt, vz = (p.z - q.z) / dt; if (vx * vx + vz * vz > 400) vx = vz = 0; q.vx += (vx - q.vx) * .4; q.vz += (vz - q.vz) * .4; q.x = p.x; q.z = p.z; this.last.set(f, q); this.crowd.push([p.x, p.z, q.vx * 1.15, q.vz * 1.15, .42 * (f.S || 1), 0, .10, .75]); if (f.isPlayer) this.crowd.unshift([p.x, p.z, 0, 0, 3.1, 0, .016, 0]); else if (f.atk && f.atk.phase === 'w') this.crowd.push([p.x + Math.sin(f.yaw) * 1.4, p.z + Math.cos(f.yaw) * 1.4, 0, 0, 1.5 * (f.S || 1), .5, .07, 0]); } }
  update(dt, { wind, gale, pall = 0, calm = 1 }) {
    if (this.hold) return;
    // now and then a whole bank of it comes out of the trees and across
    const g = this.tongue; g.wait -= dt; if (g.wait <= 0) { if (g.want) { g.want = 0; g.wait = 7 + Math.random() * 7; } else { this.pour(Math.random() * 6.283, .55 + Math.random() * .4, 4.5); } } g.k += (g.want - g.k) * (1 - Math.exp(-(g.want ? .9 : .35) * dt));
    this.owed = Math.min(.12, this.owed + dt); if (this.owed < 1 / 36) return; const h = Math.min(this.owed, 1 / 20); this.owed = 0; this.t += h;
    const U = this.U, all = [...(this.crowd || []).slice(0, MOST - Math.min(8, this.now.length)), ...this.now.splice(0)].slice(0, MOST); all.forEach((q, i) => { U.body.value[i].set(q[0], q[1], q[2], q[3]); U.how.value[i].set(q[4], q[5], q[6], q[7]); });
    U.n.value = all.length; U.dt.value = h; U.t.value = this.t; U.breeze.value.set(wind.x, wind.z).multiplyScalar(calm); U.gale.value.copy(gale); U.tongue.value.set(g.x, g.z, g.k * calm, 0); U.pall.value = pall; U.calm.value = calm;
    const { V, D, P } = this, r = this.r, was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; U.V.value = V[0].texture; U.D.value = D[0].texture; this.blit(this.flow, V[1]); U.V.value = V[1].texture; this.blit(this.squeeze, this.div);
    for (let i = 0; i < this.turns; i++) { U.P.value = P[0].texture; this.blit(this.press, P[1]); P.reverse(); } U.P.value = P[0].texture; this.blit(this.part, V[0]); U.V.value = V[0].texture; this.blit(this.carry, D[1]); D.reverse(); U.D.value = D[0].texture; r.setRenderTarget(was); r.shadowMap.autoUpdate = auto;
  }
  pour(yaw, k = 1, hold = 5) { Object.assign(this.tongue, { x: Math.sin(yaw), z: Math.cos(yaw), want: k, wait: hold }); }
  size(w, h) { const k = this.k, a = Math.max(2, Math.ceil(w / k)), b = Math.max(2, Math.ceil(h / k)); this.rt.setSize(a, b); this.rt2.setSize(a, b); this.soft.uniforms.px.value.set(1 / a, 1 / b); }
  draw(cam, depth, { near, far, sunC, sunD, lamps, much = 1 }) {
    const u = this.look.uniforms; u.Z.value = depth; u.near.value = near; u.far.value = far; u.much.value = much; u.eye.value.setFromMatrixPosition(cam.matrixWorld); u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.sunC.value.set(sunC.r, sunC.g, sunC.b); u.sunD.value.copy(sunD);
    const m = this.sun.shadow.map; u.sh.value = m ? m.texture : null; u.shM.value.copy(this.sun.shadow.matrix); lamps.forEach((l, i) => u.lamp.value[i].set(l.position.x, l.position.y, l.position.z, l.intensity * .035)); this.blit(this.look, this.rt); const n = cam.near, f = cam.far; this.soft.uniforms.zp.value.set(n * f, f, f - n); this.soft.uniforms.f.value = this.rt.texture; this.blit(this.soft, this.rt2); return this.rt2.texture;
  }
}
