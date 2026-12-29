import * as T from './vendor/three.module.min.js'
import { texture } from './world.js'
import { paint, seedRandom, gold, blue, PI, Kit, wood, cream, iron, red, cos, sin, tau } from './models.js'

// Painted, tileable masonry, slate and grain. Coordinates remain attached to each piece.
function surface(kind) {
  const [p, t] = texture(512),
    rand = seedRandom(459)
  t.colorSpace = T.NoColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  p.fillStyle = '#dedede'
  p.fillRect(0, 0, 512, 512)
  for (let row = 0; row < 8; row++) {
    const slate = kind === 1,
      w = slate ? 51.2 : 102.4
    for (let k = -1; k < 11; k++) {
      let x = w * (k + (row % 2) * 0.5),
        y = row * 64
      let tone = rand() * 26
      const ramp = p.createLinearGradient(0, y, 0, y + 64)
      const shade = (v) =>
        'rgb(' +
        Array(3)
          .fill(Math.min(255, v + tone))
          .join(',') +
        ')'
      ramp.addColorStop(0, shade(slate ? 109 : 184))
      ramp.addColorStop(0.15, shade(slate ? 166 : 223))
      ramp.addColorStop(0.94, shade(slate ? 237 : 210))
      ramp.addColorStop(1, shade(slate ? 249 : 191))
      p.fillStyle = ramp
      p.beginPath()
      p.roundRect(x, y, w, 64, slate ? [0, 0, 12, 12] : 4)
      p.fill()
      p.strokeStyle = shade(slate ? 80 : 150)
      p.lineWidth = slate ? 2.4 : 2
      p.stroke()
    }
  }
  for (let k = 0; k < 11500; k++) {
    p.fillStyle = rand() < 0.5 ? '#ffffff4a' : '#412d1626'
    p.fillRect(rand() * 512, rand() * 512, rand() * 10 + 1, rand() * 4 + 1)
  }
  return t
}
const masonry = surface(0),
  shingle = surface(1)
paint.onBeforeCompile = (shader) => {
  shader.uniforms.masonry = { value: masonry }
  shader.uniforms.shingle = { value: shingle }
  shader.vertexShader =
    'varying vec3 sb;varying vec3 localP;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
 #include <project_vertex>
 localP=position;
 #ifdef USE_INSTANCING
 sb=(instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 sb=transformed;
 #endif
 `,
    )
  shader.fragmentShader =
    'varying vec3 sb;varying vec3 localP;uniform sampler2D masonry;uniform sampler2D shingle;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 col=diffuseColor.rgb;
 float slope=dot(localP.xz,localP.xz);
 if(col.r>.51 && col.g>.37 && col.b>.20 && col.b<.73){
  vec2 tex=vec2((sb.x+sb.z)*.37,sb.y*.56);
  diffuseColor.rgb*=texture2D(masonry,tex).rgb*1.16;
 }
 if((col.b>.21&&col.b>col.g*1.9)||(col.r>.25&&col.r>col.g*2.9&&col.b<.08)){
  vec2 tex=vec2(atan(localP.z,localP.x+.0001)*.47746,localP.y*.32+.03);
  diffuseColor.rgb*=texture2D(shingle,tex).rgb*1.28;
 }
 diffuseColor.rgb*=.79+.21*smoothstep(-.47,.14,localP.y);
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 vec3 toEye=normalize(vViewPosition);
 float rim=pow(1.-clamp(dot(toEye,normal),0.,1.),3.);
 outgoingLight+=rim*.10*diffuseColor.rgb*vec3(1.,.945,.84);
 outgoingLight+=vec3(.014,.019,.042)*(.8-.5*normal.y);
 #include <opaque_fragment>
 `,
      )
}
export function heraldry(colour) {
  const [p, t] = texture(256)
  p.fillStyle = colour === blue ? '#095dcc' : '#c73226'
  p.fillRect(0, 0, 256, 256)
  p.strokeStyle = '#ffcb59'
  p.lineWidth = 7
  p.strokeRect(4, 5, 248, 246)
  p.fillStyle = '#ffdd78'
  p.beginPath()
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8,
      r = j % 2 ? 24 : j % 4 ? 57 : 88
    p.lineTo(120 + sin(a) * r * 0.77, 128 + cos(a) * r)
  }
  p.fill()
  return t
}
export function dressing() {
  const b = new Kit(),
    r = seedRandom(91)
  // Galleries, blue-and-gold standards, braces and dormer lights.
  for (let side of [-1, 1]) {
    for (let j = -1; j < 2; j++) {
      b.box(side * 1.526, 0.94, j * 0.39, 0.082, 0.64, 0.19, blue)
      b.rock(side * 1.58, 0.98, j * 0.39, 0.063, 0.17, 0.12, gold)
    }
    b.beam([side * 0.51, 0.17, 1.98], [side * 0.51, 0.9, 1.56], 0.03, iron)
    for (let j = 0; j < 6; j++) b.round(side * 0.62, 0.81 + j * 0.13, 1.55, 0.085, 0.075, gold, 1, 6)
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    b.at(0.83 * sin(a), 3.12, -0.43 + 0.83 * cos(a), a, 1, () => {
      b.box(0, 0.27, 0, 0.26, 0.45, 0.28, cream)
      b.arch(0, 0.33, 0.15, 0.13, 0.24, 0.046, iron)
      b.round(0, 0.61, 0, 0.55, 0.35, blue, 0, 4, 0.78)
      b.rock(0, 0.81, 0, 0.065, 0.09, 0.065, gold)
    })
  }
  for (let j = 0; j < 38; j++) {
    const x = (r() < 0.5 ? -1 : 1) * (1.26 + r() * 0.45)
    b.rock(x, 0.17 + r() * 0.22, 1.26 + r() * 0.28, 0.23, 0.36, 0.25, j % 2 ? 0x47754c : 0x79a443, j)
  }
  return b.make()
}
export function villagers() {
  const b = new Kit()
  b.round(0, 0.36, 0, 0.34, 0.45, 0xc45c31, 0.74, 8)
  b.round(0, 0.24, 0, 0.34, 0.052, cream)
  b.rock(0, 0.64, 0, 0.29, 0.31, 0.29, 0xf5c999, 0, true)
  b.round(0, 0.74, 0, 0.41, 0.068, 0xc78135)
  b.round(0, 0.82, 0, 0.25, 0.16, 0xf6c15f, 0.8, 8)
  for (let x of [-0.08, 0.08]) b.block(x, 0.1, 0, 0.134, 0.21, 0.17, wood)
  return b.make(new T.Group(), false)
}
export function shadows() {
  const [p, t] = texture(128)
  const g = p.createRadialGradient(64, 64, 8, 64, 64, 64)
  g.addColorStop(0, '#2b1d30bf')
  g.addColorStop(0.54, '#22183165')
  g.addColorStop(1, '#29172900')
  p.fillStyle = g
  p.fillRect(0, 0, 128, 128)
  const m = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
    440,
  )
  m.frustumCulled = false
  return m
}

