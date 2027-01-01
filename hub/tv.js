// THE TV: one picture on curved glass.
//
//   const tv = createTV(canvasEl, deckEl);
//   tv.show({ el, nearest })     // a <video>, <img> or <canvas>; el must have a size
//   tv.zap(0.3)                  // static for that many seconds
//   tv.power(1)                  // 0 dark … 1 on; it opens from a line
//   tv.flat(true)                // plain picture, no glass (F2)
//   tv.still(true)               // reduced motion: nothing on the glass moves
//
//   tv.rest(true)                // a window covers it: hold the glass
//
// WebGL draws the glass: barrel, a little phosphor, a colour split toward the
// edges, glow, a slow oil-on-glass sheen, static, and a corner vignette. The
// scanlines are the page's (.crt in launcher.css) and only the page's: two
// sets of lines beat against each other on every screen that is not 1:1.
// Without WebGL (or while the context is lost) the picture itself is shown in
// `deckEl` and everything else works the same.
//
// A machine too slow for the glass gets less of it: fewer pixels, then none.
// The step is remembered for the tab; ?glass=1 insists
// (the tests set window.sharezGlass).

const VERT = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
varying vec2 uv;
uniform sampler2D tex;
uniform vec2 res, size;      // the screen and the picture, in pixels
uniform float time, noise, on, flat_, line, seen, push, mask;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// cover the screen with the picture, centred
vec2 fit(vec2 q){
  float a = res.x / res.y, b = size.x / size.y;
  vec2 s = a > b ? vec2(1., b / a) : vec2(a / b, 1.);
  return (q - .5) * s / push + .5;
}
vec3 pic(vec2 q){ return texture2D(tex, fit(q)).rgb; }

