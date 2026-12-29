import test from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, all, sites, tile, N, R, C, X, Z, arms } from './campaign.js'
const fresh = () => {
  const g = new Campaign()
  assert.ok(!g.secure)
  assert.ok(g.build([...g.breaches]))
  assert.ok(g.secure)
  return g
}
test('19x19 board, no edge wrapping or duplicate placements', () => {
  const g = fresh()
  assert.equal(all.length, 361)
  assert.ok(!g.build([C]))
  assert.ok(!g.build([-1]))
  assert.ok(!g.build([N * N]))
  assert.ok(!g.build([tile(1, 3)]))
  assert.ok(!g.build([0, 0]))
  const budget = g.supply
  assert.ok(g.build([0]))
  assert.equal(g.supply, budget - 1)
  g.rollback()
  assert.equal(g.supply, budget)
  g.rollback()
  assert.ok(!g.secure)
  assert.ok(!g.arm())
})
test('enclosing all four sites grants tactical bonuses and undo is reversible', () => {
  const g = fresh()
  for (const { id } of sites) {
    for (const n of [id - 1, id + 1, id - N, id + N]) assert.ok(g.build([n]))
    assert.ok(g.held.has(id))
  }
  assert.equal(g.strength, 5)
  assert.equal(g.supply, 14)
  assert.ok(g.has(3))
  g.rollback()
  assert.ok(!g.has(3))
  g.arm()
  assert.equal(g.stock, 2)
  assert.ok(!g.deploy(C, 0))
  assert.ok(!g.deploy(0, 0))
  assert.ok(g.deploy(tile(0, -2), 2))
  assert.ok(g.deploy(tile(1, -2), 1))
  assert.ok(!g.deploy(tile(2, -2), 0))
})
test('weighted paths lead around stone and converge on the first opening', () => {
  const g = fresh()
  g.arm()
  g.fight()
  const breach = tile(1, 3)
  g.strike(breach, 5, { x: 1, z: 6 })
  assert.ok(!g.secure)
  g.paths()
  let i = tile(0, 9),
    crossed = false
  for (let k = 0; k < 60 && i !== C; k++) {
    i = g.route[i]
    crossed ||= i === breach
    assert.ok(!g.walls.has(i))
  }
  assert.equal(i, C)
  assert.ok(crossed)
  assert.ok(g.cast(2, 1, 3))
  assert.ok(g.secure)
  assert.ok(!g.cast(2, 1, 3))
})
test('focus, reload cooldown, tar, barrage and area damage', () => {
  const g = fresh()
  g.arm()
  g.fight()
  g.next = 50
  const a = g.spawn(1, tile(5, 0)),
    b = g.spawn(1, tile(7, 0))
  g.lock = b
  assert.equal(g.target(g.battery[0]), b)
  g.cast(1, 5, 0)
  g.step(0.1)
  assert.equal(a.slow, true)
  assert.equal(g.shots[0].power, arms[0].power + 1)
  assert.ok(g.cast(0, 5, 0))
  assert.ok(!g.cast(0, 5, 0))
  for (let i = 0; i < 60; i++) g.step(1 / 30)
  assert.equal(g.units.length, 0)
  assert.equal(g.lock, null)
})
test('the first build clock waits, later build deadlines and the final breach are enforced', () => {
  const g = fresh()
  g.step(60)
  assert.equal(g.phase, 'build')
  g.wave = 2
  g.step(46)
  assert.equal(g.phase, 'arm')
  g.wave = 9
  g.fight()
  g.strike(tile(0, 3), 9, { x: 0, z: 5 })
  g.time = 0
  g.step(0.05)
  assert.equal(g.phase, 'build')
  assert.ok(!g.secure)
  g.build([tile(0, 3)])
  g.arm()
  assert.equal(g.phase, 'reward')
})

import { checkpoint, restore } from './campaign.js'
test('a siege checkpoint keeps progress and restores a playable board', () => {
  const g = fresh()
  g.wave = 6
  g.rate = 1.38
  g.hp = 3
  g.realm = 2
  const loaded = restore(checkpoint(g))
  assert.equal(loaded.wave, 6)
  assert.equal(loaded.realm, 2)
  assert.equal(loaded.rate, 1.38)
  assert.equal(loaded.hp, 3)
  assert.deepEqual(loaded.walls, g.walls)
  assert.deepEqual(loaded.held, g.held)
  assert.equal(loaded.phase, 'build')
  assert.equal(loaded.started, false)
  assert.throws(() => restore('{}'))
})
test('realms rotate and the ironclad arrives on the ninth siege', () => {
  const g = fresh()
  for (let n = 2; n <= 9; n++) {
    g.advance()
    assert.equal(g.wave, n)
    assert.equal(g.realm, Math.floor((n - 1) / 2))
  }
  g.build([...g.breaches])
  g.arm()
  g.fight()
  g.raid()
  g.raid()
  g.raid()
  assert.ok(g.units.some((u) => u.type === 4))
})
