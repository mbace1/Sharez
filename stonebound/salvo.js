import * as T from './vendor/three.module.min.js'
import { sin, cos, PI, tau, seedRandom } from './models.js?v=6.5'
import { texture } from './world.js?v=6.5'
import { X, Z } from './campaign.js?v=6.5'

// Small reusable brushes for the three planes of a battle: the air, ground and sea.
function flare() {
  const [ink, map] = texture(128)
  const grad = ink.createRadialGradient(64, 64, 1, 64, 64, 64)
  for (const [t, col] of [
    [0, '#ffffff'],
    [0.11, '#ffec93f7'],
    [0.27, '#ffa432b5'],
    [0.57, '#ff591141'],
    [1, '#ff4e0000'],
  ])
    grad.addColorStop(t, col)
  ink.fillStyle = grad
  ink.fillRect(0, 0, 128, 128)
  ink.translate(64, 64)
  ink.fillStyle = '#ffec9c84'
  for (let n = 0; n < 11; n++) {
    ink.rotate(tau / 11)
    ink.beginPath()
    ink.moveTo(-2, 0)
    ink.lineTo(0, n % 2 ? 34 : 19)
    ink.lineTo(2, 0)
    ink.fill()
  }
  return map
}
function foam() {
  const [ink, map] = texture(256),
    rand = seedRandom(330)
  ink.translate(128, 128)
  ink.scale(1, 0.93)
  ink.lineCap = 'round'
  for (let n = 0; n < 460; n++) {
    const a = rand() * tau,
      r = 68 + rand() * 44
    ink.beginPath()
    ink.arc(0, 0, r, a, a + 0.02 + 0.2 * rand())
    ink.lineWidth = 1 + 3.4 * rand()
    ink.strokeStyle = n % 3 ? '#d7ffff92' : '#86e7fd60'
    ink.stroke()
  }
  return map
}
function stain(tar) {
  const [ink, map] = texture(256),
    rand = seedRandom(642)
  ink.translate(128, 128)
  const grad = ink.createRadialGradient(0, 0, 6, 0, 0, 118)
  grad.addColorStop(0, tar ? '#1e1630' : '#291a22e2')
  grad.addColorStop(0.71, tar ? '#2a2131ef' : '#3e2e278c')
  grad.addColorStop(1, tar ? '#6c535df3' : '#4629240a')
  ink.beginPath()
  for (let j = 0; j <= 96; j++) {
    const a = (tau * j) / 96,
      r = tar ? 110 + 5 * sin(7 * a) + 4 * cos(11 * a) : 94 + rand() * 29
    ink.lineTo(r * sin(a), r * cos(a))
  }
  ink.closePath()
  ink.fillStyle = grad
  ink.fill()
  if (tar) {
    ink.lineWidth = 2.2
    ink.strokeStyle = '#e3bf9ac4'
    ink.stroke()
  }
  for (let j = 0; j < 93; j++) {
    const a = tau * rand(),
      r = 100 * Math.sqrt(rand())
    ink.beginPath()
    ink.arc(r * sin(a), r * cos(a), 1 + rand() * 7, 3.8, 5.25)
    ink.strokeStyle = tar ? '#cec2e9a1' : j % 7 ? '#49282670' : '#f69336bf'
    ink.lineWidth = 1 + rand() * 2.5
    ink.stroke()
  }
  return map
}

const m = new T.Matrix4(),
  q = new T.Quaternion(),
  sc = new T.Vector3(),
  pos = new T.Vector3(),
  dir = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2),
  tint = new T.Color(),
  origin = new T.Vector3(),
  tip = new T.Vector3(),
  last = new T.Vector3()
