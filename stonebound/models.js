import * as T from './vendor/three.module.min.js'
import { X, Z, sites } from './campaign.js'
export const { sin, cos, PI } = Math,
  tau = 2 * PI
export const blue = 0x1558aa,
  red = 0xc52c24,
  gold = 0xf6b443,
  cream = 0xffe6bc,
  wood = 0x965437,
  iron = 0x313344,
  slate = 0x273953,
  stone = 0xe6bf93
export const seedRandom = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const box = new T.BoxGeometry(),
  boulder = new T.IcosahedronGeometry(0.58, 0),
  bush = new T.IcosahedronGeometry(0.55, 1)
const shapes = new Map()
function taper(top = 1, n = 12) {
  const k = n + ':' + top
  if (!shapes.has(k)) shapes.set(k, new T.CylinderGeometry(0.5 * top, 0.5, 1, n))
  return shapes.get(k)
}
// Break the razor-sharp highlights along the edges of dressed stone.
const block = (() => {
  const s = new T.Shape()
  const r = 0.055
  s.moveTo(-0.5 + r, -0.5)
  s.lineTo(0.5 - r, -0.5)
  s.lineTo(0.5, -0.5 + r)
  s.lineTo(0.5, 0.5 - r)
  s.lineTo(0.5 - r, 0.5)
  s.lineTo(-0.5 + r, 0.5)
  s.lineTo(-0.5, 0.5 - r)
  s.lineTo(-0.5, -0.5 + r)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.91,
    bevelSegments: 1,
    bevelThickness: 0.045,
    bevelSize: 0.02,
  })
  g.center()
  g.rotateX(-PI / 2)
  return g
})()
const arch = (() => {
  const s = new T.Shape()
  s.moveTo(-0.5, -0.5)
  s.lineTo(0.5, -0.5)
  s.lineTo(0.5, 0.14)
  s.quadraticCurveTo(0.49, 0.35, 0, 0.5)
  s.quadraticCurveTo(-0.49, 0.35, -0.5, 0.14)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 4 })
  g.center()
  return g
})()
export const paint = new T.MeshLambertMaterial({ flatShading: true })
const mat = new T.Matrix4(),
  v = new T.Vector3(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  scale = new T.Vector3()
export function transform(x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
  return mat.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), scale.set(w, h, d))
}
export function dispose(group) {
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.own) {
      o.material.map?.dispose()
      o.geometry.dispose()
      o.material.dispose()
    }
  })
  group.clear()
}
// Batch by shape, not by object or pigment. Buildings and ships cost a few calls each.
export class Kit {
  constructor() {
    this.items = new Map()
    this.frame = new T.Matrix4()
  }
  at(x, y, z, a, s, fn) {
    const saved = this.frame
    this.frame = saved.clone().multiply(transform(x, y, z, s, s, s, a))
    fn()
    this.frame = saved
  }
  put(geo, x, y, z, w, h, d, c, ry, rx, rz) {
    if (!this.items.has(geo)) this.items.set(geo, [])
    const list = this.items.get(geo)
    list.push(this.frame.clone().multiply(transform(x, y, z, w, h, d, ry, rx, rz)), c)
  }
  box(...args) {
    this.put(box, ...args)
  }
  block(...args) {
    this.put(block, ...args)
  }
  arch(...args) {
    this.put(arch, ...args)
  }
  rock(x, y, z, w, h, d, c, a = 0, smooth = false) {
    this.put(smooth ? bush : boulder, x, y, z, w, h, d, c, a, 0.2 * a)
  }
  round(x, y, z, w, h, c, top = 1, n = 12, a = 0, rx = 0, rz = 0) {
    this.put(taper(top, n), x, y, z, w, h, w, c, a, rx, rz)
  }
  beam(from, to, w, c, d = w) {
    const p = new T.Vector3(...from),
      delta = new T.Vector3(...to).sub(p)
    const len = delta.length()
    const angles = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()),
      'YXZ',
    )
    p.lerp(new T.Vector3(...to), 0.5)
    this.box(p.x, p.y, p.z, w, len, d, c, angles.y, angles.x, angles.z)
  }
  make(group = new T.Group(), shadows = true) {
    const color = new T.Color()
    for (const [geo, a] of this.items) {
      const mesh = new T.InstancedMesh(geo, paint, a.length / 2)
      for (let i = 0; i < a.length; i += 2) {
        mesh.setMatrixAt(i / 2, a[i])
        mesh.setColorAt(i / 2, color.set(a[i + 1]))
      }
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      group.add(mesh)
    }
    return group
  }
}
const blues = [0x174383, 0x19539d, 0x1e67bf, 0x287bd0, 0x3c95d7]
const reds = [0x91292a, 0xb73228, 0xca472b, 0xdf5d32, 0xf38743]
function finial(b, y, s) {
  b.round(0, y, 0, 0.07 * s, 0.48 * s, gold, 0.4, 8)
  b.rock(0, y + 0.04 * s, 0, 0.17 * s, 0.22 * s, 0.17 * s, gold)
}
function spire(b, w, h, y, c, tiers) {
  const colors = c === blue ? blues : reds
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers,
      rad = w * (1 - t) * (1 - 0.25 * t)
    b.round(0, y + h * t, 0, rad, 0.064 * w, colors[Math.max(0, Math.floor(t * 4) - 1)], 0.95, 12)
    b.round(
      0,
      y + (h * (k + 0.5)) / tiers,
      0,
      rad,
      h / tiers + 0.018,
      colors[Math.floor(t * 5)],
      k === tiers - 1 ? 0 : Math.round((1 - 1 / (tiers - k)) * 0.93 * 100) / 100,
      12,
    )
  }
  finial(b, y + h, w * 0.67)
}
function turret(b, w, h, c, large = false) {
  const sides = large ? 16 : 12
  b.round(0, h / 2, 0, w, h, stone, 0.95, sides)
  b.round(0, h * 0.57, 0, w * 0.986, h * 0.77, cream, 0.97, sides)
  b.round(0, 0.15, 0, w * 1.17, 0.3, 0xb3927d, 0.9, sides)
  for (let j = 0; j < 3; j++) {
    b.round(
      0,
      h - 0.3 + j * 0.12,
      0,
      w * (0.98 + 0.06 * j),
      0.135,
      [0xc39872, 0xeccba7, 0xffecc9][j],
      1,
      sides,
    )
  }
  const count = large ? 8 : 6
  for (let j = 0; j < count; j++) {
    b.at(0, 0, 0, (j * tau) / count, 1, () => {
      b.arch(0, h - 0.83, w * 0.483, w * 0.19, 0.65, 0.045, 0xbd9070)
      b.arch(0, h - 0.82, w * 0.5, w * 0.134, 0.56, 0.035, 0x3a3641)
      b.box(0, h - 0.915, w * 0.519, 0.027, 0.31, 0.033, gold)
      b.box(0, h - 1.11, w * 0.5, w * 0.22, 0.055, 0.12, cream)
      b.box(0, h - 0.31, w * 0.512, 0.105, 0.23, 0.09, 0xefc799)
      if (large) {
        b.arch(0, 0.85, w * 0.5, 0.18, 0.46, 0.045, slate)
        b.box(0.16, 1.45, w * 0.48, 0.18, 0.11, 0.041, 0xe5bd8d)
      }
    })
  }
  b.round(0, h + 0.062, 0, 1.13 * w, 0.11, wood, 1, sides)
  spire(b, w * 1.34, w * (large ? 1.18 : 1.04), h + 0.14, c, large ? 6 : 4)
}
function gate(b, w, h, z) {
  b.arch(0, h * 0.45, z, w, h, 0.14, 0xb38765)
  b.arch(0, h * 0.41, z + 0.06, w * 0.82, h * 0.89, 0.14, 0x44333b)
  for (let n = -3; n <= 3; n++) {
    let height = h * (0.8 - 0.023 * n * n)
    b.box(n * w * 0.1, height * 0.5, z + 0.14, w * 0.09, height, 0.038, n % 2 ? wood : 0x754028)
  }
  for (let side of [-1, 1]) {
    for (let y of [0.22, 0.54]) b.box(side * w * 0.18, h * y, z + 0.17, w * 0.27, 0.055, 0.05, iron)
    b.rock(side * w * 0.085, 0.44 * h, z + 0.214, 0.07, 0.07, 0.07, gold)
  }
}
export function stronghold() {
  const b = new Kit()
  b.block(0, 0.13, 0, 3.54, 0.26, 3.18, 0xa7846e)
  b.block(0, 0.31, 0, 3.36, 0.18, 3.02, cream)
  b.at(0, 0.28, -0.43, 0, 1, () => turret(b, 1.63, 3.12, blue, true))
  for (let a of [-1, 1]) {
    b.at(a * 1.16, 0.19, -0.95, 0, 0.91, () => turret(b, 1.1, 2.7, blue))
    b.at(a * 1.23, 0.17, 1.02, 0, 0.82, () => turret(b, 1.13, 2.19, blue))
    b.block(1.19 * a, 0.95, 0, 0.62, 1.42, 2, cream)
    for (let k = 0; k < 5; k++) b.block(a * 1.19, 1.78, k * 0.36 - 0.72, 0.7, 0.3, 0.19, stone)
  }
  b.block(0, 0.96, 1.02, 1.76, 1.71, 0.89, cream)
  b.block(0, 1.77, 1.02, 1.75, 0.15, 1.02, stone)
  for (let n = -2; n <= 2; n++) b.block(n * 0.33, 1.96, 1.33, 0.19, 0.3, 0.35, cream)
  gate(b, 1.06, 1.48, 1.47)
  for (let n of [-1, 1]) {
    b.box(0.62 * n, 1.18, 1.51, 0.18, 0.91, 0.05, blue)
    b.box(0.62 * n, 1.16, 1.55, 0.106, 0.106, 0.035, gold, 0, 0, 0.785)
  }
  for (let i = 0; i < 4; i++)
    b.block(0, 0.14 - i * 0.031, 1.7 + i * 0.145, 1.07, 0.23 - i * 0.04, 0.16, 0xd3b091)
  return b.make()
}
function cottage(b, c) {
  b.block(0, 0.5, 0, 1.39, 1, 1.24, cream)
  for (let x of [-0.61, 0, 0.61]) b.box(x, 0.46, 0.63, 0.075, 0.94, 0.06, wood)
  b.box(0, 0.82, 0.64, 1.37, 0.095, 0.07, wood)
  b.arch(-0.29, 0.35, 0.64, 0.34, 0.7, 0.06, wood)
  b.box(0.31, 0.53, 0.65, 0.26, 0.27, 0.055, slate)
  for (let a of [-1, 1])
    for (let n = 0; n < 4; n++) {
      b.box(
        (0.68 - 0.19 * n) * a,
        0.95 + 0.16 * n,
        0,
        0.37,
        0.11,
        1.65,
        c === blue ? blues[n] : reds[n],
        0,
        0,
        -a * 0.72,
      )
    }
  b.box(0, 1.55, 0, 0.16, 0.13, 1.7, wood)
  b.box(0.38, 1.51, -0.22, 0.21, 0.6, 0.23, stone)
  b.block(0.38, 1.84, -0.22, 0.28, 0.1, 0.31, cream)
}
export function outposts(held) {
  const b = new Kit()
  sites.forEach(({ id }, n) => {
    const c = held.has(id) ? blue : red
    b.at(X(id), 0, Z(id), 0, 1, () => {
      if (n === 0) turret(b, 1.31, 2.04, c, true)
      if (n === 1) {
        for (let j = 0; j < 9; j++)
          b.rock(
            sin(j * 2.7) * 0.57,
            0.26,
            cos(j * 2.7) * 0.56,
            0.84,
            j % 3 === 0 ? 1.34 : 0.81,
            0.82,
            j % 2 ? 0x9d8b7b : 0xc2b09a,
            j,
          )
        b.beam([-0.56, 0.4, 0], [0.17, 1.77, 0], 0.15, wood)
        b.box(0.34, 1.7, 0, 1.48, 0.15, 0.15, wood)
        b.box(0.9, 1.28, 0, 0.03, 0.87, 0.03, iron)
        b.block(0.9, 0.85, 0, 0.45, 0.42, 0.45, c)
      }
      if (n === 2) {
        b.round(0, 0.95, 0, 1.36, 1.91, cream, 0.66)
        spire(b, 1.37, 1, 1.87, c, 4)
        gate(b, 0.55, 0.88, 0.59)
        b.at(-1, 0.03, -0.74, 0.35, 0.76, () => cottage(b, c))
      }
      if (n === 3) {
        b.round(0, 0.58, 0, 1.36, 1.16, stone, 0.72)
        b.round(0, 1.17, 0, 1.37, 0.2, c)
        b.round(0, 1.43, 0, 0.65, 0.42, iron, 1.65)
        for (let k = 0; k < 8; k++)
          b.rock(
            sin(k) * 0.23,
            1.78,
            cos(k) * 0.23,
            0.45,
            k % 3 ? 0.64 : 1.04,
            0.45,
            k % 2 ? 0xff7c1d : 0xffdd52,
            k,
          )
      }
    })
  })
  return b.make()
}
export function mill() {
  const b = new Kit()
  for (let n = 0; n < 4; n++) {
    let a = (n * PI) / 2
    b.box(0.69 * sin(a), 0.69 * cos(a), 0, 0.072, 1.56, 0.07, wood, 0, 0, -a)
    b.box(
      0.95 * sin(a) + 0.135 * cos(a),
      0.95 * cos(a) - 0.135 * sin(a),
      0,
      0.24,
      0.92,
      0.035,
      cream,
      0,
      0,
      -a,
    )
  }
  b.rock(0, 0, 0, 0.3, 0.3, 0.22, gold)
  return b.make()
}
export const blocks = [
  ...Array.from({ length: 12 }, (_, i) => {
    const row = i >> 2,
      off = i % 4
    return [
      ((off % 2) - 0.5) * 0.49,
      0.13 + row * 0.25,
      (Math.floor(off / 2) - 0.5) * 0.49,
      0.486,
      0.246,
      0.486,
      [0xeac498, 0xffe1b4, 0xf1d1ac, 0xe9bb8f][(i + row) % 4],
    ]
  }),
  ...[-0.25, 0.25].map((x) => [x, 0.822, 0, 0.499, 0.13, 1, 0xc79974]),
  ...[-0.34, 0.34].flatMap((x) => [-0.34, 0.34].map((z) => [x, 1.006, z, 0.284, 0.26, 0.285, cream])),
]
export function ramparts(g, kit) {
  for (const [i, h] of g.walls) {
    const x = X(i),
      z = Z(i)
    for (const [dx, y, dz, w, H, d, c] of blocks) {
      if (h === 1 && y > 0.9 && dx > 0) continue
      kit.block(x + dx, y, z + dz, w, H, d, h === 1 ? 0xba7457 : c)
    }
    if (h === 1) {
      for (let j = 0; j < 3; j++)
        kit.box(
          x + 0.07 * sin(j * 4),
          0.894,
          z - 0.25 + j * 0.26,
          0.057,
          0.024,
          0.33,
          iron,
          j % 2 ? 0.59 : -0.59,
        )
    }
    if ((x + z) % 4 === 0) {
      for (let a of [-1, 1])
        for (let dir of [0, 1]) {
          let tx = dir ? a : 0,
            tz = dir ? 0 : a
          if (g.walls.has(i + tx + tz * 19)) continue
          kit.box(x + tx * 0.5, 0.57, z + tz * 0.5, 0.31, 0.55, 0.046, blue, (dir * PI) / 2)
          kit.box(x + tx * 0.53, 0.55, z + tz * 0.53, 0.12, 0.12, 0.035, gold, (dir * PI) / 2, 0, PI / 4)
        }
    }
  }
}
function axle(b, y, z, w) {
  b.round(0, y, z, 0.097, w * 2, iron, 1, 8, 0, 0, PI / 2)
  for (let a of [-w, w]) {
    b.round(a, y, z, 2 * y, 0.12, 0x57362a, 1, 10, 0, 0, PI / 2)
    b.round(a * 1.08, y, z, 1.61 * y, 0.12, wood, 1, 10, 0, 0, PI / 2)
    b.round(a * 1.2, y, z, 0.14, 0.12, gold, 1, 8, 0, 0, PI / 2)
  }
}
export function artillery(t, foe = false) {
  const b = new Kit(),
    c = foe ? red : blue
  b.block(0, 0.29, 0, 0.75, 0.22, 1.15, wood)
  axle(b, 0.28, 0.11, 0.4)
  if (!t) {
    b.round(0, 0.68, 0.19, 0.43, 1.09, slate, 1.04, 12, 0, PI / 2 - 0.38)
    for (let z of [-0.18, 0.09, 0.65])
      b.round(0, 0.6 + z * 0.395, z, 0.47, 0.085, gold, 1, 12, 0, PI / 2 - 0.38)
    b.round(0, 0.889, 0.717, 0.28, 0.06, 0x151623, 1, 12, 0, PI / 2 - 0.38)
  } else if (t === 1) {
    b.box(0, 0.64, 0, 0.15, 0.28, 1.44, wood)
    b.box(0, 0.81, 0.1, 0.05, 0.052, 1.55, iron)
    for (let a of [-1, 1]) {
      b.beam([0, 0.66, 0.54], [0.84 * a, 0.66, 0.12], 0.1, wood)
      b.beam([0.84 * a, 0.66, 0.12], [0, 0.66, -0.48], 0.026, cream)
    }
  } else {
    const y = t === 2 ? 1.12 : 1.55
    for (let a of [-1, 1])
      for (let z of [-0.46, 0.46]) b.beam([a * 0.32, 0.3, z], [a * 0.22, y, 0], 0.106, wood)
    b.beam([0, 0.45, 0.25], [0, y + 0.49, -0.52], 0.15, wood)
    b.round(0, y + 0.49, -0.52, 0.47, 0.21, wood, 1.15, 8)
    b.rock(0, y + 0.66, -0.52, 0.36, 0.33, 0.36, iron)
    if (t === 3) b.block(0, 0.58, 0.41, 0.42, 0.46, 0.42, stone)
  }
  b.box(0, 0.45, -0.33, 0.79, 0.085, 0.29, c)
  return b.make(new T.Group(), false)
}
export function hostile(t) {
  if (t === 2) return artillery(2, true)
  const b = new Kit()
  if (t === 0) {
    for (let k = 0; k < 5; k++)
      b.put(
        taper(1.1, 12),
        0,
        0.13 * k,
        0,
        2.54 + k * 0.225,
        0.16,
        0.83 + 0.14 * k,
        k === 4 ? 0xd0904d : k % 2 ? 0x663525 : wood,
      )
    for (let side of [-1, 1]) {
      for (let j = -2; j < 3; j++) {
        b.round(j * 0.48, 0.4, side * 0.648, 0.41, 0.075, j % 2 ? cream : red, 1, 12, 0, PI / 2)
        b.round(j * 0.48, 0.4, side * 0.692, 0.14, 0.06, gold, 1, 8, 0, PI / 2)
      }
      b.beam([1.54 * side, 0.51, 0], [1.84 * side, 1.18, 0], 0.16, wood)
      b.beam([0, 2.72, 0], [1.47 * side, 0.64, 0], 0.032, wood)
    }
    b.round(0, 1.84, 0, 0.106, 2.89, wood)
    b.box(0, 2.68, 0, 2.26, 0.084, 0.085, wood)
    for (let j = -4; j <= 4; j++)
      for (let k = -2; k <= 2; k++)
        b.box(
          j * 0.228,
          1.84 + k * 0.32,
          0.24 - 0.041 * k * k,
          0.23,
          0.35,
          0.047,
          j % 2 ? red : 0xffe8be,
          0,
          -0.24 * k,
        )
    b.box(0.34, 3.08, 0, 0.68, 0.32, 0.052, red)
  } else if (t === 1) {
    for (let x of [-0.13, 0.13]) b.block(x, 0.21, 0, 0.195, 0.4, 0.24, iron)
    b.round(0, 0.64, 0, 0.62, 0.56, red, 0.82, 8)
    b.round(0, 0.79, 0, 0.65, 0.11, iron, 1, 8)
    b.round(0, 1.05, 0, 0.54, 0.39, 0x97a4ad, 0.86)
    b.round(0, 1.25, 0, 0.59, 0.22, iron, 0.15, 8)
    b.box(0, 1.08, 0.246, 0.4, 0.094, 0.069, iron)
    b.rock(0, 1.47, -0.1, 0.19, 0.43, 0.48, red)
    b.round(-0.24, 0.65, 0.29, 0.69, 0.095, gold, 1, 10, 0, PI / 2)
    b.round(-0.24, 0.65, 0.36, 0.59, 0.065, red, 1, 10, 0, PI / 2)
    b.box(-0.24, 0.65, 0.4, 0.18, 0.18, 0.044, cream, 0, 0, PI / 4)
    b.round(0.39, 0.91, 0.25, 0.055, 1.83, wood, 1, 6)
    b.round(0.39, 1.9, 0.25, 0.18, 0.39, 0xbecacb, 0, 6)
  } else {
    for (let k of [-0.54, 0.54]) axle(b, 0.32, k, 0.64)
    b.block(0, 0.48, 0, 1.15, 0.22, 1.81, wood)
    for (let s of [-1, 1]) {
      for (let z of [-0.72, 0, 0.72]) b.box(0.46 * s, 1, z, 0.146, 1.1, 0.16, wood)
      b.box(0.39 * s, 1.58, 0, 1.01, 0.14, 2.12, red, 0, 0, -0.53 * s)
      b.box(0.39 * s, 1.65, 0, 0.94, 0.14, 0.18, iron, 0, 0, -0.53 * s)
    }
    b.round(0, 0.92, 0.37, 0.46, 2.28, wood, 1, 10, 0, PI / 2)
    b.round(0, 0.92, 1.46, 0.59, 0.48, iron, 0.78, 10, 0, PI / 2)
    if (t === 4)
      for (let k = 0; k < 3; k++)
        b.round(0, 1.99 + k * 0.49, 0, 1.68 - 0.18 * k, 0.51, k % 2 ? red : iron, 0.89, 8)
  }
  return b.make(new T.Group(), false)
}

