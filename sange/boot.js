// Keep the title menu inaccessible until its real controls and renderer exist.
const canvas = document.getElementById('c');
const menu = document.getElementById('title');
const overlay = document.createElement('section');
overlay.className = 'sange-boot';
overlay.setAttribute('aria-live', 'polite');
overlay.innerHTML = `<div class="sange-boot-panel">
  <p aria-hidden="true">散<span>華</span></p>
  <h2 tabindex="-1">Entering the grey wood…</h2>
  <div class="sange-boot-detail">Preparing the clearing.</div>
  <div class="sange-boot-actions" hidden>
    <a class="sange-boot-retry">Retry</a><a class="sange-boot-light">Try lighter 3D</a>
  </div>
</div>`;
document.body.append(overlay);
const heading = overlay.querySelector('h2');
const detail = overlay.querySelector('.sange-boot-detail');
const actions = overlay.querySelector('.sange-boot-actions');
const retry = overlay.querySelector('.sange-boot-retry');
const lighter = overlay.querySelector('.sange-boot-light');
retry.href = location.href;
retry.addEventListener('click', e => { e.preventDefault(); location.reload(); });
const low = new URL(location.href);
low.searchParams.set('graphics', 'compatible');
lighter.href = low.href;
const lightweight = new URL(location.href).searchParams.get('graphics') === 'compatible';
lighter.hidden = lightweight;
const quality = document.createElement('a');
quality.className = 'sange-quality';
quality.textContent = lightweight ? 'Graphics: Light 3D' : 'Graphics: Standard';
quality.title = lightweight ? 'Switch to standard graphics' : 'Switch to lighter 3D graphics';
const alternative = new URL(low);
if (lightweight) alternative.searchParams.delete('graphics');
quality.href = alternative.href;
quality.addEventListener('pointerdown', e => e.stopPropagation());
menu.append(quality);
const panels = [menu, document.getElementById('pause'), document.getElementById('over'), document.getElementById('boons')].filter(Boolean);
const focusPanels = () => {
  for (const p of panels) p.inert = !overlay.hidden || p.classList.contains('hide');
};
const watcher = new MutationObserver(focusPanels);
for (const p of panels) watcher.observe(p, { attributes:true, attributeFilter:['class'] });
focusPanels();
document.addEventListener('keydown', e => {
  if (overlay.hidden) {
    const s = window.__sange?.s;
    if (s && (s.mode!=='play' || s.paused) && (['Tab','Shift','Alt','Control','Meta'].includes(e.key) ||
      (['Enter',' '].includes(e.key) && e.target.closest?.('button,a,input,select,textarea')))) {
      // Let the browser move focus or activate the chosen button normally.
      // The game must not interpret this as "any key" starting a round.
      e.stopImmediatePropagation();
    }
    return;
  }
  if (e.key !== 'Tab' && !(e.key === 'Enter' && overlay.contains(e.target) && e.target.matches('a'))) {
    e.preventDefault();
  }
  e.stopImmediatePropagation();
}, true);
let lost = false, loaded = false, timeout;
function show(title, info, recover) {
  overlay.hidden = false; focusPanels();
  heading.textContent = title;
  detail.textContent = info;
  actions.hidden = !recover;
  if (recover) heading.focus({preventScroll:true});
}
function finish() {
  clearTimeout(timeout);
  overlay.hidden = true;
  focusPanels();
}
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  lost = true;
  menu.inert = true;
  // Three rebuilds targets on restore. Keep the current fight and resume
  // through the normal pause menu, rather than resetting its wave or foes.
  if (window.__sange?.s.mode === 'play') window.__sange.setPause(true);
  show('The picture was interrupted', 'Waiting for the 3D renderer to come back.', true);
});
canvas.addEventListener('webglcontextrestored', () => {
  lost = false;
  if (loaded) requestAnimationFrame(() => { if (!lost) finish(); });
});
timeout = setTimeout(() => {
  if (!loaded && !lost) show('Still entering the wood…', 'The game is taking longer to load.', true);
}, 8000);
try {
  await import('./main.js?v=8');
  loaded = true;
  if (!lost) finish();
} catch (error) {
  clearTimeout(timeout);
  console.warn('Sange could not start', error);
  show('Could not start Sange', /webgl|context/i.test(String(error)) ?
    'This browser could not start the 3D renderer.' : 'The game did not finish loading. Retry to load it again.', true);
}
