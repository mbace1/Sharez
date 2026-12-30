import * as T from './vendor/three.module.min.js'
import R from './vendor/rapier.js'
import { blocks, corner, coping, paint, wood, iron, stone, red, cream } from './models.js?v=6.4'
import { X, Z } from './campaign.js?v=6.4'
export async function physics(scene) {
  await R.init()
  const world = new R.World({ x: 0, y: -16, z: 0 })
  const geom = new T.BoxGeometry(),
    cap = 144
  const rubble = new T.InstancedMesh(geom, paint, cap)
  rubble.frustumCulled = false
  rubble.receiveShadow = true
  rubble.count = 0
  scene.add(rubble)
  const bits = [],
    solids = new Map(),
    towers = new Set(),
    color = new T.Color()
  world.createCollider(R.ColliderDesc.cuboid(10, 0.2, 10).setTranslation(0, -0.2, 0))
  world.createCollider(R.ColliderDesc.cuboid(1.46, 1.12, 1.46).setTranslation(0, 1.12, 0))
  // One soft-edged brush for limestone dust, powder smoke, and flying sparks.
  // Align each stroke in screen space so the burst still reads in overhead view.
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 96
  const ink = stamp.getContext('2d')
  for (let n = 0; n < 11; n++) {
    const a = 2.4 * n,
      r = n === 0 ? 32 : 17 + 4 * Math.cos(a * 4)
    const x = 48 + Math.sin(a) * n * 2.35,
      y = 48 + Math.cos(a) * n * 2.35
    const lobe = ink.createRadialGradient(x - 3, y - 4, 0, x, y, r)
    lobe.addColorStop(0, '#ffffffe2')
    lobe.addColorStop(0.58, '#fff6de91')
    lobe.addColorStop(1, '#ffe9cc00')
    ink.fillStyle = lobe
    ink.fillRect(0, 0, 96, 96)
  }
  const cloud = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(stamp),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
    156,
  )
  cloud.frustumCulled = false
  cloud.count = 0
  scene.add(cloud)
  const sparks = []
  const flash = new T.PointLight(0xff9623, 0, 4)
  scene.add(flash)
  function pop(x, y, z, n, hot = true) {
    if (n > 6 && hot) {
      flash.position.set(x, y + 0.9, z)
      flash.intensity = 13
    }
    for (let i = 0; i < n && sparks.length < 156; i++) {
      let a = Math.random() * 6.28,
        d = Math.random() * 2.9
      const fire = hot && i % 2 === 0
      sparks.push({
        x,
        y,
        z,
        dx: d * Math.sin(a),
        dy: Math.random() * 3 + 0.6,
        dz: d * Math.cos(a),
        time: 0,
        max: fire ? 0.25 + Math.random() * 0.42 : 0.65 + Math.random() * 0.54,
        fire,
        size: (n < 3 ? 0.16 : fire ? 0.25 : 0.46) * (0.52 + Math.random() * 0.64),
        c: fire ? (i % 4 ? 0xff8222 : 0xffe270) : hot ? (i % 3 ? 0x63544f : 0x958073) : 0xdbcab1,
      })
    }
  }
  function remove(i) {
    world.removeRigidBody(bits[i].b)
    bits.splice(i, 1)
  }
  function fragment(x, y, z, w, h, d, c, dx, dz, force) {
    if (bits.length >= cap) remove(0)
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setAngularDamping(0.71))
    world.createCollider(
      R.ColliderDesc.cuboid(w * 0.486, h * 0.486, d * 0.486)
        .setRestitution(0.18)
        .setFriction(0.82),
      b,
    )
    const rand = () => Math.random() - 0.5
    b.setLinvel(
      { x: (dx + rand() * 1.8) * force, y: (0.4 + rand()) * force * 1.6, z: (dz + rand() * 1.8) * force },
      true,
    )
    b.setAngvel({ x: rand() * 11, y: rand() * 14, z: rand() * 12 }, true)
    bits.push({ x, z, b, w, h, d, c, life: 8 + Math.random() * 6 })
  }
  function crack({ i, broken, from }) {
    const x = X(i),
      z = Z(i),
      len = Math.hypot(x - from.x, z - from.z) || 1
    const dx = (x - from.x) / len,
      dz = (z - from.z) / len
    if (broken) {
      if (solids.has(i)) {
        world.removeCollider(solids.get(i), true)
        solids.delete(i)
      }
      if (towers.has(i)) {
        for (const [a, y, b, w, h, d, c] of coping) fragment(x + a, y, z + b, w, h, d, c, dx, dz, 4.35)
        for (let a of [-0.26, 0.26])
          for (let b of [-0.26, 0.26]) fragment(x + a, 1.166, z + b, 0.509, 0.44, 0.51, stone, dx, dz, 3.8)
      }
      for (let [a, y, b, w, h, d, c] of blocks) {
        if (towers.has(i) && y > 0.9) continue
        const nearest = a * dx + b * dz < 0
        fragment(x + a, y, z + b, w, h, d, c, dx * 0.75, dz * 0.75, (nearest ? 3.42 : 2.21) * (0.28 + y))
      }
    } else
      for (let j = 0; j < 6; j++)
        fragment(x - dx * 0.62, 1, z - dz * 0.62, 0.11, 0.08, 0.14, stone, -dx, -dz, 2.4)
    // Powder and spalls drift farther than the heavy blocks themselves.
    if (broken) {
      for (let j = 0; j < 7; j++) {
        const d = 0.053 + Math.random() * 0.092
        fragment(
          x - dx * 0.55,
          0.39 + j * 0.115,
          z - dz * 0.55,
          d,
          0.74 * d,
          0.87 * d,
          cream,
          -0.36 * dx,
          -0.36 * dz,
          3.8 + j * 0.27,
        )
      }
    }
    pop(x, 0.65, z, broken ? 23 : 9, false)
  }
  function destroy(u) {
    const n = [18, 6, 12, 16, 24][u.type]
    for (let j = 0; j < n; j++) {
      fragment(
        u.x + Math.sin(j) * 0.41,
        0.4 + j * 0.098,
        u.z + Math.cos(j) * 0.49,
        j % 2 ? 0.13 : 0.37,
        0.17,
        u.type === 1 ? 0.2 : 0.48,
        [red, wood, iron, cream, wood][j % 5],
        0,
        0,
        3.8,
      )
    }
    pop(u.x, 0.66, u.z, n)
  }
  function sync(g) {
    for (let [i, c] of solids)
      if (!g.walls.has(i) || towers.has(i) !== corner(g, i)) {
        world.removeCollider(c, true)
        solids.delete(i)
      }
    towers.clear()
    for (let i of g.walls.keys()) {
      if (corner(g, i)) towers.add(i)
      if (!solids.has(i)) {
        for (let j = bits.length - 1; j >= 0; j--) {
          let p = bits[j].b.translation()
          if (Math.abs(p.x - X(i)) < 0.66 && Math.abs(p.z - Z(i)) < 0.66) remove(j)
        }
        const shape = towers.has(i)
          ? R.ColliderDesc.cylinder(0.79, 0.68).setTranslation(X(i), 0.79, Z(i))
          : R.ColliderDesc.cuboid(0.49, 0.54, 0.49).setTranslation(X(i), 0.54, Z(i))
        solids.set(i, world.createCollider(shape))
      }
    }
  }
  let acc = 0
  const matrix = new T.Matrix4(),
    v = new T.Vector3(),
    rot = new T.Quaternion(),
    s = new T.Vector3()
  const angle = new T.Quaternion(),
    axis = new T.Vector3(0, 0, 1)
  function tick(dt, camera) {
    flash.intensity *= Math.exp(-dt * 12)
    acc += dt
    while (acc >= 1 / 60) {
      if (bits.length) world.step()
      acc -= 1 / 60
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const r = bits[i],
        p = r.b.translation()
      if ((r.life -= dt) < 0 || p.y < -1.15) remove(i)
    }
    bits.forEach(({ b, w, h, d, c, life }, i) => {
      s.set(w, h, d).multiplyScalar(Math.min(1, life * 1.8))
      rubble.setMatrixAt(i, matrix.compose(v.copy(b.translation()), rot.copy(b.rotation()), s))
      rubble.setColorAt(i, color.set(c))
    })
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.time += dt
      if (p.time >= p.max) {
        sparks.splice(i, 1)
        continue
      }
      p.x += dt * p.dx
      p.z += dt * p.dz
      p.y += dt * p.dy
      if (p.fire) p.dy -= dt * 7
      else {
        p.dx *= Math.exp(-dt * 3)
        p.dz *= Math.exp(-dt * 3)
        p.dy *= Math.exp(-dt * 2)
      }
      const size = p.size * Math.sin(Math.PI * ((p.time / p.max) * 0.94 + 0.06))
      angle.setFromAxisAngle(axis, p.fire ? -Math.atan2(p.dx, p.dy) : p.time * p.dx)
      rot.copy(camera.quaternion).multiply(angle)
      if (p.fire) s.set(size * 0.86, size * 2.53, 1)
      else s.set(size * 2.41, size * 2.28, 1)
      cloud.setMatrixAt(i, matrix.compose(v.set(p.x, p.y, p.z), rot, s))
      cloud.setColorAt(i, color.set(p.c))
    }
    for (const [m, n] of [
      [rubble, bits.length],
      [cloud, sparks.length],
    ]) {
      m.count = n
      if (n) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor.needsUpdate = true
      }
    }
  }
  function reset() {
    while (bits.length) remove(bits.length - 1)
    sparks.length = 0
    flash.intensity = 0
    tick(0)
  }
  return { tick, sync, pop, crack, destroy, reset }
}
