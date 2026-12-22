// menu.js — a column of buttons that a pad and the keys can walk as well as a
// finger. The one marked .sel is what A, SPACE or ENTER presses.

export function createMenu(actions) {
  const ids = Object.keys(actions), els = ids.map((id) => document.getElementById(id));
  let i = 0;
  const show = () => els.forEach((e, k) => e.classList.toggle('sel', k === i));
  return {
    actions,
    reset() { i = 0; show(); },
    /** once a frame while it is up: true if it pressed something */
    step(inp) {
      const d = inp.navY || inp.navX;
      if (d) { i = (i + d + els.length) % els.length; show(); }
      if (!inp.ok) return false;
      actions[ids[i]](); return true;
    },
  };
}
