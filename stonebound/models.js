import * as T from './vendor/three.module.min.js'
import { X, Z, sites } from './campaign.js?v=5'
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
const brocade = 0x203c96,
  brass = 0xe6a13a
const crownProfile = new T.LatheGeometry(
  [
    [0.5, 0],
    [0.5, 0.025],
    [0.455, 0.047],
    [0.391, 0.102],
    [0.32, 0.19],
    [0.24, 0.32],
    [0.175, 0.47],
    [0.124, 0.61],
    [0.076, 0.78],
    [0.046, 0.92],
    [0, 1],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const roofUV = crownProfile.attributes.uv
for (let i = 0; i < roofUV.count; i++) {
  roofUV.setY(i, Math.pow(crownProfile.attributes.position.getY(i), 0.72) * 3.76)
}
function spire(b, w, h, y, c) {
  const azure = c === blue
  b.round(0, y - 0.018, 0, w * 1.014, 0.089, azure ? slate : wood, 0.983, 24)
  b.put(crownProfile, 0, y, 0, w, h, w, azure ? 0x195bc9 : 0xc93820)
  b.round(0, y + 0.016, 0, w * 1.015, 0.043, gold, 0.987, 24)
  b.round(0, y + h * 0.835, 0, w * 0.142, 0.048, brass, 0.94, 12)
  b.round(0, y + h * 0.938, 0, w * 0.109, 0.135, gold, 0.28, 12)
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8
    b.at(0, y, 0, a, 1, () => {
      b.beam([0, 0.034, w * 0.495], [0, 0.115 * h, w * 0.389], 0.032, gold)
      b.rock(0, 0.122 * h, w * 0.38, 0.071, 0.11, 0.056, gold)
    })
  }
  b.round(0, y + h + 0.09, 0, 0.056, 0.39, gold, 0.16, 8)
  b.rock(0, y + h + 0.059, 0, 0.125, 0.153, 0.125, gold)
}
function windowFrame(b, level, radius, size) {
  b.arch(0, level, radius, 0.243 * size, 0.56 * size, 0.077, 0xba825a)
  b.arch(0, level - 0.012, radius + 0.032, 0.197 * size, 0.512 * size, 0.05, 0x28324e)
  b.arch(0, level - 0.035, radius + 0.057, 0.127 * size, 0.377 * size, 0.022, 0xf6b951)
  b.box(0, level - 0.037, radius + 0.066, 0.028, 0.37 * size, 0.025, wood)
  b.box(0, level - 0.06, radius + 0.07, 0.175 * size, 0.025, 0.018, wood)
  b.block(0, level - 0.285 * size, radius + 0.013, 0.3 * size, 0.068, 0.142, cream)
}
function turret(b, w, h, c, large = false) {
  const sides = 16,
    r = w * 0.5,
    roofY = h + 0.205
  b.round(0, h / 2, 0, w, h, cream, 0.954, sides)
  b.round(0, 0.23, 0, w * 1.18, 0.46, 0xb58a6b, 0.89, sides)
  b.round(0, 0.49, 0, w * 1.098, 0.088, stone, 0.95, sides)
  b.round(0, h - 0.58, 0, w * 0.99, 0.054, 0xf3cb8b, 1, sides)
  b.round(0, h - 0.22, 0, w * 1.02, 0.16, 0xbe9071, 1.14, sides)
  b.round(0, h - 0.114, 0, w * 1.22, 0.093, cream, 0.98, sides)
  b.round(0, h + 0.033, 0, w * 1.17, 0.23, 0x493340, 1, sides)
  for (let j = 0; j < sides; j++) {
    b.at(0, 0, 0, (tau * j) / sides, 1, () => {
      b.box(0, h + 0.035, r * 1.16, 0.078, 0.28, 0.091, cream)
      if (j % 2 === 0) {
        b.block(0, h - 0.32, r * 1.065, 0.105, 0.27, r * 0.29, stone)
        windowFrame(b, h - 0.99, r * 0.969, Math.min(w * 0.8, 1))
        if (large && h > 3) b.arch(0, h - 2.24, r * 0.995, 0.126, 0.52, 0.044, iron)
      }
    })
  }
  b.round(0, h + 0.176, 0, w * 1.26, 0.105, cream, 1, 16)
  spire(b, w * 1.38, w * (large ? 1.39 : 1.16), roofY, c)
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
function standard(b, x, y, z, w, h, ry = 0) {
  b.at(x, y, z, ry, 1, () => {
    b.box(0, 0.06, 0, w, h * 0.86, 0.039, 0x142f76)
    b.box(0, 0.075, 0.026, w * 0.82, h * 0.81, 0.017, brocade)
    b.box(0, h * 0.491, 0.028, w * 1.21, 0.046, 0.048, gold)
    for (const a of [-1, 1]) {
      b.box(a * w * 0.475, 0.029, 0.03, 0.025, h * 0.91, 0.022, gold)
      b.beam([0, -h * 0.296, 0.033], [a * w * 0.476, -h * 0.44, 0.033], 0.044, gold)
    }
    for (let j = 0; j < 4; j++)
      b.box(0, h * 0.11, 0.056, w * 0.086, w * (j % 2 ? 0.54 : 0.69), 0.02, gold, 0, 0, (j * PI) / 4)
    b.box(0, h * 0.11, 0.058, w * 0.284, w * 0.284, 0.027, 0xffdb73, 0, 0, 0.785)
  })
}
function hall(b) {
  // The long hall and two stair towers form a stepped skyline under the high watch.
  b.block(-0.23, 1.59, -0.15, 1.67, 3.07, 1.77, cream)
  for (let side of [-1, 1]) {
    b.block(-0.23, 3.05, 0.74 * side - 0.15, 1.91, 0.123, 0.36, stone)
  }
  for (let j = 0; j < 13; j++) {
    let t = j / 13
    b.box(-0.23, 3.1 + t * 0.96, -0.15, 1.68 * (1 - t), 0.089, 1.72, cream)
  }
  for (let a of [-1, 1]) {
    b.box(-0.23 + 0.498 * a, 3.57, -0.15, 1.573, 0.103, 2.035, 0x154692, 0, 0, -a * 0.842)
    for (let z of [-1.17, 0.87]) {
      b.beam([-0.23 + 0.997 * a, 2.995, z], [-0.23, 4.163, z], 0.081, gold)
    }
    b.block(-0.23 + a * 0.71, 2.43, 0.782, 0.124, 1.48, 0.174, stone)
  }
  b.box(-0.23, 4.153, -0.15, 0.077, 0.081, 2.19, gold)
  for (let k = -2; k <= 2; k++) b.rock(-0.23, 4.223, -0.15 + k * 0.5, 0.087, 0.19, 0.072, gold)
  b.at(-0.23, 0, 0, 0, 1, () => {
    windowFrame(b, 2.94, 0.76, 1.99)
    b.round(0, 3.55, 0.804, 0.25, 0.085, gold, 1, 10, 0, PI / 2)
    b.round(0, 3.55, 0.855, 0.157, 0.045, 0x263e60, 1, 9, 0, PI / 2)
  })
}
export function stronghold() {
  const b = new Kit()
  b.block(0, 0.128, 0, 3.57, 0.26, 3.19, 0xa47964)
  b.block(0, 0.273, 0, 3.42, 0.189, 3.08, cream)
  hall(b)
  b.at(0.87, 0.175, -0.79, 0, 1, () => turret(b, 1.19, 3.86, blue, true))
  b.at(-1.22, 0.17, -1, 0, 1, () => turret(b, 0.876, 2.86, blue))
  b.at(-1.35, 0.17, 0.035, 0, 1, () => turret(b, 0.655, 2.25, blue))
  for (let a of [-1, 1]) {
    b.at(a * 1.17, 0.17, 1.015, 0, 1, () => turret(b, 0.956, 1.92, blue))
    b.block(1.195 * a, 0.947, 0, 0.65, 1.42, 2, cream)
    b.box(1.195 * a, 1.716, 0, 0.73, 0.106, 2, 0xcb9966)
    for (let k = 0; k < 6; k++) b.block(a * 1.19, 1.865, k * 0.34 - 0.82, 0.66, 0.242, 0.177, cream)
    standard(b, a * 1.17, 1.113, 1.538, 0.475, 1.093)
    standard(b, a * 1.53, 0.968, 0, 0.569, 1.24, (a * PI) / 2)
  }
  b.block(0, 0.97, 1.02, 1.78, 1.768, 0.88, cream)
  b.block(0, 1.783, 1.02, 1.8, 0.136, 1.04, stone)
  for (let n = -2; n <= 2; n++) b.block(n * 0.33, 1.962, 1.35, 0.19, 0.26, 0.38, cream)
  gate(b, 1.02, 1.48, 1.47)
  b.block(0, 1.707, 1.558, 0.37, 0.31, 0.16, 0xba8d54)
  b.box(0, 1.707, 1.65, 0.174, 0.174, 0.026, gold, 0, 0, PI / 4)
  for (let a of [-1, 1]) {
    b.beam([a * 0.51, 0.17, 1.99], [a * 0.51, 0.93, 1.57], 0.034, iron)
    b.box(a * 0.615, 1.398, 1.63, 0.105, 0.256, 0.1, iron)
    b.round(a * 0.615, 1.554, 1.63, 0.162, 0.13, gold, 1.4, 8)
  }
  for (let j = 0; j < 6; j++) b.box(0, 0.079, 1.666 + j * 0.115, 1.006, 0.113, 0.11, wood)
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
        spire(b, 1.37, 1, 1.87, c)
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
        kit.round(0, 0.14, 0, 1.53, 0.28, 0xb28865, 0.91, 12)
        kit.round(0, 0.709, 0, 1.37, 1.075, h === 1 ? 0xa67051 : cream, 0.92, 12)
        kit.round(0, 1.1, 0, 1.35, 0.107, 0xb78056, 1.042, 12)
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
        if (!damaged) {
          kit.round(0, 1.686, 0, 0.25, 0.45, iron, 1.53, 8)
          kit.round(0, 1.926, 0, 0.422, 0.11, gold, 1, 10)
          kit.rock(0, 2.1, 0, 0.355, 0.495, 0.351, 0xff963a, 0, true)
          kit.rock(0.031, 2.266, 0.025, 0.173, 0.398, 0.181, 0xffe092)
        }
      })
    } else {
      kit.box(x, 0.169, z, 1.024, 0.139, 1.023, 0xb5805f)
      kit.box(x, 0.752, z, 1.041, 0.077, 1.041, stone)
      for (let a of [-1, 1])
        for (let dir of [0, 1]) {
          const tx = dir ? a : 0,
            tz = dir ? 0 : a
          if (Math.abs(x + tx) <= 9 && g.walls.has(i + tx + tz * 19)) continue
          const ry = Math.atan2(tx, tz)
          kit.at(x, 0, z, ry, 1, () => {
            if ((x + z) % 3 === 1 || (x + z) % 3 === -1) standard(kit, 0, 0.513, 0.52, 0.345, 0.57)
            else kit.arch(0, 0.484, 0.485, 0.08, 0.28, 0.05, 0x584237)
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
        kit.box(
          x + 0.07 * sin(j * 4),
          y,
          z - 0.25 + j * 0.26,
          0.057,
          0.024,
          0.33,
          iron,
          j % 2 ? 0.59 : -0.59,
        )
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
    b.round(0, 0.68, 0.19, 0.52, 1.075, 0x263044, 0.819, 16, 0, pitch)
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
    for (let a of [-1, 1]) {
      for (let j = -2; j < 3; j++) {
        b.beam([j * 0.49, 0.51, a * 0.636], [j * 0.49 - 0.44, 0.01, a * 1.58], 0.048, wood)
        b.box(j * 0.49 - 0.44, 0.026, a * 1.58, 0.133, 0.066, 0.36, wood)
      }
      b.rock(1.807 * a, 1.203, 0, 0.25, 0.24, 0.21, gold)
      b.beam([0, 2.75, 0], [a * 1.4, 0.61, 0.49], 0.032, cream)
    }
    for (let a of [-1, 1]) {
      b.box(0, 0.734, 0.515 * a, 2.51, 0.122, 0.091, wood)
      b.box(0, 0.818, 0.515 * a, 2.55, 0.051, 0.097, gold)
      for (let n = -2; n <= 2; n++) b.box(n * 0.489, 0.671, 0.515 * a, 0.068, 0.25, 0.076, wood)
      b.beam([a * 1.148, 0.804, 0.503], [a * 1.7, 0.993, 0], 0.083, wood)
      b.beam([a * 1.148, 0.804, -0.503], [a * 1.7, 0.993, 0], 0.083, wood)
      b.round(a * 1.171, 2.68, 0, 0.133, 0.122, gold, 1, 8, 0, 0, PI / 2)
      b.box(0, 1.84 + 0.78 * a, 0.128, 2.081, 0.064, 0.091, 0xd99035)
    }
    b.box(0.34, 3.08, 0, 0.68, 0.32, 0.052, red)
    b.box(0.315, 3.08, 0.04, 0.161, 0.161, 0.027, gold, 0, 0, PI / 4)
  } else if (t === 1) {
    for (let x of [-0.13, 0.13]) b.block(x, 0.21, 0, 0.195, 0.4, 0.24, iron)
    b.round(0, 0.64, 0, 0.62, 0.56, red, 0.82, 8)
    b.round(0, 0.79, 0, 0.65, 0.11, iron, 1, 8)
    b.round(0, 1.05, 0, 0.54, 0.39, 0x97a4ad, 0.86)
    b.round(0, 1.14, 0, 0.573, 0.054, gold, 1, 12)
    b.box(0, 1.068, 0.3, 0.04, 0.224, 0.036, gold)
    for (const a of [-1, 1]) {
      b.rock(0.287 * a, 0.81, 0.005, 0.282, 0.312, 0.35, 0x485572)
      b.round(0.301 * a, 0.781, 0, 0.309, 0.047, gold, 1, 8)
    }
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
      b.box(0.39 * s, 1.58, 0, 1.01, 0.14, 2.12, 0x862225, 0, 0, -0.53 * s)
      for (let n = -3; n <= 3; n++) {
        let z = n * 0.295
        b.box(0.405 * s, 1.653, z, 0.955, 0.078, 0.279, n % 2 ? 0xa82d21 : 0xcc4430, 0, 0, -0.53 * s)
        b.rock(s * 0.73, 1.547, z, 0.052, 0.061, 0.061, gold)
      }
      for (let z of [-1, -0.61, 0.61, 1]) {
        b.box(0.408 * s, 1.698, z, 1.04, 0.086, 0.093, iron, 0, 0, -0.53 * s)
      }
      b.box(0.897 * s, 1.394, 0, 0.097, 0.153, 2.16, wood)
      for (let j = -1; j < 2; j++) {
        b.round(s * 0.677, 1.028, j * 0.538, 0.469, 0.087, gold, 1, 10, 0, 0, PI / 2)
        b.round(s * 0.72, 1.028, j * 0.538, 0.397, 0.077, red, 1, 10, 0, 0, PI / 2)
        b.round(s * 0.771, 1.028, j * 0.538, 0.118, 0.053, iron, 1, 10, 0, 0, PI / 2)
      }
    }
    b.box(0, 1.983, 0, 0.165, 0.093, 2.28, iron)
    for (let k = -3; k <= 3; k++) b.round(0, 2.127, k * 0.347, 0.155, 0.245, gold, 0, 6)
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
  b.round(0, 0.92, 1.846, 0.351, 0.44, 0x8c99a3, 0, 9, 0, PI / 2)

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
