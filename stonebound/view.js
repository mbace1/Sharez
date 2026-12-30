import { atmosphere, glow, curtainIvy, dressing, villagers, shadows } from './finish.js?v=6.5'
import { salvo } from './salvo.js?v=6.5'
import { transform, bake, beamHead } from './models.js?v=6.5'
import * as T from './vendor/three.module.min.js'
import {
  Kit,
  dispose,
  stronghold,
  artillery,
  hostile,
  mill,
  ramparts,
  outposts,
  PI,
  sin,
  cos,
  tau,
} from './models.js?v=6.5'
import { sites, X, Z, N, arms, tile } from './campaign.js?v=6.5'
import { buildWorld, sea } from './world.js?v=6.5'
import { physics } from './effects.js?v=6.5'
const view = document.querySelector('#view'),
  ink = document.querySelector('#ink'),
  ctx = ink.getContext('2d')
const renderer = new T.WebGLRenderer({ canvas: view, antialias: true, alpha: false })
// Virtual desktops and PCs without GPU acceleration can otherwise build up
// many seconds of queued work before a pointer event reaches the page.
const gl = renderer.getContext()
const info = gl.getExtension('WEBGL_debug_renderer_info')
const software = Boolean(
  info &&
  /swiftshader|llvmpipe|software rasterizer|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)),
)
const budget = software ? 258000 : 1760000
let fence = null
function drawReady() {
  if (!fence) return true
  const status = gl.clientWaitSync(fence, 0, 0)
  if (status === gl.TIMEOUT_EXPIRED) return false
  gl.deleteSync(fence)
  fence = null
  return true
}
export const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 220)
const sunlight = new T.DirectionalLight(0xfff1da, 1.78)
sunlight.position.set(-13, 19, 6)
scene.add(sunlight, new T.HemisphereLight(0xe8f1ff, 0xd1c2a6, 2.12))
renderer.shadowMap.enabled = !software
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.type = T.PCFSoftShadowMap
sunlight.castShadow = true
Object.assign(sunlight.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.1, far: 66 })
sunlight.shadow.camera.updateProjectionMatrix()
sunlight.shadow.mapSize.set(1024, 1024)
sunlight.shadow.bias = -0.00022
sunlight.shadow.normalBias = 0.018
const land = new T.Group(),
  town = new T.Group(),
  keep = stronghold(),
  houses = new T.Group(),
  ocean = sea(),
  rotor = mill()
rotor.position.set(0, 0.716, -4.038)
const ivy = dressing()
keep.add(ivy)
scene.add(land, town, keep, houses, ocean, rotor)
const drift = atmosphere(),
  flame = glow(),
  lanterns = [flame.clone(), flame.clone()]
flame.position.set(0, 1.54, 5)
lanterns.forEach((s, i) => s.position.set(i ? -0.615 : 0.615, 1.17, 1.568))
scene.add(flame, ...lanterns, drift.points)
flame.material.opacity = 0.57
const ao = shadows()
const tiles = new T.InstancedMesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.59, depthWrite: false }),
  361,
)
tiles.frustumCulled = false
tiles.count = 0
tiles.renderOrder = 2
scene.add(ao, tiles)
const person = bake(villagers()),
  locals = [person, person.clone(), person.clone()]
scene.add(...locals)
ocean.renderOrder = 10
const grid = new T.GridHelper(N, N, 0xfffce5, 0xfffce5)
grid.material.transparent = true
grid.material.opacity = 0.189
grid.position.y = 0.045
scene.add(grid)
const volleys = salvo(scene)
const units = new Map(),
  guns = new Map()
let wallIvy
const models = new Map()
function prefab(key, builder) {
  if (!models.has(key)) {
    const mesh = bake(builder())
    if (key === 'u3' || key === 'u4') mesh.add(bake(beamHead()))
    models.set(key, mesh)
  }
  const m = models.get(key).clone()
  scene.add(m)
  return m
}
function release(m) {
  dispose(m)
  scene.remove(m)
}
export const fx = await physics(scene)
export function clean() {
  scores.length = 0
  for (let m of units.values()) release(m)
  units.clear()
  volleys.reset()
  fx.reset()
}
let activeTerrain = -1,
  garden