function path(s, a, v) {
  const dx = s.target.x - s.x,
    dz = s.target.z - s.z
  const offset = s.t === 0 ? 0.73 : s.t === 1 ? 0.79 : 0
  const r = offset / Math.max(0.92, Math.hypot(dx, dz))
  const f = r + (1 - r) * a
  const lift = s.t === 4 ? 1.84 : s.t === 1 ? 0.64 : s.t === 5 ? 5.8 : s.duration * 2.7
  const h =
    s.t === 4 ? 2.9 : s.t === 2 || s.t === 3 || s.sourceType === 2 ? 1.69 : s.sourceType === 0 ? 0.26 : 0.95
  return v.set(s.x + dx * f, h * (1 - a) + 0.79 * a + 4 * a * (1 - a) * lift, s.z + dz * f)
}
export function salvo(scene) {
  // Pool by shape so a full barrage takes the same draw calls as one shot.
  const plane = new T.PlaneGeometry(1, 1)
  const pools = []
  function batch(geometry, count, props) {
    const material = new T.MeshBasicMaterial(props)
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.frustumCulled = false
    scene.add(mesh)
    pools.push(mesh)
    return (p, rotation, x, y, z, c = 0xffffff) => {
      if (mesh.count >= count) return
      mesh.setMatrixAt(mesh.count, m.compose(p, rotation, sc.set(x, y, z)))
      mesh.setColorAt(mesh.count++, tint.set(c))
    }
  }
  const fade = { transparent: true, depthWrite: false }
  const sparks = batch(plane, 96, { ...fade, map: flare(), blending: T.AdditiveBlending })
  const streak = batch(new T.CylinderGeometry(1, 0.78, 1, 6), 320, {
    ...fade,
    opacity: 0.8,
    blending: T.AdditiveBlending,
  })
  const mass = batch(new T.IcosahedronGeometry(1, 1), 64, {})
  const splash = batch(plane, 72, { ...fade, map: foam() })
  const crater = batch(plane, 42, { ...fade, map: stain(false) })
  const slick = batch(plane, 6, { ...fade, map: stain(true) })
  const bursts = [],
    scars = []
  function event(kind, d) {
    if (kind === 'fire' && d.t !== 5 && d.duration > 0.33) {
      path(d, 0, origin)
      bursts.push({ x: origin.x, y: origin.y, z: origin.z, size: d.t === 1 ? 0.71 : 1.75, age: 0 })
    }
    if (kind === 'impact' || kind === 'destroy') {
      const point = kind === 'impact' ? d.target : d
      const { x, z } = point,
        water = z < -10
      const size = kind === 'destroy' ? 2.9 : d.t === 1 ? 1.04 : d.t === 5 ? 2.36 : 1.98
      bursts.push({ x, z, y: water ? -0.14 : 0.78, size, water, age: 0 })
      if (!water && size > 1.3) {
        if (scars.length >= 42) scars.shift()
        scars.push({ x, z, size, age: 0 })
      }
    }
    if (kind === 'build')
      for (let i = scars.length - 1; i >= 0; i--)
        if (d.some((cell) => Math.hypot(X(cell) - scars[i].x, Z(cell) - scars[i].z) < 0.83))
          scars.splice(i, 1)
  }
  function draw(g, camera, t, dt) {
    for (const pool of pools) pool.count = 0
    for (const s of g.shots) {
      // A ram strikes with its swinging beam, and infantry make contact in person.
      if (s.t === -1 && s.duration <= 0.33) continue
      const a = s.age / s.duration
      const r = s.t === 4 ? 0.24 : s.t === 1 ? 0.067 : s.t === 2 || s.t === 3 ? 0.201 : 0.15
      const hot = s.t === 4 || s.t === -1 || s.t === 5
      path(s, a, tip)
      last.copy(tip)
      const span = Math.min(0.23, 0.18 / s.duration, a)
      for (let n = 1; n <= 9 && span > 0.00001; n++) {
        path(s, a - (span * n) / 9, origin)
        dir.subVectors(last, origin)
        const len = dir.length()
        if (len < 0.0001) continue
        q.setFromUnitVectors(up, dir.normalize())
        const w = r * (1 - n * 0.099) * 0.79
        streak(
          pos.lerpVectors(origin, last, 0.5),
          q,
          w,
          len * 1.08,
          w,
          hot ? (n < 4 ? 0xff9f23 : 0x9f3510) : n < 4 ? 0xffea95 : 0xa17439,
        )
        last.copy(origin)
      }
      mass(tip, flat, r, r, r, hot ? 0xffec94 : 0xfffadc)
      sparks(tip, camera.quaternion, r * 7, r * 7, 1, hot ? 0xff6421 : 0xffed96)
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i],
        age = b.age
      b.age += dt
      if (age > 0.83) {
        bursts.splice(i, 1)
        continue
      }
      const size = b.size * Math.max(0, 1 - age * 3.1)
      if (size > 0) sparks(pos.set(b.x, b.y, b.z), camera.quaternion, size, size, 1)
      if (b.water) {
        const r = (0.57 + age * 3.1) * b.size
        const c = 1 - age / 0.84
        splash(pos.set(b.x, -0.77, b.z), flat, r, r, 1, tint.setRGB(c, c, c))
      }
    }
    for (let i = scars.length - 1; i >= 0; i--) {
      const b = scars[i]
      b.age += dt
      if (b.age > 17) {
        scars.splice(i, 1)
        continue
      }
      const d = b.size * 0.84 * Math.min(1, (17 - b.age) * 0.52)
      crater(pos.set(b.x, 0.018, b.z), flat, d, d, 1)
    }
    for (const u of g.units)
      if (u.type === 0) {
        const size = 1 + 0.088 * sin(t * 3 + u.x)
        splash(pos.set(u.x, -0.791, u.z), flat, 4.81 * size, 2.1 * size, 1)
        splash(pos.set(u.x - 1.55 * u.bearing, -0.795, u.z), flat, 4.4, 2.51 * size, 1, 0xa0e0ec)
      }
    for (const p of g.pools) {
      const w = 5.96 * Math.min(1, p.life * 2)
      slick(pos.set(p.x, p.z < -10 ? -0.72 : 0.032, p.z), flat, w, w, 1)
    }
    if (!g.realm)
      for (const side of [-1, 1]) {
        const r = 1.69 + 0.25 * sin(2 * t + side)
        sparks(pos.set(side * 8.15, 3.21, 12.35), camera.quaternion, r, r, 1)
        splash(pos.set(side * 8.15, -0.798, 12.35), flat, 3.9 + 0.43 * sin(t), 4.2, 1)
      }
    for (const pool of pools)
      if (pool.count) {
        pool.instanceMatrix.needsUpdate = true
        pool.instanceColor.needsUpdate = true
      }
  }
  return {
    draw,
    event,
    reset() {
      bursts.length = scars.length = 0
    },
  }
}
