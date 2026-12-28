// prints.js — marks too small for the ground's grid: boots, the drag of a barrel,
// the splash where something landed. A texture a few centimetres to a pixel is
// wrapped round the world under the player, and marks are pressed into it: R is how
// far down, G is the lip pushed up round the edge. The sand shader turns that into
// light and shade. As you walk, the strip you walk into is wiped clean first.

import * as THREE from 'three';
import { U } from './materials.js';

const MAX = 128;
export function createPrints({ renderer, size = 1024, span = 48 }) {
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace });
  U.tPrint.value = rt.texture; U.uPrint.value.set(0, 0, span, 0);
  const cam = new THREE.Camera(), scene = new THREE.Scene(), fadeScene = new THREE.Scene();
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), aB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aA', aA); g.setAttribute('aB', aB);
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 aA, aB; varying vec2 q; varying vec4 b; void main() { q = position.xy; b = aB; float c = cos(aA.w), s = sin(aA.w); vec2 o = q * vec2(aB.x, aB.y); o = vec2(o.x * c + o.y * s, -o.x * s + o.y * c); gl_Position = vec4((aA.xy + o / ${span.toFixed(1)}) * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 q; varying vec4 b; uniform sampler2D tDetail;
      void main() {
        vec2 m = q * b.xy; float k = b.z, d; float n = texture2D(tDetail, m * 1.7 + b.w * 0.1).b - 0.5;
        if (b.w < 0.5) {            // a boot: ball, waist and heel
          vec2 s = m / 0.155; float ball = length((s - vec2(0.0, 0.34)) * vec2(1.75, 1.05)) - 0.60, heel = length((s - vec2(0.0, -0.66)) * vec2(1.75, 1.35)) - 0.40, waist = max(abs(s.x) - 0.24, abs(s.y + 0.2) - 0.5);
          d = min(min(ball, heel), waist) * 0.155;
          float tread = 0.80 + 0.20 * step(0.35, fract(s.y * 4.2)); float press = smoothstep(0.012, -0.018, d) * tread, lip = smoothstep(0.075, 0.012, d) * smoothstep(-0.006, 0.014, d);
          gl_FragColor = vec4(press * k, lip * k * (0.8 + n), 0.0, 0.0);
        } else {                    // a round dent, or a groove (longer than it is wide)
          vec2 r = b.xy * 0.68; d = length(max(abs(m) - max(r - min(r.x, r.y), 0.0), 0.0)) - min(r.x, r.y); float w = min(b.x, b.y);
          d += n * 0.16 * w; float press = smoothstep(0.05 * w, -0.55 * w, d), lip = smoothstep(0.30 * w, 0.04 * w, d) * smoothstep(-0.10 * w, 0.05 * w, d);
          gl_FragColor = vec4(press * k, lip * k * 0.9, 0.0, 0.0);
        }
      }`,
    uniforms: { tDetail: U.tDetail },
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(vec3(1.0 / 255.0), 0.0); }' }));
  fade.frustumCulled = false; fadeScene.add(fade);
  let n = 0, cx = null, cz = null, fadeT = 0; const black = new THREE.Color(0), was = new THREE.Color();

  const add = (x, z, w, l, rot, depth, type) => {
    // a mark near the edge of the wrap has to be drawn on both sides of it
    const u = x / span - Math.floor(x / span), v = z / span - Math.floor(z / span), r = Math.max(w, l) / span;
    for (const ou of u < r ? [0, 1] : u > 1 - r ? [0, -1] : [0]) for (const ov of v < r ? [0, 1] : v > 1 - r ? [0, -1] : [0]) { if (n >= MAX) return; aA.setXYZW(n, u + ou, v + ov, 0, rot); aB.setXYZW(n, w, l, depth, type); n++; }
  };
  const api = {
    boot(x, z, yaw, depth = 0.8) { add(x, z, 0.24, 0.24, yaw, depth, 0); },
    dent(x, z, r, depth = 0.8) { add(x, z, r * 1.45, r * 1.45, Math.random() * 6, depth, 1); },
    groove(x0, z0, x1, z1, w, depth = 0.7) { const L = Math.hypot(x1 - x0, z1 - z0); add((x0 + x1) / 2, (z0 + z1) / 2, w * 1.45, L / 2 + w * 1.45, Math.atan2(x1 - x0, z1 - z0), depth, 1); },
    /** call once a frame, before the scene is drawn */
    draw(x, z, dt) {
      const rt0 = renderer.getRenderTarget(), auto = renderer.autoClear, px = span / size, st = span / 16;      // the window moves a sixteenth at a time
      const gx = Math.floor(x / st), gz = Math.floor(z / st); renderer.autoClear = false; renderer.setRenderTarget(rt);
      const wipe = (a, b, w, h) => { rt.scissorTest = true; rt.scissor.set(a, b, w, h); renderer.setRenderTarget(rt); renderer.clearColor(); };
      renderer.getClearColor(was); const alpha = renderer.getClearAlpha(); renderer.setClearColor(black, 0);
      const cell = Math.round(st / px), cells = Math.round(span / st), mod = (a) => ((a % cells) + cells) % cells;
      if (cx === null || Math.abs(gx - cx) >= cells || Math.abs(gz - cz) >= cells) wipe(0, 0, size, size);
      else { while (cx !== gx) { const s = Math.sign(gx - cx); cx += s; wipe(mod(cx + s * (cells / 2 - (s > 0 ? 1 : 0))) * cell, 0, cell, size); } while (cz !== gz) { const s = Math.sign(gz - cz); cz += s; wipe(0, mod(cz + s * (cells / 2 - (s > 0 ? 1 : 0))) * cell, size, cell); } }
      cx = gx; cz = gz; rt.scissorTest = false; renderer.setRenderTarget(rt); renderer.setClearColor(was, alpha);
      fadeT += dt; if (fadeT > 0.22) { fadeT = 0; renderer.render(fadeScene, cam); }
      if (n) { g.instanceCount = n; aA.needsUpdate = aB.needsUpdate = true; renderer.render(scene, cam); n = 0; }
      renderer.setRenderTarget(rt0); renderer.autoClear = auto; U.uPrint.value.set(x, z, span, 1);
    },
    wipe() { cx = null; n = 0; },
    dispose() { rt.dispose(); for (const s of [scene, fadeScene]) s.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); },
  };
  return api;
}
