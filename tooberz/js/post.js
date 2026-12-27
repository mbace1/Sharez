// post.js — the picture after the river is drawn. Desktop only: a phone renders
// straight to the screen, because its GPU memory is the reason v6 exists.
//
//   glow       sun glints on the water, white foam and the sun bleed light
//   sun rays   the glow smeared away from where the sun sits on screen
//   grade      shadows cool, highlights gold, a touch more contrast
//   punch      a radial smear for a beat on a big hit or the winning line
//   bars       letterbox for the fly-in and the winner shot
//   grain and a vignette
//
// `?post=0` turns it off; view.js turns it off by itself if frames run long.

import * as THREE from '../vendor/three.module.min.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function createPost(renderer, { mobile }) {
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  tri.frustumCulled = false;
  const quad = new THREE.Scene(); quad.add(tri);
  const cam = new THREE.Camera();
  const opts = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, samples: mobile ? 0 : 4 });
  const rtA = new THREE.WebGLRenderTarget(4, 4, opts), rtB = new THREE.WebGLRenderTarget(4, 4, opts);

  const bright = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null } }, vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: /* glsl */`
      uniform sampler2D tMap; varying vec2 vUv;
      void main() {
        vec3 c = min(texture2D(tMap, vUv).rgb, vec3(24.0));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor = vec4(c * smoothstep(1.7, 4.2, l), 1.0);
      }`,
  });
  const blur = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: /* glsl */`
      uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tMap, vUv).rgb * 0.227;
        c += (texture2D(tMap, vUv + uDir * 1.385).rgb + texture2D(tMap, vUv - uDir * 1.385).rgb) * 0.316;
        c += (texture2D(tMap, vUv + uDir * 3.231).rgb + texture2D(tMap, vUv - uDir * 3.231).rgb) * 0.070;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const U = {
    tScene: { value: null }, tGlow: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 },
    uSun: { value: new THREE.Vector3(0.5, 0.7, 0) },          // where the sun is on screen (0..1), and how much of it shows
    uHorizon: { value: 0.6 }, uHeat: { value: 0 }, uDanger: { value: 0 }, uPunch: { value: 0 }, uFade: { value: 1 }, uBars: { value: 0 }, uWet: { value: 0 }, uDay: { value: 0 }, uVig: { value: 1 }, uRays: { value: 1 },
  };
  const final = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: VERT, depthTest: false, depthWrite: false,
    fragmentShader: /* glsl */`
      uniform sampler2D tScene, tGlow; uniform float uTime, uAspect, uHorizon, uHeat, uDanger, uPunch, uFade, uBars, uWet, uDay, uVig, uRays; uniform vec3 uSun; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 uv = vUv;
        // heat: a band of shimmer sitting on the horizon line
        float band = uHeat * exp(-pow((uv.y - uHorizon) * 9.0, 2.0));
        uv.x += band * 0.0022 * sin(uv.y * 190.0 + uTime * 5.0) * (0.6 + 0.4 * sin(uv.x * 23.0 + uTime * 1.7));
        uv.y += band * 0.0012 * sin(uv.x * 140.0 - uTime * 4.0);
        // drops on the glass: each cell holds one, sliding, bending what is behind it
        float drop = 0.0;
        if (uWet > 0.01) for (int k = 0; k < 2; k++) {
          vec2 g = vec2(uAspect, 1.0) * (k == 0 ? 7.0 : 13.0), q = uv * g; q.y += uTime * (k == 0 ? 0.35 : 0.2);
          vec2 id = floor(q), f = fract(q) - 0.5; float h = hash(id + float(k) * 7.0);
          vec2 o = f - (vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5) * 0.5; o.y *= 0.8;
          float rr = 0.10 + 0.20 * h, m = step(1.0 - uWet * 0.75, h) * smoothstep(rr, rr * 0.55, length(o));
          uv -= o / g * m * 2.2; drop = max(drop, m * smoothstep(0.0, rr, o.y + rr * 0.3));
        }
        vec2 c = uv - 0.5;
        // punch: smear toward the middle; danger: split the colours toward the edges
        vec3 col = vec3(0.0);
        float split = (0.0025 * uDanger + 0.006 * uPunch) * dot(c, c) * 4.0;
        for (int i = 0; i < 6; i++) {
          float k = 1.0 - uPunch * 0.07 * float(i) / 5.0;
          vec2 p = 0.5 + c * k;
          col += vec3(texture2D(tScene, p + c * split).r, texture2D(tScene, p).g, texture2D(tScene, p - c * split).b);
        }
        col /= 6.0;
        vec3 glow = texture2D(tGlow, uv).rgb;
        // sun rays: walk from this pixel toward the sun, gathering glow
        vec3 rays = vec3(0.0);
        vec2 d = (uSun.xy - uv) / 14.0; vec2 q = uv; float w = 1.0;
        if (uRays > 0.0) for (int i = 0; i < 14; i++) { q += d; rays += texture2D(tGlow, q).rgb * w; w *= 0.9; }
        col += glow * mix(0.26, 0.13, uDay) + rays * mix(0.03, 0.012, uDay) * uSun.z + drop * 0.07;
        // grade: cool shadows, gold highlights, a little more bite
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(col * vec3(0.90, 0.97, 1.10), col * vec3(1.09, 1.0, 0.86), smoothstep(0.05, 0.9, l));
        col = mix(vec3(l), col, mix(1.12, 1.18, uDay));
        col *= 1.0 + 0.08 * (smoothstep(0.0, 1.2, l) - 0.5);
        // the frame closes in: always a little, more when hunted, and it pulses
        float r = length(c * vec2(min(uAspect, 1.0) + 0.25, 1.0 / max(uAspect, 1.0) + 0.25));
        float vig = smoothstep(0.42, 1.05, r) * uVig;
        col *= 1.0 - vig * (0.42 + 0.35 * uDanger);
        col = mix(col, col * vec3(1.25, 0.72, 0.62), vig * uDanger * (0.55 + 0.25 * sin(uTime * 7.0)));
        col *= uFade;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (hash(vUv * vec2(1171.0, 733.0) + fract(uTime) * 61.0) - 0.5) * 0.035;
        // letterbox bars for the opening and the last moment
        gl_FragColor.rgb *= step(uBars, vUv.y) * step(uBars, 1.0 - vUv.y);
      }`,
  });

  const size = new THREE.Vector2(), v = new THREE.Vector3();
  let on = true;
  return {
    U,
    get on() { return on; }, set on(x) { on = x; },
    /** what the scene itself is drawn into */
    get target() { return on ? rtScene : null; },
    /** in real pixels, for a pane; without them, the whole canvas */
    resize(pw, ph) {
      if (pw) size.set(pw, ph); else renderer.getDrawingBufferSize(size);
      rtScene.setSize(size.x, size.y);
      const w = Math.max(2, size.x >> 2), h = Math.max(2, size.y >> 2);
      rtA.setSize(w, h); rtB.setSize(w, h);
      U.uAspect.value = size.x / size.y;
    },
    /** dt in real seconds; sunDir is the world direction to the sun */
    render(scene, camera, dt, sunDir) {
      if (!on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      U.uTime.value += dt;
      // the sun's place on screen, and whether it is in front of the lens
      v.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
      const front = v.z < 1 ? 1 : 0, off = Math.max(Math.abs(v.x), Math.abs(v.y));
      U.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, front * Math.max(0, 1 - Math.max(0, off - 0.9) * 1.6));
      // the horizon: a far point level with the lens, straight ahead
      camera.getWorldDirection(v); v.y = 0; v.normalize().multiplyScalar(2000).add(camera.position).project(camera);
      U.uHorizon.value = v.y * 0.5 + 0.5;

      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      tri.material = bright; bright.uniforms.tMap.value = rtScene.texture;
      renderer.setRenderTarget(rtA); renderer.render(quad, cam);
      tri.material = blur;
      for (const s of [1, 2.2]) {
        blur.uniforms.tMap.value = rtA.texture; blur.uniforms.uDir.value.set(s / rtA.width, 0);
        renderer.setRenderTarget(rtB); renderer.render(quad, cam);
        blur.uniforms.tMap.value = rtB.texture; blur.uniforms.uDir.value.set(0, s / rtA.height);
        renderer.setRenderTarget(rtA); renderer.render(quad, cam);
      }
      tri.material = final; U.tScene.value = rtScene.texture; U.tGlow.value = rtA.texture;
      renderer.setRenderTarget(null); renderer.render(quad, cam);
    },
  };
}