void main(){
  vec2 c = uv - .5, q = uv;
  float r2 = dot(c, c);
  if (flat_ < .5) q = .5 + c * (1. + .16 * r2) / 1.045;      // barrel, overscanned so only the corners round off
  // the tube opening: a bright line that spreads
  float open = smoothstep(.0, 1., on);
  vec2 g = vec2(q.x, .5 + (q.y - .5) / max(.004, open));
  if (abs(g.y - .5) > .5) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  // a zap tears the lines sideways and lets the picture slip
  float row = floor(g.y * 90.);
  float tear = noise * noise * (hash(vec2(row, floor(time * 24.))) - .5) * .22;
  g.x += tear; g.y = mix(g.y, fract(g.y + noise * .35), step(.55, noise));

  vec3 col;
  if (flat_ > .5) col = pic(g);
  else {
    vec2 d = c * (.0035 + .012 * r2 + .02 * noise);
    col = vec3(pic(g + d).r, pic(g).g, pic(g - d).b);
    vec2 e = 5. / res;
    vec3 halo = pic(g + vec2(e.x, e.y) * 1.6) + pic(g + vec2(-e.x, e.y) * 1.6) + pic(g + vec2(e.x, -e.y) * 1.6) + pic(g - vec2(e.x, e.y) * 1.6);
    col += max(halo * .25 - .62, 0.) * .32;                    // only what is already bright glows
  }
  col *= seen;
  if (noise > .001) {
    float n = hash(floor(uv * res / (line * .7)) + floor(time * 40.) * 7.13);
    col = mix(col, vec3(n * .85) * vec3(.82, .95, 1.), clamp(noise * 1.15, 0., 1.));
  }
  if (flat_ < .5) {
    float lum = dot(col, vec3(.3, .6, .1));
    float m = mod(floor(uv.x * res.x / max(1., line / 3.)), 3.);
    col *= 1. + mask * (.10 * vec3(m < .5, m > .5 && m < 1.5, m > 1.5) - .033);
    col *= 1.04;
    // oil on the glass: cyan, blue, magenta, drifting; strongest at the rim
    float film = uv.x * 1.7 + uv.y * 1.1 + .35 * sin(uv.y * 3. + time * .11) + time * .035;
    vec3 oil = .5 + .5 * cos(6.28318 * (film + vec3(.55, .08, -.12)));
    oil.g *= .72;
    col += oil * (.028 + .16 * r2) * (.55 + .45 * lum);
    // a window somewhere behind you
    col += vec3(.75, .9, 1.) * .05 * smoothstep(.34, .0, length((uv - vec2(.2, .9)) * vec2(1., 1.9)));
    // the rim: the corners round off into the case
    vec2 b = abs(q - .5);
    float rim = smoothstep(.503, .488, b.x) * smoothstep(.505, .485, b.y);
    float corner = length(max(b - vec2(.455, .43), 0.) / vec2(.048, .073));
    col *= rim * smoothstep(1.06, .92, corner) * (1. - .75 * smoothstep(.16, .5, r2));
  }
  col += vec3(.8, 1., 1.) * (1. - open) * 1.4 * step(.02, on);
  gl_FragColor = vec4(col, 1.);
}`;

export function createTV(canvas, deck) {
  const s = { el: null, nearest: false, noise: 0, zap: 0, on: 0, onTo: 0, flat: false, still: false, push: 1, pushTo: 1, dirty: true, live: false, seen: 1 };
  let gl = null, prog, tex, U = {}, raf = 0, last = 0, drawn = 0, t = 0, texW = 0, texH = 0, stamp = -1, lost = 0;
  const insist = /[?&]glass=1/.test(location.search) || !!window.sharezGlass, STEPS = [1, .66, .45, 0];
  let step = 0, slow = 0, warm = 0;
  try { step = insist ? 0 : +sessionStorage.getItem('sharezGlass') || 0; } catch { /* private mode */ }

  function init() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['res', 'size', 'time', 'noise', 'on', 'flat_', 'line', 'seen', 'push', 'mask']) U[n] = gl.getUniformLocation(prog, n);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    texW = texH = 1; stamp = -1;
    return true;
  }
  function plain(why) {
    if (why) console.warn('[sharez] no glass on the TV:', why);
    gl = null; canvas.hidden = true; deck.classList.add('on');
  }
  const start = () => { try { if (!init()) plain('WebGL is not available'); } catch (e) { plain(e.message); } };
  if (STEPS[step]) start(); else plain('this machine is too slow for it');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost++; plain('the context was lost'); });
  canvas.addEventListener('webglcontextrestored', () => {
    if (lost > 2 || !STEPS[step]) return;
    start(); if (!gl) return;
    canvas.hidden = false; deck.classList.remove('on'); deck.style.opacity = ''; s.dirty = s.dirty2 = true;
  });
  // is the machine keeping up? (time between frames, not time in them)
  function pace(gap) {
    if (insist || !gl || gap > 900) { slow = 0; return; }
    warm += gap; if (warm < 2500) return;                      // the first seconds are loading, not drawing
    slow = gap > 42 ? slow + gap : Math.max(0, slow - gap * 2);
    if (slow < 1600) return;
    slow = 0; warm = 1500; step++; s.dirty2 = true;
    try { sessionStorage.setItem('sharezGlass', step); } catch { /* private mode */ }
    if (!STEPS[step]) plain('this machine is too slow for it');
  }

  const sizeOf = (el) => [el.videoWidth || el.naturalWidth || el.width, el.videoHeight || el.naturalHeight || el.height];
  function upload() {
    const el = s.el; if (!el) return false;
    const video = el.tagName === 'VIDEO';
    if (video && el.readyState < 2) return false;
    if (video ? el.currentTime === stamp : !s.dirty) return false;
    stamp = video ? el.currentTime : -1;
    const [w, h] = sizeOf(el); if (!w || !h) return false;
    const f = s.nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el); } catch { return false; }
    texW = w; texH = h; s.dirty = false; return true;
  }

  let acc = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = 0; return; }
    // the tape is 30 frames a second: a 120 Hz screen gains nothing from four times that
    const gap = last ? now - last : 0; last = now; pace(gap);
    acc += gap; if (acc < 27) return;
    const dt = Math.min(.1, acc / 1000); acc = 0;
    if (!s.still) t += dt;
    s.zap = Math.max(0, s.zap - dt);
    s.noise += ((s.zap > 0 ? 1 : 0) - s.noise) * Math.min(1, dt * (s.zap > 0 ? 40 : 13));
    if (s.noise < .004) s.noise = 0;
    s.on += Math.sign(s.onTo - s.on) * Math.min(Math.abs(s.onTo - s.on), dt * (s.onTo < s.on ? 7 : 2.6));     // off is quicker than on
    s.push += (s.pushTo - s.push) * Math.min(1, dt * 9);
    if (!gl) { deck.style.opacity = s.on; return; }
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * STEPS[step], k = Math.min(1, 1920 / (canvas.clientWidth * dpr || 1));
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr * k)), h = Math.max(1, Math.round(canvas.clientHeight * dpr * k));
    const sized = canvas.width !== w || canvas.height !== h;
    if (sized) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const fresh = upload();
    // a still picture on still glass needs no redraw
    const busy = s.noise || s.on !== s.onTo || Math.abs(s.push - s.pushTo) > .001 || sized || fresh || s.dirty2;
    if (!busy && (s.still || s.flat || s.rest || now - drawn < 95)) return;      // only the sheen is moving, and it is slow
    drawn = now;
    s.dirty2 = false;
    gl.uniform2f(U.res, w, h); gl.uniform2f(U.size, texW, texH);
    gl.uniform1f(U.time, t % 1000); gl.uniform1f(U.noise, s.noise); gl.uniform1f(U.on, s.on);
    gl.uniform1f(U.flat_, s.flat ? 1 : 0); gl.uniform1f(U.line, Math.max(3, Math.round(3 * dpr * k))); gl.uniform1f(U.mask, w === Math.round(canvas.clientWidth * (devicePixelRatio || 1)) ? 1 : 0); gl.uniform1f(U.seen, s.el ? 1 : 0); gl.uniform1f(U.push, s.push);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    api.frames++;
  }
  raf = requestAnimationFrame(frame);

  const api = {
    frames: 0,
    get glass() { return !!gl; },
    show({ el, nearest = false }) { s.el = el; s.nearest = nearest; s.dirty = s.dirty2 = true; stamp = -1; for (const c of deck.children) c.classList.toggle('up', c === el); },
    repaint() { s.dirty = s.dirty2 = true; },
    zap(sec) { if (!s.still) { s.zap = Math.max(s.zap, sec); s.noise = Math.max(s.noise, .8); } },
    power(v, now = false) { s.onTo = v; if (now || s.still) s.on = v; s.dirty2 = true; },
    push(v) { s.pushTo = v; if (s.still) s.push = v; s.dirty2 = true; },
    flat(v) { s.flat = v; s.dirty2 = true; },
    still(v) { s.still = v; s.dirty2 = true; },
    rest(v) { s.rest = v; },
    get el() { return s.el; },
    stop() { cancelAnimationFrame(raf); },
    // the middle of the glass as [r, g, b], for the smoke test
    probe() { if (!gl) return null; s.dirty2 = true; return new Promise((r) => requestAnimationFrame(() => { const o = new Uint8Array(4 * 64), w = canvas.width, h = canvas.height; gl.uniform1f(U.noise, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); const px = []; for (let i = 0; i < 64; i++) { gl.readPixels(Math.floor(w * (.1 + .8 * ((i % 8) / 7))), Math.floor(h * (.1 + .8 * (Math.floor(i / 8) / 7))), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, o); px.push([o[0], o[1], o[2]]); } r(px); })); },
  };
  return api;
}
