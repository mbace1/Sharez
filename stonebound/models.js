import * as T from './vendor/three.module.min.js'
import { X, Z, sites } from './campaign.js?v=6.4'
export const { sin, cos, PI } = Math,
  tau = 2 * PI
export const blue = 0x587763,
  red = 0x964839,
  gold = 0xad8952,
  cream = 0xe0d4bc,
  wood = 0x795137,
  iron = 0x403f38,
  slate = 0x464d4b,
  stone = 0xcbb99a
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
function gate(b, w, h, z) {
  b.arch(0, h * 0.48, z, w * 1.1, h, 0.14, 0xa46e4e)
  b.arch(0, h * 0.45, z + 0.052, w * 0.87, h * 0.95, 0.14, 0x251a2a)
  for (let n = -4; n <= 4; n++) {
    let height = h * (0.84 - 0.017 * n * n)
    b.box(n * w * 0.09, height * 0.5, z + 0.134, w * 0.08, height, 0.04, n % 2 ? wood : 0x60392a)
  }
  for (let side of [-1, 1]) {
    for (let y of [0.22, 0.54]) {
      b.box(side * w * 0.18, h * y, z + 0.17, w * 0.27, 0.062, 0.047, iron)
      b.rock(side * w * 0.28, h * y, z + 0.194, 0.039, 0.045, 0.02, gold)
    }
    b.round(side * w * 0.074, 0.44 * h, z + 0.214, 0.078, 0.054, gold, 1, 9, 0, PI / 2)
    for (let j = 0; j < 4; j++)
      b.block(side * 0.517 * w, h * (0.073 + j * 0.15), z + 0.066, 0.168 * w, h * 0.137, 0.168, cream)
  }
  for (let i = -5; i <= 5; i++) {
    let a = i * 0.302
    b.block(
      sin(a) * w * 0.51,
      h * 0.58 + cos(a) * w * 0.496,
      z + 0.096,
      0.158 * w,
      i === 0 ? 0.266 : 0.193,
      0.173,
      i ? cream : gold,
      0,
      0,
      -a,
    )
  }
}
// The gable, coping and slate are separate so they keep their profiles at a grazing angle.
const slateTiles = 0x526167
const gable = (() => {
  const shape = new T.Shape()
  shape.moveTo(-0.5, 0)
  shape.lineTo(0.5, 0)
  shape.lineTo(0, 1)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()
function roof(b, y, w, d, rise, material = cream) {
  b.put(gable, 0, y, 0, d, rise, w, material, PI / 2)
  const angle = Math.atan2(rise, d / 2)
  for (const s of [-1, 1]) {
    b.box(
      0,
      y + rise * 0.475,
      s * d * 0.266,
      w + 0.23,
      0.062,
      Math.hypot(rise, d / 2) * 1.094,
      slateTiles,
      0,
      s * angle,
    )
    b.box(0, y - 0.078, s * d * 0.537, w + 0.24, 0.085, 0.068, wood)
    for (const side of [-1, 1]) {
      b.beam(
        [side * (w / 2 + 0.065), y - 0.09, s * d * 0.556],
        [side * (w / 2 + 0.065), y + rise + 0.02, 0],
        0.066,
        wood,
      )
    }
  }
  for (let i = 0; i < 11; i++)
    b.round(
      ((i - 5) * (w + 0.25)) / 11,
      y + rise + 0.049,
      0,
      0.108,
      (w + 0.23) / 11,
      slate,
      1,
      8,
      0,
      0,
      PI / 2,
    )
}
function windowFrame(b, level, radius, size) {
  b.arch(0, level, radius, 0.258 * size, 0.52 * size, 0.054, stone)
  b.arch(0, level, radius + 0.029, 0.18 * size, 0.445 * size, 0.028, 0x35312b)
  b.box(0, level - 0.018, radius + 0.05, 0.028, 0.404 * size, 0.024, wood)
  b.box(0, level - 0.041, radius + 0.051, 0.17 * size, 0.025, 0.02, wood)
  b.block(0, level - 0.254 * size, radius + 0.023, 0.285 * size, 0.053, 0.115, cream)
}
function chimney(b, x, z, h) {
  b.block(x, h - 0.41, z, 0.276, 0.87, 0.31, cream)
  for (const y of [h - 0.09, h + 0.04]) b.block(x, y, z, 0.32, 0.052, 0.368, stone)
  b.box(x, h + 0.07, z, 0.19, 0.015, 0.216, iron)
}
function guard(b, x, y, z, angle) {
  b.at(x, y, z, angle, 0.51, () => {
    for (const a of [-1, 1]) {
      b.box(a * 0.093, 0.184, 0, 0.103, 0.38, 0.134, 0x4c4036)
      b.box(a * 0.093, 0.05, 0.04, 0.119, 0.1, 0.2, wood)
      b.beam([a * 0.167, 0.631, 0], [a * 0.223, 0.415, 0.105], 0.102, wood)
    }
    b.round(0, 0.485, 0, 0.42, 0.412, 0xb47c3f, 0.81, 8)
    b.round(0, 0.476, 0, 0.406, 0.052, 0x533627)
    b.rock(0, 0.82, 0, 0.304, 0.372, 0.335, 0xc49571, 0, true)
    b.round(0, 0.933, 0, 0.348, 0.194, iron, 0.47)
    b.round(0, 0.882, 0, 0.508, 0.067, 0x666762, 0.85)
    b.round(0.25, 0.645, 0.176, 0.032, 1.3, wood, 1, 5)
    b.round(0.25, 1.314, 0.176, 0.105, 0.221, iron, 0, 5)
  })
}
function gallery(b, w, y, z) {
  const pitch = w / 8
  b.box(0, y + 0.34, z, w, 0.685, 0.34, 0x352c24)
  for (let j = 0; j < 4; j++) b.box(0, y + j * 0.074, z + 0.185, w + 0.06, 0.07, 0.07, wood)
  for (let k = 0; k <= 8; k++) {
    const u = pitch * (k - 4)
    b.box(u, y + 0.32, z + 0.227, 0.05, 0.791, 0.067, wood)
    b.beam([u, y - 0.262, z - 0.13], [u, y - 0.014, z + 0.193], 0.067, wood)
    b.box(u, y - 0.037, z, 0.077, 0.081, 0.594, wood)
    if (k > 0) b.beam([u, y + 0.519, z + 0.21], [u - 0.129, y + 0.668, z + 0.21], 0.036, wood)
    if (k < 8) b.beam([u, y + 0.519, z + 0.21], [u + 0.129, y + 0.668, z + 0.21], 0.036, wood)
  }
  for (let h of [y - 0.015, y + 0.246, y + 0.687]) b.box(0, h, z + 0.224, w + 0.12, 0.057, 0.091, 0x63442e)
}
export function stronghold() {
  const b = new Kit()
  b.block(0, 0.061, 0, 3.35, 0.119, 3.05, stone)
  // The tower house is set behind the rose gate so placement squares stay visible.
  b.at(0.06, 0, -0.39, 0, 1, () => {
    b.block(0, 1.284, 0, 2.38, 2.52, 1.837, cream)
    b.block(0, 0.214, 0, 2.49, 0.292, 1.972, stone)
    b.block(0, 1.685, 0, 2.43, 0.107, 1.91, stone)
    for (const s of [-1, 1]) {
      b.at(0, 0, 0, (s * PI) / 2, 1, () => {
        for (let z of [-0.725, 0.725]) {
          b.box(z, 0.702, 1.27, 0.289, 1.398, 0.306, cream, 0, -0.152)
          b.block(z, 0.176, 1.355, 0.342, 0.303, 0.434, stone)
          b.box(z, 1.612, 1.204, 0.244, 0.61, 0.163, cream)
          b.box(z, 1.956, 1.205, 0.265, 0.064, 0.186, stone, 0, 0.48)
        }
        for (const x of [-0.32, 0.32])
          b.at(x, 0, 0, 0, 1, () => {
            windowFrame(b, 2.107, 1.196, 1.15)
            windowFrame(b, 1.173, 1.195, 0.87)
          })
        windowFrame(b, 2.76, 1.196, 0.77)
      })
      for (let i = -2; i <= 2; i++)
        b.at(i * 0.445, 0, 0, s > 0 ? 0 : PI, 1, () => windowFrame(b, 1.18, 0.92, 0.84))
    }
    gallery(b, 2.39, 1.79, 1.042)
    roof(b, 2.535, 2.51, 2.37, 0.942)
    chimney(b, -0.94, 0.04, 3.722)
    chimney(b, 0.77, -0.195, 3.595)
  })
  // Tall oak gate, iron straps, and a short plank ramp.
  b.block(0, 0.768, 1.087, 1.636, 1.44, 0.646, cream)
  b.block(0, 1.467, 1.1, 1.749, 0.128, 0.735, stone)
  for (let k = -2; k <= 2; k++) b.block(0.353 * k, 1.597, 1.298, 0.235, 0.192, 0.28, cream)
  gate(b, 0.971, 1.37, 1.415)
  for (let a of [-1, 1]) {
    b.beam([a * 0.486, 0.103, 1.971], [a * 0.493, 0.882, 1.527], 0.022, iron)
    b.box(a * 0.607, 1.172, 1.531, 0.079, 0.13, 0.086, 0xd19e56)
    for (let y of [1.1, 1.241]) b.box(a * 0.607, y, 1.532, 0.096, 0.027, 0.093, iron)
  }
  for (let j = 0; j < 5; j++) b.box(0, 0.09, 1.6 + j * 0.097, 1.056, 0.111, 0.093, wood)
  guard(b, -1.167, 0.118, 1.075, 0.63)
  guard(b, 1.165, 0.118, 0.968, -0.53)
  return b.make()
}
function watch(b, c) {
  b.round(0, 1.014, 0, 1.428, 2.022, cream, 0.895, 16)
  b.round(0, 0.16, 0, 1.61, 0.327, stone, 0.92, 16)
  b.round(0, 1.83, 0, 1.38, 0.21, stone, 1.086, 16)
  b.round(0, 2, 0, 1.57, 0.14, cream, 1, 16)
  b.round(0, 2.08, 0, 1.3, 0.04, wood)
  for (let j = 0; j < 10; j++)
    b.at(0, 0, 0, (j * tau) / 10, 1, () => {
      b.block(0, 2.171, 0.661, 0.244, 0.26, 0.196, cream)
      if (j % 2 === 0) windowFrame(b, 1.255, 0.648, 0.856)
    })
  guard(b, 0.126, 2.11, 0.141, 0)
  b.box(-0.5, 2.235, 0.359, 0.176, 0.246, 0.129, c)
}
function cottage(b, c) {
  b.block(0, 0.556, 0, 1.55, 1.11, 1.226, cream)
  for (const s of [-1, 1])
    b.at(0, 0, 0, s === 1 ? 0 : PI, 1, () => {
      for (let x of [-0.731, -0.358, 0, 0.358, 0.731]) b.box(x, 0.59, 0.63, 0.054, 1.04, 0.062, wood)
      for (let y of [0.68, 1.047]) b.box(0, y, 0.63, 1.57, 0.066, 0.059, wood)
      b.arch(-0.228, 0.34, 0.64, 0.317, 0.656, 0.063, wood)
      b.box(0.473, 0.47, 0.645, 0.28, 0.284, 0.066, slate)
      b.box(0.473, 0.47, 0.686, 0.04, 0.295, 0.042, c)
    })
  roof(b, 1.075, 1.596, 1.277, 0.605)
  chimney(b, 0.47, -0.22, 1.816)
}
export function outposts(held) {
  const b = new Kit()
  sites.forEach(({ id }, n) => {
    const c = held.has(id) ? blue : red
    b.at(X(id), 0, Z(id), 0, 1, () => {
      if (n === 0) watch(b, c)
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
        b.block(0.9, 0.85, 0, 0.45, 0.42, 0.45, stone)
      }
      if (n === 2) {
        b.at(0, 0, -0.17, 0, 1.26, () => cottage(b, c))
        b.box(0, 1.13, 0.728, 0.12, 0.19, 0.28, wood)
      }
      if (n === 3) {
        b.round(0, 0.395, 0, 1.155, 0.79, stone, 0.74)
        b.round(0, 0.844, 0, 1.08, 0.132, cream)
        b.round(0, 1.026, 0, 0.563, 0.26, iron, 1.57)
        for (let k = 0; k < 12; k++)
          b.box(0.405 * sin((k * PI) / 6), 1.196, 0.405 * cos((k * PI) / 6), 0.04, 0.253, 0.046, iron)
        b.round(0, 1.323, 0, 0.909, 0.045, iron)
        for (let k = 0; k < 8; k++)
          b.rock(
            sin(k) * 0.23,
            1.272,
            cos(k) * 0.23,
            0.246,
            k % 3 ? 0.38 : 0.581,
            0.275,
            k % 2 ? 0xdc6c23 : 0xe7a33b,
            k,
          )
      }
    })
  })
  return b.make()
}
export function mill() {
  const b = new Kit()
  // The wheel sits in the mill race beside the timber gable.
  for (let n = 0; n < 16; n++) {
    const a = (n * tau) / 16
    for (const z of [-0.14, 0.14]) {
      b.box(0.592 * sin(a), 0.592 * cos(a), z, 0.248, 0.076, 0.067, wood, 0, 0, -a)
      if (n % 2 === 0) b.box(0.31 * sin(a), 0.31 * cos(a), z, 0.05, 0.611, 0.064, wood, 0, 0, -a)
    }
    b.box(0.61 * sin(a), 0.61 * cos(a), 0, 0.047, 0.157, 0.293, 0x68422b, 0, 0, -a)
  }
  b.round(0, 0, 0, 0.194, 0.531, iron, 1, 12, 0, PI / 2)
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
      [0xc8b89d, 0xd3c2a8, 0xdacdb5, 0xd2c4ac][(i + row) % 4],
    ]
  }),
  ...[-0.25, 0.25].map((x) => [x, 0.822, 0, 0.499, 0.13, 1, 0xc8b99f]),
  ...[-0.34, 0.34].flatMap((x) => [-0.34, 0.34].map((z) => [x, 1.006, z, 0.284, 0.26, 0.285, cream])),
]
// A bastion only rises at a genuine turn in the wall. The stone courses are shared
// with the debris simulation so the crown can break away under cannon fire.
export function corner(g, i) {
  const x = X(i),
    z = Z(i)
  const east = x < 9 && g.walls.has(i + 1),
    west = x > -9 && g.walls.has(i - 1)
  const north = z > -9 && g.walls.has(i - 19),
    south = z < 9 && g.walls.has(i + 19)
  return east !== west && north !== south
}
export const coping = Array.from({ length: 8 }, (_, n) => {
  const a = (n * PI) / 4
  return [0.617 * sin(a), 1.566, 0.617 * cos(a), 0.258, 0.314, 0.273, cream, a]
})
export function ramparts(g, kit) {
  for (const [i, h] of g.walls) {
    const x = X(i),
      z = Z(i),
      turn = corner(g, i)
    const damaged = h < g.strength
    for (const [dx, y, dz, w, H, d, c] of blocks) {
      if ((turn || (h === 1 && dx > 0)) && y > 0.9) continue
      kit.block(x + dx, y, z + dz, w, H, d, h === 1 ? 0xad7358 : c)
    }
    if (turn) {
      kit.at(x, 0, z, 0, 1, () => {
        kit.round(0, 0.14, 0, 1.53, 0.28, 0xc3b89e, 0.91, 12)
        kit.round(0, 0.709, 0, 1.37, 1.075, h === 1 ? 0xa67051 : cream, 0.92, 12)
        kit.round(0, 1.1, 0, 1.35, 0.107, 0xe0d4bc, 1.042, 12)
        for (let j = 0; j < 8; j++) {
          kit.at(0, 0, 0, (j * PI) / 4, 1, () => {
            kit.box(0, 1.15, 0.664, 0.107, 0.301, 0.104, stone)
            kit.arch(0, 0.731, 0.644, 0.095, 0.35, 0.052, 0x423243)
          })
        }
        kit.round(0, 1.312, 0, 1.568, 0.194, stone, 0.97, 12)
        kit.round(0, 1.424, 0, 1.52, 0.053, cream, 1, 12)
        kit.round(0, 1.466, 0, 0.98, 0.038, wood, 1, 12)
        for (const [u, y, v, w, H, d, c, a] of coping) {
          if (h === 1 && u >= 0) continue
          kit.block(u, y, v, w, H, d, c, a)
          kit.box(u, y + 0.17, v, w + 0.039, 0.063, d + 0.03, stone, a)
        }
        if (!damaged && i % 5 !== 0) guard(kit, 0.028, 1.486, 0.02, Math.atan2(x, z))
      })
    } else {
      kit.box(x, 0.169, z, 1.024, 0.139, 1.023, 0xb19e83)
      kit.box(x, 0.752, z, 1.041, 0.077, 1.041, stone)
      for (let a of [-1, 1])
        for (let dir of [0, 1]) {
          const tx = dir ? a : 0,
            tz = dir ? 0 : a
          if (Math.abs(x + tx) <= 9 && g.walls.has(i + tx + tz * 19)) continue
          const ry = Math.atan2(tx, tz)
          kit.at(x, 0, z, ry, 1, () => {
            if ((x + z) % 3 === 0) kit.arch(0, 0.484, 0.485, 0.08, 0.28, 0.05, 0x514735)
            else kit.block(0, 0.299, 0.48, 0.191, 0.58, 0.177, stone, 0, -0.135)
            if (damaged) {
              for (let j = 0; j < (h === 1 ? 4 : 2); j++) {
                kit.box(
                  0.19 + (j % 2) * 0.018,
                  0.79 - j * 0.163,
                  0.532,
                  0.034,
                  0.228,
                  0.029,
                  0x553239,
                  0,
                  0,
                  j % 2 ? 0.54 : -0.54,
                )
              }
            }
          })
        }
    }
    if (damaged) {
      const y = turn ? 1.493 : 0.894
      for (let j = 0; j < (h === 1 ? 3 : 2); j++) {
        kit.box(x + 0.07 * sin(j * 4), y, z - 0.25 + j * 0.26, 0.057, 0.024, 0.33, iron, j % 2 ? 0.59 : -0.59)
      }
    }
  }
}
function axle(b, y, z, w) {
  b.round(0, y, z, 0.097, w * 2, iron, 1, 8, 0, 0, PI / 2)
  for (let a of [-w, w]) {
    b.round(a, y, z, 2 * y, 0.12, 0x57362a, 1, 10, 0, 0, PI / 2)
    b.round(a * 1.08, y, z, 1.61 * y, 0.12, wood, 1, 10, 0, 0, PI / 2)
    for (let n = 0; n < 4; n++) {
      const phi = (n * PI) / 4
      b.box(a + Math.sign(a) * 0.1, y, z, 0.041, 0.043, y * 1.72, 0xc17a45, 0, phi)
    }
    b.round(a * 1.2, y, z, 0.14, 0.12, gold, 1, 8, 0, 0, PI / 2)
  }
}
export function artillery(t, foe = false) {
  const b = new Kit(),
    c = foe ? red : blue
  b.block(0, 0.29, 0, 0.75, 0.22, 1.15, wood)
  axle(b, 0.28, 0.11, 0.4)
  if (!t) {
    const pitch = PI / 2 - 0.38
    b.round(0, 0.68, 0.19, 0.52, 1.075, 0x35423f, 0.819, 16, 0, pitch)
    b.rock(0, 0.489, -0.328, 0.448, 0.437, 0.405, iron, 1, true)
    b.round(0, 0.449, -0.402, 0.154, 0.181, gold, 1, 10, 0, pitch)
    for (let side of [-1, 1]) {
      b.box(0.319 * side, 0.453, 0.082, 0.117, 0.354, 0.721, wood, 0, 0.11)
      b.box(0.319 * side, 0.622, 0.1, 0.132, 0.068, 0.755, gold, 0, 0.11)
      b.round(0.301 * side, 0.596, 0, 0.189, 0.218, iron, 0.89, 12, 0, 0, PI / 2)
      b.round(0.394 * side, 0.596, 0, 0.115, 0.05, gold, 1, 10, 0, 0, PI / 2)
    }
    for (let z of [-0.241, -0.124, 0.205, 0.574, 0.666])
      b.round(
        0,
        0.6 + z * 0.395,
        z,
        z < 0 ? 0.566 : 0.508,
        z === 0.666 ? 0.102 : 0.048,
        gold,
        1,
        16,
        0,
        pitch,
      )
    b.round(0, 0.892, 0.728, 0.326, 0.032, 0x121323, 1, 16, 0, pitch)
  } else if (t === 1) {
    b.box(0, 0.64, 0, 0.15, 0.28, 1.44, wood)
    b.round(0, 0.798, 0.048, 0.065, 1.55, wood, 1, 8, 0, PI / 2)
    b.round(0, 0.798, 0.912, 0.216, 0.337, 0xe6ecfa, 0, 5, 0, PI / 2)
    for (const a of [-1, 1]) {
      b.box(a * 0.091, 0.798, -0.51, 0.167, 0.022, 0.337, c, a * 0.42)
      b.rock(a * 0.815, 0.663, 0.139, 0.149, 0.143, 0.173, gold)
      b.beam([0.329 * a, 0.41, -0.32], [0.671 * a, 0.672, 0.181], 0.075, iron)
    }
    for (const z of [-0.61, 0.393]) b.box(0, 0.68, z, 0.235, 0.269, 0.094, gold)
    for (let a of [-1, 1]) {
      b.beam([0, 0.66, 0.54], [0.84 * a, 0.66, 0.12], 0.1, wood)
      b.beam([0.84 * a, 0.66, 0.12], [0, 0.66, -0.48], 0.026, cream)
    }
  } else {
    const y = t === 2 ? 1.12 : 1.55
    for (let a of [-1, 1])
      for (let z of [-0.46, 0.46]) b.beam([a * 0.32, 0.3, z], [a * 0.22, y, 0], 0.106, wood)
    b.round(0, y, 0, 0.148, 0.728, iron, 1, 8, 0, 0, PI / 2)
    for (let a of [-1, 1]) {
      b.round(a * 0.351, y, 0, 0.223, 0.097, gold, 1, 10, 0, 0, PI / 2)
      b.beam([a * 0.325, 0.67, 0.242], [a * 0.325, 0.67, -0.242], 0.072, wood)
      b.beam([a * 0.341, 0.39, 0.472], [0, y + 0.254, -0.282], 0.026, cream)
    }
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
    // Broad-beamed trading cog pressed into service. A high sterncastle, sternpost
    // rudder, bow platform, stays and a single loose-footed canvas square sail.
    for (let k = 0; k < 6; k++) {
      b.put(
        taper(1.075, 14),
        0,
        k * 0.128,
        0,
        2.568 + k * 0.174,
        0.132,
        1.05 + k * 0.126,
        k % 2 ? wood : 0x604636,
      )
    }
    b.put(taper(1, 14), 0, 0.742, 0, 3.46, 0.079, 1.672, 0xb08863)
    b.box(-1.685, 0.254, 0, 0.15, 0.87, 0.156, wood)
    b.box(-1.778, 0.102, 0, 0.167, 0.646, 0.121, iron)
    b.beam([1.13, 0.77, 0], [2.12, 1.475, 0], 0.073, wood)
    b.beam([2.02, 1.426, 0], [0, 3.581, 0], 0.024, 0x604832)
    for (const s of [-1, 1]) {
      const x = s < 0 ? -1.214 : 1.319,
        h = s < 0 ? 1.314 : 1.056,
        w = s < 0 ? 1.07 : 0.684
      b.box(x, h - 0.072, 0, w, 0.128, 1.327, wood)
      for (let j = -1; j <= 1; j++) {
        b.box(x + (s * w) / 2, h - 0.165, j * 0.522, 0.084, 0.815, 0.117, wood)
        if (j) b.beam([x + s * 0.065, 0.56, j * 0.44], [x + (s * w) / 2, h - 0.125, j * 0.596], 0.065, wood)
      }
      b.box(x + (s * w) / 2, h + 0.131, 0, 0.066, 0.245, 1.335, 0x734937)
      for (let z of [-0.633, 0.633]) {
        for (let j = 0; j < 3; j++)
          b.box(x, h + 0.035 + 0.085 * j, z, w, 0.076, 0.055, j === 2 ? wood : 0x754533)
        for (let i = -1; i <= 1; i++)
          b.box(x + i * 0.423 * w, h + 0.126, z * 1.054, 0.056, 0.302, 0.039, 0xb08a5f)
        if (s < 0) b.box(x, h - 0.292, z, w * 0.808, 0.386, 0.037, 0x49332b)
      }
      b.box(0, 0.81, 0.795 * s, 1.836, 0.131, 0.086, wood)
      for (let k = -2; k <= 2; k++) {
        b.box(k * 0.331, 0.795, 0.809 * s, 0.059, 0.342, 0.074, wood)
        b.beam([k * 0.208 - 0.184, 0.965, 0.826 * s], [0, 3.188, 0], 0.018, 0x594536)
      }
      b.beam([-1.596, 1.478, s * 0.535], [0, 3.558, 0], 0.021, wood)
    }
    b.round(0, 2.286, 0, 0.135, 3.164, wood, 0.63, 10)
    b.round(0, 3.49, 0, 0.427, 0.231, wood, 1.26, 10)
    b.round(0, 3.629, 0, 0.579, 0.067, iron)
    b.box(0, 3.193, 0.094, 2.401, 0.092, 0.073, wood)
    // Continuous cambered linen, with narrow seams across the windward face.
    const sail = new T.PlaneGeometry(2.215, 1.838, 16, 12)
    const p = sail.attributes.position
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        u = x / 1.108,
        v = y / 0.92
      p.setXYZ(
        j,
        x * (1 - 0.054 * v),
        y + 0.113 * (u * u - 1) * (0.5 - 0.5 * v),
        0.122 + 0.402 * (1 - v * v) * (1 - 0.464 * u * u) + 0.073 * (1 - v),
      )
    }
    sail.computeVertexNormals()
    b.put(sail, 0, 2.243, 0, 1, 1, 1, 0xefe3c6)
    const back = sail.clone()
    for (let i = 0; i < back.index.count; i += 3) {
      const ids = back.index.array
      ;[ids[i], ids[i + 1]] = [ids[i + 1], ids[i]]
    }
    back.computeVertexNormals()
    b.put(back, 0, 2.243, 0, 1, 1, 1, 0xe5d6b7)
    for (let s of [-1, 1]) b.beam([s * 1.168, 1.327, 0.267], [s * 1.399, 0.876, 0.524], 0.029, wood)
  } else if (t === 1) {
    for (let x of [-0.13, 0.13]) b.block(x, 0.21, 0, 0.195, 0.4, 0.24, iron)
    b.round(0, 0.64, 0, 0.62, 0.56, red, 0.82, 8)
    b.round(0, 0.79, 0, 0.65, 0.11, iron, 1, 8)
    b.round(0, 1.05, 0, 0.54, 0.39, 0x97a4ad, 0.86)
    b.round(0, 1.14, 0, 0.573, 0.054, gold, 1, 12)
    b.box(0, 1.068, 0.3, 0.04, 0.224, 0.036, gold)
    for (const a of [-1, 1]) {
      b.rock(0.287 * a, 0.81, 0.005, 0.282, 0.312, 0.35, 0x5b5e58)
      b.round(0.301 * a, 0.781, 0, 0.309, 0.047, gold, 1, 8)
    }
    b.round(0, 1.25, 0, 0.59, 0.22, iron, 0.15, 8)
    b.box(0, 1.08, 0.246, 0.4, 0.094, 0.069, iron)
    b.round(0, 1.25, 0, 0.724, 0.045, 0x4c534e, 1, 10)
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
      b.box(0.39 * s, 1.58, 0, 1.01, 0.14, 2.12, 0x523d2d, 0, 0, -0.53 * s)
      for (let n = -3; n <= 3; n++) {
        let z = n * 0.295
        b.box(0.405 * s, 1.653, z, 0.955, 0.078, 0.279, n % 2 ? 0x8c5a40 : 0x995f46, 0, 0, -0.53 * s)
        b.rock(s * 0.73, 1.547, z, 0.052, 0.061, 0.061, gold)
      }
      for (let z of [-1, -0.61, 0.61, 1]) {
        b.box(0.408 * s, 1.698, z, 1.04, 0.086, 0.093, iron, 0, 0, -0.53 * s)
      }
      b.box(0.897 * s, 1.394, 0, 0.097, 0.153, 2.16, wood)
      for (const z of [-0.354, 0.354])
        b.beam([s * 0.49, 0.48, z - 0.333], [s * 0.49, 1.435, z + 0.333], 0.075, wood)
    }
    b.box(0, 1.983, 0, 0.165, 0.093, 2.28, iron)
    if (t === 4)
      for (let k = 0; k < 3; k++)
        b.round(0, 1.99 + k * 0.49, 0, 1.68 - 0.18 * k, 0.51, k % 2 ? red : iron, 0.89, 8)
  }
  return b.make(new T.Group(), false)
}

export function beamHead() {
  const b = new Kit()
  b.round(0, 0.92, 0.37, 0.46, 2.28, wood, 1, 10, 0, PI / 2)
  b.round(0, 0.92, 1.46, 0.59, 0.48, iron, 0.78, 10, 0, PI / 2)
  b.round(0, 0.92, 1.238, 0.57, 0.103, gold, 1, 10, 0, PI / 2)
  b.round(0, 0.92, 1.718, 0.449, 0.079, 0x74746b, 0.93, 10, 0, PI / 2)

  for (let z of [-0.42, 0.84]) {
    b.round(0, 0.92, z, 0.518, 0.104, iron, 1, 10, 0, PI / 2)
    for (let side of [-1, 1]) b.beam([side * 0.205, 0.92, z], [side * 0.14, 1.68, z], 0.05, iron)
  }
  return b.make(new T.Group(), false)
}
// A moving prop shares a single vertex-colored mesh across the entire army.
// Expanding its tiny component instances once keeps draw calls independent of detail.
export const solid = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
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
