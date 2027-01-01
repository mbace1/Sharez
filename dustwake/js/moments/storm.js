// moments/storm.js — chapter 4. There is something standing in the storm. The first flash
// shows nothing; the second shows her side on, as tall as the cloud; by the third she has
// turned round and come closer. Dot had stopped talking to have a look, and she thinks
// she will not do that again.
import { lerp, smooth } from '../util.js';
import { glowTex } from '../world.js';
import { HERS } from '../made/hers.js';
import { moment } from '../moment.js';

const FAR = 235;
/** [when, how long it holds, which picture (-1 none), how tall, how far round from straight ahead] */
const FLASH = [[1.1, 0.30, -1, 0, 0], [2.5, 0.65, 0, 185, 0.03], [4.15, 1.05, 1, 262, 0]], LIT = 0.42;

export function storm(G, W) {
  const T3 = G.THREE, P = G.player, wd = G.level.wind, l = Math.hypot(wd[0], wd[1]), ux = -wd[0] / l, uz = -wd[1] / l, S = { pic: -1, dark: 0, seen: 0, was: false, twice: false };
  // her picture on a card in front of the wall of dust, and the light behind her that she is seen against
  const tex = new T3.TextureLoader().load(HERS); tex.colorSpace = T3.SRGBColorSpace; tex.repeat.set(0.5, 1);
  const her = new T3.Mesh(new T3.PlaneGeometry(1, 1).translate(0, 0.5, 0), new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tex }, side: { value: 0 }, bolt: { value: 0 }, dust: { value: new T3.Vector3() } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // dark against the light, its near side only just caught by it, and its foot lost in the dust
    fragmentShader: 'varying vec2 vU; uniform sampler2D map; uniform float side, bolt; uniform vec3 dust; void main() { vec4 t = texture2D(map, vec2((vU.x + side) * 0.5, vU.y)); float a = smoothstep(0.25, 0.75, t.a), low = smoothstep(0.02, 0.42, vU.y); float red = clamp((t.r - max(t.g, t.b) * 1.6) * 3.0, 0.0, 1.0); vec3 c = mix(dust, t.rgb * mix(vec3(0.13, 0.15, 0.20), vec3(0.44, 0.30, 0.34), red) * (0.4 + 0.6 * bolt), 0.80); gl_FragColor = vec4(c, a * low * smoothstep(0.02, 0.25, bolt)); }' }));
  const back = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: glowTex(), color: new T3.Color(1.5, 1.7, 2.3), transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); her.renderOrder = -2; back.renderOrder = -3; for (const m of [her, back]) { m.visible = false; m.frustumCulled = false; W.root.add(m); }
  const place = (h, turn, d = FAR) => { const a = Math.atan2(ux, uz) + turn, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, y = G.land.height(P.x, P.z) - 8, ry = Math.atan2(P.x - x, P.z - z); her.position.set(x, y, z); her.scale.set(h * 0.667, h, 1); her.rotation.y = ry; back.position.set(x + Math.sin(a) * 6, y + h * 0.66, z + Math.cos(a) * 6); back.scale.set(h * 1.9, h * 1.7, 1); back.rotation.y = ry; };
  const flash = ([, hold, pic, h, turn]) => { G.weather.flash(hold, LIT); if (G.camera.aspect < 1) h *= 0.74; S.pic = pic; if (pic >= 0) { place(h, turn); her.material.uniforms.side.value = pic; } G.sfx.thunder({ d: pic < 0 ? 90 : 40, pan: -0.2 }, pic < 0 ? 0.8 : 1.1); };
  // it is only ever there while the light is; and before each stroke, and after it, the day has gone out
  G.drawn.push({ draw() {
    const b = S.pic >= 0 ? Math.min(1, G.env.bolt / LIT) : 0, n = Math.min(0.1, Math.max(0, G.time - S.seen)); S.seen = G.time; her.visible = back.visible = b > 0.01; S.dark += ((M.on && M.t < 5.3 ? 0.66 : 0) - S.dark) * (1 - Math.exp(-3.2 * n)); if (S.dark > 0.004) { S.was = true; G.post.dim(S.dark * (1 - 0.75 * Math.min(1, G.env.bolt / LIT))); } else if (S.was) { S.was = false; G.post.dim(0); }
    if (!her.visible) return; const L = G.env.look; her.material.uniforms.bolt.value = b; her.material.uniforms.dust.value.set(L.fogA[0] * 0.5 + 0.12 * b, L.fogA[1] * 0.5 + 0.13 * b, L.fogA[2] * 0.5 + 0.17 * b); back.material.opacity = 0.9 * b;
  } });

  const M = moment(G, {
    secs: 7.2, rate: 2.2, aim(o, t) {
      // low behind him, the wall of it filling everything over his shoulder; and a step back at the end
      const wide = G.camera.aspect > 1, k = smooth(3.9, 4.6, t), e = lerp(wide ? 4.4 : 5.6, wide ? 5.4 : 6.8, k), s = wide ? 1.7 : 0.75, x = P.x - ux * e - uz * s, z = P.z - uz * e + ux * s;
      o[0] = x; o[2] = z; o[1] = P.y + 0.65; o[3] = x + ux * 40 ; o[5] = z + uz * 40; o[4] = P.y + 0.65 + 40 * lerp(wide ? 0.32 : 0.30, wide ? 0.42 : 0.36, k);
    },
    gaze(o, t) { o.x = P.x + ux * 60; o.z = P.z + uz * 60; o.y = P.y + 1.6 + 60 * lerp(0.30, 0.46, smooth(2.4, 4.4, t)); },
    beats: [
      ...FLASH.map((f) => [f[0], () => flash(f)]),
      [4.45, () => { G.sfx.roar({ d: 22, pan: 0 }, 5); G.shake(0.55, undefined, undefined, true); }],
      [5.5, () => { G.say('YOU', 'That is not weather.', { now: true, secs: 1.6 }); }],
    ],
    step() { M.still(); if (!M.eyes) P.yaw = P.moveYaw = Math.atan2(ux, uz); },
    done(skip) { S.pic = -1; G.say('DOT', skip ? 'She came right up when I stopped to look at the sky. I am going to keep talking now.' : 'I stopped talking for ONE minute. I do not think I will do that again.', { now: skip, secs: 4 }); G.weather.front(0.55, 30); G.level.flats(G); },
  });
  M.begin = () => { G.hud.hush(); G.weather.setFront(0.52); G.say('DOT', 'There is weather coming. Hush a minute, let me look at it.', { now: true, secs: 2 }); };
  /** once more, later, out of the corner of his eye and with his hands on the stick */
  M.again = () => { if (!M.over || S.twice) return; S.twice = true; flash([0, 0.45, 0, 185, 0.25]); };
  return M;
}
