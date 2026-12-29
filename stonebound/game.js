import {
  Campaign,
  checkpoint,
  restore,
  sites,
  realms,
  patterns,
  arms,
  upgrades,
  abilities,
  enemies,
  X,
  Z,
  tile,
  R,
} from './campaign.js?v=4'
import { icon } from './icons.js?v=4'
import * as V from './view.js?v=4'
const $ = (s) => document.querySelector(s),
  footer = $('footer'),
  panel = $('#panel'),
  canvas = $('#view')
let game,
  honors = 0,
  home = true,
  paused = false,
  pattern,
  rotation,
  fit,
  toastUntil = 0,
  previous = '',
  audio,
  muted = false,
  fast = false
try {
  honors = Number(localStorage.stonebound) || 0
  muted = localStorage.sbMute === 'yes'
} catch {}
const state = { cell: null, preview: [], weapon: 0, valid: false, cast: -1, hidden: true }
function sound(freq, dur = 0.15, vol = 0.09) {
  if (!audio || muted) return
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  o.type = 'triangle'
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(28, freq * 0.17), t + dur)
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(gain)
  gain.connect(audio.destination)
  o.start()
  o.stop(t + dur)
}
document.addEventListener(
  'pointerdown',
  () => {
    if (!window.AudioContext || muted) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  },
  { passive: true },
)
function button(parent, label, symbol, fn, style = '', sub = '') {
  const el = document.createElement('button')
  el.className = style
  el.innerHTML =
    (symbol ? icon(symbol) : '') + (sub ? '<span>' + label + '<small>' + sub + '</small></span>' : label)
  el.onclick = () => {
    sound(360, 0.07, 0.07)
    fn()
  }
  parent.append(el)
  return el
}
const option = (...a) => button(panel, ...a)
const tool = (...a) => button(footer, ...a)
function modal(title, caption = 'Stonebound') {
  paused = true
  state.hidden = true
  $('#modal').hidden = false
  panel.innerHTML = '<div class="kicker">' + caption + '</div><h2>' + title + '</h2>'
  panel.scrollTop = 0
}
function resume() {
  paused = false
  state.hidden = home
  $('#modal').hidden = true
  V.resize()
}
function tip(text, ms = 2400) {
  $('#tip').textContent = text
  toastUntil = performance.now() + ms
}
function pause() {
  if (home || paused) return
  pointers.clear()
  modal('Siege paused', realms[game.realm])
  option('Resume', 'next', resume, 'gold')
  option('Field guide', 'book', () => help(pauseMenu))
  option('Sound ' + (muted ? 'off' : 'on'), 'ball', () => {
    muted = !muted
    try {
      localStorage.sbMute = muted ? 'yes' : 'no'
    } catch {}
    pauseMenu()
  })
  option('Impact camera ' + (V.cinema ? 'on' : 'off'), 'target', () => {
    V.toggleCinema()
    pauseMenu()
  })
  option('Leave campaign', 'close', () => {
    modal('Leave campaign?', 'Resume from the start of this siege')
    option('Continue playing', 'next', resume, 'gold')
    option('Save siege & exit', 'tower', title)
    option(
      'Abandon run',
      'close',
      () => {
        forget()
        title()
      },
      'danger',
    )
  })
}
function pauseMenu() {
  paused = false
  pause()
}
function help(back) {
  modal('Field guide', 'Nine sieges')
  panel.insertAdjacentHTML(
    'beforeend',
    '<p><b>Build.</b> Tap the golden breach, then Build. Tap again to place quickly. Rotate or swap pieces to enclose outposts. A closed ring around the keep is essential.</p><p><b>Camera.</b> Drag to pan, pinch to zoom. The corners button shows the whole map. Tap again to return.</p><p><b>Guns.</b> Choose a weapon and tap blue ground inside a ring. Crews fire on their own. Tap a red marker for focused fire and +1 damage. Use the tactics bar to bombard, slow or repair.</p><p><b>Survive.</b> Hold for 56 seconds. A breach exposes your keep. Rebuild before the next assault. After the first siege, the 45-second clock starts with your first stone.</p>',
  )
  panel.insertAdjacentHTML(
    'beforeend',
    '<p><b>Outposts.</b> Ring the mill for eight stones, quarry for +2 wall strength, watchtower for another gun and beacon for 45% faster abilities. Tap the map labels for details.</p><p><b>Orders.</b> Threat favors foes near the keep. Nearest protects each gun. Siege prioritizes artillery and rams. Tap the order to cycle. Tap open ground to clear focus.</p><p><b>Return later.</b> Your current siege resumes from its beginning on this browser. Choose a reward to save the next siege.</p>',
  )
  option('Back', 'next', back, 'gold')
}
function save() {
  try {
    localStorage.setItem('stonebound.siege', checkpoint(game))
  } catch {}
}
function forget() {
  try {
    localStorage.removeItem('stonebound.siege')
  } catch {}
}
function saved() {
  try {
    return restore(localStorage.getItem('stonebound.siege'), event)
  } catch {
    return null
  }
}
function title() {
  home = true
  $('#play').hidden = true
  $('#title').hidden = false
  document.body.className = 'home'
  $('#honors').innerHTML =
    icon('medal') +
    honors +
    ' honors &nbsp; · &nbsp; ' +
    (honors >= 9
      ? 'All banners unlocked'
      : honors >= 6
        ? 'Highlands at 9'
        : honors >= 3
          ? 'Captain Ada at 6'
          : 'Trebuchet at 3')
  const slot = saved()
  $('#start').innerHTML = icon('sword') + (slot ? 'Resume siege ' + slot.wave : 'Begin campaign')
  $('#start').onclick = slot
    ? () => {
        game = slot
        enter()
      }
    : start
  game = new Campaign()
  game.build([tile(0, 3), tile(1, 3)])
  for (let x of [-5, 0, 5]) game.spawn(0, tile(x, -9))
  resume()
  V.center('home')
  V.rebuild(game)
}
function start() {
  if (honors < 6) return choose('Rowan')
  modal('Choose a captain', 'Command')
  option('Rowan', 'target', () => choose('Rowan'), '', '18% faster reloads')
  option('Ada', 'shield', () => choose('Ada'), '', 'Two extra shields')
}
function choose(captain) {
  if (honors < 9) return begin(captain, 0)
  modal('Choose your land', 'Kingdom')
  option('Saltwind', 'ball', () => begin(captain, 0), '', '+1 shot damage')
  option('Highlands', 'stone', () => begin(captain, 1), '', '+1 wall strength')
}
function begin(captain, realm) {
  game = new Campaign(event, realm)
  if (captain === 'Ada') game.hp += 2
  else if (honors >= 6) game.rate += 0.18
  if (honors >= 9) {
    if (realm) game.armor++
    else game.damage++
  }
  save()
  enter()
}
function enter() {
  home = false
  $('#title').hidden = true
  $('#play').hidden = false
  document.body.className = ''
  V.rebuild(game)
  phase()
}
function end(win) {
  forget()
  if (win) {
    honors++
    try {
      localStorage.stonebound = honors
    } catch {}
  }
  if (!win || game.wave === 9) {
    modal(win ? 'Kingdom held' : 'Keep fallen', 'Siege ' + game.wave + ' of 9')
    panel.insertAdjacentHTML('beforeend', '<p>' + honors + ' honors earned across campaigns.</p>')
    option('Play again', 'sword', start, 'gold')
    option('Main menu', 'tower', title)
    return
  }
  modal('Choose a reward', 'Siege ' + game.wave + ' held')
  const pool = upgrades.slice()
  while (pool.length > 3) pool.splice(Math.floor(Math.random() * pool.length), 1)
  for (const [name, desc, key, stat, buff] of pool)
    option(
      name,
      key,
      () => {
        game[stat] += buff
        game.advance()
        save()
        if (game.wave % 2 === 1) V.rebuild(game)
        else {
          V.clean()
          V.showWalls(game)
        }
        phase()
      },
      '',
      desc,
    )
}
function event(kind, data) {
  V.react(kind, data)
  if (kind === 'map' || kind === 'build') V.showWalls(game)
  if (kind === 'phase') phase()
  if (kind === 'end') end(data)
  if (kind === 'destroy' || kind === 'crack') sound(119, 0.39, 0.2)
  if (kind === 'fire') sound(164, 0.26, 0.12)
  if (kind === 'build') sound(224, 0.11)
  if (kind === 'wound') tip('Keep hit! Mend the breach.')
}
function phase() {
  state.cell = null
  state.cast = -1
  state.weapon = 0
  rotation = 0
  pattern = 4
  fast = false
  fit = false
  resume()
  controls()
  V.center(game.phase === 'battle' ? 'combat' : game.phase)
  if (game.phase === 'build' && game.wave === 1) tip('Drag to pan · Pinch to zoom', 5100)
  else tip('')
}
function shape() {
  return patterns[pattern].map(([x, z]) => {
    for (let k = 0; k < rotation; k++) [x, z] = [-z, x]
    return [x, z]
  })
}
function preview() {
  const i = state.cell
  state.preview = []
  state.valid = false
  if (i === null) return
  if (game.phase === 'arm') {
    state.preview = [i]
    state.valid = game.held.has(i) && game.available(i)
    return
  }
  const cells = shape().map(([x, z]) => [x + X(i), z + Z(i)])
  state.preview = cells
    .filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) <= R)
    .map(([x, z]) => tile(x, z))
  state.valid = cells.length === state.preview.length && game.can(state.preview)
}
function chooseCell(i) {
  if (state.cell === i && state.valid) return commit()
  state.cell = i
  tip('')
  controls()
}
function commit() {
  if (state.cell === null || !state.valid) return
  const before = sites.map((_, n) => game.has(n))
  if (game.phase === 'build') {
    game.build(state.preview)
    pattern =
      game.supply < 2 ? 5 : game.supply < 3 ? 4 : Math.floor(Math.random() * (game.supply >= 4 ? 4 : 2))
    rotation = 0
    for (let n = 0; n < 4; n++) if (!before[n] && game.has(n)) tip(sites[n].name + ' · ' + sites[n].perk)
  } else game.deploy(state.cell, state.weapon)
  state.cell = null
  controls()
}
function tray() {
  const p = document.createElement('span')
  p.id = 'piece'
  const coords = shape(),
    left = Math.min(...coords.map((a) => a[0])),
    top = Math.min(...coords.map((a) => a[1]))
  for (const [x, z] of coords)
    p.innerHTML +=
      '<i class="' +
      (x || z ? '' : 'pivot') +
      '" style="grid-area:' +
      (1 + z - top) +
      '/' +
      (1 + x - left) +
      '"></i>'
  return p
}
function controls() {
  preview()
  footer.replaceChildren()
  const build = game.phase === 'build',
    arm = game.phase === 'arm',
    selected = state.cell != null
  const hint = (msg) => ($('#instruction').innerHTML = msg)
  if (build) {
    const note = selected
      ? state.valid
        ? 'Confirm or tap the same tile'
        : game.supply < shape().length
          ? 'Swap to a smaller piece'
          : 'Choose open ground'
      : game.secure
        ? 'Keep sealed · Expand or arm'
        : 'Tap gold to close the gap'
    hint(icon('stone') + '<strong>' + game.supply + '</strong>' + note)
    if (!game.secure && !selected) {
      const breach = [...game.breaches].find((i) => !game.walls.has(i))
      if (breach != null)
        button($('#instruction'), 'Find', 'target', () => {
          V.frame(X(breach), Z(breach), 1.25)
          fit = false
          select(...V.screen(X(breach), Z(breach)))
        })
    }
    tool('Swap', null, () => {
      pattern = (pattern + 1) % patterns.length
      rotation = 0
      controls()
    }).prepend(tray())
    tool('Rotate', 'rotate', () => {
      rotation = (rotation + 1) % 4
      controls()
    })
    tool(
      'Patch',
      'hammer',
      () => {
        pattern = 5
        controls()
      },
      pattern === 5 ? 'on' : '',
    )
    const undo = tool(selected ? 'Cancel' : 'Undo', selected ? 'close' : 'undo', () => {
      if (!selected) game.rollback()
      state.cell = null
      controls()
    })
    undo.disabled = !selected && !game.undo.length
    const main = tool(
      selected ? 'Build' : game.final ? 'Secure' : 'Arm guns',
      selected ? 'hammer' : 'next',
      selected ? commit : () => game.arm(),
      'gold',
    )
    main.disabled = selected ? !state.valid : !game.secure
  } else if (arm) {
    const a = arms[state.weapon]
    hint(
      game.stock
        ? (selected
            ? state.valid
              ? 'Confirm placement'
              : 'Choose a blue tile'
            : game.stock + ' gun' + (game.stock === 1 ? '' : 's') + ' · Tap blue ground') +
            ' · ' +
            a.desc
        : 'Guns ready · Start the siege',
    )
    for (let n = 0; n < (honors >= 3 ? 4 : 3); n++) {
      const u = tool(
        arms[n].name,
        arms[n].icon,
        () => {
          state.weapon = n
          controls()
        },
        n === state.weapon ? 'on' : '',
      )
      u.disabled = !game.stock
    }
    const undo = tool(selected ? 'Cancel' : 'Undo', selected ? 'close' : 'undo', () => {
      if (selected) state.cell = null
      else {
        game.guns.delete(game.deployed.pop())
        game.stock++
        V.showWalls(game)
      }
      controls()
    })
    undo.disabled = !selected && !game.deployed.length
    const go = tool(
      selected ? 'Place' : 'Fight',
      selected ? 'check' : 'sword',
      () => {
        if (selected) commit()
        else if (game.stock) {
          modal('Deploy reserves?', 'Artillery')
          option(
            'Place automatically',
            'tower',
            () => {
              for (const i of [tile(0, -2), tile(-2, 0), tile(2, 0), ...game.held])
                if (game.stock) game.deploy(i, state.weapon)
              game.fight()
            },
            'gold',
          )
          option('Back', 'undo', resume)
        } else game.fight()
      },
      'gold',
    )
    go.disabled = selected && !state.valid
  } else {
    tool(['Threat', 'Nearest', 'Siege'][game.order], 'target', () => {
      game.order = (game.order + 1) % 3
      game.lock = null
      controls()
      tip(['Protect the keep', 'Shoot nearest targets', 'Prioritize siege engines'][game.order])
    })
    abilities.forEach((a, i) => {
      let el = tool(
        a.name,
        a.icon,
        () => {
          state.cast = state.cast === i ? -1 : i
          controls()
        },
        state.cast === i ? 'on' : '',
      )
      el.id = 'ability' + i
      el.append(document.createElement('em'))
    })
    tool(
      fast ? '2×' : '1×',
      'next',
      () => {
        fast = !fast
        controls()
      },
      fast ? 'on' : '',
    )
  }
  previous = ''
  update()
}
function update() {
  const t = game.phase === 'battle' || (game.phase === 'build' && game.started && game.wave > 1)
  const status = t ? Math.ceil(game.time) + 's' : ''
  const sig = [status, game.hp, game.phase, game.lock?.type, ...game.cool.map(Math.ceil)].join('/')
  if (previous === sig) return
  previous = sig
  $('#region').textContent = realms[game.realm] + ' · ' + game.wave + '/9'
  $('#phase').textContent = { build: 'Fortify', arm: 'Deploy', battle: 'Defend' }[game.phase] || ''
  $('#timer').textContent = status
  $('#timer').classList.toggle('low', t && game.time < 11)
  $('#hp').innerHTML = icon('shield') + game.hp
  if (game.phase === 'battle') {
    $('#instruction').textContent =
      state.cast >= 0
        ? abilities[state.cast].tip
        : game.lock
          ? 'Focus · ' + enemies[game.lock.type] + ' · +1 damage'
          : 'Auto fire · Tap a foe for bonus damage'
    abilities.forEach((a, i) => {
      let el = $('#ability' + i)
      el.disabled = game.cool[i] > 0
      el.querySelector('em').textContent = el.disabled ? Math.ceil(game.cool[i]) : ''
    })
  }
}
function select(x, y) {
  if (paused || home) return
  const p = V.unproject(x, y),
    u = Math.round(p.x),
    v = Math.round(p.z)
  if (game.phase !== 'battle') {
    const label =
      game.phase === 'build' &&
      !game.breaches.has(tile(u, v)) &&
      V.indicators.find((t) => t.site != null && Math.abs(t.x - x) < 34 && Math.abs(t.y - y) < 14)
    if (label) {
      tip(sites[label.site].name + ' · ' + sites[label.site].perk)
      return
    }
    if (Math.max(Math.abs(u), Math.abs(v)) > R) {
      state.cell = null
      controls()
      return
    }
    if (game.phase === 'arm' && !game.stock) {
      tip('Tap Fight when ready')
      return
    }
    if (
      game.phase === 'build' &&
      game.breaches.has(tile(u, v)) &&
      !game.walls.has(tile(u, v)) &&
      state.cell !== tile(u, v)
    ) {
      rotation = 0
      pattern = 5
      for (const [n, d] of [1, 19, -1, -19].entries()) {
        let j = tile(u, v) + d
        if (game.breaches.has(j) && !game.walls.has(j) && game.supply >= 2) {
          rotation = n
          pattern = 4
          break
        }
      }
    }
    chooseCell(tile(u, v))
    return
  }
  let enemy = null,
    near = 35,
    edge = false
  for (const t of V.indicators) {
    if (!t.unit) continue
    const [sx, sy] = V.screen(t.unit.x, t.unit.z, 1)
    const d = Math.min(Math.hypot(sx - x, sy - y), Math.hypot(t.x - x, t.y - y))
    if (d < near) {
      enemy = t.unit
      near = d
      edge = t.edge
    }
  }
  if (state.cast >= 0) {
    const snap = state.cast !== 2 && enemy
    if (game.cast(state.cast, snap ? enemy.x : p.x, snap ? enemy.z : p.z)) {
      state.cast = -1
      controls()
      sound(130, 0.4, 0.18)
    } else tip('Tap a damaged wall or breach')
  } else {
    game.lock = enemy
    if (
      enemy &&
      game.battery.every(
        (b) => Math.hypot(X(b.i) - enemy.x, Z(b.i) - enemy.z) > arms[b.t].range + game.reach,
      )
    )
      tip('Beyond gun range · Use Barrage')
    if (edge) {
      V.frame(enemy.x, enemy.z, 0.78)
      fit = false
    }
    update()
  }
}
const pointers = new Map()
let drag = false
function pair() {
  const [[x, y], [a, b]] = [...pointers.values()]
  return [(x + a) * 0.5, (y + b) * 0.5, Math.hypot(a - x, b - y)]
}
canvas.onpointerdown = (e) => {
  if (home || paused) return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  drag = pointers.size > 1
}
canvas.onpointermove = (e) => {
  const a = pointers.get(e.pointerId)
  if (!a || paused || home) return
  const { clientX: x, clientY: y } = e
  if (!drag && Math.hypot(x - a[0], y - a[1]) < 7) return
  drag = true
  fit = false
  const old = pointers.size === 2 ? pair() : a
  pointers.set(e.pointerId, [x, y])
  const next = pointers.size === 2 ? pair() : [x, y]
  V.pan(V.unproject(old[0], old[1]), V.unproject(next[0], next[1]))
  if (old[2] > 5) V.zoomMap(next[2] / old[2], next[0], next[1])
}
canvas.onpointerup = (e) => {
  if (pointers.delete(e.pointerId) && !drag) select(e.clientX, e.clientY)
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
canvas.onwheel = (e) => {
  e.preventDefault()
  fit = false
  V.zoomMap(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY)
}
const bind = (id, fn) => {
  const b = $('#' + id)
  b.innerHTML = icon(id) + b.innerHTML
  b.onclick = fn
}
bind('pause', pause)
bind('overview', () => {
  fit = !fit
  V.center(fit ? 'fit' : game.phase)
})
bind('plus', () => {
  fit = false
  V.zoomMap(1.38)
})
bind('minus', () => {
  fit = false
  V.zoomMap(0.72)
})
bind('turn', V.turn)

$('#help').innerHTML = icon('book') + 'Field guide'
$('#help').onclick = () => help(resume)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('resize', () => {
  pointers.clear()
  V.resize()
  redraw = true
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!paused) pause()
    else if (!home && ['build', 'arm', 'battle'].includes(game.phase)) resume()
  }
})
title()
$('.menu').hidden = false
$('#boot').hidden = true
let last = performance.now(),
  acc = 0,
  lastPaused = false,
  redraw = false
function loop(now) {
  const dt = Math.max(0, Math.min(0.15, (now - last) / 1000))
  last = now
  if (!paused && !home) {
    acc += dt * (fast ? 2 : 1)
    while (acc >= 1 / 30 && !paused) {
      game.step(1 / 30)
      acc -= 1 / 30
    }
    if (!paused) update()
    if (toastUntil && now > toastUntil) {
      $('#tip').textContent = ''
      toastUntil = 0
    }
  }
  if (!paused || lastPaused !== paused || redraw) V.draw(game, state, paused ? 0 : dt)
  lastPaused = paused
  redraw = false
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
