// Alternate input for the same buttons, selection ray and placement rules as touch.
// Poll while paused as well, so menus and the field guide are usable without a mouse.
const keys = {
  Space: 0,
  KeyZ: 0,
  KeyX: 1,
  KeyC: 2,
  KeyV: 3,
  KeyQ: 4,
  KeyE: 5,
  Minus: 6,
  Equal: 7,
  KeyF: 8,
  Enter: 9,
  KeyR: 10,
  ArrowUp: 12,
  ArrowDown: 13,
  ArrowLeft: 14,
  ArrowRight: 15,
}
const axis = (n) => (Math.sign(n) * Math.max(0, Math.abs(n) - 0.21)) / 0.79
const clamp = (v, l, r) => Math.max(l, Math.min(v, r))
const $ = (s) => document.querySelector(s)
const enabled = (s) =>
  [...document.querySelectorAll(s)].filter((b) => !b.disabled && b.getClientRects().length)
export function controller(dispatch) {
  const marker = $('#pointer'),
    held = new Set(),
    pending = new Set()
  let source = '',
    previous = [],
    focus = null,
    phase = '',
    x = 0,
    y = 0,
    lastMove = 0,
    repeat = 0
  const clear = () => {
    focus?.classList.remove('padFocus')
    focus = null
    marker.hidden = true
    source = ''
    phase = ''
    document.body.removeAttribute('data-controls')
  }
  window.addEventListener('keydown', (e) => {
    if (['KeyD', 'KeyS', 'KeyA', 'KeyW'].includes(e.code)) {
      source = 'keys'
      held.add(e.code)
      return
    }
    const k = keys[e.code]
    if (k === undefined || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    if (!e.repeat) pending.add(k)
    held.add(k)
  })
  window.addEventListener('keyup', (e) => held.delete(keys[e.code] ?? e.code))
  window.addEventListener('pointerdown', clear, true)
  window.addEventListener('blur', () => {
    held.clear()
    pending.clear()
    clear()
  })
  function light(b) {
    if (b === focus) return
    focus?.classList.remove('padFocus')
    focus = b
    focus?.classList.add('padFocus')
    if (b?.closest('#panel') && $('#panel').querySelectorAll('button').length > 2)
      b.scrollIntoView({ block: 'nearest' })
  }
  function step(arr, d) {
    if (!arr.length) return
    const index = arr.indexOf(focus)
    light(arr[index < 0 ? (d < 0 ? arr.length - 1 : 0) : (index + d + arr.length) % arr.length])
  }
  function command(b) {
    if (!b || b.disabled) return
    b.click()
    if (!focus?.isConnected) light(null)
  }
  return function poll(g, state, home, paused, dt, now) {
    let pad
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard')
    } catch {}
    const a = pad?.axes || [],
      sticks = [0, 1, 2, 3].map((i) => axis(a[i] || 0))
    const buttons = Array.from({ length: 16 }, (_, i) => !!pad?.buttons[i]?.pressed)
    const hit = (i) => pending.has(i) || (buttons[i] && !previous[i])
    const down = (i) => held.has(i) || buttons[i]
    if (pending.size) source = 'keys'
    else if (buttons.some((v, i) => v && !previous[i]) || sticks.some((v) => Math.abs(v) > 0.32))
      source = 'pad'
    const finish = () => {
      previous = buttons
      pending.clear()
    }
    if (!source || (source === 'pad' && !pad)) {
      if (source) clear()
      return finish()
    }
    if (document.body.dataset.controls !== source) dispatch.ready()
    document.body.dataset.controls = source
    const menu = home || paused
    const u = sticks[0] + Number(down(15)) - Number(down(14)),
      v = sticks[1] + Number(down(13)) - Number(down(12))
    if (hit(9) && !home) {
      dispatch.pause()
      return finish()
    }
    if (menu) {
      marker.hidden = true
      phase = ''
      const list = enabled(paused ? '#panel button' : '.menu button')
      if (!list.includes(focus)) light(list[0])
      const move = Math.abs(v) > 0.42 ? Math.sign(v) : Math.abs(u) > 0.42 ? Math.sign(u) : 0
      const edge = Number(hit(13) || hit(15)) - Number(hit(12) || hit(14))
      if (edge || (move && (lastMove !== move || now > repeat))) {
        if (paused && $('#panel .guideEntry') && (edge || Math.abs(v) > 0.42)) {
          const panel = $('#panel'),
            dir = edge || Math.sign(v)
          panel.scrollTop += dir * 96
          if (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2) light(list.at(-1))
          if (panel.scrollTop === 0) light(list[0])
        } else step(list, edge || move)
        repeat = now + (lastMove === move ? 154 : 350)
      }
      lastMove = move
      if (hit(0) || hit(9)) command(focus)
      else if (hit(1) && paused) {
        const back = list.find((b) => ['Back', 'Resume', 'Continue playing'].includes(b.textContent.trim()))
        if (back) command(back)
        else if (home) dispatch.back()
      }
      return finish()
    }
    const nextPhase = [g.phase, g.wave, state.step, innerWidth, innerHeight].join(':')
    if (nextPhase !== phase) {
      phase = nextPhase
      ;[x, y] = dispatch.anchor()
      light(null)
    }
    if (state.tutorial) {
      marker.hidden = true
      if (hit(0) || hit(3)) command($('#assist'))
      if (hit(1)) command($('#exitLesson'))
      return finish()
    }
    marker.hidden = false
    const bar = $('#bottom').getBoundingClientRect(),
      vertical = bar.width < 199
    const speed = clamp(innerHeight * 0.77, 275, 620) * dt
    x = clamp(x + u * speed, 12, vertical ? bar.left - 8 : innerWidth - 12)
    y = clamp(
      y + v * speed,
      $('header').getBoundingClientRect().bottom + 3,
      vertical ? innerHeight - 10 : bar.top - 4,
    )
    marker.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    const dx = sticks[2] + Number(held.has('KeyD')) - Number(held.has('KeyA'))
    const dy = sticks[3] + Number(held.has('KeyS')) - Number(held.has('KeyW'))
    if (dx || dy) dispatch.pan(dx * speed, dy * speed)
    if (down(6) !== down(7)) dispatch.zoom(Math.exp((down(7) ? 1 : -1) * dt * 1.35), x, y)
    if (hit(8)) command($('#overview'))
    if (hit(10)) command($('#turn'))
    const tray = enabled('footer button')
    if (focus && !tray.includes(focus)) light(null)
    if (hit(5) || hit(4)) step(tray, hit(5) ? 1 : -1)
    const guided = $('footer button.guided')
    if (guided) light(guided)
    if (hit(1)) {
      const cancel =
        g.phase === 'battle'
          ? state.cast < 0
            ? null
            : $('#ability' + state.cast)
          : state.cell != null
            ? $('footer button:nth-last-child(2)')
            : null
      if (cancel) command(cancel)
      else if (g.phase === 'battle') dispatch.clearLock()
      light(null)
    } else if (hit(0)) {
      if (guided) command(guided)
      else dispatch.select(x, y)
    } else if (hit(2)) command(focus || tray[0])
    else if (hit(3)) command(guided || $('footer button:last-child'))
    finish()
  }
}
