// THE VIEW — three.js. Reads the sim, never writes it.
//
// The look is soft toys on a candy river: fat round shapes, pastel colour,
// one warm key light with a real shadow under everything, glossy vinyl.
//
// The water is a sheet rebuilt every frame from the sim's own Water — the
// same height() the tubes float on and the same flow() that drags them — so
// a pillow on a rock, the boil under a drop and the ring off a splash are
// drawn exactly where they push. Its shader only adds what a height cannot
// show: foam and glints carried along the current, and a pale rim at a
// grazing angle.

import { Ease } from './ease.js?v=58';
import { ceiling, keep } from './ceilings.js?v=58';
import { overBack } from './pool.js?v=58';
import * as THREE from '../vendor/three.module.min.js';
import { CLASSIC } from './river.js?v=58';
import { TUBE_R, TUBE_TUBE, WEAPON_IDS } from './sim.js?v=58';
import { createPost } from './post.js?v=58';
import { Face, faceSeen, REST } from './face.js?v=58';
import { gorgeGround, buildGorge, U as gorgeAir } from './gorge.js?v=58';
import { LevelLook, levelGround, lookReady, fetchLook } from './level-look.js?v=58';
import { Weather } from './weather.js?v=58';
import { Whitewater } from './whitewater.js?v=58';
import { alone, calm, comeHome, homeCamera } from './homecoming.js?v=58';
import { LastView, ashore, bankSeat, sign } from './last-view.js?v=58';
import { room, hold, limb, teeter, clamber, cling, tied } from './holding.js?v=58';
import { BossView } from './boss-view.js?v=58';
import { GhostView } from './ghost-view.js?v=58';
import { Pow } from './pow.js?v=58';
import { LeapView } from './leap-view.js?v=58';
import { Toybox } from './toybox.js?v=58';
import { Jet } from './jet.js?v=58';
import { OneDraw } from './one-draw.js?v=58';
import { TourBox } from './tour-box.js?v=58';
import { Eye, EYE, Panes } from './panes.js?v=58';

import { COLORS, CREW } from './palette.js?v=58';
export { COLORS };

const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0), tmpScale = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// merge a few primitives into one vertex-coloured geometry (one draw call)
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, color, m] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    tmpC.set(color);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(tmpC.r, tmpC.g, tmpC.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));

const DESKTOP_WATER = [176, 47, .85];
const PHONE_WATER = [120, 33, 1.24];
const WAKE_ROWS = 19;
const _fl = { x: 0, z: 0 };
// FIZZY GRANDE: the label that wraps the can everybody holds. Printed twice, so one side always faces you
const fizzLabels = {};
const fizzLabel = (color, flavour) => fizzLabels[flavour] ||= printLabel(color, flavour);
export const printLabel = (color, flavour) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'), type = (s, px, y, fill, sq = 1) => { g.save(); g.translate(0, y); g.scale(sq, 1); g.font = `900 ${px}px ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif`; g.lineWidth = px * .2; g.strokeStyle = '#23314f'; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  g.fillStyle = color; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const x of [0, 256]) {
    g.save(); g.beginPath(); g.rect(x, 0, 256, 256); g.clip(); g.translate(x + 128, 0);
    g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i * 83) % 250 - 125, (i * 57) % 250, 4 + (i * 7) % 11, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-128, 214); g.bezierCurveTo(-50, 170, 50, 250, 128, 200); g.lineTo(128, 256); g.lineTo(-128, 256); g.fill();
    g.rotate(-.1); type('FIZZY', 66, 66, '#fff', .84); type('GRANDE', 62, 132, '#fff36b', .68); g.rotate(.1);
    g.font = '900 27px system-ui, sans-serif'; g.fillStyle = '#23314f'; g.fillText(flavour, 0, 234);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
const softDot = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

// A camera-centred sky with a fixed sun bearing; a phone has it in the canyon only. Draw it
// after solid scenery so the sky shader only shades the exposed skyline.
// No scene colour capture, post stack or extra render targets.
function eveningSky(sky) {
  const mat = new THREE.ShaderMaterial({
    uniforms: sky,
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray; uniform float uDay, uPuffK, uT, uFine; uniform vec3 uZen, uMid, uHor, uPuff, uSunC, uSunV;
      float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ch(i), ch(i+vec2(1,0)), f.x), mix(ch(i+vec2(0,1)), ch(i+vec2(1,1)), f.x), f.y); }
      // clouds with an inside: walk up through a layer of them, and at each step ask how thick it is there and how thick
      // toward the sun. Flat underneath, heaped on top. (With the finishing pass only; without it they are the torn ones below.)
      float puffAt(vec2 a, float y) {
        float p = cn(a) * .54 + cn(a * 2.3 + 4. + y * .5) * .30 + cn(a * 5.9 + 9. - y) * .16;
        return smoothstep(0., .16, p - (.80 - uPuffK * .30) - .22 * y * y + .03) * smoothstep(0., .10, y);
      }
      vec3 heaps(vec3 c, vec3 dir, float h) {
        float r = distance(dir, uSunV); vec3 sun = uSunC * (.010 / (.02 + r*r*3.));
        if (h < .015) return c + sun;
        vec2 slope = dir.xz / (h + .30) * vec2(1.5, 2.0), to = normalize(uSunV.xz + 1e-4) * .16; float left = 1., glow = 0., at = ch(gl_FragCoord.xy * .37) / 12.;
        for (int i = 0; i < 12; i++) {
          float y = float(i) / 12. + at; vec2 a = slope * (1. + y * .30); a.x += uT * .008;
          float d = puffAt(a, y); if (d < .01) continue;
          float shade = puffAt(a + to, min(1., y + .22)), lit = (.42 + .58 * smoothstep(0., .75, y)) * (1. - .55 * shade), bit = 1. - exp(-d * 1.7);
          glow += left * bit * lit; left *= 1. - bit; if (left < .03) break;
        }
        float k = 1. - left, l = glow / max(k, .001);
        vec3 body = mix(uPuff * .62 + uMid * .26, uPuff * 1.18, smoothstep(.22, .62, l)) + uSunC * .10 * exp(-r * 2.6) * left * k * 4.;
        k *= smoothstep(.015, .14, h) * .95;
        return mix(c, body, k) + sun * (1. - .8 * k);
      }
      // the canyon's sky: the hour's three colours in long soft steps, and torn cloud, lit at its edges
      vec3 canyon(vec3 dir, float h) {
        vec3 c = mix(uHor, uMid, smoothstep(-.02,.24,h)); c = mix(c, uZen, smoothstep(.16,.68,h));
        vec2 a = dir.xz / (h + .30) * vec2(1.5,2.6); a.x += uT * .008;
        float p = cn(a) * .56 + cn(a * 2.1 + 4.) * .28 + cn(a * 4.7 + 9.) * .16;
        if (uFine > .5) return heaps(c, dir, h);
        float cover = .80 - uPuffK * .32, k = smoothstep(cover, cover + .07, p) * smoothstep(.0,.10,h);
        vec3 body = mix(uPuff, uPuff * .66 + uMid * .2, smoothstep(cover + .06, cover + .20, p));
        c = mix(c, body, k * .92);
        float r = distance(dir, uSunV);
        return c + uSunC * (.010 / (.02 + r*r*3.)) * (1. - .8 * k);
      }
      void main() {
        vec3 dir = normalize(ray);
        float h = dir.y;
        if (uDay > .5) { gl_FragColor = vec4(canyon(dir, h), 1.);
        #include <colorspace_fragment>
          return; }
        vec3 glow = vec3(1.,.51,.18);
        vec3 sky = mix(glow, vec3(.96,.24,.25), smoothstep(-.04,.125,h));
        sky = mix(sky, vec3(.25,.16,.43), smoothstep(.055,.25,h));
        sky = mix(sky, vec3(.034,.12,.34), smoothstep(.12,.58,h));
        float r = distance(dir, normalize(vec3(.103,.024,-1.)));
        sky += vec3(.95,.55,.16) * (.032 / (.04 + r*r*5.));
        sky = mix(sky, vec3(1.,.98,.73), 1. - smoothstep(.033,.035,r));
        // Long, fine cloud ribbons breaking up the glow above the hills.
        float streak = h + .018 * sin(dir.x*8. + dir.z*3.) + .009 * sin(dir.x*17.);
        float cloud = smoothstep(.002,.016,streak - .052) * (1.-smoothstep(.068,.073,streak));
        cloud += .55 * smoothstep(.11,.12,streak) * (1.-smoothstep(.12,.125,streak));
        sky = mix(sky, vec3(1.,.67,.38), cloud * smoothstep(.2,.8,sin(dir.x*10.+2.)) * .7);
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), mat);
  dome.renderOrder = 8;
  return dome;
}

// an arc a few centimetres wide that runs out to nothing at both ends
function streak() { const g = new THREE.RingGeometry(.985, 1, 30, 1, 0, 1.3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); if (r < .99) { const k = 1 - .045 * Math.sin(Math.PI * Math.atan2(p.getY(i), p.getX(i)) / 1.3); p.setXY(i, p.getX(i) / r * k, p.getY(i) / r * k); } } g.rotateX(-Math.PI / 2); return g; }

const OVER = 1.7;                          // m the lens goes up to see over somebody
const WHOLE = { x: 1, y: 1 };                // nothing in front of the picture
export class View {
  constructor(host) {
    this.host = host;
    this.eye = new Eye();                 // where we look from; with panes there is one each (panes.js)
    // A PHONE GETS A LIGHTER FRAME (v6). On the owner's phone the canvas went to the browser's
    // lost-context sad face a few seconds in: full-screen portrait at pixel ratio 2 with MSAA and
    // a 2048 shadow map is more GPU memory than a mobile browser tab is given. So a touch-first
    // device renders at ratio 1.15 at most, without MSAA or shadow maps.
    const phone = this.phone = matchMedia('(pointer: coarse)').matches;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: !phone, powerPreference: 'default' });
    if (!context || context.isContextLost()) throw Error('WebGL 2 is unavailable');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, context });

    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.15 : 2));
    // ...and if the context is lost anyway, ask for it back: without preventDefault the browser
    // never restores it and the race carries on behind a blank page. three rebuilds its own
    // state on restore.
    r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    r.domElement.addEventListener('webglcontextrestored', () => { this.lost = false; });
    // A mobile context must not allocate shadow-map/depth textures or PMREM cube targets.
    r.shadowMap.enabled = !phone;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    host.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.uDay = { value: 0 };             // 1 in the canyon: the light of the hour, not sunset
    this.yaw = 0;                         // where the solo camera faces; main.js turns the stick by it
    this.wet = 0;
    this.camera.position.set(0, 16, 14);
    this.focus.set(0, 0, -CLASSIC.START_S);
    this.shakeOn = true;                  // the player's, from the options (v18)
    this.shake = 0; this.kick = 0; this.fov0 = 45; this.winT = 0; this.confT = 0;
    // the finishing pass (v15): desktop only, and it steps aside if the frame rate cannot carry it
    this.post = !phone && new URLSearchParams(location.search).get('post') !== '0' ? createPost(r, { mobile: false }) : null;
    this.punch = 0; this.bars = 0; this.ease = new Ease(phone); this.ease.done = /[?&]post=1/.test(location.search); this.ratio0 = r.getPixelRatio();
    this.sunDir = new THREE.Vector3(4, 17, -32).normalize();

    // sky: a vertical ramp, pale at the horizon
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#68a6ca'); grad.addColorStop(0.42, '#acd0df'); grad.addColorStop(0.6, '#ffe7b6'); grad.addColorStop(1, '#c6bda8');
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.skyTex = sky;
    const c0 = () => ({ value: new THREE.Color() });
    this.skyU = { uDay: this.uDay, uZen: c0(), uMid: c0(), uHor: c0(), uPuff: c0(), uSunC: c0(), uPuffK: { value: 0 }, uFine: { value: 0 }, uT: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) } };
    this.skyDome = eveningSky(this.skyU); this.skyDome.visible = !phone;
    this.scene.add(this.skyDome);
    this.scene.fog = new THREE.Fog('#cceef9', 42, 170);
    if (!phone) {
      this.scene.background = null;
      // A low-resolution, directional environment for vinyl and wet rock.
      const dusk = g.createLinearGradient(0, 0, 0, c.height);
      dusk.addColorStop(0, '#5064b4'); dusk.addColorStop(.4, '#a399d6');
      dusk.addColorStop(.49, '#ffc58f'); dusk.addColorStop(.55, '#805696');
      dusk.addColorStop(1, '#295875');
      g.fillStyle = dusk; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff6db'; g.fillRect(54, 51, 35, 9);
      const env = new THREE.CanvasTexture(c); env.colorSpace = THREE.SRGBColorSpace; env.mapping = THREE.EquirectangularReflectionMapping;
      this.scene.environment = env; this.scene.environmentIntensity = .65;
    }

    this.hemi = phone ? new THREE.HemisphereLight('#e2eaf5', '#d2a787', 1.05)
      : new THREE.HemisphereLight('#ccdafe', '#e7a497', 1.31);
    this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(phone ? '#ffe3b0' : '#ffc076', phone ? 2.48 : 3.17);
    sun.castShadow = true;
    sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = .1;      // under .1 the sun drew stripes down everything round that it only just grazed
    this.scene.add(sun, sun.target);

    this.weather = new Weather(this);
    this.course = new THREE.Group();     // rebuilt per sim
    // what the podium's numbers are painted with is here from the start, out of sight, so that its shader is too
    this.podiumInk = new THREE.MeshBasicMaterial({ transparent: true, map: new THREE.DataTexture(new Uint8Array(4), 1, 1) }); const ink = new THREE.Mesh(new THREE.PlaneGeometry(), this.podiumInk); ink.visible = false; this.scene.add(ink);
    this.scene.add(this.course);
    this.sprayScale = { value: 1 };
    this._water();
    this._particles();
    this._fx();
    this.panes = new Panes(this);           // idle unless two or more people are in the canyon
    this.resize();
  }

  // a raft with three steps, built once where the race finished, facing the camera
  _podium(sim) {
    if (this.podium) return this.podium;
    const R = sim.river, W = sim.water, win = sim.standings()[0].rider.translation();   // the rider: a winner can finish swimming, with no tube
    const z = Math.min(win.z, -R.LENGTH) - 4, x = R.cx(-z), y = W.height(x, z) + .1;
    const g = new THREE.Group(), L = [], put = (geo, c, px = 0, py = 0, pz = 0) => L.push([geo.translate(px, py, pz), c]);
    // a pool ring as big as a boat, a deck across it, and three tubs to stand on
    for (let i = 0; i < 16; i++) put(new THREE.TorusGeometry(3.45, .46, 8, 3, Math.PI / 8).rotateZ(i * Math.PI / 8).rotateX(Math.PI / 2), i % 2 ? '#fff8ec' : '#ff5fa2', 0, .16);
    for (let i = -5; i < 5; i++) { const at = (i + .5) * .62, half = Math.sqrt(3.3 * 3.3 - at * at); put(new THREE.BoxGeometry(half * 2, .16, .56), i % 2 ? '#e9bd83' : '#dba868', 0, .24, at); }
    const steps = [[0, 1.35, '#ffd24a', '#ff9d2e'], [1.75, .95, '#e9f1f8', '#7f93ad'], [-1.75, .65, '#f0a873', '#b9602f']], spots = [], digits = [];     // seen from downstream, +x is on the left: second left, third right
    for (const [sx, h, c] of steps) {
      put(new THREE.CylinderGeometry(.82, .9, h, 24), c, sx, .3 + h / 2); put(new THREE.TorusGeometry(.84, .1, 8, 24).rotateX(Math.PI / 2), '#ffffff', sx, .3 + h); put(new THREE.TorusGeometry(.92, .07, 6, 24).rotateX(Math.PI / 2), '#ffffff', sx, .36);
      spots.push(new THREE.Vector3(x + sx, y + .28 + h + .55, z));
    }
    const all = new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 })); all.castShadow = all.receiveShadow = true; g.add(all);
    // the numbers, painted on the front of each: one sheet for the three
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const p = cv.getContext('2d'); p.font = '900 108px Fredoka, ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round';
    steps.forEach(([sx, h, , dark], k) => {
      p.lineWidth = 22; p.strokeStyle = '#1b1440'; p.strokeText(k + 1, 64 + 128 * k, 70); p.fillStyle = '#fff'; p.fillText(k + 1, 64 + 128 * k, 70);
      const n = Math.min(.8, h * .92), geo = new THREE.CylinderGeometry(.875, .895, n, 10, 1, true, Math.PI - n * .56, n * 1.12), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / 3);
      digits.push(geo.translate(sx, .34 + h * .5, 0));
    });
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    for (const d of digits) g.add(new THREE.Mesh(d, this.podiumInk));
    this.podiumInk.map?.dispose(); this.podiumInk.map = tx; this.podiumInk.needsUpdate = true;
    g.position.set(x, y, z); this.scene.add(g);
    const face = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);   // a rider's front is downstream: the camera is there
    return this.podium = { g, spots, face, look: { x, y: y + 1.6, z } };
  }

  // what a slow machine gives up, in order (ease.js). Whoever turned the finishing pass off by hand keeps it off
  _eased() {
    const now = this.ease.now, r = this.renderer, k = this.ratio0 * now.res;
    if (this.post) { this.post.fine = !!now.fine; this.post.on = this.wantsPost !== false && !!now.post; }
    if (Math.abs(r.getPixelRatio() - k) > .01) { r.setPixelRatio(k); this.resize(); }
  }
  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h);
    if (this.post) this.post.resize();
    this.camera.aspect = w / h;
    this.sprayScale.value = h * this.renderer.getPixelRatio();
    this.camera.fov = this.fov0 = w < h ? 62 : 45;
    // Keep the pale sky gradient on the horizon when switching orientation.
    const sky = this.skyTex;
    if (sky) {
      sky.repeat.y = w < h ? 1.24 : 1.46;
      sky.offset.y = 1 - sky.repeat.y;
    }
    this.camera.updateProjectionMatrix();
    this.panes?.resize();
  }

  // ── water ────────────────────────────────────────────────────────────────
  _water() {
    // Same visible reach; fewer CPU water samples and vertex uploads on phones.
    const [W_ROWS, W_COLS, W_STEP] = this.waterGrid = this.phone ? PHONE_WATER : DESKTOP_WATER;
    const n = W_ROWS * W_COLS;
    const geo = new THREE.BufferGeometry();
    this.wPos = new Float32Array(n * 3); this.wCol = new Float32Array(n * 3); this.wNor = new Float32Array(n * 3);
    this.wFoam = new Float32Array(n); this.wFlow = new Float32Array(n * 2); this.wLean = new Float32Array(n * 2);
    geo.setAttribute('position', new THREE.BufferAttribute(this.wPos, 3).setUsage(THREE.DynamicDrawUsage));
    if (!this.phone) geo.setAttribute('normal', new THREE.BufferAttribute(this.wNor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.wCol, 3).setUsage(THREE.DynamicDrawUsage));
    if (!this.phone) {
      geo.setAttribute('aFoam', new THREE.BufferAttribute(this.wFoam, 1).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('aFlow', new THREE.BufferAttribute(this.wFlow, 2).setUsage(THREE.DynamicDrawUsage));
    }
    const idx = [];
    for (let r = 0; r < W_ROWS - 1; r++) for (let c = 0; c < W_COLS - 1; c++) {
      const a = r * W_COLS + c, b = a + 1, e = a + W_COLS, f = e + 1;
      idx.push(a, b, e, b, f, e);
    }
    geo.setIndex(idx);
    const mat = this.phone
      ? new THREE.MeshBasicMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.93, roughness: 0.19, metalness: 0.0 });
    const uTime = this.wTime = { value: 0 };
    if (!this.phone) mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime; sh.uniforms.uDay = this.uDay;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFoam;\nattribute vec2 aFlow;\nvarying float vFoam;\nvarying vec2 vFlow;\nvarying vec3 vWp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoam = aFoam; vFlow = aFlow; vWp = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uTime, uDay; varying float vFoam; varying vec2 vFlow; varying vec3 vWp;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .6 + vn(p * 2.13 + 3.1) * .3 + vn(p * 4.7 + 1.7) * .1; }
