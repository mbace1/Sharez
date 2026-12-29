import * as T from './vendor/three.module.min.js'
import R from './vendor/rapier.js'
import { blocks, paint, transform, wood, iron, stone, red, cream } from './models.js'
import { X, Z } from './campaign.js'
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
    color = new T.Color()
  world.createCollider(R.ColliderDesc.cuboid(10, 0.2, 10).setTranslation(0, -0.2, 0))
  world.createCollider(R.ColliderDesc.cuboid(1.46, 1.12, 1.46).setTranslation(0, 1.12, 0))
  const cloud = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.54),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false }),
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
        c: fire ? (i % 4 ? 0xff8222 : 0xffe270) : hot ? (i % 3 ? 0x63544f : 0x958073) : 0xe6c6a7,
      })
    }
  }
  function remove(i) {
    world.removeRigidBody(bits[i].b)
    bits.splice(i, 1)
  }
  function fragment(x, y, z, w, h, d, c, dx, dz, force) {
    if (bits.length >= cap) remove(0)
    const b = world.createRigidBody(
      R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setAngularDamping(0.71),
    )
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
      for (let [a, y, b, w, h, d, c] of blocks) {
        const nearest = a * dx + b * dz < 0
        fragment(x + a, y, z + b, w, h, d, c, dx * 0.75, dz * 0.75, (nearest ? 4.1 : 2.55) * (0.28 + y))
      }
    } else
      for (let j = 0; j < 6; j++)
        fragment(x - dx * 0.62, 1, z - dz * 0.62, 0.11, 0.08, 0.14, stone, -dx, -dz, 2.4)
    pop(x, 0.65, z, broken ? 26 : 9)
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
      if (!g.walls.has(i)) {
        world.removeCollider(c, true)
        solids.delete(i)
      }
    for (let i of g.walls.keys())
      if (!solids.has(i)) {
        for (let j = bits.length - 1; j >= 0; j--) {
          let p = bits[j].b.translation()
          if (Math.abs(p.x - X(i)) < 0.66 && Math.abs(p.z - Z(i)) < 0.66) remove(j)
        }
        solids.set(
          i,
          world.createCollider(R.ColliderDesc.cuboid(0.49, 0.54, 0.49).setTranslation(X(i), 0.54, Z(i))),
        )
      }
  }
  let acc = 0
  const matrix = new T.Matrix4(),
    v = new T.Vector3(),
    rot = new T.Quaternion(),
    s = new T.Vector3()
  function tick(dt) {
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
      cloud.setMatrixAt(i, transform(p.x, p.y, p.z, size, p.fire ? size * 1.85 : size, size, p.time, p.dx))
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
