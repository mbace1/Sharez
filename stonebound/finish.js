import { Garden, decorate } from './atelier.js?v=5'
import * as T from './vendor/three.module.min.js'
import { texture } from './world.js?v=5'
import {
  paint,
  solid,
  seedRandom,
  gold,
  blue,
  PI,
  Kit,
  wood,
  cream,
  iron,
  red,
  cos,
  sin,
  tau,
} from './models.js?v=5'

paint.defines = { ...paint.defines, ARCHITECTURE: 1 }
paint.onBeforeCompile = solid.onBeforeCompile = decorate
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
  const ivy = new Garden()
  // Wall-mounted plants follow the masonry when the camera rotates.
  const vine = (x, y, z, w, h, yaw = 0) => ivy.plant(2, x, y, z, w, h, 0xffffff, yaw)
  for (let a of [-1, 1]) {
    vine(a * 1.25, 0.04, 1.621, 0.86, 0.61)
    vine(a * 1.589, 1.03, 0.22, 0.71, 0.88, (a * PI) / 2)
    vine(a * 0.693, 1.412, 1.584, 0.65, 0.76)
    vine(a * 1.637, 0.14, -0.793, 0.76, 0.61, (a * PI) / 2)
    vine(a * 0.91, 0.15, -1.55, 1.17, 0.77, PI)
  }
  vine(-0.736, 2.351, 0.822, 0.554, 0.611)
  vine(1.41, 2.12, -0.425, 0.74, 0.91, PI / 3)
  ivy.build()
  return ivy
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