// Lofted pennants, drifting petals, ash and snow give each region its own motion.
export function atmosphere() {
  const rand = seedRandom(377)
  const positions = new Float32Array(126 * 3),
    origins = new Float32Array(positions.length)
  for (let j = 0; j < origins.length; j++) origins[j] = rand()
  const geo = new T.BufferGeometry(),
    attr = new T.BufferAttribute(positions, 3)
  geo.setAttribute('position', attr)
  const mat = new T.PointsMaterial({
    color: 0xffffff,
    size: 0.065,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  return {
    points,
    step(t, realm, scale) {
      const winter = realm === 3,
        ash = realm === 4
      mat.color.set([0xffffc5, 0xffcb43, 0xffffbf, 0xffffff, 0xff7a37][realm])
      mat.size = Math.max(1.7, Math.min(scale * 0.059, 5))
      geo.setDrawRange(0, winter || ash ? 126 : realm === 1 ? 73 : 34)
      for (let i = 0; i < positions.length; i += 3) {
        const a = origins[i] * tau
        positions[i] = ((origins[i] * 22 + t * 0.37) % 22) - 11
        positions[i + 2] = origins[i + 2] * 22 - 11 + 0.55 * sin(a + t)
        positions[i + 1] = ash
          ? (origins[i + 1] * 7 + 0.85 * t) % 7
          : winter || realm === 1
            ? 8 - ((origins[i + 1] * 8 + t * 1.03) % 8)
            : 1.75 + cos(a + t * 0.71) + origins[i + 1] * 0.53
      }
      attr.needsUpdate = true
    },
  }
}
export function glow() {
  const [p, t] = texture(128)
  const r = p.createRadialGradient(64, 64, 0, 64, 64, 63)
  r.addColorStop(0, '#fffada')
  r.addColorStop(0.21, '#ffd651f1')
  r.addColorStop(0.53, '#ff69248c')
  r.addColorStop(1, '#ff5a0a00')
  p.fillStyle = r
  p.fillRect(0, 0, 128, 128)
  const s = new T.Sprite(
    new T.SpriteMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  )
  return s
}