export function rebuild(g) {
  clean()
  if (activeTerrain === g.realm) return showWalls(g)
  activeTerrain = g.realm
  dispose(land)
  garden = buildWorld(land, g.realm)
  ocean.material.uniforms.lava.value = Number(g.realm === 4)
  showWalls(g)
}
let cached = ''
export function showWalls(g) {
  fx.sync(g)
  dispose(town)
  const b = new Kit()
  ramparts(g, b)
  b.make(town)
  wallIvy = curtainIvy(g)
  town.add(wallIvy)
  let n = 0
  const tint = new T.Color()
  for (const i of g.held)
    if (g.available(i)) {
      tiles.setMatrixAt(n, transform(X(i), 0.04, Z(i), 0.935, 0.935, 1, 0, -PI / 2))
      tiles.setColorAt(n++, tint.set(0x4ea2a0))
    }
  tiles.count = n
  tiles.instanceMatrix.needsUpdate = true
  if (n) tiles.instanceColor.needsUpdate = true
  const sig = sites.map((_, n) => +g.has(n)).join('')
  if (sig !== cached) {
    cached = sig
    dispose(houses)
    houses.add(outposts(g.held))
  }
  for (let [i, m] of guns)
    if (!g.guns.has(i) || g.guns.get(i) !== m.userData.arm) {
      release(m)
      guns.delete(i)
    }
  for (let [i, t] of g.guns)
    if (!guns.has(i)) {
      const m = prefab('g' + t, () => artillery(t))
      m.scale.setScalar(0.79)
      m.userData.arm = t
      m.position.set(X(i), 0, Z(i))
      m.rotation.y = Math.atan2(X(i), Z(i))
      guns.set(i, m)
    }
  renderer.shadowMap.needsUpdate = true
}
const aim = new T.Vector3(),
  ray = new T.Raycaster(),
  ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
let W,
  H,
  dpr,
  px,
  py,
  scale,
  fit,
  close,
  facing = 0.45,
  direction = 0.45,
  height = 0.8,
  panX = 0,
  panZ = 0,
  clock = 0,
  punch = 0,
  cineX = 0,
  cineZ = 0,
  shake = 0
export let cinema = false
export function toggleCinema() {
  cinema = !cinema
}
export function stats() {
  return [renderer.info.render.calls, renderer.info.render.triangles, scale, renderer.getPixelRatio()]
}
let home = true,
  autoFit = false,
  targetRatio = 1,
  frames = 0,
  total = 0,
  hudLimit,
  barLimit