// A moving prop shares a single vertex-colored mesh across the entire army.
// Expanding its tiny component instances once keeps draw calls independent of detail.
const solid = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
export function bake(group) {
  const position = [],
    color = [],
    normal = [],
    matrix = new T.Matrix4(),
    v = new T.Vector3(),
    n = new T.Matrix3(),
    pigment = new T.Color()
  group.updateMatrixWorld(true)
  group.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return
    const g = mesh.geometry
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, matrix)
      matrix.premultiply(mesh.matrixWorld)
      n.getNormalMatrix(matrix)
      mesh.getColorAt(j, pigment)
      for (let k = 0; k < (g.index?.count ?? g.attributes.position.count); k++) {
        const id = g.index ? g.index.getX(k) : k
        v.fromBufferAttribute(g.attributes.position, id).applyMatrix4(matrix)
        position.push(v.x, v.y, v.z)
        v.fromBufferAttribute(g.attributes.normal, id).applyNormalMatrix(n)
        normal.push(v.x, v.y, v.z)
        color.push(pigment.r, pigment.g, pigment.b)
      }
    }
  })
  dispose(group)
  const geo = new T.BufferGeometry()
  for (const [key, a] of Object.entries({ color, normal, position }))
    geo.setAttribute(key, new T.Float32BufferAttribute(a, 3))
  const mesh = new T.Mesh(geo, solid)
  mesh.receiveShadow = true
  return mesh
}
