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
test('the first cog crosses open water, slows in tar and launches from its moving hull', () => {
  const events = []
  const g = new Campaign((event, data) => {
    if (event === 'fire') events.push(data)
  })
  g.build([...g.breaches])
  g.arm()
  g.fight()
  g.raid()
  const u = g.units[0]
  assert.equal(u.type, 0)
  assert.equal(u.x, -4)
  assert.ok(u.z < -R - 2)
  g.move(u, 0.4)
  const speed = u.x + 4
  assert.ok(speed > 0)
  assert.equal(events.at(-1).x, u.x)
  assert.equal(events.at(-1).sourceType, 0)
  assert.ok(g.cast(1, u.x, u.z))
  const x = u.x
  g.move(u, 0.4)
  assert.ok(u.x > x && u.x - x < speed * 0.3)
})

import { lessonStep, lessons, opening } from './lessons.js'
test('the first tap sinks a real ship, then one repair and a gun complete training', () => {
  const g = opening(Campaign, () => {})
  const u = g.units[0]
  assert.equal(lessonStep(g), 0)
  assert.ok(g.cast(0, u.x, u.z))
  for (let i = 0; i < 52; i++) g.step(1 / 30)
  assert.equal(g.kills, 1)
  assert.equal(g.units.length, 0)
  const town = new Campaign()
  assert.equal(lessonStep(town), 1)
  town.build([...town.breaches])
  assert.ok(town.arm())
  assert.equal(lessonStep(town), lessons.length - 1)
  assert.ok(town.deploy(tile(2, 1), 0))
  town.fight()
  assert.equal(town.battery.length, 2)
})

test('repair a connected gap, repair all or buy an outpost and undo the exact cost', () => {
  const g = new Campaign()
  const rear = tile(-3, -2)
  g.breaches.add(rear)
  g.walls.delete(rear)
  assert.equal(g.gaps(tile(1, 3)).length, 2)
  assert.equal(g.gaps().length, 3)
  assert.ok(g.build(g.gaps()))
  assert.ok(g.secure)
  const before = g.supply
  assert.ok(g.build(g.outpost(0)))
  assert.equal(g.supply, before - 4)
  assert.ok(g.has(0))
  assert.deepEqual(g.outpost(0), [])
  g.rollback()
  assert.equal(g.supply, before)
  assert.ok(!g.has(0))
  g.rollback()
  assert.equal(g.gaps().length, 3)
})
test('auto deployment never overwrites a gun, and recall only returns a new gun', () => {
  const g = fresh()
  g.build(g.outpost(0))
  g.arm()
  assert.equal(g.stock, 2)
  g.reserves(1)
  assert.equal(g.stock, 0)
  assert.equal(g.guns.size, 3)
  assert.ok(g.recall())
  assert.ok(g.recall())
  assert.ok(!g.recall())
  assert.equal(g.stock, 2)
  assert.equal(g.guns.size, 1)
  g.reserves(2)
  g.fight()
  assert.ok(!g.recall())
  assert.equal(g.battery.length, 3)
})

test('the keep cannon rewards a direct hit, clears adjacent enemies and cannot be spammed', () => {
  const g = fresh()
  g.arm()
  g.fight()
  g.next = 60
  g.battery = []
  const a = g.spawn(1, tile(6, 0)),
    b = g.spawn(1, tile(7, 0))
  assert.equal(g.priority(), a)
  g.cool[0] = 10
  assert.ok(g.command(a))
  assert.ok(!g.command(b))
  assert.equal(g.shots.length, 1)
  for (let i = 0; i < 20; i++) g.step(0.03)
  assert.equal(g.kills, 2)
  assert.equal(g.bestChain, 2)
  assert.ok(g.cool[0] < 8)
  assert.ok(!g.command(a))
  const ram = g.spawn(3, tile(8, 4))
  for (let i = 0; i < 80; i++) g.step(0.03)
  assert.ok(g.command(ram))
  assert.equal(g.manualShots, 2)
  const before = g.hp
  for (let i = 0; i < 20; i++) g.step(0.03)
  assert.equal(g.hits, 3)
  assert.equal(g.hp, before + 1)
})
test('new landscapes retain experienced crews and lengthen the battles gradually', () => {
  const g = fresh()
  g.arm()
  g.reserves(1)
  g.fight()
  assert.equal(g.duration, 25)
  g.advance()
  g.arm()
  g.reserves(2)
  g.fight()
  assert.equal(g.duration, 39)
  g.advance()
  assert.equal(g.guns.size, 2)
  assert.ok([...g.guns.values()].includes(2))
  assert.equal(g.realm, 1)
})

test('Relaxed waits indefinitely after a repair and restores one missing shield', () => {
  const g = fresh()
  g.wave = 2
  g.hp = 3
  g.calm = true
  g.step(800)
  assert.equal(g.phase, 'build')
  assert.equal(g.time, 45)
  g.advance()
  assert.equal(g.hp, 4)
  assert.ok(!g.secure)
})
test('unclaimed upgrades survive a reload and apply exactly once, including a forced recovery choice', () => {
  const g = fresh()
  g.arm()
  g.fight()
  g.hp = 2
  g.hits = 5
  g.kills = 13
  g.bestChain = 4
  g.end(true)
  const packed = checkpoint(g),
    loaded = restore(packed)
  assert.ok(loaded.offer().includes(2))
  assert.equal(loaded.phase, 'reward')
  assert.deepEqual(g.offer(), loaded.offer())
  assert.deepEqual([loaded.hits, loaded.kills, loaded.bestChain], [5, 13, 4])
  assert.ok(!loaded.accept(17))
  assert.ok(loaded.accept(2))
  assert.equal(loaded.hp, 5)
  assert.equal(loaded.wave, 2)
  assert.ok(!loaded.accept(2))
  assert.equal(restore(checkpoint(loaded)).phase, 'build')
})
test('a v6.0 checkpoint can retry a lost battle without losing upgrades', () => {
  const g = fresh()
  g.damage = 4
  g.wave = 3
  const raw = JSON.parse(checkpoint(g))
  delete raw.pending
  g.arm()
  g.fight()
  g.hp = 0
  g.step(0.05)
  assert.equal(g.phase, 'lost')
  const retry = restore(JSON.stringify(raw))
  assert.deepEqual([retry.wave, retry.hp, retry.damage, retry.phase], [3, 7, 4, 'build'])
})

test('a player who takes three seconds to aim can still sink the first sail', () => {
  const g = fresh()
  g.arm()
  g.deploy(tile(2, 1), 0)
  g.fight()
  for (let n = 0; n < 90; n++) g.step(1 / 30)
  assert.ok(g.command())
  for (let n = 0; n < 17; n++) g.step(1 / 30)
  assert.equal(g.hits, 1)
  assert.equal(g.kills, 1)
})
test('a friendly shot arriving first refunds the keep cannon immediately', () => {
  const g = fresh()
  g.arm()
  g.fight()
  g.next = 15
  const u = g.spawn(1, tile(6, 0))
  assert.ok(g.command(u))
  g.hit(u, 20)
  for (let n = 0; n < 16; n++) g.step(1 / 30)
  assert.equal(g.reload, 0)
  assert.equal(g.hits, 0)
  assert.equal(g.kills, 1)
})
