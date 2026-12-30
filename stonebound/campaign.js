// The simulation uses grid units and seconds. View orientation is independent of play.
export const N = 19,
  R = 9,
  C = 180
export const tile = (x, z) => C + x + N * z,
  X = (i) => (i % N) - R,
  Z = (i) => Math.floor(i / N) - R
export const all = Array.from({ length: N * N }, (_, i) => i)
export const dist = (i, j) => Math.hypot(X(i) - X(j), Z(i) - Z(j))
const adjacent = all.map((i) =>
  [i + 1, i - 1, i + N, i - N].filter((j) => j >= 0 && j < N * N && dist(i, j) === 1),
)
export const perimeter = all.filter((i) => Math.max(Math.abs(X(i)), Math.abs(Z(i))) === R)
export const castle = (i) => Math.max(Math.abs(X(i)), Math.abs(Z(i))) <= 1
export const sites = [
  { id: tile(5, 0), name: 'Watchtower', perk: 'Extra artillery slot', icon: 'tower' },
  { id: tile(-5, 0), name: 'Quarry', perk: 'Harden all walls', icon: 'stone' },
  { id: tile(0, -5), name: 'Mill', perk: 'Eight more stones', icon: 'mill' },
  { id: tile(0, 5), name: 'Beacon', perk: 'Faster ability recovery', icon: 'fire' },
]
export const realms = ['Willowford', 'Amberfields', 'Twin Bridges', 'Frostwatch', 'Crimson Citadel']
export const patterns = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
  ],
  [[0, 0]],
]
export const arms = [
  { name: 'Cannon', desc: 'Heavy round', range: 14, power: 4, delay: 3.45, area: 0.9, icon: 'ball' },
  { name: 'Ballista', desc: 'Rapid bolts', range: 10, power: 2, delay: 1.34, area: 0, icon: 'arrow' },
  { name: 'Catapult', desc: 'Area damage', range: 13, power: 3, delay: 4.4, area: 2.5, icon: 'cat' },
  { name: 'Trebuchet', desc: 'Long range', range: 16, power: 6, delay: 6.5, area: 2, icon: 'tower' },
]
export const enemies = ['War cog', 'Vanguard', 'Mangonel', 'Siege ram', 'Ironclad']
export const abilities = [
  { name: 'Barrage', delay: 24, icon: 'arrows', tip: 'Tap to bombard a group' },
  { name: 'Tar pit', delay: 16, icon: 'drop', tip: 'Tap ground to slow troops' },
  { name: 'Mend', delay: 27, icon: 'hammer', tip: 'Tap a wall or breach to repair' },
]
export const upgrades = [
  ['Powder kegs', '+1 shot damage', 'ball', 'damage', 1],
  ['Drilled crews', '20% faster reloads', 'arrow', 'rate', 0.2],
  ['Royal guard', 'Restore 3 shields', 'shield', 'hp', 3],
  ['Dressed stone', '+1 stone strength', 'stone', 'armor', 1],
  ['Surveyors', '+2 gun range', 'target', 'reach', 2],
  ['Engineers', '20% faster abilities', 'hammer', 'skill', 0.2],
]
const sample = (a) => a[Math.floor(Math.random() * a.length)]
export class Campaign {
  constructor(send = () => {}, realm = 0) {
    this.send = send
    this.wave = 1
    this.hp = 7
    this.damage = 0
    this.armor = 3
    this.rate = 1
    this.reach = 0
    this.skill = 1
    this.order = 0
    this.calm = false
    this.load(realm)
  }
  load(realm) {
    this.realm = realm
    this.walls = new Map()
    this.guns = new Map([[tile(-1, 2), 0]])
    this.breaches = new Set()
    for (const i of all) if (Math.max(Math.abs(X(i)), Math.abs(Z(i))) === 3) this.walls.set(i, this.armor)
    for (let i of [tile(0, 3), tile(1, 3)]) {
      this.walls.delete(i)
      this.breaches.add(i)
    }
    this.plan()
  }
  plan() {
    this.phase = 'build'
    this.time = 45
    this.started = false
    this.budget = 24
    this.undo = []
    this.units = []
    this.shots = []
    this.pools = []
    this.lock = null
    this.cool = [0, 0, 0]
    this.enclose()
  }
  enclose() {
    const outside = new Set(perimeter.filter((i) => !this.walls.has(i)))
    for (const i of outside) for (const j of adjacent[i]) if (!this.walls.has(j)) outside.add(j)
    this.held = new Set(all.filter((i) => !this.walls.has(i) && !outside.has(i)))
    this.secure = this.held.has(C)
    this.dirty = true
  }
  has(n) {
    return this.held.has(sites[n].id)
  }
  get supply() {
    return this.budget + (this.has(2) ? 8 : 0)
  }
  get strength() {
    return this.armor + (this.has(1) ? 2 : 0)
  }
  available(i) {
    return (
      adjacent[i] && !castle(i) && !this.walls.has(i) && !this.guns.has(i) && !sites.some((s) => s.id === i)
    )
  }
  can(ids) {
    return (
      new Set(ids).size === ids.length &&
      ids.length > 0 &&
      ids.length <= this.supply &&
      ids.every((i) => this.available(i))
    )
  }
  build(ids) {
    if (this.phase !== 'build' || !this.can(ids)) return false
    this.undo.push(ids)
    this.started = true
    this.budget -= ids.length
    for (const i of ids) this.walls.set(i, this.strength)
    this.enclose()
    this.send('build', ids)
    return true
  }
  // A connected breach is one undoable repair, even around a corner.
  gaps(start) {
    const missing = new Set([...this.breaches].filter((i) => !this.walls.has(i)))
    if (start == null) return [...missing]
    if (!missing.has(start)) return []
    const group = new Set([start])
    for (const i of group) for (const j of adjacent[i]) if (missing.has(j)) group.add(j)
    return [...group]
  }
  outpost(n) {
    if (!sites[n] || this.has(n)) return []
    const cells = adjacent[sites[n].id].filter((i) => !this.walls.has(i))
    return this.can(cells) ? cells : []
  }
  rollback() {
    if (!this.undo.length || this.phase !== 'build') return
    const ids = this.undo.pop()
    for (const i of ids) this.walls.delete(i)
    this.budget += ids.length
    this.enclose()
    this.send('map')
  }
  arm() {
    if (this.phase !== 'build' || !this.secure) return false
    if (this.final) {
      this.end(true)
      return true
    }
    this.phase = 'arm'
    this.stock = 1 + Number(this.has(0))
    this.deployed = []
    this.send('phase')
    return true
  }
  deploy(i, t) {
    if (!arms[t] || this.phase !== 'arm' || !this.stock || !this.held.has(i) || !this.available(i))
      return false
    this.guns.set(i, t)
    this.deployed.push(i)
    this.stock--
    this.send('map')
    return true
  }
  recall() {
    if (this.phase !== 'arm' || !this.deployed.length) return false
    this.guns.delete(this.deployed.pop())
    this.stock++
    this.send('map')
    return true
  }
  reserves(weapon) {
    if (this.phase !== 'arm') return
    for (const i of [tile(0, -2), tile(-2, 0), tile(2, 0), ...this.held]) {
      if (!this.stock) break
      this.deploy(i, weapon)
    }
  }
  fight() {
    if (this.phase !== 'arm') return
    this.phase = 'battle'
    this.time = this.duration = [25, 39, 48, 50, 52, 54, 56, 56, 56][this.wave - 1]
    this.manualShots = 0
    this.hits = 0
    this.reload = 0
    this.chain = 0
    this.chainTime = 0
    this.bestChain = 0
    this.next = 0
    this.round = 0
    this.kills = 0
    this.battery = []
    for (const [i, t] of this.guns) if (this.held.has(i)) this.battery.push({ i, t, cd: 0 })
    if (!this.battery.length) this.battery = [{ i: C, t: 0, cd: 0 }]
    for (const i of this.walls.keys()) this.walls.set(i, this.strength)
    this.breaches.clear()
    this.send('map')
    this.send('phase')
  }
  // Reverse weighted path field: troops prefer breaches but can batter through a shortcut.
  paths() {
    const costs = all.map(() => Infinity),
      q = [C]
    costs[C] = 0
    this.route = []
    for (let k = 0; k < q.length; k++) {
      let i = q[k]
      for (const j of adjacent[i]) {
        const cost = costs[i] + 1 + (this.walls.get(j) || 0) * 3
        if (cost < costs[j]) {
          costs[j] = cost
          this.route[j] = i
          q.push(j)
        }
      }
    }
    this.dirty = false
  }
  spawn(type, i) {
    const max =
      [8, 3, 7, 9, 23][type] +
      Math.floor(this.wave * 0.69 + (this.calm ? 0 : Math.max(0, this.wave - 2) * 0.3))
    const u = {
      type,
      x: X(i),
      z: Z(i),
      i,
      hp: max,
      max,
      cd: type === 0 || type === 2 ? 0.35 : 1.18,
      stun: 0,
      flash: 0,
      aim: null,
    }
    if (type === 0) {
      u.z = -11.82
      u.sail = 0
      u.bearing = u.x > 0 ? -1 : 1
    }
    this.units.push(u)
    this.send('spawn', u)
    return u
  }
  raid() {
    const r = this.round++,
      w = this.wave
    let side = (r * 3 + Math.floor(r / 3)) % 4
    if (this.realm === 2) side = r % 2 ? 2 : 0
    if (this.realm === 4 && r % 2 === 0) side = 0
    let pos = this.realm === 2 ? 0 : Math.floor(Math.random() * 13) - 6
    const entry = (p) => tile([p, R, p, -R][side], [-R, p, R, p][side])
    const boss = w === 9 && r === 2
    let t = boss
      ? 4
      : this.realm === 0 && side === 0
        ? 0
        : r === 1
          ? 1
          : sample(w < 3 ? [1, 1, 2, 3] : [1, 2, 3, 3])
    // Give the opening broadside a clear run between the northern headlands.
    if (t === 0 && w === 1 && r === 0) pos = -4
    // Give the player first refusal on the opening shot. Crews take over if they wait.
    if (w === 1 && r === 0) for (const gun of this.battery) gun.cd = 3.45
    this.spawn(t, entry(pos))
    if (t === 1 || (w >= 3 && r % 2 === 0)) this.spawn(1, entry(pos + 1))
    if (w >= 6 && r % 3 === 0) this.spawn(1, entry(pos - 1))
    if (!this.calm && w >= 3 && r % 2 === 1 && !boss) this.spawn(3, entry(pos - 2))
    this.next = w === 1 ? 3.7 : w === 2 ? 4.25 : 4.83 - w * 0.18
  }
  // The keep has a separate player-controlled shot. The other guns keep firing.
  get reloadTime() {
    return 2.6 / Math.sqrt(this.rate)
  }
  priority() {
    if (this.units.includes(this.lock) && this.lock.hp > 0) return this.lock
    const score = (u) => Math.hypot(u.x, u.z) - (u.type === 4 ? 8 : u.type === 2 || u.type === 0 ? 5 : 0)
    return this.units.reduce((best, u) => (u.hp > 0 && (!best || score(u) < score(best)) ? u : best), null)
  }
  command(enemy = this.priority()) {
    if (this.phase !== 'battle' || !enemy || enemy.hp <= 0 || !this.units.includes(enemy)) return false
    this.lock = enemy
    if (this.reload > 0) return false
    this.reload = this.reloadTime
    this.manualShots++
    this.fire({ x: 0, z: 0 }, enemy, 8 + this.damage, 1.52, 0.46, 4)
    return true
  }
  hit(u, power, player = false) {
    if (u.hp <= 0) return
    u.hp -= power
    u.flash = 0.2
    if (player) {
      this.hits++
      this.send('direct', { x: u.x, z: u.z, power })
      if (this.hits === 3) {
        this.hp++
        this.send('shield')
      }
    }
    if (u.hp <= 0) {
      this.kills++
      this.chain = this.chainTime > 0 ? this.chain + 1 : 1
      this.chainTime = 3.5
      this.bestChain = Math.max(this.bestChain, this.chain)
      if (this.chain > 1) {
        this.cool = this.cool.map((n) => Math.max(0, n - 2))
        this.send('chain', this.chain)
      }
      if (this.lock === u) this.lock = null
      this.send('destroy', u)
    }
  }
  strike(i, power, from) {
    if (i === C) {
      if (!this.secure) {
        this.hp = Math.max(0, this.hp - power)
        this.send('wound')
      }
    } else if (this.walls.has(i)) {
      const h = this.walls.get(i) - power
      if (h <= 0) {
        this.walls.delete(i)
        this.breaches.add(i)
        this.enclose()
      } else {
        this.walls.set(i, h)
        this.dirty = true
      }
      this.send('crack', { i, from, broken: h <= 0 })
      this.send('map')
    }
  }
  cast(t, x, z) {
    if (this.phase !== 'battle' || this.cool[t] > 0) return false
    if (t === 2) {
      let best = 2.2,
        i = null
      for (const j of new Set([...this.breaches, ...this.walls.keys()])) {
        if (this.walls.get(j) >= this.strength) continue
        let d = Math.hypot(x - X(j), z - Z(j))
        if (d < best) {
          best = d
          i = j
        }
      }
      if (i === null) return false
      this.walls.set(i, this.strength)
      this.breaches.delete(i)
      this.enclose()
      this.send('build', [i])
    } else if (t === 1) this.pools.push({ x, z, life: 12 })
    else {
      for (let j = 0; j < 7; j++) {
        const a = j * 1.047
        this.fire(
          { x: x - 2, z: z + 3 },
          { x: x + (j ? 1.52 : 0) * Math.cos(a), z: z + (j ? 1.52 : 0) * Math.sin(a) },
          5,
          1.8,
          0.52 + j * 0.12,
          5,
        )
      }
    }
    this.cool[t] = abilities[t].delay
    return true
  }
  fire(from, target, power, area, duration, t, cell = null) {
    const shot = {
      sourceType: from.type,
      x: from.x,
      z: from.z,
      target,
      power,
      area,
      duration,
      t,
      cell,
      age: 0,
    }
    this.shots.push(shot)
    this.send('fire', shot)
  }
  target(g) {
    let best = Infinity,
      chosen = null
    for (const u of this.units) {
      const d = Math.hypot(u.x - X(g.i), u.z - Z(g.i))
      if (d > arms[g.t].range + this.reach || u.hp <= 0) continue
      const incoming = this.shots.reduce((v, s) => (s.target === u ? v + s.power : v), 0)
      if (incoming >= u.hp) continue
      if (this.lock === u) return u
      const score =
        this.order === 0 ? Math.hypot(u.x, u.z) : this.order === 1 ? d : [2, 3, 1, 1, 0][u.type] * 20 + d
      if (score < best) {
        best = score
        chosen = u
      }
    }
    return chosen
  }
  move(u, dt) {
    u.flash = Math.max(0, u.flash - dt)
    const t = u.type
    const slow = this.pools.some((p) => Math.hypot(u.x - p.x, u.z - p.z) < 2.6)
    u.slow = slow
    if (slow) dt *= 0.25
    if (t === 0) {
      u.sail += dt * (0.31 + Math.min(5, this.wave) * 0.015)
      const direction = X(u.i) > 0 ? -1 : 1
      u.x = X(u.i) + direction * 2.35 * Math.sin(u.sail)
      u.bearing = direction * Math.cos(u.sail)
    }
    u.cd -= dt
    let i = C
    if (t === 2 || t === 0) {
      if (this.secure) {
        let best = Infinity
        for (const j of this.walls.keys()) {
          let d = Math.hypot(u.x - X(j), u.z - Z(j))
          if (d < best) {
            best = d
            i = j
          }
        }
      }
    } else {
      if (this.dirty) this.paths()
      if (u.next == null || this.walls.has(u.next)) u.next = this.route[u.i] ?? C
      i = this.walls.has(u.i) ? u.i : u.next
      const dx = X(i) - u.x,
        dz = Z(i) - u.z,
        d = Math.hypot(dx, dz)
      if (!this.walls.has(i) && !castle(i)) {
        const step = Math.min(d, dt * (t === 1 ? 1.28 : 0.83))
        if (d > 0.001) {
          u.x += (dx * step) / d
          u.z += (dz * step) / d
        }
        if (d <= step + 0.001) {
          u.i = i
          u.next = null
        }
        u.aim = i
        u.walk = true
        return
      }
      if (castle(i)) i = C
    }
    u.walk = false
    u.aim = i
    if (u.cd <= 0) {
      u.cd = [4.4, 3.2, 4.2, 3.4, 2.4][t]
      this.fire(u, { x: X(i), z: Z(i) }, [1, 1, 2, 2, 3][t], 0, t === 0 || t === 2 ? 1.35 : 0.32, -1, i)
    }
  }
  end(win) {
    this.phase = win ? 'reward' : 'lost'
    this.send('end', win)
  }
  offer() {
    if (this.phase !== 'reward' || this.wave === 9) return []
    if (!this.rewards) {
      const picks = upgrades.map((_, n) => n)
      while (picks.length > 3) picks.splice(Math.floor(Math.random() * picks.length), 1)
      if (this.hp < 4 && !picks.includes(2)) picks[0] = 2
      this.rewards = picks
    }
    return this.rewards
  }
  accept(id) {
    if (this.phase !== 'reward' || !this.rewards?.includes(id)) return false
    const [, , , stat, buff] = upgrades[id]
    this[stat] += buff
    this.advance()
    return true
  }
  advance() {
    this.rewards = null
    if (this.calm && this.hp < 7) this.hp++
    if (++this.wave % 2 === 1) {
      // Crews travel with the expedition. Leave at least one spot for a fresh choice.
      const crews = [...this.guns.values()].slice(1).slice(this.wave >= 5 ? -2 : -1)
      this.load((this.realm + 1) % 5)
      crews.forEach((gun, index) => this.guns.set(index ? tile(2, 1) : tile(-2, -1), gun))
    } else this.plan()
  }
  step(dt) {
    if (this.phase === 'build' && !this.calm && this.started && this.wave > 1) {
      this.time -= dt
      if (this.time <= 0 && !this.arm()) this.end(false)
    }
    if (this.phase !== 'battle') return
    this.time -= dt
    this.reload = Math.max(0, this.reload - dt)
    this.chainTime = Math.max(0, this.chainTime - dt)
    this.next -= dt
    if (this.next <= 0 && this.time > 4 && this.units.length < 22) this.raid()
    this.cool = this.cool.map((n) => Math.max(0, n - dt * (this.skill + (this.has(3) ? 0.45 : 0))))
    this.pools = this.pools.filter((p) => (p.life -= dt) > 0)
    for (const u of this.units) this.move(u, dt)
    for (const g of this.battery) {
      g.cd -= dt
      if (g.cd > 0) continue
      const target = this.target(g)
      if (!target) continue
      let a = arms[g.t]
      g.cd = a.delay / this.rate
      this.fire(
        { x: X(g.i), z: Z(g.i) },
        target,
        a.power + this.damage + (target === this.lock ? 1 : 0),
        a.area,
        [0.65, 0.35, 1, 1.3][g.t],
        g.t,
      )
    }
    this.shots = this.shots.filter((s) => {
      s.age += dt
      if (s.age < s.duration) return true
      if (s.t === -1) this.strike(s.cell, s.power, s)
      else {
        const before = this.hits
        for (const u of this.units)
          if (u === s.target || Math.hypot(u.x - s.target.x, u.z - s.target.z) <= s.area)
            this.hit(u, s.power, s.t === 4)
        // If a crew already killed this target, give the player their shot back.
        if (s.t === 4 && this.hits === before) this.reload = 0
      }
      this.send('impact', s)
      return false
    })
    this.units = this.units.filter((u) => u.hp > 0)
    if (!this.hp) this.end(false)
    else if (this.time <= 0) {
      if (this.wave === 9 && !this.secure) {
        this.final = true
        this.plan()
        this.send('phase')
      } else this.end(true)
    }
  }
}

