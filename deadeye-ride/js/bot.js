// bot.js: a hand that plays the ride, for the test and for filming it. late: how close it lets things come.
export function createBot(g, { late = 0.2, sharp = 1 } = {}) {
  const { P, act, debug: d } = g, done = new WeakSet();
  return () => {
    if (g.G.state !== 'play' || g.G.firing) return; const V = 32.2, R = 6.2;
    for (const o of d.things) { const eta = o.roof ? (o.z - P.z) / R : (o.z - d.Z()) / V; if (done.has(o) || eta < 0) continue; if (o.kind === 'low' && eta < 0.30) { done.add(o); act.jump(); } if (o.kind === 'high' && eta < 0.26) { done.add(o); act.slide(); } if (o.kind === 'left' && eta < 0.8) P.tx = Math.min(P.tx, -0.8); if (o.kind === 'right' && eta < 0.8) P.tx = Math.max(P.tx, 0.8); }
    const c = d.cars.find((q) => q.loose === 1); if (c && c.b - P.z < 0.9 && !P.air) act.jump();
    for (const b of d.balls) { if (b.st !== 'in' || done.has(b) || Math.abs(b.x - P.x) > 0.6) continue; if ((1 - b.t / b.len) * b.len < late && Math.random() < sharp) { done.add(b); const w = d.things.find((o) => /left|right/.test(o.kind) && Math.abs(o.z - d.Z()) < 40); const l = d.things.some((o) => o.kind === 'low' && o.z - P.z > 0 && o.z - P.z < 4); if (l) act.jump(); else if (w || P.air) act.slide(); else act.roll(P.x > 0.3 ? 1 : P.x < -0.3 ? -1 : Math.random() < 0.5 ? -1 : 1); } }
    for (const f of d.foes) if (f.kind === 'roof' && f.st !== 'shot' && f.z < 2.0 && f.z > 0 && !done.has(f)) { done.add(f); if (Math.abs(f.x - P.x) < 0.9) act.slide(); }
    const J = d.J; if (J && J.shot && !done.has(J.shot) && J.shot.t > 0.12) { done.add(J.shot); J.shot.high ? act.slide() : act.jump(); }
  };
}
