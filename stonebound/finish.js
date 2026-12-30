import { Garden, decorate } from './atelier.js?v=6.3'
import * as T from './vendor/three.module.min.js'
import { texture } from './world.js?v=6.3'
import { paint, solid, seedRandom, corner, PI, Kit, wood, cream, cos, sin, tau } from './models.js?v=6.3'

paint.defines = { ...paint.defines, ARCHITECTURE: 1 }
paint.onBeforeCompile = solid.onBeforeCompile = decorate
export function dressing() {
  const ivy = new Garden()
  const vine = (x, y, z, w, h, yaw = 0) => ivy.plant(2, x, y, z, w, h, 0xffffff, yaw)
  for (const a of [-1, 1]) {
    vine(0.688 * a, 0.49, 1.535, 0.586, 1.07)
    vine(0.06 + 1.516 * a, 0.051, 0.343, 0.654, 1.449, (a * PI) / 2)
    vine(0.06 + 1.27 * a, 0.082, -0.628, 0.583, 1.21, (a * PI) / 2)
    vine(0.83 * a, 0.154, -1.34, 0.872, 1.23, PI)
    vine(0.86 * a, 0.13, 0.624, 0.76, 1.519)
  }
  vine(0.021, 1.284, 1.61, 1.021, 0.39)
  ivy.build()
  return ivy
}
export function curtainIvy(game) {
  const ivy = new Garden()
  for (const [i, h] of game.walls) {
    if (h === 1 || i % 4 === 0) continue
    const x = (i % 19) - 9,
      z = Math.floor(i / 19) - 9
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (game.walls.has(i + dx + dz * 19) || dx * x + dz * z <= 0) continue
      const thick = corner(game, i)
      const d = thick ? 0.726 : 0.58
      ivy.plant(
        2,
        x + dx * d,
        0.061,
        z + dz * d,
        0.56 + 0.122 * (i % 3),
        thick ? 1.32 : 0.826,
        0xd3d9ac,
        Math.atan2(dx, dz),
      )
    }
  }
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

// Drifting petals, ash and snow give each region its own motion.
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