function project() {
  const a = facing + (home ? 0.069 * sin(clock * 0.21) : 0),
    y = home ? 0.56 : height
  const s = scale * (1 + punch * 0.36)
  camera.left = -px / s
  camera.right = (W - px) / s
  camera.top = py / s
  camera.bottom = (py - H) / s
  camera.updateProjectionMatrix()
  let x = panX + (cineX - panX) * punch * 0.46,
    z = panZ + (cineZ - panZ) * punch * 0.46
  camera.position.set(x + 38 * sin(a), 38 * y, z + 38 * cos(a))
  camera.lookAt(x + shake * sin(clock * 124), home ? 1.67 : 0, z)
  camera.updateMatrixWorld()
}
export function resize() {
  W = innerWidth
  H = innerHeight
  dpr = Math.min(devicePixelRatio, 2)
  const ratio = (targetRatio = Math.min(dpr, Math.sqrt(budget / (W * H))))
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
  if (view.width !== Math.floor(W * ratio) || view.height !== Math.floor(H * ratio))
    renderer.setSize(W, H, false)
  ink.width = W * dpr
  ink.height = H * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const wide = H <= 580 && W > H && !document.body.classList.contains('training')
  const old = close
  const hud = document.querySelector('header').getBoundingClientRect()
  const bar = document.querySelector('#bottom').getBoundingClientRect()
  const coach = document.querySelector('#coach')
  const top = home ? 0 : wide && !coach.hidden ? coach.getBoundingClientRect().bottom + 3 : hud.bottom + 4,
    bottom = home || wide ? H : bar.top - 4
  const left = wide && !home ? 62 : 0,
    right = wide && !home ? bar.left - 8 : W
  hudLimit = top + 20
  barLimit = bottom - 17
  px = (left + right) * 0.5
  py = (top + bottom) * 0.5
  fit = Math.min((right - left) / 29, (bottom - top) / 23.2)
  close = Math.min((right - left) / 10.7, (bottom - top) / 9.45)
  if (home) {
    px = wide ? W * 0.727 : W * 0.5
    py = H * (wide ? 0.575 : 0.525)
    scale = wide ? Math.min(W * 0.054, H * 0.119) : Math.min(W * 0.101, H * 0.079)
  } else scale = autoFit ? fit : Math.max(fit, close * (old ? scale / old : 1))
  project()
}
let followingRiver = false
export function river() {
  // Keep the first sail inside the play area. A manual camera gesture takes over.
  followingRiver = true
  const shift = Math.max(0, 12.5 - (py - hudLimit - 40) / (scale * 0.685))
  panX = -0.48 * shift
  panZ = -0.88 * shift
  project()
}
export function center(mode) {
  followingRiver = false
  home = mode === 'home'
  autoFit = mode === 'fit'
  close = 0
  panX = panZ = 0
  direction = home ? 0.42 : 0.52
  facing = direction
  height = mode === 'fit' ? 1.27 : mode === 'arm' ? 4.1 : 1.06
  shake = punch = 0
  resize()
  if (mode === 'combat') {
    scale = Math.min(close, fit * 1.57)
    height = 0.94
    project()
  }
}
export function zoomMap(amount, x = px, y = py) {
  if (home) return
  const before = unproject(x, y)
  scale = Math.max(fit, Math.min(Math.max(103, close * 2.7), scale * amount))
  autoFit = scale === fit
  project()
  pan(before, unproject(x, y))
}
export function pan(a, b) {
  followingRiver = false
  panX = T.MathUtils.clamp(panX + a.x - b.x, -10, 10)
  panZ = T.MathUtils.clamp(panZ + a.z - b.z, -10, 10)
  project()
}
export function frame(x, z, level = 1) {
  followingRiver = false
  autoFit = false
  panX = x
  panZ = z
  scale = close * level
  project()
}
export function turn() {
  followingRiver = false
  direction += PI / 4
}
export function unproject(x, y) {
  ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera)
  return ray.ray.intersectPlane(ground, new T.Vector3())
}
export function hitSize(type) {
  return Math.max(35, scale * [1.42, 0.62, 0.86, 1.14, 1.44][type])
}
export function screen(x, z, y = 0) {
  aim.set(x, y, z).project(camera)
  return [((aim.x + 1) * W) / 2, ((1 - aim.y) * H) / 2]
}
const scores = []
export function react(kind, data) {
  if (kind === 'direct') {
    scores.push({ ...data, born: clock })
    if (scores.length > 12) scores.shift()
    return
  }
  if (kind === 'chain') return
  volleys.event(kind, data)
  if (kind === 'crack') {
    fx.crack(data)
    shake = data.broken ? 0.115 : 0.045
    if (!quiet && cinema && data.broken) {
      cineX = X(data.i)
      cineZ = Z(data.i)
      punch = 1
    }
  }
  if (kind === 'build') for (let i of data) fx.pop(X(i), 0.55, Z(i), 9, false)
  if (kind === 'wound') shake = 0.18
  if (kind === 'destroy') fx.destroy(data)
  if (kind === 'fire') {
    const g = guns.get(180 + data.x + 19 * data.z)
    if (data.t >= 0 && data.t < 4 && g) {
      g.rotation.y = Math.atan2(data.target.x - data.x, data.target.z - data.z)
      g.userData.kick = 1
    }
    if (data.t !== 5 && data.duration > 0.33) fx.pop(data.x, 0.86, data.z, 5)
  }
  if (kind === 'impact') fx.pop(data.target.x, 0.53, data.target.z, data.t === 1 ? 4 : 12)
}
function live(g, dt) {
  for (const [u, m] of units)
    if (!g.units.includes(u)) {
      release(m)
      units.delete(u)
    }
  for (const u of g.units) {
    if (!units.has(u))
      units.set(
        u,
        prefab('u' + u.type, () => hostile(u.type)),
      )
    const m = units.get(u)
    const walk = u.walk ? sin(clock * 12 + u.i) * 0.075 : 0
    m.position.set(u.x, u.type === 0 ? -0.75 + 0.085 * cos(clock * 2 + u.x) : Math.abs(walk), u.z)
    m.rotation.z = u.type === 0 ? 0.054 * sin(clock * 2 + u.x) : walk * 0.78
    if (u.type !== 0 && u.aim != null) m.rotation.y = Math.atan2(X(u.aim) - u.x, Z(u.aim) - u.z)
    if (u.type === 0) m.rotation.y = 0.17 * u.bearing
    if (u.type === 3 || u.type === 4) {
      const remaining = (u.type === 4 ? 2.4 : 3.4) - u.cd
      const contact = u.walk ? 0 : Math.exp(-((remaining - 0.315) ** 2) / 0.015)
      const windup = u.walk ? 0.076 * sin(clock * 4) : Math.min(1, Math.max(0, 1 - u.cd * 2))
      m.children[0].position.z = -0.45 + 0.51 * contact - 0.33 * windup
      m.position.x -= sin(m.rotation.y) * 0.45
      m.position.z -= cos(m.rotation.y) * 0.45
    }
    m.scale.setScalar([1, 0.57, 0.88, 0.92, 1.03][u.type] * (1 + u.flash * 0.28))
  }
  for (let [i, m] of guns) {
    const k = m.userData.kick || 0
    m.position.set(X(i) - 0.23 * k * sin(m.rotation.y), 0.1 * k, Z(i) - 0.23 * k * cos(m.rotation.y))
    m.userData.kick = Math.max(0, k - dt * 4)
  }
}
export let indicators = []
function path(points, fill, stroke, width = 1) {
  ctx.beginPath()
  points.forEach((p) => ctx.lineTo(...p))
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}
function cell(i, c, edge, width) {
  let x = X(i),
    z = Z(i)
  path(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => screen(x + 0.48 * a, z + 0.48 * b, 0.045)),
    c,
    edge,
    width,
  )
}
function range(x, z, r, c, line) {
  const p = screen(x, z, 0.1)
  ctx.beginPath()
  ctx.ellipse(...p, r * scale, (r * scale * height) / Math.hypot(height, 1), 0, 0, tau)
  ctx.fillStyle = c
  ctx.fill()
  if (line) {
    ctx.lineWidth = 1.7
    ctx.strokeStyle = line
    ctx.stroke()
  }
}
function tag(x, y, s, fill, text) {
  ctx.font = '600 15px Barlow, sans-serif'
  ctx.textAlign = 'center'
  let w = ctx.measureText(s).width + 14
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(x - w / 2, y - 12, w, 24, 7)
  ctx.fill()
  ctx.fillStyle = text
  ctx.fillText(s, x, y + 5)
}
// Paint one unambiguous aim point in map space. The pointer travels with the
// chosen tile when the player zooms or turns the board.
const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
function cue(x, y) {
  const pulse = quiet ? 0 : (1 + sin(clock * 4)) * 0.5
  ctx.save()
  ctx.translate(x, y)
  ctx.shadowColor = '#172336'
  ctx.shadowBlur = 4
  ctx.beginPath()
  ctx.arc(0, 0, 18 + pulse * 5, 0, tau)
  ctx.lineWidth = 3
  ctx.strokeStyle = '#ffec8b'
  ctx.stroke()
  ctx.translate(0, -29 - pulse * 5)
  path(
    [
      [-11, -10],
      [0, -3],
      [11, -10],
      [11, -1],
      [0, 8],
      [-11, -1],
    ],
    '#ffca42',
    '#523119',
    2,
  )
  ctx.restore()
}
const plans = new Map()
let ghost
function previewModel(g, state) {
  if (ghost) ghost.visible = false
  if (state.hidden || g.phase !== 'arm' || state.cell == null || !state.valid) return
  if (!plans.has(state.weapon)) {
    const plan = bake(artillery(state.weapon))
    plan.material = plan.material.clone()
    plan.material.transparent = true
    plan.material.opacity = 0.85
    plan.material.emissive.set(0x14648b)
    plans.set(state.weapon, plan)
    scene.add(plan)
  }
  ghost = plans.get(state.weapon)
  ghost.scale.setScalar(0.79)
  ghost.visible = true
  ghost.position.set(X(state.cell), 0.08, Z(state.cell))
  ghost.rotation.y = Math.atan2(ghost.position.x, ghost.position.z)
}
function previewBlock(i) {
  // Raised outline avoids covering a neighboring course with a flat highlight.
  const x = X(i),
    z = Z(i)
  const lid = [
    [-0.47, -0.47],
    [0.47, -0.47],
    [0.47, 0.47],
    [-0.47, 0.47],
  ]
  const face = (y) => lid.map(([u, v]) => screen(x + u, z + v, y))
  const lower = face(0.06),
    upper = face(0.91)
  for (let n = 0; n < 4; n++) {
    const j = (n + 1) % 4
    path([lower[n], lower[j], upper[j], upper[n]], '#13bda461', '#b4fff59c', 1)
  }
  path(upper, '#91ffceb5', '#f8fff8', 1.8)
}
function overlay(g, state) {
  ctx.clearRect(0, 0, W, H)
  indicators = []
  if (home || state.hidden) return
  ctx.lineJoin = 'round'
  const build = g.phase === 'build',
    arm = g.phase === 'arm'
  if (build || arm) {
    for (let i of g.breaches) if (!g.walls.has(i)) cell(i, '#ffb313ce', '#fff6ae', 2.4)
    if (state.tutorial && state.step === 1) cue(...screen(0.5, 3, 0.07))
    if (arm && g.stock) {
      // Ground targets can sit behind a tall turret. Mark the exact tap point.
      for (const i of g.held)
        if (g.available(i) && i !== state.cell && (!state.tutorial || i === tile(2, 1))) {
          const [x, y] = screen(X(i), Z(i))
          const radius = Math.min(12, 0.32 * scale)
          ctx.beginPath()
          ctx.arc(x, y, radius, 0, tau)
          ctx.fillStyle = '#105977'
          ctx.fill()
          ctx.strokeStyle = '#95ffff'
          ctx.lineWidth = 1.35
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(x - radius * 0.54, y)
          ctx.lineTo(x + radius * 0.54, y)
          ctx.moveTo(x, y - radius * 0.54)
          ctx.lineTo(x, y + radius * 0.54)
          ctx.stroke()
        }
    }
    if (state.tutorial && state.step === 2) cue(...screen(2, 1))
    if (arm && state.cell != null) {
      const i = state.cell
      range(X(i), Z(i), arms[state.weapon].range + g.reach, '#c7ffff0e', '#fff9bd')
    }
    if (state.cell != null) {
      for (let i of state.preview) {
        if (build && state.valid) previewBlock(i)
        else cell(i, state.valid ? '#3ae4a834' : '#e73536b0', '#fffbd7', 2)
      }
    }
    for (const [n, s] of sites.entries()) {
      const vx = X(s.id),
        vz = Z(s.id)
      let [x, y] = screen(vx * 1.19, vz * 1.19, 0.25)
      const [cx, cy] = screen(0, 0, 0)
      const [bx, by] = screen(vx, vz, 1)
      if (y < cy) y = by - [3.4, 1.3, 1.77, 1.33][n] * scale * 0.56 - 21
      else y += 12
      if (state.tutorial || arm || scale < 18 || (Math.abs(x - cx) < 6 && Math.abs(y - cy) < 40)) continue
      if (
        x < 37 ||
        x > W - 37 ||
        y < 78 ||
        y > H - 121 ||
        (x > W - 92 && y < 290) ||
        [...g.breaches].some((i) => {
          let [a, b] = screen(X(i), Z(i))
          return !g.walls.has(i) && Math.hypot(a - x, b - y) < 49
        })
      )
        continue
      tag(x, y, (g.has(n) ? '✓ ' : '') + s.name, g.has(n) ? '#12685b' : '#283b33e8', '#ffedbf')
      indicators.push({ x, y, site: n })
    }
  } else {
    for (const gun of g.battery) {
      const [x, y] = screen(X(gun.i), Z(gun.i), 1.37)
      const length = 19
      ctx.fillStyle = '#172c42'
      ctx.fillRect(x - length / 2, y, length, 4)
      ctx.fillStyle = gun.cd > 0 ? '#bbdfc8' : '#fff4c0'
      ctx.fillRect(
        x - length / 2 + 1,
        y + 1,
        (length - 2) * Math.max(0, 1 - (Math.max(0, gun.cd) * g.rate) / arms[gun.t].delay),
        2,
      )
    }
    for (const p of g.pools) if (state.cast === 1) range(p.x, p.z, 2.6, '#25163734', '#e4c69f')
    for (const s of g.shots)
      if (s.t === -1 || s.t === 5) range(s.target.x, s.target.z, 1, '#e735363a', '#ffbb77')
    for (const i of g.breaches)
      if (!g.walls.has(i))
        cell(i, state.cast === 2 ? '#e65332a8' : '#e944261f', '#ffc160', state.cast === 2 ? 3 : 1.5)
    if (state.cast === 2 || state.aim?.index === 2)
      for (let [i, h] of g.walls) if (h < g.strength) cell(i, '#ffbb47cc', '#fff', 1.8)
    const compact = H <= 580 && W > H && !state.tutorial
    const first =
      !state.tutorial &&
      g.wave === 1 &&
      !g.manualShots &&
      g.time > g.duration - 7 &&
      !state.aim &&
      state.cast < 0
        ? g.priority()
        : null
    for (const u of g.units) {
      let [x, y] = screen(u.x, u.z, [3.37, 1.36, 2.02, 2.14, 3.78][u.type])
      const active = u === g.lock
      const left = compact ? 75 : 22,
        right = compact ? W - 185 : y < 294 ? W - 80 : W - 22
      const tx = Math.max(left, Math.min(right, x)),
        ty = Math.max(hudLimit, Math.min(barLimit, y))
      const center = screen(u.x, u.z, 1)
      const visible =
        center[0] >= left && center[0] <= right && center[1] >= hudLimit && center[1] <= barLimit
      const edge = !visible && (tx !== x || ty !== y)
      if (!edge) {
        x = tx
        y = ty
      }
      if (edge) {
        const a = Math.atan2(y - ty, x - tx)
        ctx.save()
        ctx.translate(tx, ty)
        ctx.rotate(a)
        path(
          [
            [13, 0],
            [-7, -9],
            [-7, 9],
          ],
          active ? '#ffe047' : '#a63f2f',
          '#fff5dc',
          2,
        )
        ctx.restore()
      } else {
        ctx.fillStyle = '#2e1724'
        ctx.fillRect(x - 17, y - 4, 34, 8)
        ctx.fillStyle = u.slow ? '#87e2ff' : active ? '#ffde65' : '#cd6147'
        ctx.fillRect(x - 15, y - 2, (30 * u.hp) / u.max, 4)
        path(
          [
            [x - 4, y + 6],
            [x + 4, y + 6],
            [x, y + 11],
          ],
          '#ffd598',
        )
      }
      if (state.tutorial && !state.volley && state.step === 0) cue(...(edge ? [tx, ty] : screen(u.x, u.z, 1)))
      if (u === first) cue(...(edge ? [tx, ty] : screen(u.x, u.z, 1)))
      if (active) range(u.x, u.z, 1.02, '#ffc84424', '#ffe96e')
      indicators.push({ x: tx, y: ty, unit: u, edge })
    }
    while (scores.length && clock - scores[0].born > 1) scores.shift()
    for (const score of scores) {
      const age = clock - score.born
      const [x, y] = screen(score.x, score.z, 1.45)
      ctx.save()
      ctx.globalAlpha = Math.min(1, 2 * (1 - age))
      const labelX = Math.max(25, Math.min(W - 25, x))
      const labelY = Math.max(hudLimit, Math.min(barLimit, y - (quiet ? 10 : 28 * age)))
      tag(labelX, labelY, '−' + score.power, '#53331cf2', '#ffecad')
      ctx.restore()
    }
    if (state.aim) {
      const { x, y, index } = state.aim
      const p = unproject(x, y)
      range(
        p.x,
        p.z,
        [3.32, 2.6, 2.2][index],
        ['#ff622a42', '#616bc850', '#4ee3bb45'][index],
        ['#ffc278', '#c6bdff', '#abffcf'][index],
      )
      ctx.lineWidth = 2.3
      ctx.strokeStyle = '#fff9cb'
      ctx.beginPath()
      ctx.arc(x, y, 10, 0, tau)
      ctx.moveTo(x - 15, y)
      ctx.lineTo(x + 15, y)
      ctx.moveTo(x, y - 15)
      ctx.lineTo(x, y + 15)
      ctx.stroke()
    }
  }
}
export function draw(g, state, dt) {
  // Trim only WebGL resolution on slow devices. Text and touch mapping stay in CSS pixels.
  if (home) return
  if (dt > 0) {
    frames++
    total += dt
    if (frames >= 60) {
      const avg = total / frames,
        ratio = renderer.getPixelRatio()
      const next =
        avg > 0.036
          ? Math.max(Math.min(0.88, targetRatio * 0.72), ratio * 0.84)
          : avg < 0.02
            ? Math.min(targetRatio, ratio + 0.08)
            : ratio
      if (Math.abs(ratio - next) > 0.05) renderer.setPixelRatio(next)
      frames = total = 0
    }
  }
  if (followingRiver && g.time < g.duration - 2 && !g.units.some((u) => u.type === 0)) {
    const f = quiet ? 0 : Math.exp(-dt * 3.2)
    panX *= f
    panZ *= f
    if (Math.abs(panZ) < 0.01) followingRiver = false
  }
  clock += dt
  facing += (direction - facing) * Math.min(1, dt * 9)
  punch = Math.max(0, punch - dt * 1.55)
  shake = quiet ? 0 : shake * Math.exp(-dt * 11)
  project()
  garden.orient(camera)
  ivy.orient(camera)
  fx.tick(dt, camera)
  drift.step(clock, g.realm, scale)
  flame.scale.setScalar(1.04 + 0.14 * sin(clock * 13) + 0.09 * sin(clock * 19))
  lanterns.forEach((s, i) => s.scale.setScalar(0.37 + 0.04 * sin(clock * 11 + i)))
  rotor.rotation.z = clock * 0.46
  const arm = !home && g.phase === 'arm'
  tiles.visible = !home && !state.hidden && !state.tutorial && (arm || g.phase === 'build')
  tiles.material.opacity = arm ? 0.73 : 0.24
  wallIvy.orient(camera)
  let n = 0
  function shadow(x, z, w, d = w) {
    if (n < 440) ao.setMatrixAt(n++, transform(x, 0.025, z, w, d, 1, 0, -PI / 2))
  }
  shadow(0, 0, 5.25)
  for (let site of sites) shadow(X(site.id), Z(site.id), 2.6)
  for (let i of g.walls.keys()) shadow(X(i), Z(i), 2.05)
  for (let i of g.guns.keys()) shadow(X(i), Z(i), 1.98)
  for (let u of g.units) if (u.type !== 0) shadow(u.x, u.z, u.type === 1 ? 1.42 : 2.55)
  for (let j = 0; j < locals.length; j++) {
    const m = locals[j],
      a = j * 2.08,
      d = 5.81 + 1.09 * sin(clock * 0.62 + j)
    m.scale.setScalar(0.68)
    m.visible = home || g.phase === 'build'
    m.position.set(sin(a) * d, 0.04 * Math.abs(sin(clock * 6 + j)), cos(a) * d)
    const i = 180 + Math.round(m.position.x) + 19 * Math.round(m.position.z)
    if (g.walls.has(i) || sites.some((s) => s.id === i)) m.visible = false
    if (m.visible) shadow(m.position.x, m.position.z, 0.72)
  }
  ao.count = n
  ao.instanceMatrix.needsUpdate = true
  ocean.material.uniforms.t.value = clock
  grid.visible = !home && !state.hidden && ['build', 'arm'].includes(g.phase)
  live(g, dt)
  previewModel(g, state)
  volleys.draw(g, camera, clock, dt)
  if (!software || dt === 0 || drawReady()) {
    renderer.render(scene, camera)
    if (software) {
      if (fence) gl.deleteSync(fence)
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
  }
  overlay(g, state)
}