// A checkpoint is the start of the current siege. Don't persist transient targets,
// rigid bodies, or a wall plan whose countdown is already running.
export function checkpoint(g) {
  return JSON.stringify({
    version: 3,
    // Keep an unclaimed reward with the finished board, never the transient combat state.
    pending:
      g.phase === 'reward' && g.wave < 9
        ? { picks: g.offer(), kills: g.kills, hits: g.hits, best: g.bestChain }
        : null,
    wave: g.wave,
    realm: g.realm,
    hp: g.hp,
    damage: g.damage,
    armor: g.armor,
    rate: g.rate,
    reach: g.reach,
    skill: g.skill,
    order: g.order,
    walls: [...g.walls],
    guns: [...g.guns],
    breaches: [...g.breaches],
  })
}
export function restore(data, send) {
  const o = JSON.parse(data)
  if (o?.version !== 3 || !realms[o.realm] || !(o.wave >= 1 && o.wave <= 9) || !o.hp)
    throw Error('Invalid siege')
  const g = new Campaign(send, o.realm)
  for (const name of ['wave', 'hp', 'damage', 'armor', 'rate', 'reach', 'skill', 'order']) {
    if (!Number.isFinite(o[name])) throw Error('Invalid upgrade')
    g[name] = o[name]
  }
  g.walls = new Map(o.walls)
  g.guns = new Map(o.guns)
  g.breaches = new Set(o.breaches)
  g.plan()
  if (o.pending) {
    const { picks, kills, hits, best } = o.pending
    if (
      g.wave >= 9 ||
      !Array.isArray(picks) ||
      picks.length !== 3 ||
      new Set(picks).size !== 3 ||
      !picks.every((n) => Number.isSafeInteger(n) && upgrades[n])
    )
      throw Error('Invalid rewards')
    g.phase = 'reward'
    g.rewards = picks
    g.kills = Number(kills) || 0
    g.hits = Number(hits) || 0
    g.bestChain = Number(best) || 0
  }
  return g
}
