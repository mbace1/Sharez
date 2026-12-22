// times.js — the best run on each route, kept in this browser. One record per
// route: { t, splits: { checkpointId: seconds }, taken }. Storage can be blocked
// or hold rubbish; either way the game plays on and there is just no best yet.

const KEY = 'dustwake-best-';
const good = (t) => Number.isFinite(t) && t > 0;

export function loadBest(routeId) {
  try {
    const r = JSON.parse(localStorage.getItem(KEY + routeId));
    if (!r || !good(r.t)) return null;
    const splits = {};
    for (const [k, v] of Object.entries(r.splits || {})) if (good(v)) splits[k] = v;
    return { t: r.t, splits, taken: r.taken | 0 };
  } catch { return null; }
}

/** keep a finished run if it beats the record; says whether it did, and what the record was before */
export function saveBest(routeId, run) {
  const old = loadBest(routeId), isBest = !old || run.t < old.t;
  if (isBest) try { localStorage.setItem(KEY + routeId, JSON.stringify({ t: +run.t.toFixed(3), splits: run.splits, taken: run.taken })); } catch {}
  return { old, isBest };
}

/** 161.35 -> "2:41.35" */
export function clock(t, digits = 2) {
  const k = 10 ** digits, n = Math.floor(t * k + 1e-6), m = Math.floor(n / (60 * k)), s = (n - m * 60 * k) / k;
  return `${m}:${s.toFixed(digits).padStart(digits + 3, '0')}`;
}
/** a difference against the best: "-1.2" is ahead of it */
export const delta = (d) => `${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`;