// a pattern CARRIED by the current: two copies, each reset before it smears, cross-faded
float flowN(vec2 uv, vec2 fl, vec2 sc){
  float p1 = fract(uTime * .3), p2 = fract(uTime * .3 + .5);
  float a = fbm((uv - fl * p1 * 1.8) * sc), b = fbm((uv - fl * p2 * 1.8) * sc + 5.7);
  return mix(a, b, abs(1. - 2. * p1));
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
// Long turquoise seams mark fast tongues. A broken pale edge outlines each
// crest. Reuse those two samples for the broken line of sunset across
// the river instead of adding another octave or a reflection pass.
float wSpeed = smoothstep(2., 11., length(vFlow));
float wN = flowN(vWp.xz, vFlow, vec2(1.32, 1.18));
float wS = flowN(vWp.xz, vFlow, vec2(2.6, mix(.85,.28,wSpeed)));
// The shoulder goes translucent jade before a crest turns white. Break
// each boundary twice with the moving flow field; avoid a solid foam mask.
float wPressure = smoothstep(.09,.65,vFoam);
float wBreak = vFoam * .58 + wN * .61 + wS * .39;
float wFoam = smoothstep(.765,mix(.844,.93,uDay),wBreak);
float wLace = smoothstep(.645,.765,wBreak);
float wThreads = 1.-smoothstep(.007,.032,abs(wBreak-.711));
float wBubbles = smoothstep(.42,.66,wS) * wThreads * (.3+.7*wPressure);
float wGlint = smoothstep(.68, .79, wS) * smoothstep(.36,.65,wN);
vec3 wRay = normalize(vWp - cameraPosition);
float wPath = abs(wRay.x + .103 * wRay.z + (wN-.5)*.24);
float wGold = (1.-smoothstep(.028,.29,wPath)) * smoothstep(.04,.94,-wRay.z);
float wSpark = smoothstep(.60,.71,wN * .74 + wS * .26);
vec3 wWater = diffuseColor.rgb * (.78 + wS * .38);
wWater += vec3(.01, .16, .14) * smoothstep(.55,.74,wS) * wSpeed;
wWater += vec3(.025,.19,.22) * wLace + wGlint * .44;
wWater += vec3(.035,.38,.32) * wPressure + vec3(.28,.65,.71) * wBubbles;
// Whitewater is not white paint: it is a heap of bubbles, blue in its hollows.
float wHeap = fbm(vWp.xz * vec2(3.1,2.6) - vFlow * uTime * .12) * .55 + wS * .45;
vec3 wWhite = mix(vec3(.74, .94, 1.), mix(vec3(.40,.66,.74), vec3(1.), smoothstep(.28,.62,wHeap)), uDay);
wWater = mix(wWater, wWater * vec3(.62,.86,.72), uDay * (1.-wPressure));
diffuseColor.rgb = mix(wWater, wWhite, wFoam);
diffuseColor.a = mix(diffuseColor.a, 1., wFoam);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float wFres = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 3.);
// Small ripples disturb the specular streak but never move wave geometry.
normal = normalize(normal + vec3(wS - .5, wN - .5, 0.) * (.32 * (1.-wFoam)));
wGold *= 1. - uDay;
normal = normalize(normal + uDay * wFoam * vec3(dFdx(wHeap), dFdy(wHeap), 0.) * -5.);
vec3 wSky = mix(mix(vec3(.47,.37,.73),vec3(.50,.74,.90),uDay),vec3(1.,.36,.1),wGold);
diffuseColor.rgb = mix(diffuseColor.rgb, wSky, wFres * .52 * (1.-wFoam));
totalEmissiveRadiance += vec3(1.,.41,.10) * wGold * (.035 + wFres * .34 + wSpark * (.86 + wFres)) * (1.-wFoam);
// Backscatter on crests so foam is still readable in a rider's shadow.
totalEmissiveRadiance += vec3(.16,.27,.32) * (wFoam + wBubbles * .6) * (1. - .55 * uDay);
roughnessFactor = mix(.17 + .13*wS, .95, wFoam);`);
    };
    this.water = new THREE.Mesh(geo, mat);
    this.water.frustumCulled = false;
    this.water.receiveShadow = true;
    this.scene.add(this.water);
    this.cShallow = new THREE.Color('#32ecca'); this.cDeep = new THREE.Color('#0461af');
  }

  _updateWater(t, dt = 0) {
    if (this.white) { this.white.update(t, dt); return; }       // the canyon draws its own
    const R = this.sim.river;
    const [W_ROWS, W_COLS] = this.waterGrid, W_STEP = this.waterGrid[2] * (R.canyon ? .7 : 1);   // shorter sight lines, finer water
    const W = this.sim.water;
    const s0 = Math.floor((-(this.sheetZ ?? this.camera.position.z) - 10) / W_STEP) * W_STEP;
    const P = this.wPos, C = this.wCol, N = this.wNor, F = this.wFoam, FL = this.wFlow, sh = this.cShallow, dp = this.cDeep;
    let k = 0, i = 0;
    for (let r = 0; r < W_ROWS; r++) {
      const s = s0 + r * W_STEP, c0 = R.cx(s), hw = R.halfW(s) + 1.5, rp = R.rapid(s), sl = R.slope(s), base = R.surfY(s), slackScale = R.speed(s) * .45, lean = R.tilt(s);
      for (let c = 0; c < W_COLS; c++, i++, k += 3) {
        const f = c / (W_COLS - 1) * 2 - 1, x = c0 + f * hw, z = -s;
        const y = W.height(x, z), wv = y - base - lean * f * hw;
        P[k] = x; P[k + 1] = y; P[k + 2] = z;
        W.flow(x, z, _fl);
        FL[i * 2] = _fl.x; FL[i * 2 + 1] = _fl.z;
        const edge = f * f;
        // white where it breaks: the top of a haystack, a chute, the bank
        let foam = rp * 0.12 + Math.max(0, wv - 0.22) * 1.5 + Math.max(0, wv) * 0.5 * rp + Math.max(0, sl - 0.1) * 1.6 + Math.max(0, edge - 0.8) * 1.4;
        foam += Math.max(0, -wv - 0.25) * 0.9;                  // the lip of a whirlpool
        if (!this.phone) foam += Math.abs(y - R.waterY(x, z, t)) * 1.5;                       // rock pillows, holes, the ring off a splash
        if (_fl.z > 0.2 && edge < 0.8) foam += 0.5;             // the pile of a hole: all of it white
        // glassy green on a tongue and a crest's shoulder, dark in the trough behind it
        // and a pool — slack water behind a boulder or off the fast line — is deep and dark
        const slack = edge < 0.75 ? Math.max(0, 1 - Math.hypot(_fl.x, _fl.z) / slackScale) : 0;
        F[i] = Math.min(0.92, foam * (1 - 0.6 * slack));
        const d = clamp(.94 - edge * .94 - wv * .87 + slack * .4, 0, 1);
        C[k] = sh.r + (dp.r - sh.r) * d; C[k + 1] = sh.g + (dp.g - sh.g) * d; C[k + 2] = sh.b + (dp.b - sh.b) * d;
        if (this.phone) {
          const face = 0.83 + 0.17 * Math.cos(s * 1.2 - t * 2.8 + x * 1.1), white = Math.max(0, F[i] - .15) * .78;
          C[k] = C[k] * face * (1-white) + white *.76;
          C[k+1] = C[k+1] * face * (1-white) + white *.94;
          C[k+2] = C[k+2] * face * (1-white) + white;
        }
      }
    }
    if (this.phone) {
      const g = this.water.geometry.attributes;
      g.position.needsUpdate = g.color.needsUpdate = true;
      return;
    }
    // Eddy lines: where fast water runs beside slow water it tears into foam.
    // And crests PINCH: a real wave is sharper than a sine because the water
    // gathers toward its top, so each vertex leans uphill — that lean is what
    // makes a haystack stand up instead of lying there like a blanket.
    for (let r = 1; r < W_ROWS - 1; r++) {
      const base = R.surfY(s0 + r * W_STEP);
      for (let c = 1; c < W_COLS - 1; c++) {
        const j = r * W_COLS + c, k3 = j * 3;
        const shear = Math.abs(FL[(j + 1) * 2 + 1] - FL[(j - 1) * 2 + 1]) + 0.5 * Math.abs(FL[(j + W_COLS) * 2 + 1] - FL[(j - W_COLS) * 2 + 1]);
        if (shear > 1.3) F[j] = Math.min(0.92, F[j] + (shear - 1.3) * 0.22);
        const up = P[k3 + 1] - base;
        if (up > -0.05) {
          const gx = (P[k3 + 4] - P[k3 - 2]) / ((P[k3 + 3] - P[k3 - 3]) || 1);
          const gz = (P[k3 - W_COLS * 3 + 1] - P[k3 + W_COLS * 3 + 1]) / (2 * W_STEP) + R.slope(s0 + r * W_STEP);
          const q = Math.min(1, up + 0.05) * 0.85;
          this.wLean[j * 2] = Math.max(-0.4, Math.min(0.4, gx * q));
          this.wLean[j * 2 + 1] = Math.max(-0.4, Math.min(0.4, gz * q)) - Math.max(0, up - 0.3) * 0.3;   // and the top is carried downstream
        } else this.wLean[j * 2] = this.wLean[j * 2 + 1] = 0;
      }
    }
    for (let j = 0, n = W_ROWS * W_COLS; j < n; j++) { P[j * 3] += this.wLean[j * 2]; P[j * 3 + 2] += this.wLean[j * 2 + 1]; }
    // smooth normals straight off the grid
    for (let r = 0; r < W_ROWS; r++) for (let c = 0; c < W_COLS; c++) {
      const j = (r * W_COLS + c) * 3;
      const a = (r * W_COLS + Math.max(0, c - 1)) * 3, b = (r * W_COLS + Math.min(W_COLS - 1, c + 1)) * 3;
      const u = (Math.max(0, r - 1) * W_COLS + c) * 3, d = (Math.min(W_ROWS - 1, r + 1) * W_COLS + c) * 3;
      const nx = -(P[b + 1] - P[a + 1]) / (P[b] - P[a] || 1), nz = -(P[d + 1] - P[u + 1]) / (P[d + 2] - P[u + 2] || -1);
      const l = 1 / Math.hypot(nx, 1, nz);
      N[j] = nx * l; N[j + 1] = l; N[j + 2] = nz * l;
    }
    const g = this.water.geometry.attributes;
    g.position.needsUpdate = g.color.needsUpdate = g.normal.needsUpdate = g.aFoam.needsUpdate = g.aFlow.needsUpdate = true;
    this.wTime.value = t;
  }

  // ── splash particles ─────────────────────────────────────────────────────
  _particles() {
    const N = this.pN = this.phone ? 164 : 520;
    this.pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
    this.pMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
    this.pMesh.frustumCulled = false;
    this.pData = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: 0, tint: new THREE.Color() }));
    this.pNext = 0;
    this.scene.add(this.pMesh);
  }
  burst(x, y, z, n, speed, size, color = '#ffffff', up = 1) {
    tmpC.set(color);
    if (this.white && Math.min(tmpC.r, tmpC.g, tmpC.b) > .4) { this.white.burst(x, y, z, n, speed * Math.sqrt(up)); return; }
    n = this.phone ? Math.max(1, Math.ceil(n * .58)) : n;
    for (let i = 0; i < n; i++) {
      const j = this.pNext = (this.pNext + 1) % this.pN, p = this.pData[j];
      const a = Math.random() * 6.283, h = Math.random();
      p.x = x; p.y = y; p.z = z;
      p.vx = Math.cos(a) * speed * (0.3 + h); p.vz = Math.sin(a) * speed * (0.3 + h);
      p.vy = speed * (0.8 + Math.random()) * up;
      p.life = 0.5 + Math.random() * 0.5; p.size = size * (0.6 + Math.random() * 0.8);
      p.tint.copy(tmpC);
    }
  }
  _updateParticles(dt) {
    // Pack the active droplets. No zero-sized triangles for idle pool slots.
    let live = 0;
    for (let j = 0; j < this.pN; j++) {
      const p = this.pData[j];
      if (p.life > 0) {
        p.life -= dt; p.vy -= 20 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        let s = p.life > 0 ? p.size * Math.min(1, p.life * 3) : 0;
        if (this.chasing) {                 // with the lens on the water a drop is a drop, not a snowball
          const c = this.camera.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
          s *= .3 + .7 * clamp((d - 3) / 16, 0, 1); if (d < 1.4) s = 0;
        }
        if (this.white) s *= .6;
        const stretch = Math.min(2.1, 1 + Math.abs(p.vy) * .1);
        tmpM.makeScale(s, s * stretch, s).setPosition(p.x, p.y, p.z);
        this.pMesh.setColorAt(live, p.tint);
        this.pMesh.setMatrixAt(live++, tmpM);
      }
    }
    this.pMesh.count = live;
    this.pMesh.instanceMatrix.needsUpdate = this.pMesh.instanceColor.needsUpdate = true;
  }

  // ── mist, foam on the water, shock rings ─────────────────────────────────
  _fx() {
    const dot = softDot();
    const M = this.mN = this.phone ? 130 : 360, g = new THREE.BufferGeometry();
    this.mPos = new Float32Array(M * 3).fill(-999); this.mCol = new Float32Array(M * 4).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(this.mPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.mCol, 4));
    this.mist = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true }));
    this.mist.frustumCulled = false;
    this.mData = Array.from({ length: M }, () => ({ vx: 0, vy: 0, vz: 0, life: 0, max: 1, a: 0.5 }));
    this.mNext = 0;
    this.scene.add(this.mist);

    const F = this.fN = this.phone ? 120 : 260;
    const fg = this.phone ? new THREE.CircleGeometry(1, 10) : new THREE.PlaneGeometry(2, 2);
    fg.rotateX(-Math.PI / 2);
    const suds = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
    if (!this.phone) {
      // A tiny procedurally stippled foam patch replaces the stack of flat
      // white discs. One mask shared by every wake and rock eddy.
      const cv = document.createElement('canvas'); cv.width = cv.height = 96;
      const ctx = cv.getContext('2d');
      let state = 47;
      const next = () => (state = state * 16807 % 2147483647) / 2147483647;
      for (let i=0; i<96; i++) {
        const a = i * 2.4, radius = Math.sqrt(next()) * 38;
        ctx.beginPath();
        ctx.arc(48 + Math.cos(a)*radius, 48 + Math.sin(a)*radius, 1 + next() * (10-radius*.17), 0, Math.PI*2);
        ctx.fillStyle = 'rgba(255,255,255,.82)';
        if (i%3) ctx.fill(); else { ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); }
      }
      suds.map = new THREE.CanvasTexture(cv);
      suds.opacity = .76;
    }
    this.foam = new THREE.InstancedMesh(fg, suds, F);
    this.foam.frustumCulled = false; this.foam.renderOrder = 1;
    this.fData = Array.from({ length: F }, () => ({ x: 0, z: 0, vx: 0, vz: 0, life: 0, max: 1, size: 0 }));
    this.fNext = 0;
    this.scene.add(this.foam);

    this.rings = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { life: 0, max: 1, r: 1 };
      this.scene.add(m);
      return m;
    });
    // Four reusable low-poly crowns, only submitted on heavy contact.
    // The base vanishes into the water while the broken rim flares out.
    this.crowns = [];
    if (!this.phone) {
      const positions = [], colors = [], indices = [];
      for (let j=0; j<48; j++) {
        const a = j*Math.PI/24, x = Math.cos(a), z = Math.sin(a);
        const h = .46 + .25*Math.sin(a*7) + .16*Math.cos(a*13);
        positions.push(.7*x,-.23,.7*z, x,h,z);
        colors.push(.06,.68,.85,.16, 1,1,1,.95);
        const k = j*2, next=(k+2)%96;
        indices.push(k,next,k+1, k+1,next,next+1);
      }
      const crest = new THREE.BufferGeometry();
      crest.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      crest.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
      crest.setIndex(indices);
      for (let i=0; i<4; i++) {
        const m = new THREE.Mesh(crest, new THREE.MeshBasicMaterial({
          vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
        }));
        m.renderOrder = 3; m.visible = false;
        this.scene.add(m);
        this.crowns.push(m);
      }
    }
    this.crownIndex = 0;
    this.rNext = 0;
    this.emitT = 0;
  }
  puff(x, y, z, n, spread, rise, alpha = 0.5, life = 1.2) {
    if (this.white) { for (let i = 0; i < n; i += 3) this.white.mist(x + (Math.random() - .5) * spread, y, z + (Math.random() - .5) * spread, spread * (.7 + .5 * Math.random()), alpha * .3, 0, rise * .4, 0, life * 1.4); return; }
    for (let i = 0; i < n; i++) {
      const j = this.mNext = (this.mNext + 1) % this.mN, d = this.mData[j];
      this.mPos[j * 3] = x + (Math.random() - 0.5) * spread; this.mPos[j * 3 + 1] = y + Math.random() * 0.4; this.mPos[j * 3 + 2] = z + (Math.random() - 0.5) * spread;
      d.vx = (Math.random() - 0.5) * spread * 0.6; d.vz = (Math.random() - 0.5) * spread * 0.6; d.vy = rise * (0.5 + Math.random());
      d.life = d.max = life * (0.6 + Math.random() * 0.8); d.a = alpha;
    }
  }
  fleck(x, z, size, life = 1.1, vx = 0, vz = 0) {
    if (this.white) return;                                     // the sim's own foam is already there
    const j = this.fNext = (this.fNext + 1) % this.fN, d = this.fData[j];
    d.x = x; d.z = z; d.vx = vx; d.vz = vz; d.size = size; d.life = d.max = life;
  }
  ring(x, y, z, r, life = 0.6, color = '#ffffff') {
    if (this.white && color === '#ffffff') { this.white.ring(x, z, r, life); return; }
    const m = this.rings[this.rNext = (this.rNext + 1) % this.rings.length];
    m.position.set(x, y, z); m.material.color.set(color); m.visible = true;
    m.userData.life = m.userData.max = life; m.userData.r = r;
  }
  _crown(x, z, power) {
    if (this.white && power >= .15 && Math.abs(z - this.focus.z) < 38) { this.white.crown(x, z, power); return; }
    if (!this.crowns.length || power < .15 || Math.abs(z-this.focus.z)>38) return;
    const m = this.crowns[this.crownIndex++ % this.crowns.length];
    m.position.set(x, this.sim.water.height(x,z), z);
    m.rotation.y = x+z;
    m.userData.power = power; m.userData.age = 0;
    m.visible = true;
  }
  _updateFx(dt, t) {
    const R = this.sim.river;
    const W = this.sim.water;
    for (let j = 0; j < this.mN; j++) {
      const d = this.mData[j];
      if (d.life <= 0) { this.mCol[j * 4 + 3] = 0; continue; }
      d.life -= dt;
      this.mPos[j * 3] += d.vx * dt; this.mPos[j * 3 + 1] += d.vy * dt; this.mPos[j * 3 + 2] += d.vz * dt;
      d.vy *= 1 - dt * 0.8;
      const k = d.life / d.max;
      this.mCol[j * 4 + 3] = d.life > 0 ? d.a * Math.sin(Math.PI * Math.min(1, k * 1.25)) : 0;
      // on the water a puff at the lens is a white wall, and it hides everybody's face
      if (this.chasing) { const c = this.camera.position; this.mCol[j * 4 + 3] *= clamp((Math.hypot(this.mPos[j * 3] - c.x, this.mPos[j * 3 + 2] - c.z) - 4) / 10, .06, 1); }
    }
    this.mist.geometry.attributes.position.needsUpdate = this.mist.geometry.attributes.color.needsUpdate = true;
    let activeFoam = 0;
    for (let j = 0; j < this.fN; j++) {
      const d = this.fData[j];
      if (d.life > 0) {
        d.life -= dt;
        W.flow(d.x, d.z, _fl);
        d.x += (d.vx + _fl.x * 0.9) * dt; d.z += (d.vz + _fl.z * 0.9) * dt;
        d.vx *= 1 - dt * 2; d.vz *= 1 - dt * 2;
        const k = Math.max(0, d.life / d.max), sc = d.size * (0.35 + 0.65 * Math.sin(Math.PI * Math.sqrt(k)));
        // Flow stretches foam into streaks rather than a trail of flat discs.
        tmpQ.setFromAxisAngle(UP, Math.atan2(_fl.x, _fl.z));
        tmpM.compose(tmp.set(d.x, W.height(d.x, d.z) + .065, d.z), tmpQ, tmpScale.set(sc * .55, 1, sc * 1.24));
        this.foam.setMatrixAt(activeFoam++, tmpM);
      }
    }
    this.foam.count = activeFoam;
    this.foam.instanceMatrix.needsUpdate = true;
    for (const m of this.rings) {
      const u = m.userData;
      if (u.life <= 0) { m.visible = false; continue; }
      u.life -= dt;
      const k = 1 - Math.max(0, u.life / u.max), r = u.r * (0.15 + 0.85 * Math.sqrt(k));
      m.scale.set(r, r, 1); m.material.opacity = 0.8 * (1 - k);
    }
    for (const m of this.crowns) if (m.visible) {
      const d = m.userData, k = (d.age += dt) / (.32 + d.power*.16);
      if (k >= 1) { m.visible = false; continue; }
      const r = .69 + Math.sqrt(k) * (1.1 + d.power*.85);
      m.scale.set(r, .12 + Math.sin(Math.PI * Math.sqrt(k)) * (1.2 + d.power), r);
      m.material.opacity = .94 * (1-k*k);
    }
    if (this.white) { this.white.updateAir(dt); return; }
    // standing spray: the foot of every drop, and the white water of a rapid
    this.emitT += dt;
    while (this.emitT > 0.033) {
      this.emitT -= 0.033;
      const fs = -this.focus.z;
      for (const [d, h] of R.DROPS) {
        if (d < fs - 30 || d > fs + 90) continue;
        const s = d + 2 + Math.random() * 3, u = (Math.random() * 2 - 1) * (R.halfW(s) - 0.5);
        this.puff(R.cx(s) + u, R.surfY(s) + 0.1, -s, 2, 1.8, 1.8 + h * 0.6, 0.45, 1.8);
        if (Math.random() < 0.5) this.burst(R.cx(s) + u, R.surfY(s) + 0.1, -s, 1, 1.8 + h * 0.4, 0.09);
        if (Math.random() < 0.6) this.fleck(R.cx(s + 2) + u, -(s + 2), 0.35 + Math.random() * 0.5, 2.2);
      }
      for (let n = 0; n < 2; n++) {
        const s = fs - 14 + Math.random() * 80, rp = R.rapid(s);
        if (Math.random() > rp * 0.8) continue;
        const u = (Math.random() * 2 - 1) * (R.halfW(s) - 0.6), x = R.cx(s) + u;
        if (Math.random() < 0.5) this.puff(x, W.height(x, -s) + 0.1, -s, 1, 0.8, 0.9, 0.22, 0.9);
        else this.fleck(x, -s, 0.25 + Math.random() * 0.4, 1.4);
      }
      for (const f of this.sideFalls) {                        // where a fall meets the river
        if (f.s < fs - 15 || f.s > fs + 70) continue;
        this.puff(f.x, R.surfY(f.s) + .3, -f.s + (Math.random() - .5) * f.w, 1, 1.4, 2, .34, 1.8);
      }
      if (R.canyon) for (const f of R.TRAINS) {                // canyon crests are torn off in sheets
        if (f.s + f.n * f.L < fs - 6 || f.s > fs + 55) continue;
        const i = Math.random() * f.n | 0, s = f.s + i * f.L + (Math.random() - .5), x = R.cx(s) + f.u + (Math.random() * 2 - 1) * f.w * .8, y = W.height(x, -s);
        this.burst(x, y + .1, -s, 3, 2.4 + f.A, .085); this.puff(x, y + .2, -s, 1, 1, 1.6, .26, .9);
      }
      for (const f of R.HOLES) {                              // a hole throws spray off its pile, all the time
        if (f.s < fs - 20 || f.s > fs + 80) continue;
        const u = f.u + (Math.random() * 2 - 1) * f.w * 0.9, s = f.s + 2 + Math.random() * 1.8, x = R.cx(s) + u, y = W.height(x, -s);
        this.puff(x, y + 0.1, -s, 1, 1.2, 1.3 * f.k, 0.4, 1.2);
        if (Math.random() < 0.7) this.burst(x, y + 0.15, -s, 1, 2.6 * f.k, 0.08);
        if (Math.random() < 0.5) this.fleck(x, -(s + 1.5), 0.3 + Math.random() * 0.4, 2);
      }
      for (const f of R.LEDGES) {                             // a ledge is white from bank to bank, except its gap
        if (f.s < fs - 20 || f.s > fs + 80) continue;
        for (let n = 0; n < 3; n++) {
          const hw = R.halfW(f.s), u = (Math.random() * 2 - 1) * hw * 0.85;
          if (Math.abs(u - f.gu) < f.gw) continue;
          const s = f.s + 2 + Math.random() * 1.8, x = R.cx(s) + u, y = W.height(x, -s);
          this.puff(x, y + 0.1, -s, 1, 1.1, 1.1 * f.k, 0.4, 1.2);
          if (Math.random() < 0.6) this.burst(x, y + 0.15, -s, 1, 2.2 * f.k, 0.08);
          if (Math.random() < 0.4) this.fleck(x, -(s + 1.5), 0.3 + Math.random() * 0.4, 2);
        }
      }
      for (const f of R.BOILS) {                              // a boil carries its foam outward in a ring
        if (f.s < fs - 20 || f.s > fs + 80 || Math.random() > 0.5) continue;
        const a = Math.random() * 6.283, d = f.r * (0.3 + Math.random() * 0.5);
        this.fleck(f.x + Math.cos(a) * d, -f.s + Math.sin(a) * d, 0.2 + Math.random() * 0.3, 1.8);
      }
      for (const f of R.TRAINS) {                             // and the tops of the haystacks blow off
        if (f.s < fs - 20 || f.s > fs + 80 || Math.random() > 0.8) continue;
        const i = Math.random() * f.n | 0, s = f.s + i * f.L + (Math.random() - 0.5) * 0.8, x = R.cx(s) + f.u + (Math.random() * 2 - 1) * f.w * 0.7, y = W.height(x, -s);
        if (y - R.surfY(s) < 0.3) continue;
        this.burst(x, y + 0.05, -s, 1, 1.6 + f.A, 0.07);
        if (Math.random() < 0.4) this.puff(x, y + 0.1, -s, 1, 0.8, 0.9, 0.25, 0.8);
      }
      for (const k of this.sim.rocks) {                       // every rock trails foam down its eddy line
        if (k.s < fs - 12 || k.s > fs + 70 || Math.random() > 0.12) continue;
        const sd = Math.random() < 0.5 ? -1 : 1;
        this.fleck(k.x + sd * k.r * 0.95, k.z - k.r * 0.4, 0.2 + Math.random() * 0.3, 1.6);
      }
    }
  }

  // ── the course: terrain, rocks, trees, arches, mines, crates, tubers ─────
  // a level can bring a drawing of its own (LOOKS.md): it is fetched before its river is shown
  lookReady(R) { return lookReady(R); }
  fetchLook(R) { return fetchLook(R); }
  setSim(sim) {
    const R = sim.river;
    this.levelLook?.free(); this.levelLook = null;
    this.sim = sim;
    this.panes?.begin(sim); this.cold = true; this.warming = false; this._last = 0; if (this.ease.begin()) this._eased(); this.cut = false;
    const dam = R.GATES.length > 0;
    if (this.phone) {
      this.scene.fog.color.set(dam ? '#d9e7f2' : '#cceef9');
      this.cShallow.set(dam ? '#73dbc9' : '#58c9ad');
      this.cDeep.set(dam ? '#284d79' : '#1f6475');
      this.scene.fog.near = 42; this.scene.fog.far = 170; this.renderer.toneMappingExposure = 1.08;
      this.skyDome.visible = !!R.canyon; this.scene.background = R.canyon ? null : this.skyTex;
    } else {
      this.scene.fog.color.set(dam ? '#f6b6b5' : '#ffba87');
      this.scene.fog.near = 25;
      this.scene.fog.far = 153;
      this.cShallow.set(dam ? '#49e7de' : '#42ebc6');
      this.cDeep.set(dam ? '#173977' : '#065577');
    }
    const canyon = R.canyon;
    this.uDay.value = canyon ? 1 : 0;
    if (this.phone) {
      this.sun.color.set('#ffe3b0'); this.sun.intensity = 2.48;
      this.hemi.color.set('#e2eaf5'); this.hemi.groundColor.set('#d2a787'); this.hemi.intensity = 1.05;
    } else {
      this.sun.color.set('#ffc076'); this.sun.intensity = 3.17;
      this.hemi.color.set('#ccdafe'); this.hemi.groundColor.set('#e7a497'); this.hemi.intensity = 1.31;
      this.sunDir.set(4, 17, -32).normalize();
      this.renderer.toneMappingExposure = 1.08; this.scene.environmentIntensity = .65;
    }
    this.focus.set(R.cx(R.START_S), R.surfY(R.START_S), -R.START_S);
    this.weather.reset(canyon);                              // the canyon brings its own light, and it starts at dawn
    // the canyon's live water has a sheet and spray of its own; the old rivers keep theirs
    this.white = canyon ? this.whitewater ||= new Whitewater(this) : null;
    if (this.whitewater) this.whitewater.group.visible = canyon;
    this.white?.begin(sim);
    this.water.visible = this.mist.visible = this.foam.visible = !canyon;
    // Everything under course belongs to this run. Dispose shared assets
    // once (including instance buffers) when changing lobby/race/seed.
    const expired = new Set();
    this.course.traverse(o => {
      if (o.geometry) expired.add(o.geometry);
      for (const m of o.material ? [o.material].flat() : []) { expired.add(m); if (m.map) expired.add(m.map); }
      if (o.isInstancedMesh || o.isBatchedMesh) expired.add(o);
      if (o.isSkinnedMesh) expired.add(o.skeleton);
    });
    // a level's look may have freed its own already, and a BatchedMesh throws the second time
    for (const asset of expired) try { asset.dispose(); } catch { /* gone */ }
    for (const pool of [this.pData, this.fData, this.mData]) for (const p of pool) p.life = 0;
    for (const r of this.rings) r.userData.life = 0;
    for (const m of this.crowns) m.visible = false;
    this.course.clear();
    const add = o => (this.course.add(o), o);

    // terrain, from the collider's own grid
    const G = sim.grid, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(G.pos, 3));
    geo.setIndex(new THREE.BufferAttribute(G.idx, 1));
    const col = new Float32Array(G.dist.length * 3);
    const bed = new THREE.Color(dam ? '#8b94a0' : '#c9b07a'), sand = new THREE.Color(dam ? '#dadbd7' : '#dac994'), grass = new THREE.Color(dam ? '#8bb09f' : '#8db765'), hill = new THREE.Color(dam ? '#365a64' : '#417c60');
    for (let i = 0; i < G.dist.length; i++) {
      const d = G.dist[i], n = (Math.sin(G.pos[i * 3] * 1.7) * Math.cos(G.pos[i * 3 + 2] * 1.3)) * 0.05;
      if (d < -1) tmpC.copy(bed); else if (d < 0.8) tmpC.copy(bed).lerp(sand, (d + 1) / 1.8);
      else if (d < 2.5) tmpC.copy(sand).lerp(grass, (d - 0.8) / 1.7);
      else tmpC.copy(grass).lerp(hill, Math.min(1, (d - 2.5) / 22));
      if (this.phone) {
        col[i * 3] = tmpC.r + n; col[i * 3 + 1] = tmpC.g + n; col[i * 3 + 2] = tmpC.b + n;
      } else {
        // Keep the banks in broad warm and cool patches instead of striped
        // per-vertex noise on the long triangles of the physics grid.
        const patch = Math.sin(G.pos[i*3] * .32 + Math.sin(G.pos[i*3+2] * .37));
        tmpC.multiplyScalar(1 + .11 * patch + n * .72);
        tmpC.r += .055 * (1 + patch);
        tmpC.toArray(col, i * 3);
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
    if (canyon) (R.level ? levelGround : gorgeGround)(landMat, geo, G, R, col, this.phone);
    const land = add(new THREE.Mesh(geo, landMat));
    land.receiveShadow = true;

    // rocks
    const rocks = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#a9b0c4', flatShading: true, roughness: 0.8 }), Math.max(1, sim.rocks.length)));
    sim.rocks.forEach((k, i) => {
      tmpQ.setFromEuler(new THREE.Euler(k.spin, k.spin * 2, k.spin * 3));
      rocks.setMatrixAt(i, tmpM.compose(tmp.set(k.x, k.y, k.z), tmpQ, new THREE.Vector3(k.r * 1.04, k.r, k.r * 1.04)));
      rocks.setColorAt(i, tmpC.setHSL(0.63, 0.14, 0.62 + (k.spin % 1) * 0.16));
    });
    rocks.castShadow = rocks.receiveShadow = true; rocks.visible = !canyon;   // gorge.js cuts its own

    // lollipop trees along both banks
    const rnd = R.mulberry(sim.seed + 5);
    const treeGeo = merge([
      [new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), '#b7845a', at(0, 0.8, 0)],
      [new THREE.IcosahedronGeometry(1, 1), '#def2ec', at(0, 2.3, 0, 1.25, 1.15, 1.25)],
      [new THREE.IcosahedronGeometry(1, 0), '#ffffff', at(-0.15, 3.04, 0, .91, .88, .91)],
      [new THREE.IcosahedronGeometry(1, 0), '#e0eadc', at(.87, 2.18, .24, .69, .75, .74)],
    ]);
    const spots = [];
    for (let s = -20; s < R.LENGTH + R.RUNOUT && !canyon; s += 2.2) {
      for (const side of [-1, 1]) {
        if (rnd() > 0.55) continue;
        const d = 6 + rnd() * rnd() * 30, x = R.cx(s) + side * (R.halfW(s) + d);
        spots.push([x, R.ground(x, -s), -s, 0.7 + rnd() * 0.9, rnd()]);
      }
    }
    const leaf = ['#4c9566', '#96bb63', '#337c68', '#be7656', '#c4aa55', '#609f73'];

    // pines, bushes, reeds at the water's edge, flowers, bank stones
    const inst = (geo, list, mat, shadow = true) => {
      const m = add(new THREE.InstancedMesh(geo, mat || new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), Math.max(1, list.length)));
      list.forEach(([x, y, z, sx, sy, yaw, colr], i) => {
        m.setMatrixAt(i, tmpM.compose(tmp.set(x, y, z), tmpQ.setFromAxisAngle(UP, yaw || 0), new THREE.Vector3(sx, sy, sx)));
        if (colr) m.setColorAt(i, tmpC.set(colr));
      });
      m.castShadow = shadow; m.receiveShadow = !shadow;
      return m;
    };
    // An instance batch spanning the whole river never leaves the frustum.
    // Split dense shoreline detail into reaches and drop it beyond the fog.
    this.banks = [];
    const bank = (geo, list, shadow = true) => {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
      const chunks = new Map(), len = 56;
      for (const item of list) {
        const start = Math.floor(-item[2] / len) * len;
        if (!chunks.has(start)) chunks.set(start, []);
        chunks.get(start).push(item);
      }
      for (const [start, items] of chunks) {
        const m = inst(geo, items, mat, shadow);
        m.receiveShadow = true;
        this.banks.push({ m, s: start + len / 2 });
      }
    };
    bank(treeGeo, spots.map(([x, y, z, sc, h]) =>
      [x, y - 0.1, z, sc, sc * (0.9 + h * 0.4), h * 6, leaf[(h * 97 | 0) % leaf.length]]));
    const pineGeo = merge([
      [new THREE.CylinderGeometry(0.14, 0.2, 1.0, 6), '#9a6b47', at(0, 0.5, 0)],
      [new THREE.ConeGeometry(1.0, 1.5, 7), '#ffffff', at(0, 1.6, 0)],
      [new THREE.ConeGeometry(0.78, 1.3, 7), '#ffffff', at(0, 2.4, 0)],
      [new THREE.ConeGeometry(0.52, 1.1, 7), '#ffffff', at(0, 3.15, 0)],
    ]);
    const bushGeo = merge([
      [new THREE.IcosahedronGeometry(0.6, 1), '#ffffff', at(0, 0.35, 0, 1, 0.8, 1)],
      [new THREE.IcosahedronGeometry(0.42, 1), '#ffffff', at(0.5, 0.28, 0.15)],
      [new THREE.IcosahedronGeometry(0.38, 1), '#ffffff', at(-0.45, 0.25, -0.1)],
    ]);
    const reedGeo = merge([
      [new THREE.CylinderGeometry(0.025, 0.035, 1.5, 5), '#7fbf5a', at(0, 0.75, 0)],
      [new THREE.CapsuleGeometry(0.07, 0.26, 2, 5), '#8a5a3a', at(0, 1.5, 0)],
      [new THREE.CylinderGeometry(0.02, 0.03, 1.1, 5), '#8fd06a', at(0.16, 0.55, 0.06, 1, 1, 1, 0, -0.18)],
      [new THREE.CapsuleGeometry(0.06, 0.2, 2, 5), '#8a5a3a', at(0.26, 1.1, 0.06, 1, 1, 1, 0, -0.18)],
      [new THREE.CylinderGeometry(0.02, 0.03, 0.9, 5), '#6fb352', at(-0.14, 0.45, -0.08, 1, 1, 1, 0, 0.22)],
    ]);
    const flowerGeo = merge([
      [new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), '#5fb85a', at(0, 0.15, 0)],
      [new THREE.IcosahedronGeometry(0.11, 0), '#ffffff', at(0, 0.34, 0)],
    ]);
    const pines = [], bushes = [], reeds = [], flowers = [], stones = [];
    const pineC = ['#2fa878', '#3dbb86', '#249a7a', '#4cc98f'], bushC = ['#6fd67a', '#8fe37c', '#58c98a', '#ff9ec4'], flC = ['#ff7ab0', '#ffd23f', '#ffffff', '#b28dff', '#ff9a4d', '#7ad7ff'];
    for (let s = -24; s < R.LENGTH + R.RUNOUT && !canyon; s += 1.1) {
      for (const side of [-1, 1]) {
        const hw = R.halfW(s), c0 = R.cx(s), put = d => { const x = c0 + side * (hw + d); return [x, R.ground(x, -s), -s]; };
        if (rnd() < 0.2) { const [x, y, z] = put(6 + rnd() * 34); const sc = 0.8 + rnd() * 1.1; pines.push([x, y - 0.1, z, sc, sc * (0.9 + rnd() * 0.5), rnd() * 6, pineC[rnd() * 4 | 0]]); }
        if (rnd() < 0.22) { const [x, y, z] = put(2.2 + rnd() * 12); const sc = 0.6 + rnd() * 0.9; bushes.push([x, y - 0.05, z, sc, sc, rnd() * 6, bushC[rnd() * 4 | 0]]); }
        if (rnd() < 0.5 && !R.DROPS.some(([d]) => Math.abs(s - d) < 5)) { const [x, y, z] = put(-0.5 + rnd() * 1.0); const sc = 0.7 + rnd() * 0.7; reeds.push([x, Math.max(y, R.surfY(s) - 0.5) - 0.05, z, sc, sc, rnd() * 6]); }
        for (let n = 0; n < 2; n++) if (rnd() < 0.55) { const [x, y, z] = put(1.6 + rnd() * rnd() * 16); const sc = 0.8 + rnd() * 0.9; flowers.push([x, y - 0.02, z, sc, sc, 0, flC[rnd() * 6 | 0]]); }
        if (rnd() < 0.12) { const [x, y, z] = put(0.2 + rnd() * 3); const sc = 0.25 + rnd() * 0.5; stones.push([x, y, z, sc, sc * 0.7, rnd() * 6, '#b9bfd0']); }
      }
    }
    bank(pineGeo, pines); bank(bushGeo, bushes); bank(reedGeo, reeds, false); bank(flowerGeo, flowers, false);
    inst(new THREE.IcosahedronGeometry(1, 1), stones, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85 }));

    // far hills with snow on them, and a few fat clouds
    const peakGeo = merge([
      [new THREE.CylinderGeometry(.24, .88, .68, 7), '#6395ba', at(0, .34, 0)],
      [new THREE.ConeGeometry(.26, .27, 7), '#ffffff', at(0, .805, 0)],
      [new THREE.ConeGeometry(.54, .69, 6), '#82b5c7', at(.42, .345, .1)],
      [new THREE.IcosahedronGeometry(.55, 0), '#478e9a', at(0, 0, .28)],
    ]);
    const peaks = [], peakC = ['#f3f5ff', '#edd6ff', '#b8f5ff', '#ffffff'];
    for (let s = -80; s < R.LENGTH + 220 && !canyon; s += 26) for (const side of [-1, 1]) {
      const d = 64 + rnd() * 26, h = 16 + rnd() * 20, x = R.cx(clamp(s, 0, R.LENGTH)) + side * d;
      peaks.push([x, R.surfY(clamp(s, 0, R.LENGTH + 50)) - 6, -s, 18 + rnd() * 12, h, rnd() * 6, peakC[rnd() * 4 | 0]]);
    }
    inst(peakGeo, peaks, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), false).receiveShadow = false;
    const cloudGeo = merge([
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0, 0, 0, 2.2, 1.1, 1.4)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(1.9, -0.15, 0.2, 1.4, 0.85, 1.1)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(-1.8, -0.2, -0.1, 1.5, 0.8, 1.1)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0.5, 0.55, 0, 1.3, 0.9, 1.0)],
    ]);
    this.clouds = []; this.sideFalls = [];
    const cMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#cfe6f5', emissiveIntensity: 0.55 });
    for (let s = -60; s < R.LENGTH + 260 && !canyon; s += 34) {
      const m = add(new THREE.Mesh(cloudGeo, cMat)), sc = 2.5 + rnd() * 3.5;
      m.position.set(R.cx(clamp(s, 0, R.LENGTH)) + (rnd() * 2 - 1) * 90, R.surfY(clamp(s, 0, R.LENGTH)) + 38 + rnd() * 26, -s);
      m.scale.setScalar(sc); m.userData.v = 0.4 + rnd() * 0.8;
      this.clouds.push(m);
    }

    // The festival balloons mark successive stretches of river. They sit
    // low on the skyline so the chase camera can see them, even on a phone.
    const envelope = [[.45,0],[.64,.42],[1.35,1.3],[1.74,2.1],[1.8,2.78],[1.55,3.54],[.98,4.14],[0,4.38]]
      .map(([x,y]) => new THREE.Vector2(x,y));
    const festival = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68 });
    const balloons = ['#ff4a59', '#0097bd', '#ff9c20'].map(paint => {
      const parts = [
        [new THREE.CylinderGeometry(.52,.39,.62,8), '#b56c32', at(0,-1.23,0)],
        [new THREE.CylinderGeometry(.54,.54,.11,8), '#432948', at(0,-.96,0)],
        [new THREE.CylinderGeometry(.5,.47,.23,12), '#432948', at(0,.01,0)],
      ];
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        parts.push([new THREE.LatheGeometry(envelope, 3, a, Math.PI/6), k % 2 ? '#fff1be' : paint]);
        if (k % 3 === 0) parts.push([new THREE.CylinderGeometry(.035,.035,1,5), '#472843', at(.4*Math.cos(a),-.46,.4*Math.sin(a))]);
      }
      return merge(parts);
    });
    this.aerostats = [];
    for (const [i, s] of (R.level ? [] : [68, 148, 256, 350, 448, 538, 638]).entries()) {
      const m = add(new THREE.Mesh(balloons[i % 3], festival));
      // A low basket directly over the surge sign can hide the chosen lane.
      const clearGate = !this.phone && R.GATES.some(g => Math.abs(g.s - s) < 14);
      const y = R.surfY(s) + (canyon ? 30 : clearGate ? 14 : 6.85) + (i % 3) * .5;
      m.position.set(R.cx(s) + (i % 2 ? -1 : 1) * (9 + i % 4), y, -s);
      m.userData.y = y;
      m.scale.setScalar(1.19);
      this.aerostats.push(m);
    }

    // Lifeguard stations: timber stilts, striped parasols and a giant
    // yellow rubber duck mascot above the bank at each rapid approach.
    const timber = '#a45131', cream = '#fff2cd', scarlet = '#fc3e51';
    const station = [
      [new THREE.BoxGeometry(4.5,.42,3.5), timber, at(0,2.68,0)],
      [new THREE.BoxGeometry(4.6,.18,3.6), cream, at(0,2.9,0)],
      [new THREE.BoxGeometry(4.35,.86,.27), scarlet, at(0,3.34,1.56)],
      [new THREE.CylinderGeometry(.12,.12,3,8), timber, at(0,4.45,-1.28)],
      [new THREE.TorusGeometry(.6,.15,9,24), cream, at(0,3.16,1.82)],
      [new THREE.SphereGeometry(1.1,14,9), '#ffb300', at(0,3.7,0,1.34,.83,1)],
      [new THREE.SphereGeometry(.83,14,9), '#ffcf22', at(0,4.65,.4)],
      [new THREE.SphereGeometry(.47,12,6), '#ff5c0b', at(0,4.56,1.14,1.34,.42,1)],
    ];
    for (const side of [-1,1]) {
      station.push([new THREE.SphereGeometry(.11,8,6), '#172446', at(.36*side,4.83,1.14)]);
      station.push([new THREE.BoxGeometry(.24,4.75,.24), timber, at(0,1.2,1.35,1,1,1,0,side*.95)]);
      for (const dz of [-1.34,1.34]) station.push([new THREE.BoxGeometry(.26,3.5,.26), timber, at(side*1.94,1,dz)]);
    }
    for (let i=0; i<12; i++) {
      station.push([new THREE.CylinderGeometry(.15,3.08,.98,2,1,true,i*Math.PI/6,Math.PI/6), i%2 ? cream : scarlet, at(0,6.12,0)]);
      if (i%3 === 0) station.push([new THREE.TorusGeometry(.6,.158,8,5,.47).rotateZ(i*Math.PI/6), scarlet, at(0,3.16,1.82)]);
    }
    station.push([new THREE.BoxGeometry(.24,.18,1.5), timber, at(0,5.66,-.62)]);
    const lookout = merge(station);
    for (const [i, s] of [40, ...R.RAPIDS.map(([start]) => start + 24), 188, 392, 572].filter(s => !canyon && s < R.LENGTH - 15 && !R.GATES.some(g => Math.abs(g.s - s) < 14)).entries()) {
      const side = i % 2 ? 1 : -1;
      const x = R.cx(s) + side * (R.halfW(s) + 2.8);
      const m = add(new THREE.Mesh(lookout, festival));
      m.position.set(x, R.ground(x,-s) - .18, -s); m.rotation.y = -side * .68;
      m.castShadow = m.receiveShadow = true;
    }

    // One point batch for the whole string of festival lamps, not a light
    // per bulb. Static coordinates come from the shack and pennant transforms.
    const lamps = [];
    const shack = merge([
      [new THREE.BoxGeometry(6.6,.34,4.2),'#80583d',at(0,.86,0)],
      [new THREE.BoxGeometry(3.8,2.4,2.8),'#bc885b',at(0,2.0,-.55)],
      [new THREE.BoxGeometry(5.2,.23,4.1),'#854b3d',at(0,3.29,-.45,1,1,1,-.12)],
      [new THREE.BoxGeometry(3.2,1.35,.08),'#513f38',at(0,2.15,.88)],
      [new THREE.BoxGeometry(3.65,.18,.44),'#eee3be',at(0,1.48,1.10)],
      [new THREE.BoxGeometry(4.6,.12,1.16),'#e8a84a',at(0,2.96,1.46,1,1,1,-.09)],
      ...[-1,1].flatMap(side=>[
        [new THREE.BoxGeometry(.22,1.5,.22),'#79563d',at(side*2.7,.15,1.35)],
        [new THREE.BoxGeometry(.22,1.5,.22),'#79563d',at(side*2.7,.15,-1.35)],
        [new THREE.TorusGeometry(.75,.22,8,18),'#d96356',at(side*2.35,1.72,.88)],
      ]),
    ]);
    const scv=document.createElement('canvas'); scv.width=384; scv.height=76;
    const sg=scv.getContext('2d'); sg.fillStyle='#46362d'; sg.fillRect(0,0,384,76);
    sg.fillStyle='#f8e1ae'; sg.font='900 47px system-ui'; sg.textAlign='center'; sg.textBaseline='middle';
    sg.fillText('FLOAT SHACK',192,39);
    const shackLabel=new THREE.CanvasTexture(scv); shackLabel.colorSpace=THREE.SRGBColorSpace;
    const signMat=new THREE.MeshBasicMaterial({map:shackLabel});
    const floatSignGeo=new THREE.PlaneGeometry(3.3,.65);
    this.shacks=[];
    for(const [i,s] of [27,154,281,405,526].filter(s=> !canyon && s<R.LENGTH-20 && !R.GATES.some(g=>Math.abs(g.s-s)<17)).entries()){
      const side=i%2 ? 1 : -1, x=R.cx(s)+side*(R.halfW(s)+4.8);
      const m=add(new THREE.Group()); m.position.set(x,R.ground(x,-s)-.13,-s);m.rotation.y=-side*.58;
      const house=new THREE.Mesh(shack,festival);house.castShadow=true;m.add(house);
      const sign=new THREE.Mesh(floatSignGeo,signMat);sign.position.set(0,2.67,.96);m.add(sign);
      if (!this.phone) {
        m.updateMatrix();
        for (let j = -4; j <= 4; j++) {
          const p = tmp.set(j * .51, 3.19, 1.53).applyMatrix4(m.matrix);
          lamps.push(p.x, p.y, p.z);
        }
      }
      this.shacks.push({m,s});
    }

    // bunting across the river, and a warning sign before every drop
    const flagC = ['#ff5fa2', '#ffd23f', '#35b6ff', '#5fe08a', '#b28dff', '#ff9a4d'];
    const wood = new THREE.MeshStandardMaterial({ color: '#b7845a', roughness: 0.8 });
    for (let s = 60; s < R.LENGTH - 20 && !canyon; s += 75) {
      if (R.DROPS.some(([d]) => Math.abs(s - d) < 10)) continue;
      const hw = R.halfW(s) + 1.8, y0 = R.surfY(s), parts = [];
      for (const side of [-1, 1]) { const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6, 6), wood)); post.position.set(R.cx(s) + side * hw, y0 + 2.6, -s); post.castShadow = true; }
      const nF = Math.floor(hw * 2 / 0.75);
      for (let i = 0; i < nF; i++) {
        const f = (i + 0.5) / nF, x = (f * 2 - 1) * hw, sag = 1.3 * (1 - (f * 2 - 1) ** 2);
        const g = new THREE.ConeGeometry(0.28, 0.6, 3); g.rotateX(Math.PI); g.scale(1, 1, 0.12);
        parts.push([g, flagC[i % 6], at(x, 5.3 - sag, 0)]);
        if (!this.phone) {
          const angle = 2.6 * (2 * f - 1) / hw;
          parts.push([new THREE.BoxGeometry(2 * hw / nF + .025,.043,.043), '#5a3536', at(x,5.6-sag,0,1,1,1,0,angle)]);
          if (i % 2 === 0) lamps.push(R.cx(s) + x, y0 + 5.56 - sag, -s + .085);
        }
      }
      const b = add(new THREE.Mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
      b.position.set(R.cx(s), y0, -s);
    }
    if (lamps.length) {
      const bulbs = new THREE.BufferGeometry();
      bulbs.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const ctx = cv.getContext('2d'), halo = ctx.createRadialGradient(32,32,0,32,32,32);
      halo.addColorStop(0, '#fffde2'); halo.addColorStop(.21, '#fff9bd');
      halo.addColorStop(.26, '#ffb749b0'); halo.addColorStop(.55, '#ff983144');
      halo.addColorStop(1, '#ffa62d00');
      ctx.fillStyle = halo; ctx.fillRect(0,0,64,64);
      const sprite = new THREE.CanvasTexture(cv);
      sprite.colorSpace = THREE.SRGBColorSpace;
      const lights = add(new THREE.Points(bulbs, new THREE.PointsMaterial({
        map: sprite, size: 1.25, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false,
      })));
      // Additive particles should fade out, not add the fog colour.
      lights.material.fog = false;
      lights.material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying float lampFade;\n' + shader.vertexShader.replace(
          '#include <project_vertex>', '#include <project_vertex>\nlampFade = 1. - smoothstep(44., 99., -mvPosition.z);');
        shader.fragmentShader = 'varying float lampFade;\n' + shader.fragmentShader.replace(
          '#include <opaque_fragment>', 'diffuseColor.a *= lampFade;\n#include <opaque_fragment>');
      };
      lights.renderOrder = 3;
    }
    const signGeo = merge([
      [new THREE.CylinderGeometry(0.07, 0.09, 2.4, 6), '#b7845a', at(0, 1.2, 0)],
      [new THREE.BoxGeometry(1.1, 1.1, 0.1), '#ffd23f', at(0, 2.5, 0, 1, 1, 1, 0, Math.PI / 4)],
      [new THREE.BoxGeometry(0.16, 0.5, 0.14), '#2a2030', at(0, 2.62, 0)],
      [new THREE.BoxGeometry(0.16, 0.16, 0.14), '#2a2030', at(0, 2.2, 0)],
    ]);
    const signs = [];
    for (const [d] of R.DROPS) for (const side of [-1, 1]) { const s = d - 12, x = R.cx(s) + side * (R.halfW(s) + 1.2); signs.push([x, R.ground(x, -s) - 0.1, -s, 1.2, 1.2, 0]); }
    inst(signGeo, signs, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));

    // waterfalls: a sheet of falling water laid over each drop, streaks running down it
    this.fallTime = { value: 0 };
    const fallMat = new THREE.ShaderMaterial({
      defines: this.phone ? {} : { BREAKING_WATER: 1 },
      uniforms: { uTime: this.fallTime }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float fall = vUv.y;                                   // 0 at the lip, 1 at the foot
  float a = vn(vec2(vUv.x * 46., fall * 3.2 - uTime * 3.4)), b = vn(vec2(vUv.x * 19. + 4., fall * 1.7 - uTime * 2.3));
  float st = smoothstep(.35, .8, a * .6 + b * .5);
  float lip = (1.-smoothstep(.06,.16,fall)) * smoothstep(0.,.05,fall), foot = smoothstep(.62,1.,fall);
  float al = smoothstep(0.,.07,fall) * (1.-smoothstep(.9,1.,fall)) * smoothstep(0.,.04,vUv.x) * (1.-smoothstep(.96,1.,vUv.x));
  #ifdef BREAKING_WATER
    // Separate broken lip, glassy plunging fingers and churning impact bed.
    float finger = vn(vec2(vUv.x*136. + b*2., fall*5.7-uTime*7.));
    float flow = fall + (a-.5)*.24 + (b-.5)*.13;
    al *= smoothstep(.015,.14,flow) * (1.-smoothstep(.76,1.,flow));
    float face = smoothstep(.39,.75,finger*.45 + a*.38 + b*.17);
    float boil = smoothstep(.5,.91,fall + (a-.5)*.24);
    vec3 sheet = mix(vec3(.09,.61,.66),vec3(.62,.95,1.),face);
    vec3 crest = mix(vec3(.56,.84,.93),vec3(1.,.99,.91),smoothstep(.24,.62,a));
    gl_FragColor = vec4(mix(sheet,crest,max(lip,boil)),al*(.26+.66*max(face,max(lip,boil))));
  #else
    vec3 col = mix(vec3(.42, .82, .95), vec3(1.), clamp(st + lip * .8 + foot, 0., 1.));
    gl_FragColor = vec4(col, al * (.55 + .45 * clamp(st + foot + lip, 0., 1.)));
  #endif
}`,
    });
    // the canyon's own water breaks over its drops, and takes the light this sheet does not
    for (const [d, h] of canyon ? [] : R.DROPS) {
      const rows = 26, cols = 9, pos = [], uv = [], ix = [];
      for (let r = 0; r <= rows; r++) {
        const f = r / rows, sx = d - 2.4 + f * (5.4 + h * 0.5), hw = R.halfW(sx) + 0.9;
        for (let c = 0; c <= cols; c++) { const u = c / cols; pos.push(R.cx(sx) + (u * 2 - 1) * hw, R.surfY(sx) + 0.1 + 0.12 * Math.sin(f * 3.14), -sx); uv.push(u, f); }
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + 1, e = a + cols + 1; ix.push(a, b, e, b, e + 1, e); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = add(new THREE.Mesh(g, fallMat)); m.renderOrder = 2;
    }

    if (!this.phone && !canyon) {
      // A single draw of ballistic droplets across the active waterfall.
      // The per-drop launch samples are immutable; the vertex stage loops
      // their trajectories, so there's no per-frame sample or upload cost.
      const rng = R.mulberry(sim.seed + 879), droplets = [], jets = [];
      for (const [d, h] of R.DROPS) {
        for (let i=0; i<360; i++) {
          const foot = i%3 !== 0;
          const s = foot ? d+2.6+rng()*2.2 : d-2+rng()*.84;
          const x = R.cx(s) + (rng()*2-1) * (R.halfW(s)-.8);
          droplets.push(x, R.surfY(s)+.05, -s);
          jets.push(rng(), rng()-.5, (foot ? .54 : .39) * (.4 + rng()*h), .04 + rng()*.095);
        }
      }
      const spray = new THREE.BufferGeometry();
      spray.setAttribute('position',new THREE.Float32BufferAttribute(droplets,3));
      spray.setAttribute('jet',new THREE.Float32BufferAttribute(jets,4));
      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: this.fallTime, uScale: this.sprayScale },
        transparent: true, depthWrite: false,
        vertexShader: `
          uniform float uTime, uScale;
          attribute vec4 jet;
          varying float opacity;
          void main(){
            float phase = fract(jet.x + uTime*(1.18+jet.y*.44));
            float arc = 4.*phase*(1.-phase);
            vec3 p = position + vec3(jet.y*phase, arc*jet.z, -phase*1.9);
            vec4 mv = modelViewMatrix * vec4(p,1.);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uScale*jet.w/max(1.,-mv.z),1.,20.);
            opacity = arc*(1.-smoothstep(27.,72.,-mv.z));
          }`,
        fragmentShader: `
          varying float opacity;
          void main(){
            vec2 p = (gl_PointCoord-.5)*vec2(2.35,1.9);
            gl_FragColor = vec4(.94,.99,1.,opacity*(1.-smoothstep(.33,1.,dot(p,p))));
          }`,
      });
      const plume = add(new THREE.Points(spray,mat));
      plume.renderOrder = 3;
    }

    // the two inflatable arches
    const arch = (s, color, label) => {
      const hw = R.halfW(s) + 2.6, grp = add(new THREE.Group());
      grp.position.set(R.cx(s), R.surfY(s) - 0.4, -s);
      const hoops = Array.from({ length: 12 }, (_, i) => [
        new THREE.TorusGeometry(hw, .75, 10, 6, Math.PI / 12).rotateZ(i * Math.PI / 12),
        i % 2 ? '#ffffff' : color,
      ]);
      const hoop = new THREE.Mesh(merge(hoops), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }));
      hoop.castShadow = true;
      grp.add(hoop);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
      const g = cv.getContext('2d');
      g.fillStyle = color; g.fillRect(0, 0, 512, 96);
      g.fillStyle = '#fff'; g.font = '900 72px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, 256, 52);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tx })), back = new THREE.Mesh(ban.geometry, ban.material);
      ban.position.y = back.position.y = hw + 1.6; back.rotation.y = Math.PI; grp.add(ban, back);      // it reads the right way round from below as well
    };
    arch(R.START_S + 9, dam ? '#677bbf' : '#35b6ff', dam ? 'DAM BREAK' : R.level ? R.level.sign : canyon ? 'GOOD LUCK' : 'LAST CALL FLOAT');
    this.levelLook = R.level ? new LevelLook(this, add) : null;
    if (canyon && !R.level) buildGorge(this, add, R);
    if (sim.last) sim.last.arches.forEach((r, i, a) => arch(r.s, i === a.length - 1 ? '#ff5fa2' : i % 2 ? '#8f5cf0' : '#ff8a2b', sign(a.length - i)));
    else arch(R.LENGTH, '#ff5fa2', 'FINISH');
    this.lastView?.free(); this.lastView = sim.last ? new LastView(this) : null;
    this.eye.turned = false; this.eye.bank = -1; this.sheetZ = undefined;

    this.sluices = R.GATES.map((gate, i) => {
      const s = gate.s, hw = R.halfW(s), u = R.gateLane(s);
      const group = add(new THREE.Group());
      group.position.set(R.cx(s), R.surfY(s), -s);
      const mesh = (parts, owner = group) => {
        const m = new THREE.Mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
        m.castShadow = m.receiveShadow = true; owner.add(m); return m;
      };
      const box = (w, h, depth, x, y, z, c) => [new THREE.BoxGeometry(w,h,depth), c, at(x,y,z)];
      const gantry = [
        box(2.4, 10.1, 4.7, hw + .8, 3.8, 0, '#9ca7b2'),
        box(2.4, 10.1, 4.7, -hw - .8, 3.8, 0, '#9ca7b2'),
        box(hw * 2 + 3, 1.65, 3.4, 0, 7.5, 0, '#354a65'),
        box(hw * 2 + 3, .35, 3.5, 0, 8.55, 0, '#ffc65a'),
        box(8.7, 2.4, 2.45, u, 9.55, 0, '#567099'),
      ];
      for (let k = -Math.floor(hw) + 1; k < hw; k += 1.2) {
        gantry.push(box(.61, .44, .1, k, 7.45, 1.75, '#ffc65a'));
      }
      mesh(gantry);
      const actuator = mesh([
        box(5.2, 2.2, .65, u, 0, 0, '#c77845'),
        box(5.4, .25, .75, u, -1.02, 0, '#ffd15c'),
        ...[-1.8, -.6, .6, 1.8].map(x => box(.14, 2.1, .2, u + x, 0, .38, '#563640')),
      ]);
      const light = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff9e38' }));
      light.position.set(u, 6.25, 2.02); group.add(light);
      const panel = (x, label, bg) => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 112;
        const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,512,112);
        g.font = '900 55px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#fff'; g.fillText(label, 256, 57);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.6), new THREE.MeshBasicMaterial({map:t}));
        m.position.set(x, 7.55, 1.82); group.add(m);
      };
      panel(-hw * .46, '← BYPASS', '#28607c'); panel(u, 'SURGE ' + (i + 1) + ' →', '#6b3b25');
      return { gate, actuator, light };
    });

    // duck mines (wild ones are in the table; dropped ones turn up later)
    const duckGeo = (c, extra = []) => merge([
      [new THREE.SphereGeometry(0.32, 12, 9), c, at(0, 0, 0, 1, 0.82, 1.15)],
      [new THREE.SphereGeometry(0.2, 10, 8), c, at(0, 0.3, 0.2)],
      [new THREE.ConeGeometry(0.09, 0.2, 6), '#ff8a2a', at(0, 0.27, 0.43, 1, 1, 1, Math.PI / 2)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(0.09, 0.36, 0.36)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(-0.09, 0.36, 0.36)],
      ...extra,
    ]);
    this.vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
    this.geo = {
      mine: duckGeo('#ffdf3a', [
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(0, 0.3, -0.12)],
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(0.2, 0.2, -0.05, 1, 1, 1, 0, -0.8)],
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(-0.2, 0.2, -0.05, 1, 1, 1, 0, 0.8)],
        [new THREE.CylinderGeometry(0.02, 0.02, 0.16, 5), '#2a2030', at(0, 0.56, 0.2)],
      ]),
      homing: duckGeo('#ff4d5e', [
        [new THREE.BoxGeometry(0.5, 0.05, 0.12), '#2a2030', at(0, 0.44, 0.2)],
        [new THREE.ConeGeometry(0.12, 0.3, 6), '#ffd23f', at(0, 0.02, -0.42, 1, 1, 1, -Math.PI / 2)],
      ]),
      balloon: merge([
        [new THREE.SphereGeometry(0.24, 14, 10), '#35d0ff', at(0, 0, 0, 1, 1.15, 1)],
        [new THREE.ConeGeometry(0.06, 0.1, 6), '#1aa6d6', at(0, 0.3, 0)],
      ]),
    };
    this.lampOn = new THREE.MeshBasicMaterial({ color: '#ff2d45' }); this.lampOff = new THREE.MeshBasicMaterial({ color: '#5a1a22' });
    this.lampGeo = new THREE.SphereGeometry(0.06, 8, 6);
    this.mineViews = new Map();

    // crates: the first thing anybody wants
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 128;
    const cg = cv2.getContext('2d');
    cg.fillStyle = '#b76c3d'; cg.fillRect(0, 0, 128, 128);
    cg.fillStyle = '#c88a42'; for (let i = 0; i < 4; i++) cg.fillRect(0, i * 32 + 29, 128, 3);
    cg.strokeStyle = '#a36a2e'; cg.lineWidth = 12; cg.strokeRect(6, 6, 116, 116);
    cg.fillStyle = '#fff3d3'; cg.strokeStyle = '#3e3937'; cg.lineWidth = 8;
    cg.font = '900 92px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.strokeText('?', 64, 70); cg.fillText('?', 64, 70);
    const ctx2 = new THREE.CanvasTexture(cv2); ctx2.colorSpace = THREE.SRGBColorSpace;
    this.crates = add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ map: ctx2, roughness: 0.6 }), Math.max(1, sim.crates.length)));
    this.crates.castShadow = true; this.crates.frustumCulled = false;
    this.crateK = sim.crates.map(() => 1);

    // things in flight
    const bubMat = new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.05, transparent: true, opacity: 0.32, metalness: 0, envMapIntensity: 2.5, depthWrite: false });
    this.bubMat = bubMat;
    const pool = (n, mk) => Array.from({ length: n }, () => { const m = add(mk()); m.visible = false; return m; });
    this.shotPool = {
      balloon: pool(5, () => { const m = new THREE.Mesh(this.geo.balloon, this.vcMat); m.castShadow = true; return m; }),
      bubble: pool(5, () => new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), bubMat)),
      homing: pool(5, () => { const m = new THREE.Mesh(this.geo.homing, this.vcMat); m.castShadow = true; return m; }),
    };

    // barrels and logs
    const barrel = merge([
      [new THREE.BoxGeometry(.652,.70,.54),'#ae5644',null],
      [new THREE.BoxGeometry(.70,.12,.58),'#e8dbc1',at(0,.372,0)],
      [new THREE.BoxGeometry(.36,.09,.04),'#eee6cc',at(0,.087,.285)],
      [new THREE.BoxGeometry(.102,.11,.047),'#453a37',at(0,.22,.297)],
      [new THREE.BoxGeometry(.57,.059,.11),'#553c38',at(0,.465,0)],
    ]);
    const log = merge([
      [new THREE.CapsuleGeometry(0.28, 2.6, 4, 9), '#a8704a', null],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, 1.25, 0)],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, -1.25, 0)],
    ]);
    const fMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    const ball = new THREE.SphereGeometry(0.4, 18, 12);
    {
      const bp = ball.attributes.position, bc = new Float32Array(bp.count * 3), pal = ['#ff5d8f', '#ffffff', '#ffd23f', '#ffffff', '#3fa7ff', '#ffffff'];
      for (let i = 0; i < bp.count; i++) {
        const a = (Math.atan2(bp.getZ(i), bp.getX(i)) / 6.2832 + 0.5) * 6, c = tmpC.set(Math.abs(bp.getY(i)) > 0.37 ? '#ffffff' : pal[Math.min(5, a | 0)]);
        bc[i * 3] = c.r; bc[i * 3 + 1] = c.g; bc[i * 3 + 2] = c.b;
      }
      ball.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    }
    // buoy lines: a post, six buoys, and the rope between them
    const postG = merge([
      [new THREE.CylinderGeometry(0.16, 0.18, 1.8, 8), '#8a5a3a', null],
      [new THREE.BoxGeometry(0.5, 0.3, 0.04), '#ff5d8f', at(0.3, 0.7, 0)],
    ]);
    const buoyG = new THREE.SphereGeometry(0.3, 12, 9);
    const buoyM = [new THREE.MeshStandardMaterial({ color: '#ff5340', roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.45 })];
    this.lines = sim.lines.map(l => {
      const post = add(new THREE.Mesh(postG, fMat)); post.castShadow = true;
      const buoys = Array.from({ length: 6 }, (_, i) => { const m = add(new THREE.Mesh(buoyG, buoyM[i % 2])); m.castShadow = true; return m; });
      const rope = add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(21), 3)), new THREE.LineBasicMaterial({ color: '#f4ead0' })));
      rope.frustumCulled = false;
      return { post, buoys, rope };
    });
    // everything of a kind goes to the card in one go: a flock of beach balls used to be sixteen draws
    this.floats = {}; for (const [k, g] of [['log', log], ['ball', ball], ['barrel', barrel]]) {
      const n = sim.floats.filter(f => (f.kind === 'log' || f.kind === 'ball' ? f.kind : 'barrel') === k).length; if (!n) continue;
      const m = this.floats[k] = add(new THREE.InstancedMesh(g, fMat, n)); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this._fl = { m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), one: new THREE.Vector3(1, 1, 1) };

    // pebbles
    const pg = new THREE.IcosahedronGeometry(0.13, 1), pm = new THREE.MeshStandardMaterial({ color: '#4a4f66', flatShading: true });
    this.pebbles = Array.from({ length: 48 }, () => { const m = add(new THREE.Mesh(pg, pm)); m.castShadow = true; m.visible = false; return m; });

    // A soft edge light keeps faces and team colours readable against the
    // low sun. Shared by the entire crew, no second pass or light source.
    this.crewMat = this.vcMat;
    if (!this.phone) {
      this.crewMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48 });
      this.crewMat.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
          float edge = 1. - max(0., dot(normal, normalize(vViewPosition)));
          float key = smoothstep(-.3,.8,normal.y - normal.x * .38);
          outgoingLight += vec3(1.,.51,.19) * key * edge * edge * .47;
          outgoingLight += diffuseColor.rgb * .095;
          #include <opaque_fragment>`);
      };
    }

    // tubes and the beans in them
    this.tourBox = sim.scuffle?.extra ? new TourBox(this, add, merge, at) : null;
    this.box = sim.scuffle ? new Toybox(this, add, merge, at) : null;
    this.pow?.dispose(); this.pow = new Pow(this.scene);
    this.mama?.dispose(); this.mama = sim.boss?.comes ? new BossView(this.scene, sim, this.phone) : null;
    this.ghost?.dispose(); this.ghost = this.ghostRun ? new GhostView(this.scene, sim, this.ghostRun, this.phone) : null;      // main.js says whether there is one
    this.leaps?.dispose(); this.leaps = sim.leap ? new LeapView(this.scene, sim) : null;
    this.tubes = sim.tubes.map((tb, i) => this._tube(add, COLORS[sim.tubers[i].color % COLORS.length], i === 0 && this.skin));      // the first seat may have earned another (skins.js)
    this.riders = sim.tubers.map(t => this._rider(add, COLORS[t.color % COLORS.length], CREW[t.color % CREW.length]));
    // every stiff piece of every rider in one draw, every ring in another: the pieces still move and hide by themselves
    add(this.crewDraw = new OneDraw(THREE, this.crewMat).take(...this.riders.map(v => v.tour ? v.solid.slice(0, -v.tour.all.length) : v.solid), ...this.riders.flatMap(v => v.tour ? [v.tour.all] : [])).mesh());      // the tour's toys last, so that only the ones in a hand are drawn
    add(this.ringDraw = new OneDraw(THREE, this.tubes[0].ring.material, { receive: true }).take(...this.tubes.map(v => v.ring)).mesh());
    this.winT = 0;
    if (this.podium) { this.scene.remove(this.podium.g); this.podium = null; } this.roomX = this.roomY = this.cheer = 0;
    this.spread = undefined;
    this.focus.set(R.cx(R.START_S), R.surfY(R.START_S), -R.START_S);
    this.camera.position.set(this.focus.x, this.focus.y + 15, this.focus.z + 14);
  }

  _tube(add, color, skin) {
    const g = add(new THREE.Group());
    // Vinyl sidewall, contrasting safety panels, dark piping and twin
    // grab handles share a draw. Keep the outside diameter of the collider.
    const many = this.phone && this.sim.tubers?.length > 6, ink = '#343136', parts = [
      [new THREE.TorusGeometry(TUBE_R, TUBE_TUBE, this.phone ? 9 : 14, this.phone ? 28 : 36), skin?.base || color, at(0,0,0,1,1,1,Math.PI / 2)],
      [new THREE.TorusGeometry(TUBE_R + TUBE_TUBE, .018, many ? 4 : 5, many ? 28 : 36), ink, at(0,0,0,1,1,1,Math.PI / 2)],
    ];
    if (skin?.need) {
      for (const [from, arc, paint] of skin.arcs || []) parts.push([new THREE.TorusGeometry(TUBE_R, TUBE_TUBE + .014, many ? 9 : 12, Math.max(2, Math.ceil(arc * (many ? 4 : 6))), arc).rotateZ(from).rotateX(Math.PI / 2), paint || color]);
      if (skin.icing !== undefined) parts.push([new THREE.TorusGeometry(TUBE_R, TUBE_TUBE * .9, many ? 8 : 11, many ? 24 : 34), skin.icing || color, at(0, TUBE_TUBE * .19, 0, 1, 1, 1, Math.PI / 2)]);
      if (skin.bits) for (let k = 0; k < 26; k++) { const a = k * 2.4, r = TUBE_R + TUBE_TUBE * .62 * Math.sin(k * 1.7), y = TUBE_TUBE * (.19 + .9 * Math.sqrt(1 - .384 * Math.sin(k * 1.7) ** 2)); parts.push([new THREE.OctahedronGeometry(.05), skin.bits[k % skin.bits.length], at(Math.cos(a) * r, y, Math.sin(a) * r, 1.5, .5, .75, 0, a * 3, 0)]); }
    } else for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + .47;
      for (const [offset, arc, paint] of [[0, .39, '#fff8dc'], [.46, .095, ink]]) {
        const panel = new THREE.TorusGeometry(TUBE_R, TUBE_TUBE + .014, many ? 9 : 12, many ? 3 : 4, arc);
        parts.push([panel.rotateZ(a + offset).rotateX(Math.PI / 2), paint]);
      }
    }
    for (const side of [-1, 1]) {
      parts.push([new THREE.CapsuleGeometry(.045, .34, 3, 7), ink, at(side * TUBE_R, .36, 0, 1, 1, 1, Math.PI/2)]);
      parts.push([new THREE.BoxGeometry(.2,.017,.23), '#fbb84a', at(side * .94,.273,-.47)]);
      parts.push([new THREE.BoxGeometry(.15,.021,.029), ink, at(side * .94,.284,-.47)]);
      for (const dz of [-.17, .17]) parts.push([new THREE.CylinderGeometry(.055, .074, .1, 7), ink, at(side * TUBE_R, .31, dz)]);
    }
    const vinyl = merge(parts);
    if (!this.phone) {
      // Baked contact shade inside the tube; a soft coach line and glossy
      // shoulder on the moulding. No texture reads, separate shells or decals.
      const { position: p, color: c } = vinyl.attributes, stripe = new THREE.Color('#ffe7aa');
      for (let i=0; i<p.count; i++) {
        const radius = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i);
        const shade = .48 + .52 * clamp((radius-.42)*2.5, 0, 1);
        tmpC.fromBufferAttribute(c,i).multiplyScalar(shade);
        if (radius > .91 && y > .095 && y < .16) tmpC.lerp(stripe,.28);
        c.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
      }
    }
    const ring = new THREE.Mesh(vinyl, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: this.phone ? .23 : .19,
      envMapIntensity: this.phone ? 1 : 1.3,
    }));
    ring.castShadow = ring.receiveShadow = true;
    g.add(ring);
    // the ripple the tube sits in — lives in the world, not on the tube
    const rip = add(new THREE.Mesh(new THREE.RingGeometry(.99, 1.09, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })));
    rip.rotation.x = -Math.PI / 2;
    // Twin foam rails demarcate this tube's actual draft. Each edge has
    // a soft inner lip and a crisp white peak; one tiny mesh per active line.
    const trail = new THREE.BufferGeometry(), count = WAKE_ROWS * 6, idx = [];
    trail.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    trail.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage));
    for (let j = 0; j < count - 6; j++) if (j % 3 < 2) idx.push(j, j+1, j+6, j+1, j+7, j+6);
    trail.setIndex(idx);
    const wake = add(new THREE.Mesh(trail, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    })));
    wake.frustumCulled = false;
    wake.renderOrder = rip.renderOrder = 1;
    return { g, ring, rip, wake };
  }

  _wake(wake, w, t) {
    wake.visible = w.strength > .01;
    if (!wake.visible) return;
    const { position, color } = wake.geometry.attributes;
    for (let r = 0; r < WAKE_ROWS; r++) {
      const d = 9 * r / (WAKE_ROWS - 1);
      const alpha = Math.sqrt(w.strength) * Math.min(1, (9 - d) / 3);
      for (let flank = 0; flank < 2; flank++) {
        const sd = flank ? 1 : -1;
        const ripple = Math.sin(4 * d - t * 9 + sd);
        const span = .85 + .16 * d + .045 * ripple;
        for (let k = 0; k < 3; k++) {
          const offset = sd * (span + (k === 0 ? -.48 : k === 1 ? 0 : .13) * (1 + ripple * .23));
          const x = w.x - d * w.nx - offset * w.nz, z = w.z - d * w.nz + offset * w.nx;
          const i = r * 6 + flank * 3 + k;
          const h = this.sim.water.height(x, z);
          position.setXYZ(i, x, h + (k === 1 ? .095 : .035), z);
          color.setXYZW(i, k === 0 ? .06 : .91, 1, 1, k === 1 ? alpha * (.8 + ripple * .18) * clamp(2 - Math.abs(h - w.y), 0, 1) : 0);
        }
      }
    }
    position.needsUpdate = color.needsUpdate = true;
  }

  _rider(add, color, profile) {
    const g = add(new THREE.Group()), bean = new THREE.Group();
    g.add(bean);
    const skin = new THREE.MeshStandardMaterial({ color: profile.skin, roughness: .63 });
    const ink='#332832', cotton='#fff2d6', {hair, shorts}=profile;
    // Spend the triangles on heads and shoulders, not on eye glints.
    const small = r => this.phone ? r < .2 && this.sim.tubers?.length > 6 : r < .16;      // seven and eight on a phone: ears, noses and shins as coarse as a desktop's ears
    const oval=(r,x,y,z,sx,sy,sz,col)=>[new THREE.SphereGeometry(r, small(r) ? 8 : this.phone ? 10 : r>.34 ? 20 : 13,
      small(r) ? 5 : this.phone ? 9 : r>.34 ? 12 : 8),col,at(x,y,z,sx,sy,sz)];
    const flat=(x,y,z,w,h,d,col)=>[new THREE.BoxGeometry(w,h,d),col,at(x,y,z)];
    const disk=(r1,r2,h,x,y,z,col,rz=0)=>[new THREE.CylinderGeometry(r1,r2,h,12),col,at(x,y,z,1,1,1,0,rz)];
    const actor = [
      oval(.442,0,-.17,0,profile.build,1.08,.82,profile.suit || profile.skin),
      oval(.37,0,-.36,0,profile.build*.97,.58,.84,shorts),
      oval(.389,0,.33,0,1.01,1.05,.94,profile.skin),
      oval(.157,0,.14,.275,1,.75,.70,profile.skin),
      oval(.079,-.38,.29,0,1,1.13,.73,profile.skin), oval(.079,.38,.29,0,1,1.13,.73,profile.skin),
      oval(.32,0,.46,-.115,1.02,.92,.78,hair),
      // A faded open life vest, not race armour; team colour reads from behind.
      oval(.34,0,-.09,-.245,1.14,.91,.38,color),
      oval(.315,-.27,-.11,.02,.35,1,.98,color), oval(.315,.27,-.11,.02,.35,1,.98,color),
      flat(0,-.28,-.35,.55,.055,.047,ink), flat(.14,-.27,-.38,.12,.08,.04,'#d7ad59'),
      ...(this.phone ? [flat(0,-.02,-.381,.32,.11,.025,cotton), flat(-.05,-.02,-.398,.13,.024,.015,'#9a583b')] : []),
      oval(.083,0,.29,.357,1,1,1,profile.skin),
    ];
    const hatParts = [];          // comes off in a fall, so it is its own mesh (face.js)
    if(profile.hat==='bucket') {
      hatParts.push(disk(.313,.376,.245,0,.682,0,'#e1bd79'),disk(.362,.49,.11,0,.535,0,'#bc974b'),
        disk(.372,.39,.066,0,.59,0,'#705a43'),flat(0,.68,-.35,.13,.066,.032,'#eadabc'));
    } else if(profile.hat==='trucker'||profile.hat==='visor') {
      if(profile.hat==='trucker') hatParts.push(oval(.36,0,.582,-.025,1,.51,1.07,'#64798b'));
      hatParts.push(disk(.388,.39,.076,0,.55,0,color),oval(.32,0,.553,.32,1,.134,.61,ink));
    } else if(profile.hat==='bandana') {
      hatParts.push(disk(.382,.394,.11,0,.49,0,'#913f55'),oval(.10,0,.47,-.39,1,1,1,color));
    } else if(profile.hat==='perm') {
      // a cloud, and wider than her shoulders. It lifts off like any hat: it is a wig, and nobody says so
      hatParts.push(oval(.37,0,.74,-.03,1.12,.9,1.02,hair));
      for (let k = 0; k < (this.phone ? 6 : 9); k++) { const a = k / (this.phone ? 6 : 9) * 6.283; hatParts.push(oval(.19, Math.sin(a) * .36, .62 + .1 * (k & 1), -.05 + Math.cos(a) * (Math.cos(a) > .2 ? .22 : .33), 1, .95, 1, hair)); }
      if (!this.phone) hatParts.push(oval(.21,-.15,.98,-.03,1,.8,1,hair),oval(.21,.16,.95,.03,1,.8,1,hair));
    } else if(profile.hat==='cone') {
      // a paper hat on elastic: the tallest thing on the water
      hatParts.push(disk(.035,.27,.68,0,.9,-.02,cotton), oval(.105,0,1.27,-.02,1,1,1,'#ff5f9e'));
      for (const [y, r] of [[.64,.262],[.83,.184],[1.02,.108]]) hatParts.push(disk(r-.028,r+.012,.075,0,y,-.02,color));
    } else if(profile.hat==='braid') {
      hatParts.push(oval(.145,0,.14,-.33,1,1.9,1,hair),oval(.09,0,-.07,-.38,.68,1.6,.6,hair));
    } else {
      hatParts.push(flat(-.14,.353,.36,.19,.106,.039,'#465866'),flat(.14,.353,.36,.19,.106,.039,'#465866'),
        flat(0,.365,.387,.11,.032,.05,ink));
    }
    if(profile.hat==='trucker'||profile.hat==='bandana') {
      actor.push(oval(.16,0,.137,.3,1,.65,.64,hair));          // the moustache acts, so face.js has it
    }
    if (!this.phone) {
      const gold = '#ffae36', lens = '#245780';
      actor.push(oval(.392,0,-.418,0,profile.build*.998,.73,.886,shorts));
      const hoop = (r,thick,y,paint) => [new THREE.TorusGeometry(r,thick,5,24),paint,at(0,y,0,1,1,1,Math.PI/2)];
      // Different silhouettes, a real rim around the glasses, sun in the
      // lenses, catchlights and cheek colour even on the end-of-race orbit.
      for (const side of [-1,1]) {
        const x = side*.14;
        actor.push(oval(.049,side*.37,.285,.044,.85,1.08,.41,'#bd645b'));
        actor.push(oval(.046,side*.228,.265,.29,1.14,.55,.44,'#e57964'));
        if (profile.hat === 'glasses') {
          hatParts.push(oval(.115,x,.353,.382,1,.72,.26,ink),
            oval(.102,x,.353,.393,1,.71,.24,lens),
            [new THREE.BoxGeometry(.032,.096,.008), '#8bebed', at(x-.017,.36,.419,1,1,1,0,-.35)],
            [new THREE.BoxGeometry(.012,.077,.008), '#e8ffff', at(x+.017,.353,.419,1,1,1,0,-.35)],
            flat(x,.424,.393,.165,.016,.018,gold));
        }
        actor.push(oval(.061,side*.318,.412,.07,.87,1.37,.86,hair));
        // Padded front panels with cream edging and seatbelt buckles.
        actor.push(oval(.13,side*.30,-.113,.202,1.03,1.85,.78,color),
          oval(.052,side*.232,-.114,.264,.51,3.54,.48,cotton),
          flat(side*.31,-.144,.304,.167,.063,.029,ink),
          flat(side*.30,-.144,.327,.055,.046,.023,gold),
          oval(.125,side*.285,-.091,-.271,1.07,1.87,.72,color),
          flat(side*.22,-.088,-.364,.034,.24,.028,cotton));
      }
      // Sunset club patch on the back of each vest.
      actor.push(oval(.151,0,-.055,-.398,1.1,.94,.13,ink),
        oval(.101,0,-.034,-.418,1,.96,.08,gold),
        flat(0,-.065,-.43,.25,.033,.014,'#ff8159'),
        flat(0,-.105,-.431,.236,.024,.014,'#67f6ed'),
        flat(0,-.143,-.43,.176,.018,.014,cotton));
      if (profile.hat==='bucket') {
        hatParts.push(hoop(.474,.019,.488,cotton), hoop(.323,.017,.785,'#f3d9a1'),
          disk(.372,.377,.079,0,.62,0,'#2d4d60'),
          flat(0,.633,.385,.135,.095,.027,color), flat(0,.633,.401,.076,.026,.008,cotton));
      } else if (profile.hat==='trucker'||profile.hat==='visor') {
        hatParts.push(hoop(.386,.012,.516,cotton),oval(.052,0,.758,0,1,.51,1,color),
          flat(0,.591,.36,.16,.122,.043,cotton),flat(0,.59,.388,.096,.049,.02,color));
      } else if (profile.hat==='bandana') {
        hatParts.push(hoop(.39,.012,.493,cotton),oval(.09,.082,.406,-.406,1.22,.54,.87,color));
      }
    }
    // the head turns and the hat leaves it: anything above the collar is the head's
    const skull = ([, , m]) => m.elements[13] > .1, head = new THREE.Group(), hat = new THREE.Group();
    const body = new THREE.Mesh(merge(actor.filter(p => !skull(p))), this.crewMat);
    const headM = new THREE.Mesh(merge(actor.filter(skull)), this.crewMat), hatM = new THREE.Mesh(merge(hatParts), this.crewMat);
    body.castShadow=headM.castShadow=hatM.castShadow=true;
    head.add(headM, hat); hat.add(hatM); bean.add(body, head);
    const face = new Face(head, hat, profile.hat, { skin: profile.skin, hair, phone: this.phone });
    const legs = new THREE.Mesh(merge([-1,1].flatMap(side=>[
      oval(.2,side*.23,-.46,.32,1,1.05,1.8,shorts),
      oval(.16,side*.245,-.47,.62,.9,1.18,1.5,profile.skin),
      oval(.164,side*.251,-.448,.775,.82,.55,1.1,'#363138'),
      flat(side*.251,-.39,.79,.217,.063,.087,color),
    ])),this.crewMat);
    bean.add(legs);
    // the tall can: the printed wall is one mesh, the metal and the foam another riding on it
    const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(.134, .134, .43, this.phone ? 12 : 18, 1, true),
      new THREE.MeshStandardMaterial({ map: fizzLabel(profile.cup, profile.fizz), roughness: .3, metalness: .1 })));
    cup.add(new THREE.Mesh(merge([
      disk(.112,.134,.034,0,.232,0,'#e4e6dc'),
      disk(.134,.112,.034,0,-.232,0,'#cfd3d2'),
      disk(.114,.114,.014,0,.254,0,'#b9bdbb'),
      flat(0,.266,.018,.05,.009,.08,'#495256'),
      oval(.05,.055,.262,-.045,1.1,.5,1,'#ffffff'),
      ...(this.phone ? [] : [oval(.036,-.02,.264,-.075,1,.6,1,'#ffffff'), oval(.03,.1,.24,-.062,1,.9,1,'#ffffff')]),
    ]),this.vcMat));
    cup.castShadow=true; cup.scale.setScalar(1.45);      // grande
    const sipAt = new THREE.Vector3(), handAt = new THREE.Vector3();
    // the slingshot, held out front
    const wood = new THREE.MeshStandardMaterial({ color: '#b7783f', roughness: 0.7 });
    const sling = new THREE.Group();
    const stick = (x, y, rz, len) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, len, 6), wood); m.position.set(x, y, 0); m.rotation.z = rz; sling.add(m); };
    stick(0, -0.12, 0, 0.26); stick(0.08, 0.1, -0.5, 0.26); stick(-0.08, 0.1, 0.5, 0.26);
    sling.position.set(0, 0.12, 0.62);
    g.add(sling);
    // whatever the crate gave you, in the weapon hand (origin at the hand, pointing along the arm)
    const held = {};
    const models = {
      paddle: [[new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), '#b7783f', at(0, -0.45, 0)], [new THREE.BoxGeometry(0.36, 0.52, 0.05), '#ff5a4d', at(0, -1.1, 0)], [new THREE.BoxGeometry(0.36, 0.1, 0.055), '#ffffff', at(0, -1.0, 0)]],
      noodle: [[new THREE.CapsuleGeometry(0.075, 2.3, 4, 8), '#ff7ad1', at(0, -1.2, 0)], [new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), '#ffffff', at(0, -0.4, 0)], [new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), '#ffffff', at(0, -2.0, 0)]],
      squirt: [[new THREE.CapsuleGeometry(.105, .42, 3, 10), '#ff7a1f', at(0, -.3, 0)], [new THREE.BoxGeometry(.225, .3, .07), '#ffd52e', at(0, -.3, 0)], [new THREE.CylinderGeometry(.062, .062, .4, 10), '#ffffff', at(0, -.76, 0)], [new THREE.CylinderGeometry(.075, .115, .13, 12), '#ff3f6e', at(0, -.98, 0)], [new THREE.CylinderGeometry(.155, .155, .44, 12), '#45b4ff', at(0, -.29, .23)]],
      horn: [[new THREE.CylinderGeometry(0.085, 0.085, 0.28, 10), '#ffffff', at(0, -0.02, 0)], [new THREE.ConeGeometry(0.24, 0.34, 12, 1, true), '#ff3b4e', at(0, -0.34, 0)]],
      bubble: [[new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), '#b28dff', at(0, -0.25, 0)], [new THREE.TorusGeometry(0.15, 0.03, 6, 16), '#ff7ad1', at(0, -0.64, 0)]],
    };
    const armHeld = new THREE.Group(); armHeld.position.y = -0.3;
    for (const k of WEAPON_IDS) {
      if (k === 'sling') { held[k] = sling; continue; }
      let m;
      if (models[k]) m = new THREE.Mesh(merge(models[k]), this.vcMat);
      else { m = new THREE.Mesh(this.geo[k], this.vcMat); m.position.y = -0.22; m.rotation.x = Math.PI / 2; m.scale.setScalar(k === 'balloon' ? 0.9 : 0.62); }
      m.castShadow = true; m.visible = false;
      if (k === 'horn') m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide });
      held[k] = m; armHeld.add(m);
    }
    // a swing's swoosh, the bubble you are stuck in, the stars you see
    const swoosh = add(new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 24, 1, 0, 2.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    swoosh.geometry.rotateX(-Math.PI / 2); swoosh.visible = false;
    const bubble = add(new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16), this.bubMat)); bubble.visible = false;
    const stars = add(new THREE.Group()); stars.visible = false;
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffe14d' });
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat); st.position.set(Math.cos(k * 2.09) * 0.5, 0, Math.sin(k * 2.09) * 0.5); stars.add(st); }
    const band = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#2a2030' }));
    band.frustumCulled = false;
    g.add(band);
    const pouch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshStandardMaterial({ color: '#4a4f66' }));
    g.add(pouch);
    const arms = [0, 1].map(() => {
      const a = add(new THREE.Group());
      if (!this.phone) {
        const arm = new THREE.Mesh(merge([
          [new THREE.CapsuleGeometry(.103,.4,4,10),profile.skin,null],
          disk(.114,.112,.064,0,-.183,0,color),
          disk(.117,.115,.016,0,-.221,0,cotton),
          oval(.135,0,-.31,0,1,1,1,profile.skin),
          oval(.061,.083,-.284,.086,1,1.33,1,profile.skin),
        ]),this.crewMat);
        arm.castShadow = true; a.add(arm);
        return a;
      }
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 10), skin); m.castShadow = true;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin); h.position.y = -0.3;
      a.add(m, h);
      return a;
    });
    arms[1].add(armHeld);
    const limbs = this.sim.scuffle && [0, 1].map(() => limb(THREE, add, profile.skin, color)), toys = this.box?.arm(armHeld), tour = this.tourBox?.hand(armHeld);
    // aim arrow on the water, in the player's colour
    const sh = new THREE.Shape();
    sh.moveTo(-0.14, 0); sh.lineTo(0.14, 0); sh.lineTo(0.14, 1); sh.lineTo(0.34, 1); sh.lineTo(0, 1.5); sh.lineTo(-0.34, 1); sh.lineTo(-0.14, 1); sh.closePath();
    const arrow = add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })));
    arrow.geometry.rotateX(Math.PI / 2);          // lie flat, pointing +z
    const solid = [body, headM, hatM, legs, ...cup.children, ...sling.children, ...arms.flatMap(a => a.children.filter(m => m.isMesh)), ...(limbs || []).flatMap(l => [l.arm, ...l.hand.children]), ...(tour?.all || [])];
    return { solid, limb: limbs && limbs[0], limbs, toys, tour, fizz: profile.cup, g, bean, face, legs, cup, sipAt, handAt, band, pouch, arms, arrow, held, jet: new Jet(add), swoosh, bubble, stars, squash: 0, swooshT: 0, wakeT: 0 };
  }

  // ── events from the sim → particles and shake ────────────────────────────
  /** one lens behind one person: it only shakes for what happens near them (panes.js does the same for a couch) */
  event(e) {
    const s = this.shake, k = this.kick; this._event(e); if (e.x === undefined || !this.chasing || this.panes?.on) return;
    const f = clamp(1.35 - Math.hypot(e.x - this.focus.x, e.z - this.focus.z) / 14, 0, 1); this.shake = Math.max(s, this.shake * f); this.kick = Math.max(k, this.kick * f);
  }
  _event(e) {
    const W = this.sim.water, col = id => COLORS[(this.sim.tubers[id]?.color ?? 0) % COLORS.length];
    const jolt = (id, k) => { const tu = this.sim.tubers[id]; if (!tu) return; this.riders[id].squash = Math.max(this.riders[id].squash, k); if (tu.tube) this.tubes[tu.tube.id].sq = k; };
    switch (e.t) {
      case 'dunk': case 'bump': case 'mount': case 'hop': case 'bubbled': jolt(e.id, e.t === 'hop' ? 0.5 : 1); break;
      case 'boom': case 'honk': this.kick = Math.max(this.kick, e.t === 'boom' ? 1 : 0.5);
        for (const tu of this.sim.tubers) { const p = tu.rider.translation(); if (Math.hypot(p.x - e.x, p.z - e.z) < e.r * 1.3) jolt(tu.id, 0.8); }
        break;
    }
    switch (e.t) {
      case 'splash':
        this._crown(e.x, e.z, e.slam || (e.big && !e.skim ? .76 : 0));
        this.burst(e.x, e.y, e.z, e.big ? 34 : 16, e.big ? 6 : 4, 0.2); this.puff(e.x, e.y, e.z, e.big ? 6 : 3, 1.2, 1.5, 0.4); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, e.big ? 3 : 2); if (e.big) this.shake = Math.max(this.shake, 0.35); break;
      case 'piece': if (e.what === 'bucket') {           // a bucketful in one long arc, from their hands to your hat
          for (let i = 0; i <= 7; i++) { const f = i / 7, lift = 4 * f * (1 - f) * .9; this.burst(e.fx + (e.x - e.fx) * f, e.fy + (e.y + .5 - e.fy) * f + lift, e.fz + (e.z - e.fz) * f, 4 + i, 1 + 2.6 * f, .13); }
          this._crown(e.x, e.z, .5); this.puff(e.x, e.y + .3, e.z, 4, 1.1, 1.3, .4); if (e.who >= 0) jolt(e.who, 1);
        } else if (e.what === 'five') { this.burst(e.x, e.y, e.z, 9, 2.8, .1, '#ffe08a'); jolt(e.who, .5); }
        else if (e.what === 'scoop') { this.burst(e.x, e.y, e.z, 14, 4, .13); jolt(e.who, 1); }
        else if (e.what === 'bounced') { this.burst(e.x, e.y, e.z, 10, 3, .11); jolt(e.who, .8); }
        else if (e.what === 'thrown') { this.burst(e.x, e.y - .6, e.z, 16, 4.6, .13); jolt(e.who, 1); }
        else if (e.what === 'plunge' || e.what === 'blows') { this._crown(e.x, e.z, .8); this.puff(e.x, e.y + .3, e.z, 4, 1.3, 1.5, .4); } break;
      case 'party': this.levelLook?.pool?.event(e); break;
      case 'plop': this.burst(e.x, e.y, e.z, 5, 2.2, 0.1); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 0.8, 0.4); break;
      case 'skip': this.burst(e.x, e.y, e.z, 4, 1.6, 0.08); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 0.6, 0.35); break;
      case 'dunk': this.burst(e.x, e.y + .5, e.z, 7, 3.2, .095, '#ffbe46'); this.kick = Math.max(this.kick, 0.6); this.burst(e.x, e.y, e.z, 30, 5.5, 0.2); this.puff(e.x, e.y, e.z, 5, 1.2, 1.6, 0.45); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 2.6); this.shake = Math.max(this.shake, 0.5); break;
      case 'grab': jolt(e.id, .58); jolt(e.by, .44); this.burst(e.x, e.y+.36, e.z, 7, 2, .08, '#fff3bb'); break;
      case 'toss': {
        const power = e.power ?? .65;
        jolt(e.id, 1.15);
        this.shake = Math.max(this.shake, .26+.23*power);
        this._crown(e.x,e.z,e.in === false ? power*.3 : power);      // still aboard: do not hide the wobble behind the splash
        if (!this.phone) {
          this.burst(e.x,e.y+.13,e.z,12,2+power*2,.115,col(e.id));
          for (let i=0; i<7; i++) this.fleck(e.x,e.z,.24,1,(e.sweep||0)*6 + i-3, -i*.6);
        }
        break;
      }
      case 'pileup': {
        const power = e.power ?? .5;
        jolt(e.id,.6+power*.4);
        this.burst(e.x,e.y+.23,e.z,11,2+power*3,.14,'#ffec8c');
        this.ring(e.x,W.height(e.x,e.z)+.09,e.z,1.3+power,.42,col(e.by));
        this._crown(e.x,e.z,power);
        this.shake = Math.max(this.shake, .15+.23*power);
        break;
      }
      // TAKING A TUBE, and the plunger
      case 'rim': jolt(e.id, .5); this.burst(e.x, e.y + .15, e.z, 12, 2.6, .1); this.ring(e.x, W.height(e.x, e.z) + .06, e.z, 1.2, .4); break;
      case 'steal': jolt(e.id, 1.1); jolt(e.by, .9); this._crown(e.x, e.z, .8); this.burst(e.x, e.y + .2, e.z, 26, 5, .18); this.ring(e.x, W.height(e.x, e.z) + .08, e.z, 2.6, .6, col(e.by)); this.shake = Math.max(this.shake, .4); break;
      case 'rimoff': this.burst(e.x, e.y, e.z, e.why === 'hop' || e.why === 'hit' ? 16 : 7, 3.2, .12); break;
      case 'yank': jolt(e.id, 1); this.burst(e.x, e.y + .2, e.z, 9, 3, .1, '#ffec8c'); break;
      case 'freshtube': { const y = W.height(e.x, e.z); this._crown(e.x, e.z, .62); this.burst(e.x, y + .1, e.z, 28, 4.6, .16); this.ring(e.x, y + .07, e.z, 2.2, .7); this.ring(e.x, y + .09, e.z, 1.4, .5, col(e.id)); break; }
      case 'plunge': this.burst(e.x, e.y, e.z, 5, 2, .07); break;
      case 'thunk': jolt(e.id, .8); this.burst(e.x, e.y, e.z, 10, 2.8, .09, '#fff27a'); break;
      case 'snapitem': this.burst(e.x, e.y + .5, e.z, 8, 3, .08, e.kind === 'paddle' ? '#c98a45' : '#ff7ad1'); break;
      case 'mend': this.burst(e.x, e.y + .7, e.z, 12, 2.6, .09, '#8dffb0'); jolt(e.id, .4); break;
      case 'beer': this.burst(e.x,e.y,e.z,9,4.2,.085,this.riders[e.id].fizz); this.burst(e.x,e.y+.08,e.z,10,3.4,.10,'#ffffff'); break;
      case 'bonk': this.burst(e.x, e.y + 0.4, e.z, 8, 3, 0.1, '#fff27a'); if (this.riders[e.id]) this.riders[e.id].squash = 1; break;
      case 'mount': this.burst(e.x, e.y, e.z, 12, 3, 0.14); break;
      case 'trick': {
        const me = !this.sim.tubers[e.id].bot, alone = me && this.sim.tubers.filter(t => !t.bot).length === 1; if (e.what === 'lip') break;
        if (e.what === 'up') { this.burst(e.x, e.y - .2, e.z, 16, 4.2, .12, '#ffffff'); this.burst(e.x, e.y, e.z, 6 + 3 * e.n, 3.6, .1, col(e.id)); jolt(e.id, 1); }
        else { this._crown(e.x, e.z, .34 + .12 * e.n); this.burst(e.x, e.y, e.z, 10 + 5 * e.n, 4.6, .12, e.clean ? '#ffe14d' : '#ffffff'); jolt(e.id, .9); }
        if (alone) this.kick = Math.max(this.kick, e.what === 'up' ? .45 : e.clean ? .5 + .12 * e.n : .2);
        break;
      }
      case 'hop': this.burst(e.x, e.y - 0.4, e.z, 10, 3, 0.12); break;
      case 'finish': this.burst(e.x, e.y + 1, e.z, 50, 7, 0.16, col(e.id)); this.burst(e.x, e.y + 1, e.z, 30, 5, 0.14, '#ffffff'); if (e.place === 1) this.punch = 1; break;
      case 'pickup': this.burst(e.x, e.y, e.z, 14, 3.5, 0.12, '#e2a85e'); this.burst(e.x, e.y + 0.6, e.z, 12, 3, 0.1, '#ffe14d'); if (this.riders[e.id]) this.riders[e.id].squash = 0.7; break;
      case 'boom': {
        const y = W.height(e.x, e.z), tint = e.why === 'balloon' ? '#7fdcff' : '#ffffff';
        this.burst(e.x, y, e.z, 60, 8, 0.24, tint, 1.5); this.burst(e.x, y, e.z, 26, 4, 0.16, e.why === 'balloon' ? '#a9e4f2' : '#ffe14d');
        this.puff(e.x, y, e.z, 12, 2.2, 3, 0.6, 1.5);
        this.ring(e.x, y + 0.07, e.z, e.r * 1.25, 0.7); this.ring(e.x, y + 0.07, e.z, e.r * 0.7, 0.45, tint);
        for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; this.fleck(e.x + Math.cos(a) * 0.6, e.z + Math.sin(a) * 0.6, 0.3 + Math.random() * 0.5, 1.6, Math.cos(a) * 4, Math.sin(a) * 4); }
        this.shake = Math.max(this.shake, 0.85);
        break;
      }
      case 'honk': { const y = W.height(e.x, e.z); this.ring(e.x, y + 0.5, e.z, e.r, 0.5, '#ffe14d'); this.ring(e.x, y + 0.08, e.z, e.r * 0.8, 0.7); this.shake = Math.max(this.shake, 0.4); break; }
      case 'whack': if (this.riders[e.id]) { this.riders[e.id].swooshT = 0.22; this.riders[e.id].swooshR = e.kind === 'paddle' ? 2.2 : 3.4; } break;
      case 'bump': if (e.hard) this._crown(e.x,e.z,e.power ?? .6); this.burst(e.x, e.y + 0.2, e.z, e.hard ? 22 : 10, e.hard ? 5 : 3, 0.14); if (e.hard) this.burst(e.x, e.y + 0.6, e.z, 8, 3, 0.1, '#fff27a'); this.shake = Math.max(this.shake, e.hard ? 0.5 : 0.2); break;
      case 'bubbled': this.burst(e.x, e.y, e.z, 16, 3, 0.1, '#dff6ff'); break;
      case 'unbubble': this.burst(e.x, e.y, e.z, 22, 4.5, 0.09, '#dff6ff'); break;
      case 'drop': this.burst(e.x, e.y - 0.4, e.z, 6, 2, 0.1); break;
      case 'rescue': this.puff(e.x, e.y, e.z, 6, 1.5, 0.6, 0.5); break;
    }
    this._pow(e); this.box?.event(e); this.panes?.felt(e); this.leaps?.event(e);
  }

  /** the star where it hit, and what comes down out of the sky (v49) */
  _pow(e) {
    const P = this.pow; if (e.t === 'boom' && e.why === 'anvil') { P.at('anvil', e.x, e.y + .6, e.z); this.kick = 1; }
    if (e.t === 'beach' && e.what === 'bonk') { P.at('beach', e.x, e.y + .3, e.z, .7 + .6 * e.power); this.shake = Math.max(this.shake, .3 * e.power); } else if (e.t === 'beach' || e.t === 'plug' && e.what === 'spit') this.burst(e.x, e.y + .3, e.z, 18, 5, .14, e.t === 'plug' ? '#dff6ff' : '#ff9ac0');
    if (e.t === 'bonk') { P.at(e.kind, e.x, e.y + .5, e.z); this.kick = Math.max(this.kick, .35); if (e.kind !== 'pebble') this._crown(e.x, e.z, .5); }
    else if (e.t === 'dunk' && e.by >= 0) P.at('dunk', e.x, e.y + .6, e.z); else if (e.t === 'toss' && e.in !== true) P.at('toss', e.x, e.y + .6, e.z, .7 + .5 * (e.power ?? .6)); else if (e.t === 'thunk') P.at('thunk', e.x, e.y + .3, e.z);
    else if (e.t === 'bump' && e.hard || e.t === 'pileup' && (e.power ?? 0) > .5) P.at('bump', e.x, e.y + .4, e.z, .6 + .7 * (e.power ?? .5));
    else if (e.t === 'boss' && e.what === 'hit') { P.at('mama', e.x, e.y + 1, e.z + 1.6); this.shake = Math.max(this.shake, .6); this.burst(e.x, e.y, e.z, 24, 6, .2, '#ffd21f', 1.4); }
    else if (e.t === 'boss' && e.what === 'down') { this.shake = Math.max(this.shake, 1); this.kick = Math.max(this.kick, 1); for (let i = 0; i < 5; i++) this._crown(e.x + 2.2 * Math.cos(i * 1.26), e.z + 2.2 * Math.sin(i * 1.26), 1); }
    else if (e.t === 'boss' && e.what === 'beaten') { P.at('mama', e.x, e.y + 1, e.z + 1.6, 1.4); this.burst(e.x, e.y + 1, e.z, 60, 9, .22, '#ffd21f', 1.6); }
    else if (e.t === 'low') { if (e.what === 'bonk') { P.at('toss', e.x, e.y + .7, e.z); this.burst(e.x, e.y + .8, e.z, 14, 4, .12, '#e8dcc4'); this.shake = Math.max(this.shake, .6); } if (e.what !== 'soon') this.riders[e.id].squash = 1.3; }
    else if (e.t === 'leap') { const y = this.sim.water.height(e.x, e.z); if (e.what === 'off') this.burst(e.x, e.y, e.z, 18, 4.5, .15); else { this._crown(e.x, e.z, 1); this.burst(e.x, y, e.z, 44, 8, .2, '#ffffff', 1.4); this.ring(e.x, y + .08, e.z, 3.6, .8); this.shake = Math.max(this.shake, .7); this.riders[e.id].squash = 1.2; if (e.what === 'bull') this.burst(e.x, y + .4, e.z, 36, 7, .16, '#ffd23a', 1.5); } }
  }

  _inLens(body) {
    const p = body.translation(), c = this.camera.position, h = this.head, dx = p.x - c.x, dz = p.z - c.z;
    const along = dx * h.x + dz * h.z;
    return along < 3 && along > -3 && Math.abs(dx * h.z - dz * h.x) < 1.9 && Math.abs(p.y - c.y) < 3;
  }

  // ONE PLAYER (v19): sit right behind the tube, on the water, and look where the river goes.
  // The lens rides the swell a beat late, so a wave ahead stands UP in the frame, and at a lip
  // it tips over with you.
  _chase(tu, dt, t) {
    const R = this.sim.river, W = this.sim.water, p = tu.rider.translation(), v = tu.rider.linvel(), s = -p.z;
    const first = !this.chasing, e = k => first ? 1 : 1 - Math.exp(-dt * k);
    this.chasing = true; this.eye.turned = false; this.eye.bank = -1;
    // heading: the river's own direction a little ahead, pulled toward where you are really going
    const rx = R.dcx(s + 5), sp = Math.hypot(v.x, v.z), hx = rx + (sp > 2 && v.z < -1 ? clamp(v.x / -v.z - rx, -.5, .5) * .35 : 0);
    const l = 1 / Math.hypot(hx, 1);
    const two = this.panes?.on ? null : room(this, tu, dt);              // HOLD ON: one player's lens makes room for both
    const turn = (this.eye.hold || two?.hold) && !first ? 0 : e(2.6);     // in a grip a pane may slide, never turn
    this.head.x += (hx * l - this.head.x) * turn; this.head.z += (-l - this.head.z) * turn;
    this.yaw = Math.atan2(this.head.x, -this.head.z);
    this.rush = (this.rush || 0) + (clamp((sp - 5) / 7, 0, 1) - (this.rush || 0)) * e(2);
    const tall = this.tall ?? (this.camera.aspect < 1 ? 1 : 0), back = (tall === 1 ? 6.4 : 4.7 + 1.7 * tall) + this.rush * .5 + (two ? two.back : 0), up = (tall === 1 ? 3 : 2.15 + .85 * tall) + (two ? two.up : 0), sx = two ? two.x : 0, sz = two ? two.z : 0;
    // somebody floating between you and the lens: it goes up and looks over them, and comes back down when they have gone
    let over = 0; if (!(two?.k > .5)) for (const o of this.sim.tubers) if (o !== tu && !o.out) { const q = o.rider.translation(), bx = p.x - q.x, bz = p.z - q.z, far = bx * this.head.x + bz * this.head.z, off = Math.abs(bx * this.head.z - bz * this.head.x); over = Math.max(over, smooth(.5, 1.5, far) * (1 - smooth(back + .3, back + 1.6, far)) * (1 - smooth(1, 2.1, off))); }
    this.eye.over = first ? 0 : (this.eye.over || 0) + (over - (this.eye.over || 0)) * e(over > (this.eye.over || 0) ? 5 : 1.6);
    this.focus.x += (p.x - this.focus.x) * e(11); this.focus.z += (p.z - this.focus.z) * e(14); this.fly = first ? 0 : (this.fly || 0) + ((tu.leap ? 1 : 0) - (this.fly || 0)) * e(tu.leap ? 6 : 2.5); this.focus.y += (p.y - this.focus.y) * e(5.5 + 14 * this.fly);
    let x = this.focus.x + sx - this.head.x * back, z = this.focus.z + sz - this.head.z * back;
    const hw = R.halfW(-z) - keep(R.id, -z, tall), c = R.cx(-z); x = clamp(x, c - hw, c + hw);
    const big = this.sim.pieces?.pool?.giant, floor = Math.max(W.height(x, z) + .95, big ? overBack(big, x, z, p) : -Infinity), want = Math.max(Math.min(this.focus.y + up + this.eye.over * OVER, R.surfY(-z) + ceiling(R.id, -z) + 40 * this.fly), floor);      // THE LEAP: up there with you, and looking down to where it ends
    this.camera.position.x = x; this.camera.position.z = z;
    this.camera.position.y = Math.max(floor - .35, first ? want : this.camera.position.y + (want - this.camera.position.y) * e((want > this.camera.position.y ? 7 : 5) + 14 * this.fly));
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const s2 = this.shakeOn ? this.shake * this.shake * .5 : 0, a = 7, ls = s + a;
    const ly = R.surfY(ls) + .9 + (this.focus.y - R.surfY(s)) * .35 + (this.focus.y - 1.9 - (R.surfY(ls) + .9 + (this.focus.y - R.surfY(s)) * .35)) * this.fly;
    this.lookY = first ? ly : this.lookY + (ly - this.lookY) * e(6 + 14 * this.fly);
    this.camera.up.set(this.shakeOn ? Math.sin(this.yaw) * 0 - R.tilt(s) * .8 : 0, 1, 0).normalize();
    this.camera.lookAt(this.focus.x + sx + this.head.x * a + Math.sin(t * 61) * s2, this.lookY + Math.cos(t * 47) * s2, this.focus.z + sz + this.head.z * a);
    this.camera.up.set(0, 1, 0);
    // water on the lens: a hit, a hard landing, or your own head under
    if (!tu.seated && p.y < W.height(p.x, p.z) - .1) this.wet = Math.min(1, this.wet + dt * 1.6);
  }

  toScreen(x, y, z, out) {
    tmp.set(x, y, z).project(this.camera);
    out.x = (tmp.x * 0.5 + 0.5) * this.renderer.domElement.clientWidth;
    out.y = (-tmp.y * 0.5 + 0.5) * this.renderer.domElement.clientHeight;
    out.on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    return out;
  }

  // ── every frame ──────────────────────────────────────────────────────────
  update(dt) {
    const sim = this.sim;
    if (!sim) return;
    const R = sim.river;
    for (const { gate, actuator, light } of this.sluices) {
      const phase = R.gateState(gate, sim.water.t);
      actuator.position.y = 5.85 + phase.lift * 2.1;
      light.material.color.set(phase.open ? '#66ffb9' : '#ffae4f');
    }
    if (!sim || this.lost) return;
    const t = sim.clock, couch = this.panes?.live(), home = couch ? null : comeHome(this, dt);

    sim.tubes.forEach((tb, i) => {
      const v = this.tubes[i], p = tb.body.translation(), q = tb.body.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      v.sq = Math.max(0, (v.sq || 0) - dt * 3.2);
      const tq = 0.22 * v.sq * Math.cos(v.sq * 11);
      v.g.scale.set(1 + tq, 1 - tq * 1.4, 1 + tq);
      const wy = sim.water.height(p.x, p.z);
      // a moving tube leaves foam behind it, carried off by the current
      const tv = tb.body.linvel();
      sim.water.flow(p.x, p.z, _fl);
      const rel = Math.hypot(tv.x - _fl.x, tv.z - _fl.z);
      if (tb.wet > 0 && (v.wakeT = (v.wakeT || 0) - dt * (0.5 + rel)) < 0) {
        v.wakeT = 0.22;
        const a = Math.random() * 6.28;
        this.fleck(p.x + Math.cos(a) * 0.8, p.z + Math.sin(a) * 0.8, 0.22 + Math.min(0.5, rel * 0.1) + Math.random() * 0.15, 1.1 + Math.random() * 0.6);
      }
      if (this.white) v.wake.visible = false; else this._wake(v.wake, tb.wakeLine, t);      // the canyon draws wakes into the water itself
      const surf = tb.rider?.wakeSurf || 0;
      v.rip.material.color.setRGB(1, 1, 1 - surf);
      v.rip.material.opacity = this.white ? surf * .8 : .44 + surf * .56;
      v.rip.visible = tb.wet > 0 && v.rip.material.opacity > .02;
      v.rip.position.set(p.x, wy + 0.04, p.z);
      const pulse = 1 + 0.06 * Math.sin(t * 5 + i) + .21 * surf;
      v.rip.scale.set(pulse, pulse, 1);
    });

    let cx = 0, cy = 0, cz = 0, n = 0;
    const anyOut = sim.tubers.some(k => !k.finished), humansOut = sim.tubers.some(k => !k.finished && !k.bot);
    // the camera follows the people on the couch; bots may leave the frame
    const framed = tu => !anyOut || (!tu.finished && (!humansOut || !tu.bot));
    sim.tubers.forEach((tu, i) => {
      const v = this.riders[i], p = tu.rider.translation(), q = tu.rider.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      v.squash = Math.max(0, v.squash - dt * 4);
      const sq = 1 - 0.36 * v.squash * Math.cos(v.squash * 9);
      v.bean.scale.set(1.08 / Math.sqrt(sq), 1.13 * sq, 1.07 / Math.sqrt(sq));
      // DRUNK (v16): the body above the hips lolls on top of the physics lean, a slow loop with a
      // hiccup in it, and after a knock it goes properly floppy for a few seconds
      const drunk = tu.seated ? .13 + .1 * (tu.buzz ?? .45) + .34 * (tu.wob ?? 0) : .04;
      const hic = Math.max(0, Math.sin(t * .9 + i * 2.6)) ** 24;
      v.bean.rotation.z = Math.sin(t*2.1 + i*1.9) * drunk + Math.sin(t*5.3 + i) * .04 * (tu.wob ?? 0) + tu.move.x * -.12;
      v.bean.rotation.x = tu.seated ? -.16 + Math.cos(t*1.7 + i) * drunk * .7 - hic * .22 : .06;
      if (hic > .5) v.squash = Math.max(v.squash, .25);
      v.legs.visible = tu.seated || (!this.phone && p.y > sim.water.height(p.x,p.z) + .14);
      if (tu.seated) v.legs.rotation.x = Math.sin(t*3+i*2)*.11;
      else if (v.legs.visible) v.legs.rotation.x = .99 + Math.sin(t*13+i) * (tu.flopT > 0 ? .43 : .18);
      tu.arms.forEach((a, k) => {
        const ap = a.translation(), aq = a.rotation();
        v.arms[k].position.set(ap.x, ap.y, ap.z); v.arms[k].quaternion.set(aq.x, aq.y, aq.z, aq.w);
      });
      if (sim.scuffle) { teeter(THREE, v, sim.scuffle.pose(tu)); if (v.over > .01) v.legs.rotation.x -= v.over * (.5 + .3 * Math.sin(t * 9 + i)); }      // over they go, heels in the air
      if (v.limbs) clamber(THREE, v, tu, dt, t);
      // A sip here is a visual beat on slow water, never a physics penalty.
      const sip = Math.max(0, 1 - Math.abs(((t+i*2.27)%(sim.rowdy ? 6.8 : 10))-4.9)*1.32);
      const sipBlend = tu.seated && !tu.charging && R.rapid(tu.s)<.25 ? sip*sip*(1-v.face.busy) : 0;
      v.cupOn = v.cup.visible = !!tu.beer || tu.seated && tu.bubbleT <= 0 && tu.beerBack <= 0;
      if (tu.beer) {
        const b=tu.beer;
        v.cup.position.set(b.x,b.y,b.z); v.cup.rotation.set(b.age*9,b.age*12,b.age*6.8);
      } else if (v.cup.visible) {
        v.handAt.set(0,-.29,.105).applyQuaternion(v.arms[0].quaternion).add(v.arms[0].position);
        // A seated rider keeps the can above the tube, including on idle water.
        v.sipAt.set(-.84,.36,.02).applyQuaternion(v.g.quaternion).add(v.g.position);
        v.cup.position.copy(v.sipAt);
        v.sipAt.set(-.2,.27,.6).applyQuaternion(v.g.quaternion).add(v.g.position);
        v.cup.position.lerp(v.sipAt,sipBlend);
        if (v.over > .01 && !tu.grip && !tu.grippedBy) v.cup.position.lerp(v.handAt, Math.min(1, v.over * 1.3));      // the can goes where the arm is flung
        v.arms[0].position.x += (v.cup.position.x-v.handAt.x)*.58;
        v.arms[0].position.y += (v.cup.position.y-.13-v.handAt.y)*.57;
        v.arms[0].position.z += (v.cup.position.z-v.handAt.z)*.58;
        v.cup.rotation.set(.08 + sipBlend*1.24, Math.PI/2 + .3*Math.sin(t*.7+i), v.bean.rotation.z*.78);
      }
      v.face.pose(v, tu, this.fear?.riders[i] || REST, { t, dt, cam: this.nearLens(p), seen: faceSeen(p, this.nearLens(p)), view: this });
      hold(THREE, v, tu, dt, sim.scuffle); cling(THREE, v, tu);
      // the band: fork tips to the pouch, pulled back by the charge
      const pull = 0.62 - 0.55 * tu.charge, bp = v.band.geometry.attributes.position.array;
      bp[0] = 0.14; bp[1] = 0.33; bp[2] = 0.62; bp[3] = 0; bp[4] = 0.3; bp[5] = pull; bp[6] = -0.14; bp[7] = 0.33; bp[8] = 0.62;
      v.band.geometry.attributes.position.needsUpdate = true;
      const kind = tu.item ? tu.item.kind : '';
      for (const k of WEAPON_IDS) v.held[k].visible = k === kind && !v.toys?.[k] && !(tu.charging && k === 'balloon' && tu.charge > 0.98 && false);
      if (v.toys) this.box.hold(v, tu, dt, t);
      if (v.tour) this.tourBox.hold(v, tu, t);
      v.band.visible = kind === 'sling';
      v.pouch.position.set(0, 0.3, pull); v.pouch.visible = tu.charging && kind === 'sling';
      v.jet.update(this, v, tu, dt, t);
      if (tu.soakT > .15 && Math.random() < dt * 26 * tu.soakT) this.burst(p.x + (Math.random() - .5) * .5, p.y + .3, p.z, 1, .7, .06, '#45b4ff', .4);      // dripping
      v.swooshT -= dt;
      v.swoosh.visible = v.swooshT > 0;
      if (v.swoosh.visible && this.sim.river.canyon) {
        // the canyon: a thin streak off the end of the paddle, low and gone at once, so it hides nobody's face
        const k = 1 - v.swooshT / .22; v.swoosh.visible = k < .7; if (v.swoosh.geometry !== this.streak) v.swoosh.geometry = this.streak ||= streak();
        v.swoosh.position.set(p.x, p.y + .02, p.z); v.swoosh.rotation.y = Math.atan2(tu.aim.x, tu.aim.z) - Math.PI / 2 - 1.1 + (k - .35) * 2.6;
        v.swoosh.scale.setScalar(v.swooshR * .8); v.swoosh.material.opacity = .8 * (1 - k / .7);
      } else if (v.swoosh.visible) {
        const k = 1 - v.swooshT / 0.22;
        v.swoosh.position.set(p.x, p.y + 0.35, p.z);
        v.swoosh.rotation.y = Math.atan2(tu.aim.x, tu.aim.z) - Math.PI / 2 - 1.1 + (k - 0.5) * 1.6;
        v.swoosh.scale.setScalar(v.swooshR); v.swoosh.material.opacity = 0.75 * (1 - k);
      }
      v.bubble.visible = tu.bubbleT > 0;
      if (v.bubble.visible) {
        const c = tu.seated ? tu.tube.body.translation() : p;
        v.bubble.position.set(c.x, c.y + 0.45, c.z);
        v.bubble.scale.set(1 + 0.05 * Math.sin(t * 6), 1 + 0.05 * Math.sin(t * 7 + 1), 1 + 0.05 * Math.cos(t * 6));
      }
      v.stars.visible = tu.dizzyT > 0;
      if (v.stars.visible) { v.stars.position.set(p.x, p.y + 0.95, p.z); v.stars.rotation.y = t * 7; }
      // the aim arrow
      const base = tu.seated ? tu.tube.body.translation() : p;
      v.arrow.visible = !tu.finished && tu.bubbleT <= 0 && (tu.bot ? tu.charging : !!tu.item);
      v.arrow.position.set(base.x + tu.aim.x * 1.25, sim.water.height(base.x, base.z) + 0.12, base.z + tu.aim.z * 1.25);
      v.arrow.rotation.y = Math.atan2(tu.aim.x, tu.aim.z);
      const len = 0.8 + 1.6 * tu.charge;
      v.arrow.scale.set(1 + 0.5 * tu.charge, 1, len);
      v.arrow.material.opacity = tu.charging ? 0.95 : 0.4;
      if (framed(tu)) { cx += p.x; cy += p.y; cz += p.z; n++; }
    });

    this.box?.update(dt, t); this.tourBox?.update(dt, t); this.lastView?.update(); this.leaps?.update(sim.tubers.find(q => !q.bot && q.leap) || null, dt); this.mama?.update(this.camera); this.ghost?.update(t); this.pow.update(this.camera, dt);
    // mines: wild ones and dropped ones, a red lamp blinking once they are live
    for (const d of sim.mines) {
      let m = this.mineViews.get(d);
      if (!d.alive || (!d.body && Math.abs(d.z - this.camera.position.z) > 140)) { if (m) m.visible = false; continue; }
      if (!m) {
        m = new THREE.Group();
        const duck = new THREE.Mesh(this.geo.mine, this.vcMat); duck.castShadow = true;
        const lamp = new THREE.Mesh(this.lampGeo, this.lampOff); lamp.position.set(0, 0.66, 0.2);
        m.add(duck, lamp); m.userData.lamp = lamp; m.rotation.y = d.id * 2.1;
        if (!d.wild && d.owner) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14), new THREE.MeshStandardMaterial({ color: COLORS[d.owner.color % COLORS.length] })); band.rotation.x = Math.PI / 2; band.position.set(0, 0.2, 0.2); m.add(band); }
        this.course.add(m); this.mineViews.set(d, m);
      }
      m.visible = true;
      const p = sim.minePos(d, tmp);
      m.position.set(p.x, p.y, p.z);
      if (d.body) { const q = d.body.rotation(); m.quaternion.set(q.x, q.y, q.z, q.w); }
      else m.rotation.set(Math.sin(t * 2 + d.id) * 0.12, d.id * 2.1 + Math.sin(t * 0.6 + d.id) * 0.5, 0);
      const fast = d.fuse >= 0 ? 30 : 6;
      m.userData.lamp.material = d.armT <= 0 && Math.sin(t * fast + d.id) > 0 ? this.lampOn : this.lampOff;
      m.scale.setScalar(d.fuse >= 0 ? 1.25 : 1);
    }
    // crates bob and turn; a taken one pops back in when it returns
    sim.crates.forEach((c, i) => {
      const want = c.respawn > 0 ? 0 : 1;
      const k = this.crateK[i] += (want - this.crateK[i]) * Math.min(1, dt * (want ? 6 : 14));
      const near = Math.abs(c.s + this.focus.z) < 120;
      if (k < 0.02 || !near) tmpM.makeScale(0, 0, 0);
      else {
        tmpQ.setFromEuler(new THREE.Euler(Math.sin(t * 1.7 + i) * 0.12, t * 0.9 + i, Math.cos(t * 1.3 + i) * 0.12));
        tmpM.compose(tmp.set(c.x, sim.water.height(c.x, c.z) + 0.28 + 0.08 * Math.sin(t * 2.4 + i), c.z), tmpQ, new THREE.Vector3(k, k, k));
      }
      this.crates.setMatrixAt(i, tmpM);
    });
    this.crates.instanceMatrix.needsUpdate = true;
    // balloons, bubbles, homing ducks
    const used = { balloon: 0, bubble: 0, homing: 0 };
    for (const sh of sim.shots) {
      const m = this.shotPool[sh.kind][used[sh.kind]++];
      if (!m) continue;
      m.visible = true; m.position.set(sh.x, sh.y, sh.z);
      if (sh.kind === 'homing') {
        m.rotation.set(0, Math.atan2(sh.vx, sh.vz), Math.sin(t * 30) * 0.15); m.scale.setScalar(1.15);
        if (Math.random() < 0.7) this.fleck(sh.x - sh.vx * 0.4, sh.z - sh.vz * 0.4, 0.25 + Math.random() * 0.25, 0.8);
        if (Math.random() < 0.5) this.burst(sh.x - sh.vx * 0.5, sh.y, sh.z - sh.vz * 0.5, 1, 2, 0.08);
      } else if (sh.kind === 'balloon') { m.rotation.set(sh.age * 5, sh.age * 3, 0); m.scale.set(1 + 0.12 * Math.sin(sh.age * 22), 1 - 0.12 * Math.sin(sh.age * 22), 1); }
      else m.scale.setScalar(1 + 0.08 * Math.sin(sh.age * 14));
    }
    for (const k in used) for (let i = used[k]; i < this.shotPool[k].length; i++) this.shotPool[k][i].visible = false;
    for (const c of this.clouds) c.position.x += c.userData.v * dt;
    for (const m of this.aerostats) {
      m.position.y = m.userData.y + .68 * Math.sin(t * .73 + m.position.z);
      m.rotation.y = t * .16;
      m.rotation.z = .045 * Math.sin(t + m.position.z);
    }
    sim.lines.forEach((l, i) => {
      const v = this.lines[i], on = l.alive && Math.abs(l.s + this.focus.z) < 130;
      v.post.visible = v.rope.visible = on; for (const m of v.buoys) m.visible = on;
      if (!on) return;
      const y0 = sim.water.height(l.x, l.z), rp = v.rope.geometry.attributes.position;
      v.post.position.set(l.x, y0 + 0.2, l.z);
      rp.setXYZ(0, l.x, y0 + 0.25, l.z);
      v.buoys.forEach((m, j) => {
        if (l.buoys) { const p = l.buoys[j].translation(); m.position.set(p.x, p.y, p.z); }
        else { const z = l.z - 0.9 * (j + 1); m.position.set(l.x, sim.water.height(l.x, z) + 0.12, z); }
        rp.setXYZ(j + 1, m.position.x, m.position.y, m.position.z);
      });
      rp.needsUpdate = true;
    });
    for (const k in this.floats) this.floats[k].count = 0;
    const F = this._fl, camZ = this.camera.position.z;
    for (const f of sim.floats) {
      if (!f.alive || !f.body && Math.abs(f.z - camZ) >= 140) continue;
      if (f.body) { const p = f.body.translation(), q = f.body.rotation(); F.p.set(p.x, p.y, p.z); F.q.set(q.x, q.y, q.z, q.w); }
      else {
        F.p.set(f.x, sim.water.height(f.x, f.z) + 0.1, f.z);
        if (f.kind === 'log') F.q.setFromEuler(F.e.set(0, f.yaw, Math.PI / 2, 'YXZ')); else F.q.identity();
      }
      const m = this.floats[f.kind === 'log' || f.kind === 'ball' ? f.kind : 'barrel']; m.setMatrixAt(m.count++, F.m.compose(F.p, F.q, F.one));
    }
    for (const k in this.floats) this.floats[k].instanceMatrix.needsUpdate = true;
    this.pebbles.forEach((m, i) => {
      const pb = sim.pebbles[i];
      m.visible = !!pb;
      if (pb) { const p = pb.body.translation(); m.position.set(p.x, p.y, p.z); }
    });

    // THE PODIUM (v17): when it is over, the first three climb onto a raft at the finish and
    // bounce with their arms up. Only the drawing moves; the bodies stay in the river.
    const over = sim.phase === 'done' && !home && !(this.packT > 0);      // the race may end just as the lens has gone to the others: they get their second first
    const raft = this.podium, podium = over && !this.lost ? this._podium(sim) : null;
    if (podium && !raft && R.canyon) this.cut = true;          // the raft is on the far side of them: a flight there goes through a head
    if (podium) {
      sim.standings().filter(tu => tu.finished).slice(0, 3).forEach((tu, k) => {
        const v = this.riders[tu.id], s = podium.spots[k], hop = Math.abs(Math.sin(t * (5.5 + k) + k * 1.3)) * (k ? .18 : .32);
        v.g.position.set(s.x, s.y + hop, s.z); v.g.quaternion.copy(podium.face);
        v.bean.rotation.z = Math.sin(t * 7 + k) * .14; v.bean.rotation.x = -.1;
        v.legs.visible = true; v.legs.rotation.x = 0;
        v.face.force = 'relief';          // drawn from the next frame on
        for (let a = 0; a < 2; a++) {
          const sg = a ? 1 : -1, w = Math.sin(t * 9 + a * 2 + k) * .12;
          v.arms[a].position.set(s.x + sg * (.44 + w), s.y + hop + .78, s.z);
          v.arms[a].quaternion.setFromEuler(new THREE.Euler(0, 0, sg * (-.35 + w)));
        }
        if (k === 0 && (this.podConf = (this.podConf || 0) - dt) < 0) {
          this.podConf = .22;
          this.burst(s.x + (Math.random() - .5) * 4, s.y + 2.5 + Math.random() * 1.5, s.z + (Math.random() - .5) * 2, 8, 2.6, .11, COLORS[Math.random() * COLORS.length | 0], .4);
        }
      });
    }
    const washed = sim.last && !couch && sim.phase === 'run' ? alone(sim) : null;      // alone on the couch, and out
    if (!couch) { if (!washed?.out) { this.eye.turned = false; this.eye.bank = -1; } this.sheetZ = undefined; }
    // the race is over: go and look at who won
    const win = over ? sim.standings()[0] : null;
    if (win) {
      if (!(R.canyon && calm())) this.winT += dt;
      if (this.cut) { this.chasing = false; this.rush = this.shake = 0; }        // or the lens would go on widening for a chase
      const p = podium ? podium.look : win.rider.translation(), a = Math.PI + Math.sin(this.winT * 0.6) * 0.8,   // stay over the water, looking back up at their face
         ck = this.cut ? 1 : 1 - Math.exp(-dt * 3);
      this.focus.x += (p.x - this.focus.x) * ck; this.focus.y += (p.y - this.focus.y) * ck; this.focus.z += (p.z - this.focus.z) * ck;
      // far enough for three of them side by side in what is free of the screen: the results stand beside them, or under them (main.js: view.beside)
      this.cheer = Math.min(1, (this.cheer || 0) + (podium ? dt / 1.4 : 0));            // the sun comes out for them (weather.js)
      const free = this.beside || WHOLE, tan = Math.tan(this.camera.fov * Math.PI / 360), wide = tan * this.camera.aspect;
      this.roomX = (this.roomX || 0) + ((free.x - 1) - (this.roomX || 0)) * (this.cut || calm() ? 1 : 1 - Math.exp(-dt * 5)); this.roomY = (this.roomY || 0) + ((1 - free.y) - (this.roomY || 0)) * (this.cut || calm() ? 1 : 1 - Math.exp(-dt * 5));
      const rr = podium ? Math.min(13, Math.max(7.6, 3 / (wide * free.x), 2.5 / (tan * free.y))) : 5.2, aa = podium ? Math.PI + Math.sin(this.winT * .4) * .35 : a;
      this.camera.position.x += (p.x + Math.sin(aa) * rr - this.camera.position.x) * ck;
      this.camera.position.y += (p.y + (podium ? 1.2 : 2.8) - this.camera.position.y) * ck;
      this.camera.position.z += (p.z + Math.cos(aa) * rr - this.camera.position.z) * ck;
      this.camera.lookAt(this.focus.x, this.focus.y + 0.6, this.focus.z);
      this.camera.rotateY(Math.atan(this.roomX * wide)); this.camera.rotateX(-Math.atan(this.roomY * tan));      // a free left half: look to the right of them
      if ((this.confT -= dt) < 0) {
        this.confT = 0.16;
        this.burst(p.x + (Math.random() - 0.5) * 5, p.y + 3 + Math.random() * 2, p.z + (Math.random() - 0.5) * 5, 7, 2.5, 0.11, COLORS[Math.random() * COLORS.length | 0], 0.4);
        this.riders[win.id].squash = Math.max(this.riders[win.id].squash, 0.45);
      }
    } else if (couch) this.panes.follow(dt, t);
    else if (home) homeCamera(this, home, dt);
    else if (washed?.out) { if (ashore(sim, washed, this.eye)) { bankSeat(this, washed, dt, t); this.sheetZ = this.eye.sheet; } else this._chase(washed, dt, t); }
    else if (n) {
      cx /= n; cy /= n; cz /= n;
      // The camera looks DOWN the river, so whoever is ahead is already in the
      // picture, further up it. Only the one at the back can fall off the
      // bottom: frame from them, and let distance ahead count for little.
      let rear = -1e9;
      for (const tu of sim.tubers) { if (framed(tu)) rear = Math.max(rear, tu.rider.translation().z); }
      cz += (rear - cz) * 0.45;
      let spread = 0;
      for (const tu of sim.tubers) { if (!framed(tu)) continue; const p = tu.rider.translation(), dz = p.z - cz; spread = Math.max(spread, Math.hypot(p.x - cx, dz > 0 ? dz * 1.3 : dz * 0.3)); }
      spread = Math.min(spread, 18);
      if (this.cut) { this.spread = undefined; this.shake = 0; }
      const k = this.cut ? 1 : 1 - Math.exp(-dt * 3.5);
      this.focus.x += (cx - this.focus.x) * k; this.focus.y += (cy - this.focus.y) * (this.cut ? 1 : k * 0.6); this.focus.z += (cz - this.focus.z) * k;
      const sp = this.spread = (this.spread ?? spread) + (spread - (this.spread ?? spread)) * (1 - Math.exp(-dt * 2));
      const solo = humansOut ? sim.tubers.filter(framed) : [];
      if (solo.length === 1 && sim.phase === 'run') { this._chase(solo[0], dt, t); }
      else {
      this.yaw = 0; this.chasing = false;
      const tall = this.camera.aspect < 1 ? 1.25 : 1;
      // low and close behind the pack: the river is the picture, the banks are its frame
      const h = ((this.phone ? 6.4 : 5.45) + sp * 0.5) * tall, back = (11.5 + sp * 1.0) * tall;
      const ck = this.cut ? 1 : 1 - Math.exp(-dt * 4);
      if (this.cut) this.camera.position.z = this.focus.z + back;            // the wall beside it is looked up from here
      this.camera.position.x += (this.focus.x * 0.9 + R.cx(-this.focus.z) * 0.1 - this.camera.position.x) * ck;
      if (R.canyon) { const s = -this.camera.position.z, w = R.halfW(s); this.camera.position.x = clamp(this.camera.position.x, R.cx(s) - w, R.cx(s) + w); }     // stay over the river, not in the wall beside it
      this.camera.position.y += (this.focus.y + h - this.camera.position.y) * ck;
      this.camera.position.z += (this.focus.z + back - this.camera.position.z) * ck;
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s2 = this.shakeOn ? this.shake * this.shake : 0;
      this.camera.lookAt(this.focus.x + Math.sin(t * 61) * s2, this.focus.y + Math.cos(t * 47) * s2, this.focus.z - 5.5 - sp * 0.3);
      // THE FLY-IN (v15): through the countdown a crane comes down from high over the bank and
      // settles behind the pack for GO. It never goes ahead of the start line: the water sheet
      // is built from the camera forward, so a lens out in front would look back at a dry bed.
      if (sim.phase === 'count' && sim.countT > 0 && sim.countT <= 3.01) {
        const k0 = Math.min(1, sim.countT / 2.85), k = k0 * k0 * (3 - 2 * k0);
        this.camera.position.set(this.focus.x + 16 * k, this.focus.y + h + 22 * k, this.focus.z + back * (1 - 0.6 * k));
        this.camera.lookAt(this.focus.x, this.focus.y, this.focus.z - (5.5 + sp * 0.3) * (1 - k) - 8 * k);
      }
      }
    }
    if (!couch) { if (this.cut) { this.fovAt = undefined; this.kick = 0; } this._fov(dt); }
    this.cut = false;
    this.fallTime.value = t; this.levelLook?.update(dt, t);
    this.sun.target.position.copy(this.focus);
    this.weather.update(dt, t);
    // the frame: hits punch, the fly-in and the winner shot get letterbox bars
    this.punch = this.shakeOn ? Math.max(0, this.punch - dt * 1.6) : 0;
    const cine = (sim.phase === 'count' && sim.countT > 0.15 && sim.countT <= 3.01 && !couch) || !!win;
    this.bars += ((cine ? 0.075 : 0) - this.bars) * Math.min(1, dt * 4);
    // two or more people have a pace of their own (panes.js), podium and all: this one judges a picture for one
    if (this.panes?.people.length > 1 || this.unhurried) this._last = 0;
    else { const now = performance.now(); if (this._last && this.ease.tick(now - this._last)) this._eased(); this._last = now; }
    if (couch) { this.panes.draw(dt, t); return; }
    this.skyDome.position.copy(this.camera.position);
    this._sun(this.focus);
    this._hide(); this._cull(); this._shade(true);
    this._updateWater(t, dt);
    this._updateParticles(dt);
    this._updateFx(dt, t);
    this._picture(dt, this.post);
  }

  // ── the parts of a frame that belong to one lens (panes.js runs them once for each) ──
  _fov(dt) {
    this.kick = Math.max(0, this.kick - dt * 3.5);
    this.fovAt = (this.fovAt ?? this.fov0) + ((this.chasing && !this.home ? this.fov0 + 17 + this.rush * 9 : this.fov0) - (this.fovAt ?? this.fov0)) * Math.min(1, dt * 3);
    const fov = this.fovAt + this.kick * this.kick * 5;
    if (Math.abs(fov - this.camera.fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
  }
  _sun(at) {
    this.sun.target.position.copy(at);
    if (this.phone && !this.sim.river.canyon) this.sun.position.set(at.x + 21, at.y + 30, at.z - 7);
    else this.sun.position.copy(at).addScaledVector(this.sunDir, 38);
  }
  // whoever is still floating about does not float across the picture of the winners
  _clear(sim) {
    const { look } = this.podium, up = new Set(sim.standings().filter(t => t.finished).slice(0, 3)), front = b => { const p = b.translation(); return p.z < look.z + 1.5; };
    sim.tubers.forEach((t, i) => { const v = this.riders[i], on = v.g.visible = up.has(t) || !front(t.rider); v.arms.forEach(a => { a.visible = on; }); if (v.limbs) for (const l of v.limbs) if (!on) l.arm.visible = l.hand.visible = false; if (v.cup) v.cup.visible = v.cupOn && on && !up.has(t); });
    sim.tubes.forEach((tb, i) => { this.tubes[i].g.visible = !front(tb.body); });
  }
  // nobody else sits between you and your own lens
  _hide() {
    const { sim, mine } = this, other = tu => mine < 0 ? tu.bot : tu.id !== mine; this.tourBox?.lens(mine);
    if (this.podium && this.cheer) return this._clear(sim);
    sim.tubers.forEach((tu, i) => { const v = this.riders[i], on = v.g.visible = !(this.chasing && other(tu) && this._inLens(tu.rider)); const held = !v.limbs ? 0 : tu.rim ? 2 : tu.grip || tu.grippedBy ? 1 : 0; v.arms.forEach((a, k) => { a.visible = on && k >= held; }); for (let k = 0; k < held; k++) v.limbs[k].arm.visible = v.limbs[k].hand.visible = on; v.cup.visible = v.cupOn && on; });
    sim.tubes.forEach((tb, i) => { this.tubes[i].g.visible = !(this.chasing && (!tb.rider || other(tb.rider)) && this._inLens(tb.body)); });
  }
  _cull() {
    for (const { m, s, near = -64, far = this.phone ? 140 : 190 } of this.banks) {
      const dz = (s + this.camera.position.z) * (this.eye.turned ? -1 : 1);
      if (this.panes.thin && m.isInstancedMesh && dz > ((m.userData.cast ??= m.castShadow) ? 100 : 58)) { m.visible = false; continue; }
      m.visible = dz > near && dz < far;
    }
    for (const {m,s} of this.shacks) m.visible = s + this.camera.position.z > -22 && s + this.camera.position.z < 135;
  }
  // a bank is long and wide, and the ball three puts round it reaches the shadow map from fifty metres off. Ask its box instead:
  // is it in the light's own box, and (one lens) is it outside the picture on a side its shadow falls away from? The sun is low
  // and ahead on most rivers, so whatever the lens has passed throws nothing anybody sees.
  _shade(lens) {
    if (!this.renderer.shadowMap.enabled) return; const S = this._lit ||= { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), b: new THREE.Box3(), c: new THREE.Vector3(), h: new THREE.Vector3(), f: new THREE.Frustum(), m: new THREE.Matrix4() }, { x, y, z, b, c, h, f, m: M } = S, cam = this.sun.shadow.camera, eye = this.camera, o = this.sun.position;
    z.copy(o).sub(this.sun.target.position).normalize(); x.set(0, 1, 0).cross(z).normalize(); y.copy(z).cross(x);
    if (lens) { eye.updateMatrixWorld(); f.setFromProjectionMatrix(M.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); }
    const size = a => Math.abs(a.x) * h.x + Math.abs(a.y) * h.y + Math.abs(a.z) * h.z, out = (a, lo, hi) => { const d = c.dot(a) - o.dot(a), r = size(a); return d + r < lo || d - r > hi; };
    for (const { m } of this.banks) {
      if (!m.isMesh || !m.visible || !(m.userData.cast ??= m.castShadow)) continue; const g = m.isInstancedMesh ? m : m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      m.updateWorldMatrix(false, false); b.copy(g.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(1.5); b.getCenter(c); b.getSize(h).multiplyScalar(.5);
      m.castShadow = !(out(x, cam.left, cam.right) || out(y, cam.bottom, cam.top) || out(z, -cam.far, -cam.near) || lens && f.planes.some(p => p.distanceToPoint(c) + size(p.normal) < 0 && p.normal.dot(z) >= 0));
    }
  }
  // Everything on this river gets its shader now, behind the ring, and not at the first sight of it in the middle of a race:
  // that is a freeze of a tenth of a second or more on a real machine. `warming` until the machine has them all.
  warm() {
    const r = this.renderer, was = r.getRenderTarget(), n = this.warmth = (this.warmth || 0) + 1; this.cold = false; this.warming = true;
    r.setRenderTarget(this.post?.target || null); const left = r.compile(this.scene, this.camera); r.setRenderTarget(was);
    // compileAsync() falls over when somebody leaves while it waits: what it asks about has been thrown away by then
    const wait = () => { if (this.warmth !== n) return; for (const m of left) if (r.properties.get(m).currentProgram?.isReady() ?? true) left.delete(m); if (left.size) setTimeout(wait, 10); else this.warming = false; };
    setTimeout(wait, 10); return this._shades();
  }
  // compile() knows nothing about shadows: one of each kind of thing that throws one goes into this picture, wherever it is. Returns how to put them back.
  _shades() {
    const undo = [], had = new Set(), set = (o, k, v) => { if (o[k] !== v) { const was = o[k]; undo.push(() => { o[k] = was; }); o[k] = v; } };
    if (this.renderer.shadowMap.enabled) this.scene.traverse(o => {
      const m = o.material; if (!o.isMesh || !(o.userData.cast ?? o.castShadow) || Array.isArray(m)) return;
      const kind = [o.isSkinnedMesh, o.isInstancedMesh && !!o.count, !!o.instanceColor, !!o.morphTargetInfluences, m.side, m.shadowSide, m.alphaTest > 0, !!m.map && m.alphaTest > 0, !!m.alphaMap, o.customDepthMaterial?.uuid].join(); if (had.has(kind)) return; had.add(kind);
      for (let p = o; p; p = p.parent) set(p, 'visible', true); set(o, 'castShadow', true); set(o, 'frustumCulled', false);
    });
    return () => { for (const f of undo.reverse()) f(); };
  }
  _picture(dt, post, vig = 1) {
    const back = this.cold && this.warm();
    const c = this.camera.position, d = this.camera.getWorldDirection(this._look ||= new THREE.Vector3()), seen = g => { const p = g.position, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; return g.visible && x * d.x + y * d.y + z * d.z > -4 && x * x + z * z < 1e4; };
    const n = this.riders.length; this.crewDraw.only(i => i < n ? seen(this.riders[i].g) : seen(this.riders[i - n].g) && this.riders[i - n].tour.all.some(m => m.visible)); this.ringDraw.only(i => seen(this.tubes[i].g));
    if (post && this.post && this.post.on) {
      const U = post.U;
      U.uPunch.value = 0.6 * Math.max(this.punch * this.punch, this.shakeOn && this.shake > 0.45 ? (this.shake - 0.45) * 1.2 : 0);
      this.wet = Math.max(0, this.wet - dt * .5); U.uWet.value = this.chasing && this.shakeOn ? this.wet : 0; U.uDay.value = this.uDay.value;
      U.uBars.value = this.bars; U.uDanger.value = 0; U.uFade.value = 1; U.uVig.value = vig;
      // several lenses share one pass, and the last picture is somebody else's: they do without the mirror
      const c = this.camera.position; this.white?.mirrors(post === this.post ? post.mirror : null); this.skyU.uFine.value = post.fine && U.uRays.value > 0 ? 1 : 0;
      post.render(this.scene, this.camera, dt || 1 / 60, this.sunDir, this.uDay.value > .5 && this.sim ? { sun: this.sun, floor: this.sim.river.surfY(-c.z), shaft: gorgeAir.uShaft.value, keep: post === this.post && !!this.white } : null);
    } else { this.white?.mirrors(null); this.skyU.uFine.value = 0; this.renderer.render(this.scene, this.camera); }
    if (back) back();
  }
  nearLens(p) { return (this.panes?.lenses ? this.panes.near(p) : this.camera).position; }
}
for (const k of EYE) Object.defineProperty(View.prototype, k, { get() { return this.eye[k]; }, set(v) { this.eye[k] = v; } });
