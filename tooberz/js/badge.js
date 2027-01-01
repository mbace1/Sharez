// a new badge comes in from the top, stays long enough to be read, and goes. Three at a time at most
const HOLD = 3800, AT_ONCE = 3, line = []; let root = null, up = 0;
function next() {
  if (!line.length || up >= AT_ONCE) return; const b = line.shift(), e = document.createElement('div'); up++; e.className = 'badge-new'; e.innerHTML = `${b.art}<p><small>New badge</small><b>${b.name}</b><span>${b.say}</span></p>`; root.append(e);
  setTimeout(() => { e.classList.add('off'); setTimeout(() => { e.remove(); up--; next(); }, 350); }, HOLD);
}
/** wait: milliseconds, for when there is something bigger to read first */
export function show(b, wait = 0) { if (!root) { root = document.createElement('div'); root.id = 'badges-new'; root.setAttribute('role', 'status'); document.body.append(root); } if (wait) setTimeout(() => show(b), wait); else { line.push(b); next(); } }
