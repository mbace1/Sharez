import { controller } from './commands.js?v=6.5'
import { guide, lessons, lessonStep, opening } from './lessons.js?v=6.5'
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
} from './campaign.js?v=6.5'
import { icon } from './icons.js?v=6.5'
import * as V from './view.js?v=6.5'
const $ = (s) => document.querySelector(s),
  footer = $('footer'),
  panel = $('#panel'),
  canvas = $('#view')
let slotData = null,
  relaxed = true,
  durable = true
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
  slotData = localStorage.getItem('stonebound.siege')
  relaxed = localStorage.sbPace !== 'standard'
  muted = localStorage.sbMute === 'yes'
} catch {}
const state = {
  tutorial: false,
  joining: false,
  volley: false,
  step: -1,
  manual: false,
  cell: null,
  preview: [],
  weapon: 0,
  valid: false,
  cast: -1,
  hidden: true,
}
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
function enableSound() {
  if (!window.AudioContext || muted) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
document.addEventListener('pointerdown', enableSound, { passive: true })
document.addEventListener('keydown', enableSound)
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
  state.aim = null
  document.body.classList.add('overlay')
  $('#play').inert = $('#title').inert = true
  $('#modal').hidden = false
  panel.innerHTML = '<div class="kicker">' + caption + '</div><h2 id="modalHeading">' + title + '</h2>'
  panel.scrollTop = 0
}
function resume() {
  paused = false
  state.hidden = home
  document.body.classList.remove('overlay')
  $('#play').inert = $('#title').inert = false
  $('#modal').hidden = true
  V.resize()
}
function tip(text, ms = 2400) {
  $('#tip').textContent = text
  toastUntil = performance.now() + ms
}
function setMode(calm, persist = true) {
  relaxed = calm
  if (game) game.calm = calm
  try {
    if (persist) localStorage.sbPace = relaxed ? 'relaxed' : 'standard'
  } catch {}
  $('#mode').innerHTML = icon(calm ? 'leaf' : 'sword') + (calm ? 'Relaxed' : 'Standard') + icon('chevron')
  $('#mode').setAttribute('aria-label', (calm ? 'Relaxed' : 'Standard') + ' · Change difficulty')
}
function modeMenu() {
  modal('Choose your pace', 'Campaign')
  const pick = (calm) => {
    setMode(calm)
    resume()
  }
  option(
    'Relaxed',
    'leaf',
    () => pick(true),
    relaxed ? 'gold' : '',
    'Unlimited build time. Recover a shield between sieges.',
  )
  option(
    'Standard',
    'sword',
    () => pick(false),
    relaxed ? '' : 'gold',
    'Timed repairs after siege one. Stronger late raids.',
  )
  option('Back', 'undo', resume)
}
function toggleMode() {
  setMode(!relaxed)
  previous = ''
  update()
  pauseMenu()
}
function pause() {
  if (home || paused) return
  pointers.clear()
  modal('Siege paused', realms[game.realm])
  option('Resume', 'next', resume, 'gold')
  if (!state.tutorial)
    option(
      relaxed ? 'Relaxed' : 'Standard',
      'shield',
      toggleMode,
      '',
      relaxed ? 'Untimed builds · Tap for Standard' : 'Timed builds · Tap for Relaxed',
    )
  option('Field guide', 'book', () => help(pauseMenu))
  if (game.phase === 'battle' && !state.tutorial)
    option('Auto aim · ' + ['Protect keep', 'Nearest', 'Siege engines'][game.order], 'target', () => {
      game.order = (game.order + 1) % 3
      game.lock = null
      pauseMenu()
    })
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
  if (state.tutorial) {
    option('Exit tutorial', 'close', title)
    return
  }
  option('Leave campaign', 'close', () => {
    modal(
      'Leave campaign?',
      durable ? 'Saved at the start of this siege' : 'This tab only · Storage unavailable',
    )
    option('Continue playing', 'next', resume, 'gold')
    option('Main menu', 'tower', title)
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
function help(back, page = home ? 0 : { build: 0, arm: 1, battle: 2 }[game.phase] || 0) {
  modal('Field guide', 'The Nine Sieges')
  const [name, entries] = guide[page]
  const nav = document.createElement('nav')
  nav.className = 'pages'
  panel.append(nav)
  for (const [n, [text]] of guide.entries()) {
    const tab = button(nav, text, null, () => help(back, n), n === page ? 'on' : '')
    tab.setAttribute('aria-pressed', String(n === page))
  }
  const list = document.createElement('div')
  list.className = 'reference'
  list.innerHTML = entries
    .map(
      ([key, title, desc]) =>
        '<div class="guideEntry">' + icon(key) + '<div><b>' + title + '</b><p>' + desc + '</p></div></div>',
    )
    .join('')
  list.setAttribute('aria-label', name)
  panel.append(list)
  if (home) option('Practice', 'ball', () => train())
  option('Back', 'undo', back, 'gold')
  panel.scrollTop = 0
}
function train(joining = false) {
  state.tutorial = true
  state.joining = joining
  state.volley = false
  game = opening(Campaign, event)
  enter()
}
function leaveLesson() {
  const joining = state.joining
  state.joining = state.tutorial = state.volley = false
  if (joining) start()
  else title()
}
function completeLesson() {
  try {
    localStorage.sbIntro = 'done'
  } catch {}
  if (state.joining) {
    state.tutorial = state.joining = false
    game.fight()
    return
  }
  modal('Wall secured', 'Practice complete')
  panel.insertAdjacentHTML(
    'beforeend',
    '<p>Your cannon fires on its own. Use Barrage against a group and Mend to close a breach.</p>',
  )
  const slot = saved()
  option(
    slot ? resumeName(slot) : 'Defend Willowford',
    'sword',
    () => {
      state.tutorial = false
      if (slot) {
        game = slot
        enter()
      } else {
        writeCheckpoint(new Campaign())
        game.fight()
      }
    },
    'gold',
  )
  option('Practice again', 'ball', () => train())
  option('Main menu', 'tower', title)
}
function targetLesson() {
  if (state.step === 0) {
    const u = game.units[0]
    return u ? V.screen(u.x, u.z, 1) : null
  }
  return state.step === 1 ? V.screen(0.5, 3) : V.screen(2, 1)
}
function enactLesson() {
  if (paused || !state.tutorial || state.volley) return
  if (state.step === 0) {
    const ship = game.units[0]
    if (!ship || !game.cast(0, ship.x, ship.z)) return
    state.volley = true
    sound(130, 0.4, 0.18)
    coach()
  } else if (state.step === 1) {
    game.build([...game.breaches])
    game.arm()
  } else if (game.deploy(tile(2, 1), 0)) completeLesson()
}
function nextLesson() {
  state.volley = false
  game = new Campaign(event)
  if (state.joining) writeCheckpoint(game)
  enter()
}
function coach() {
  $('#instruction').hidden = state.tutorial
  $('#coach').hidden = !state.tutorial
  document.body.classList.toggle('training', state.tutorial)
  if (!state.tutorial) {
    state.step = -1
    return
  }
  state.step = lessonStep(game)
  const [symbol, action, detail, label] = lessons[state.step]
  const device = document.body.dataset.controls
  const prompt =
    device === 'pad' ? 'Bottom button · ' + label : device === 'keys' ? 'Space · ' + label : action
  $('#lesson').innerHTML =
    icon(symbol) +
    '<div><b>' +
    (state.volley ? 'Volley away!' : prompt) +
    '</b><span>' +
    (state.volley ? 'Watch the impact.' : detail) +
    '</span></div>'
  $('#exitLesson').textContent = state.joining ? 'Skip' : 'Exit'
  const assist = $('#assist')
  assist.textContent = label
  assist.disabled = state.volley
  assist.onclick = enactLesson
}
function showLesson() {
  if (!state.tutorial) return
  fit = false
  V.center(game.phase)
  if (game.phase === 'battle') V.frame(-4, -12.8, 1.22)
  else if (game.phase === 'build') V.frame(0.3, 1.72, 1.23)
}
function writeCheckpoint(g) {
  slotData = checkpoint(g)
  try {
    localStorage.setItem('stonebound.siege', slotData)
    durable = true
  } catch {
    durable = false
  }
}
function save() {
  if (!state.tutorial) writeCheckpoint(game)
}
function forget() {
  slotData = null
  try {
    localStorage.removeItem('stonebound.siege')
  } catch {}
}
function saved() {
  try {
    return restore(slotData, event)
  } catch {
    return null
  }
}
function resumeName(slot) {
  return slot.phase === 'reward' ? 'Choose reward' : 'Resume siege ' + slot.wave
}
function title() {
  state.tutorial = false
  state.step = -1
  state.joining = state.volley = false
  home = true
  $('#play').hidden = true
  $('#title').hidden = false
  document.body.className = 'home'
  $('#honors').innerHTML =
    icon('medal') +
    honors +
    ' honors &nbsp; · &nbsp; ' +
    (honors >= 9
      ? 'Both lands unlocked'
      : honors >= 6
        ? 'Highlands at 9'
        : honors >= 3
          ? 'Captain Ada at 6'
          : 'Trebuchet at 3')
  const slot = saved()
  let learn = !slot && !honors
  try {
    learn = learn && localStorage.sbIntro !== 'done'
  } catch {}
  $('#start').innerHTML =
    icon(slot ? 'tower' : 'sword') +
    (slot ? resumeName(slot) : learn ? 'Play & learn' : 'Begin campaign') +
    icon('next')
  setMode(relaxed, false)
  if (learn) $('#honors').innerHTML = icon('leaf') + 'Three guided taps to your first siege'
  $('#tutorial').innerHTML = icon('ball') + (learn ? 'Practice' : 'Tutorial')
  $('#start').onclick = slot
    ? () => {
        game = slot
        enter()
      }
    : learn
      ? () => train(true)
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
  option('Willowford', 'ball', () => begin(captain, 0), '', '+1 shot damage')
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
  game.calm = relaxed
  pointers.clear()
  home = false
  $('#title').hidden = true
  $('#play').hidden = false
  document.body.className = ''
  V.rebuild(game)
  if (game.phase === 'reward') {
    V.center('build')
    $('#play').hidden = true
    rewardMenu()
    return
  }
  phase()
}
function report() {
  const stats = [
    [game.kills || 0, 'Repelled'],
    [game.hits || 0, 'Direct hits'],
    [game.bestChain || 0, 'Best streak'],
  ]
  panel.insertAdjacentHTML(
    'beforeend',
    '<div class="report">' +
      stats.map(([value, name]) => '<span><strong>' + value + '</strong>' + name + '</span>').join('') +
      '</div>',
  )
}
function retry() {
  const slot = saved()
  if (!slot) return title()
  game = slot
  enter()
}
function end(win) {
  if (state.tutorial) return
  if (!win) {
    modal('Try another defense', 'Siege ' + game.wave + ' of 9')
    const reason = game.hp
      ? 'The build timer ran out. Relaxed gives you all the time you need.'
      : 'The keep lost its last shield. Try a ballista for fast foes or slow a group with Tar pit.'
    panel.insertAdjacentHTML('beforeend', '<p>' + reason + '</p>')
    option('Retry siege ' + game.wave, 'undo', retry, 'gold')
    if (!relaxed)
      option('Retry in Relaxed', 'shield', () => {
        setMode(true)
        retry()
      })
    option('Main menu', 'tower', title)
    return
  }
  honors++
  if (game.wave === 9) forget()
  else save()
  try {
    localStorage.stonebound = honors
  } catch {}
  if (game.wave === 9) {
    modal('Willowford stands', 'All nine sieges held')
    report()
    panel.insertAdjacentHTML('beforeend', '<p>' + honors + ' honors earned across campaigns.</p>')
    option('Play again', 'sword', start, 'gold')
    option('Main menu', 'tower', title)
    return
  }
  rewardMenu()
}
function rewardMenu() {
  modal('Choose a reward', 'Siege ' + game.wave + ' held · +1 honor')
  report()
  const next = game.wave % 2 === 0 ? realms[(game.realm + 1) % 5] : realms[game.realm]
  panel.insertAdjacentHTML(
    'beforeend',
    '<div class="nextStop">Next · ' + next + ' · Siege ' + (game.wave + 1) + ' of 9</div>',
  )
  for (const id of game.offer()) {
    const [name, desc, key] = upgrades[id]
    option(
      name,
      key,
      () => {
        if (!game.accept(id)) return
        save()
        enter()
      },
      '',
      desc,
    )
  }
  option('Save for later', 'tower', title)
}
function event(kind, data) {
  V.react(kind, data)
  if (kind === 'map' || kind === 'build') V.showWalls(game)
  if (kind === 'phase') phase()
  if (kind === 'end') end(data)
  if (kind === 'destroy' || kind === 'crack') sound(119, 0.39, 0.2)
  if (kind === 'fire') sound(164, 0.26, 0.12)
  if (kind === 'build') sound(224, 0.11)
  if (kind === 'shield') tip('Three hits · +1 shield', 2300)
  if (kind === 'chain' && !$('#tip').textContent.includes('+1 shield'))
    tip(data + ' in a row · Skills recharge faster', 1550)
  if (kind === 'wound') {
    $('#hp').animate?.([{ background: '#a4412d' }, { background: '#25372f' }], { duration: 480 })
    tip('Keep hit! Use Mend on the gap.')
  }
  if (kind === 'crack' && data.broken && !game.secure) tip('Breach! Use Mend on the gold gap', 1900)
}
function phase() {
  state.aim = null
  state.cell = null
  state.cast = -1
  state.manual = false
  state.weapon = 0
  rotation = 0
  pattern = 4
  fast = false
  fit = false
  resume()

  controls()
  V.center(game.phase === 'battle' ? 'combat' : game.phase)
  if (state.tutorial) {
    tip('')
    showLesson()
  } else if (game.phase === 'battle') {
    if (game.realm === 0) V.river()
    tip('')
  } else if (document.body.dataset.controls && game.wave === 1) {
    tip(
      document.body.dataset.controls === 'pad'
        ? 'Left stick to aim · Bottom to select · Shoulders to cycle'
        : 'Arrows to aim · Space to select · Q/E to cycle · C to use',
      3900,
    )
  } else if (game.phase === 'build' && game.wave === 2)
    tip(relaxed ? 'Relaxed · Build at your own pace' : '45s from the first stone', 2600)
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
    state.manual = false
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
// A tap arms an ability for a second tap on the field. A drag from the
// same control previews its radius and resolves on release, above the thumb.
function dragAbility(button, index) {
  if (state.tutorial) return
  let down = null,
    suppress = false
  button.style.touchAction = 'none'
  button.addEventListener(
    'click',
    (e) => {
      if (suppress) {
        e.stopImmediatePropagation()
        suppress = false
      }
    },
    true,
  )
  button.onpointerdown = (e) => {
    if (!e.isPrimary || paused || button.disabled || e.button !== 0) return
    down = { x: e.clientX, y: e.clientY, id: e.pointerId }
    suppress = false
    button.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!down || down.id !== e.pointerId || paused) return
    const x = e.clientX,
      y = e.clientY
    if (!suppress && Math.hypot(x - down.x, y - down.y) < 12) return
    suppress = true
    const rect = $('#bottom').getBoundingClientRect()
    const overBar = x >= rect.left && x <= rect.right && y >= rect.top
    const offset = e.pointerType === 'touch' ? 36 : 0
    const inside =
      !overBar &&
      x > 0 &&
      x < innerWidth &&
      y >= $('header').getBoundingClientRect().bottom + offset &&
      y < innerHeight
    state.aim = inside ? { x, y: y - offset, index } : null
    button.classList.toggle('aiming', inside)
    $('#instruction').textContent = inside
      ? 'Release to use ' + abilities[index].name + ' · Return to cancel'
      : 'Release to cancel'
  }
  function stop() {
    down = null
    state.aim = null
    button.classList.remove('aiming')
    previous = ''
    if (game.phase === 'battle' && !home) update()
  }
  button.onpointermove = move
  button.onpointerup = (e) => {
    if (!down || down.id !== e.pointerId) return
    move(e)
    const aim = state.aim
    stop()
    if (suppress && aim && !paused && !home && game.phase === 'battle' && !game.cool[index]) {
      state.cast = index
      select(aim.x, aim.y)
      if (state.cast === index) {
        state.cast = -1
        controls()
      }
    }
  }
  button.onpointercancel = button.onlostpointercapture = () => {
    if (down) stop()
  }
}
function quickBuild(ids) {
  if (!game.build(ids)) {
    tip('Need more stone · Undo a wall first')
    return
  }
  state.cell = null
  state.manual = false
  tip('')
  controls()
}
function claim(n) {
  const plan = game.outpost(n)
  if (!plan.length || !game.build(plan)) return
  state.cell = null
  state.manual = false
  const site = sites[n]
  tip(site.name + ' · ' + site.perk)
  controls()
}
function outposts() {
  modal('Enclose an outpost', game.supply + ' stones left')
  for (const [n, site] of sites.entries()) {
    const cost = game.outpost(n).length
    const label = game.has(n) ? 'Held' : cost ? cost + ' stone' : 'Unavailable'
    const slot = option(
      site.name + ' · ' + label,
      site.icon,
      () => {
        resume()
        claim(n)
      },
      '',
      site.perk,
    )
    slot.disabled = !cost
  }
  option('Back', 'undo', resume)
}
function undoWall() {
  if (state.cell === null) game.rollback()
  state.cell = null
  state.manual = false
  tip('')
  controls()
}
function chooseGun(n) {
  state.weapon = n
  const arm = arms[n]
  tip(arm.name + ' · ' + arm.desc + ' · Range ' + (arm.range + game.reach))
  controls()
}
function controlsBuild(hint) {
  const selected = state.cell != null,
    gaps = game.gaps()
  const stock = icon('stone') + '<strong>' + game.supply + '</strong>'
  if (state.manual) {
    hint(
      stock + (selected ? (state.valid ? 'Build here?' : 'Blocked · Try another spot') : 'Tap empty ground'),
    )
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
      'Single',
      'hammer',
      () => {
        pattern = 5
        controls()
      },
      pattern === 5 ? 'on' : '',
    )
    tool('Back', 'undo', () => {
      state.cell = null
      state.manual = false
      controls()
    })
    tool('Build', 'check', commit, 'gold').disabled = !state.valid
    return
  }
  const repair = !game.secure
  const room = game.can(gaps)
  hint(
    stock +
      (repair
        ? room
          ? repairPrompt()
          : 'Undo to free stone'
        : game.final
          ? 'Gate sealed'
          : 'Sealed · Ready for guns'),
  )
  if (game.secure && !game.final)
    tool('Outposts', 'mill', outposts).disabled = sites.every((_, n) => !game.outpost(n).length)
  tool('Walls', 'stone', () => {
    state.manual = true
    pattern = game.supply > 1 ? 4 : 5
    rotation = 0
    controls()
  }).disabled = !game.supply
  tool('Undo', 'undo', undoWall).disabled = !game.undo.length
  const main = tool(
    repair ? 'Repair all' : game.final ? 'Secure' : 'Deploy',
    repair ? 'hammer' : 'next',
    repair ? () => quickBuild(gaps) : () => game.arm(),
    'gold',
  )
  main.disabled = repair && !room
}
function armPrompt() {
  return (
    icon('ball') +
    '<strong>' +
    game.stock +
    '</strong>' +
    deviceHint('Tap a blue + to place', 'Space on + · V for auto', 'Bottom on + · Top for auto')
  )
}
function repairPrompt() {
  return deviceHint('Tap a gap or repair all', 'Space on gap · V for all', 'Bottom on gap · Top for all')
}
function controlsArm(hint) {
  if (game.stock) {
    hint(armPrompt())
    for (let n = 0; n < (honors >= 3 ? 4 : 3); n++)
      tool(arms[n].name, arms[n].icon, () => chooseGun(n), n === state.weapon ? 'on' : '')
  } else hint('Guns ready · They fire automatically')
  tool('Undo', 'undo', () => {
    game.recall()
    tip('')
    controls()
  }).disabled = !game.deployed.length
  tool(
    game.stock ? 'Auto fight' : 'Fight',
    'sword',
    () => {
      game.reserves(state.weapon)
      game.fight()
    },
    'gold',
  )
}
function controls() {
  preview()
  footer.replaceChildren()
  const build = game.phase === 'build',
    arm = game.phase === 'arm'
  const fighting = game.phase === 'battle' && !state.tutorial
  $('#goal').hidden = !fighting
  document.body.dataset.phase = game.phase
  if (state.tutorial) {
    coach()
    previous = ''
    update()
    return
  }
  const hint = (msg) => ($('#instruction').innerHTML = msg)
  if (fighting) $('#instruction').textContent = ''
  if (build) controlsBuild(hint)
  else if (arm) controlsArm(hint)
  else {
    const fire = tool('Fire', 'target', () => fireAt(game.priority()), 'gold')
    fire.id = 'fire'
    fire.append(document.createElement('em'))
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
      dragAbility(el, i)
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
  coach()
  update()
}
function fireAt(enemy) {
  if (!enemy) {
    tip('Watch for the next attack', 950)
    return
  }
  if (state.cast !== -1) {
    state.cast = -1
    controls()
  }
  if (game.command(enemy)) {
    sound(95, 0.25, 0.16)
    if (game.manualShots === 1) tip('')
  } else if (enemy.hp > 0) tip('Focusing fire · ' + enemies[enemy.type], 850)
  update()
}
function deviceHint(touch, keys, pad) {
  return document.body.dataset.controls === 'pad'
    ? pad
    : document.body.dataset.controls === 'keys'
      ? keys
      : touch
}
function update() {
  const t = game.phase === 'battle' || (game.phase === 'build' && !game.calm && game.started && game.wave > 1)
  const status = state.tutorial ? '' : t ? Math.ceil(game.time) + 's' : ''
  const sig = [
    status,
    game.hp,
    game.phase,
    game.lock?.type,
    game.kills,
    game.hits,
    Math.ceil(game.reload * 10),
    game.units.length,
    ...game.cool.map(Math.ceil),
  ].join('/')
  if (previous === sig) return
  previous = sig
  $('#region').textContent = state.tutorial
    ? 'Learn · ' + (state.step + 1) + '/3'
    : realms[game.realm] + ' · ' + game.wave + '/9'
  $('#phase').textContent = { build: 'Fortify', arm: 'Deploy', battle: 'Defend' }[game.phase] || ''
  const progress = state.tutorial ? state.step : { build: 0, arm: 1, battle: 2 }[game.phase]
  for (const [n, dot] of [...$('#steps').children].entries())
    dot.className = n === progress ? 'current' : n < progress ? 'complete' : ''
  $('#timer').textContent = status
  $('#timer').style.setProperty(
    '--time',
    Math.max(0, (100 * game.time) / (game.phase === 'battle' ? game.duration : 45)) + '%',
  )
  $('#timer').classList.toggle('low', t && game.time < 11)
  if ($('#hp').dataset.value !== String(game.hp)) {
    $('#hp').dataset.value = game.hp
    $('#hp').setAttribute('aria-label', game.hp + ' shields')
    $('#hp').classList.toggle('low', game.hp <= 2)
    $('#hp').innerHTML = icon('shield') + '<span>' + game.hp + '<small>Shields</small></span>'
  }
  if (game.phase === 'battle' && !state.tutorial) {
    const fire = $('#fire')
    fire.disabled = game.reload > 0 || !game.units.length
    fire.querySelector('em').textContent = game.reload > 0 ? Math.ceil(game.reload) + 's' : ''
    fire.style.setProperty('--ready', 100 * (1 - game.reload / game.reloadTime) + '%')
    const goal = $('#goal')
    for (const [index, dot] of [...goal.querySelectorAll('i')].entries())
      dot.classList.toggle('filled', game.hits > index)
    goal.classList.toggle('won', game.hits >= 3)
    const goalText = game.hits >= 3 ? 'Earned' : 'Land 3 hits'
    if (goal.firstElementChild.textContent !== goalText) goal.firstElementChild.textContent = goalText
    goal.setAttribute(
      'aria-label',
      game.hits >= 3 ? 'Extra shield earned' : game.hits + ' of 3 hits for a shield',
    )
    if (!state.aim) {
      const message =
        state.cast >= 0
          ? [
              deviceHint('Tap a group to bombard', 'Space to bombard', 'Bottom to bombard'),
              deviceHint('Tap ground to slow foes', 'Space for tar', 'Bottom for tar'),
              deviceHint('Tap a gold gap to mend', 'Space to repair', 'Bottom to repair'),
            ][state.cast]
          : game.lock
            ? 'Focus · ' + enemies[game.lock.type] + ' · +1 damage'
            : game.units.length
              ? deviceHint('Tap an enemy to fire', 'V to fire', 'Top button to fire')
              : 'Watch for raiders'
      if ($('#instruction').textContent !== message) $('#instruction').textContent = message
    }
    abilities.forEach((a, i) => {
      let el = $('#ability' + i)
      el.disabled = game.cool[i] > 0
      el.style.setProperty('--ready', 100 * (1 - game.cool[i] / a.delay) + '%')
      el.querySelector('em').textContent = el.disabled ? Math.ceil(game.cool[i]) : ''
    })
  }
}
function select(x, y) {
  if (paused || home) return
  const p = V.unproject(x, y)
  let u = Math.round(p.x),
    v = Math.round(p.z)
  if (state.tutorial) {
    const target = targetLesson()
    if (state.volley || !target) return
    if (Math.hypot(x - target[0], y - target[1]) < (state.step === 0 ? Math.max(60, V.hitSize(0) * 1.3) : 55))
      enactLesson()
    else {
      showLesson()
      tip('Follow the gold ring or press ' + lessons[state.step][3], 1650)
    }
    return
  }
  if (game.phase !== 'battle') {
    const build = game.phase === 'build'
    if (!build && !game.stock) {
      tip('All guns placed · Press Fight')
      return
    }
    const cell = tile(u, v)
    const onBoard = Math.max(Math.abs(u), Math.abs(v)) <= R
    if (build && state.manual) {
      if (onBoard) chooseCell(cell)
      else tip('Choose a tile on the island')
      return
    }
    // Screen-space hit testing matches the marks, including tiles behind the keep.
    const options = build ? game.gaps() : game.held
    let best = null,
      near = 32
    for (const i of options) {
      if (!build && !game.available(i)) continue
      const [cx, cy] = V.screen(X(i), Z(i))
      const d = Math.hypot(x - cx, y - cy)
      if (d < near) {
        best = i
        near = d
      }
    }
    if (
      best === null &&
      onBoard &&
      (build ? options.includes(cell) : options.has(cell) && game.available(cell))
    )
      best = cell
    if (!build) {
      if (best != null && game.deploy(best, state.weapon)) {
        state.cell = null
        tip(arms[state.weapon].name + ' placed')
        controls()
      } else tip('Tap a blue + or use Auto fight')
      return
    }
    if (best !== null) return quickBuild(game.gaps(best))
    const label = V.indicators.find((t) => t.site != null && Math.abs(t.x - x) < 40 && Math.abs(t.y - y) < 21)
    const index = label?.site ?? sites.findIndex((site) => site.id === cell && onBoard)
    if (index >= 0) {
      if (game.has(index)) return tip(sites[index].perk)
      if (!game.secure) return tip('Seal the gate first')
      return outposts()
    }
    if (!game.secure) {
      tip('Tap a gold gap or use Repair all')
      return
    }
    if (onBoard && game.available(cell)) {
      state.manual = true
      pattern = game.supply >= 2 ? 4 : 5
      rotation = 0
      chooseCell(cell)
    } else tip('Use Outposts to expand or Deploy to continue')
    return
  }
  let enemy = null,
    near = 35
  for (const t of V.indicators) {
    if (!t.unit) continue
    const [sx, sy] = V.screen(t.unit.x, t.unit.z, 1)
    // Keep a thumb-sized target when zoomed out. At close zoom include the hull
    // and the full ram rather than just the center of the sprite.
    const radius = V.hitSize(t.unit.type)
    const d = Math.min((35 * Math.hypot(sx - x, sy - y)) / radius, Math.hypot(t.x - x, t.y - y))
    if (d < near) {
      enemy = t.unit
      near = d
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
    if (enemy) fireAt(enemy)
    else {
      game.lock = null
      update()
    }
  }
}
const pointers = new Map()
let drag = false
function pair() {
  const [[x, y], [a, b]] = [...pointers.values()]
  return [(x + a) * 0.5, (y + b) * 0.5, Math.hypot(a - x, b - y)]
}
canvas.onpointerdown = (e) => {
  if (home || paused || state.aim) return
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
  if (state.tutorial && !fit) showLesson()
  else V.center(fit ? 'fit' : game.phase === 'battle' ? 'combat' : game.phase)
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

$('#mode').onclick = modeMenu
$('#goal b').innerHTML = '+1' + icon('shield')
$('#tutorial').onclick = () => train()
$('#exitLesson').onclick = leaveLesson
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
    else if (home) resume()
    else if ($('#panel .reference')) pauseMenu()
    else if (!state.tutorial || game.stock !== 0 || game.phase !== 'arm') {
      if (!home && ['build', 'arm', 'battle'].includes(game.phase)) resume()
    }
  }
})
const pollControls = controller({
  ready: enableSound,
  changed() {
    if (home || paused) return
    if (state.tutorial) coach()
    else if (game.phase === 'battle') {
      previous = ''
      update()
    } else if (game.phase === 'arm' && game.stock) $('#instruction').innerHTML = armPrompt()
    else if (game.phase === 'build' && !game.secure && !state.manual && game.can(game.gaps()))
      $('#instruction').innerHTML = icon('stone') + '<strong>' + game.supply + '</strong>' + repairPrompt()
  },
  select,
  clearLock() {
    game.lock = null
    update()
  },
  anchor() {
    if (state.tutorial) return targetLesson() || [innerWidth / 2, innerHeight / 2]
    if (game.phase === 'battle') {
      const u = game.priority()
      if (u) return V.screen(u.x, u.z, 1)
    } else if (game.phase === 'arm') {
      const i = [tile(2, 1), ...game.held].find((i) => game.held.has(i) && game.available(i))
      if (i != null) return V.screen(X(i), Z(i))
    } else {
      const i = [...game.breaches].find((i) => !game.walls.has(i))
      if (i != null) return V.screen(X(i), Z(i))
    }
    return V.screen(0, 0)
  },
  pause() {
    if (!paused) return pause()
    if ($('#panel button')?.textContent === 'Resume') resume()
  },
  back: resume,
  pan(x, y) {
    fit = false
    V.pan(V.unproject(x, y), V.unproject(0, 0))
  },
  zoom(amount, x, y) {
    fit = false
    V.zoomMap(amount, x, y)
  },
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
  pollControls(game, state, home, paused, dt, now)
  if (!paused && !home) {
    const waiting = state.tutorial && !state.volley
    acc = waiting
      ? 0
      : acc + dt * (game.phase === 'battle' && (state.cast >= 0 || state.aim) ? 0.27 : fast ? 2 : 1)
    while (acc >= 1 / 30 && !paused) {
      game.step(1 / 30)
      acc -= 1 / 30
    }
    if (state.tutorial && state.volley && game.time <= game.duration - 1.75 && !paused) nextLesson()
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
