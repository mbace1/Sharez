// WORDS FOR THE CARDS: the one thing a player in the canyon has to know about a rim, a cord or a
// toy, and how worn what they are holding is. It reads the sim and never writes to it. One place,
// so the card alone, the couch and the flat renderer can never say different things.
import { HOLD } from './scuffle.js?v=60';
import { PLUNGE } from './plunger.js?v=60';
import { BUN, FIZZ } from './tour-toys.js?v=60';

const FISH = 7;                   // m off at which a toy adrift is worth a word

// LAST ONE AFLOAT: whoever is out has a throwing arm and nothing else
export const bankWord = (sim, t) => sim.phase !== 'run' || t.bot ? 'OUT' : t.bank.cool > 0 ? 'RELOADING' : t.bank.at.ok ? 'THROW!' : 'TOO FAR';
/** metres from this one to the arch that is next to take somebody, or -1 when there is none */
export const toArch = (sim, t) => sim.last?.arch && !t.finished ? Math.max(0, Math.ceil(sim.last.arch.s - t.s)) : -1;
/** it would be this one, right now */
export const inDanger = (sim, t) => !!sim.last && sim.phase === 'run' && sim.last.danger === t.id;

/** somebody has a cord on them: who */
export const hooker = (sim, t) => sim.scuffle ? sim.tubers.find(o => o.line?.to === t) || null : null;

/** a toy these empty hands could have */
export function adrift(sim, t) {
  if (!sim.scuffle || t.item || t.line || t.rim || t.finished || t.bubbleT > 0) return null;
  const p = t.rider.translation(); let best = null, bd = FISH;
  for (const o of sim.toys) { if (o.by === t.id && o.age < 2) continue; const back = o.z - p.z; if (back > 2.5) continue; const d = Math.hypot(o.x - p.x, back); if (d < bd) { bd = d; best = o; } }
  return best;
}

/** what goes over everything else: hands on a rim, a cord. '' if there is nothing of the kind */
export function urgent(sim, t, short) {
  const S = sim.scuffle; if (!S || t.finished || t.bubbleT > 0) return '';
  if (t.rim) return 'CLIMB!';
  if (t.guest) return t.hopCool > 0 ? 'HANG ON!' : short ? 'HOP THEM OFF!' : 'HOP TO SHAKE THEM OFF!';
  if (t.grip || t.grippedBy) return '';
  if (t.bun) return t.bun.age < BUN.set ? short ? 'PADDLE TOGETHER!' : 'STUCK! PADDLE TOGETHER!' : t.bun.same ? 'HOP FIRST!' : short ? 'SAME WAY!' : 'PADDLE THE SAME WAY!';
  if (t.anvil) return t.anvil.phase === 'up' ? 'AIM WITH THE STICK!' : '';
  if (t.soakT > .3 && t.spray > 0) return short ? 'SOAKED! MOVE!' : "YOU'RE GETTING SOAKED! MOVE!";
  if (t.fizz) return t.fizz.phase === 'shake' ? 'SHAKE IT!' : short ? 'LEAN!' : 'LEAN TO STEER!';
  const c = t.line;
  if (c?.phase === 'stuck') {
    if (c.rock) return 'SWING!';
    if (S.ready(t)) return "YOU'RE TIPPY!";
    if (!c.to.seated) return 'REEL THEM IN!';
    return c.brace < PLUNGE.brace ? 'PULL AWAY!' : S.ready(c.to) && !S.shaky(t) && c.age >= PLUNGE.quick ? 'LET GO!' : c.age > PLUNGE.longest - .4 ? 'ARMS GOING!' : 'PULL...';
  }
  if (hooker(sim, t)) return t.hopCool > 0 ? 'HANG ON!' : 'HOP TO BREAK!';
  if (!t.seated) {
    const o = S.rim.near(t);
    if (t.robbed) return o && o.id !== t.robbed.by ? 'GRAB THEIR TUBE!' : t.robbed.sent && !o ? 'NEW TUBE!' : 'GET IT BACK!';
    if (o) return 'GRAB THEIR TUBE!';
  }
  return '';
}
/** and what only goes there when there is nothing better to say */
export const idle = (sim, t) => adrift(sim, t) ? 'FISH IT OUT!' : '';

/** how wound up a pull is, 0..1, or how far up a rim, for the bar on the card */
export const effort = t => t.bun ? Math.max(0, 1 - t.bun.age / BUN.last) : t.fizz?.phase === 'shake' ? 1 - t.fizz.T / FIZZ.shake : t.grip ? Math.min(1, t.grip.brace / HOLD.wound) : t.rim ? t.rim.k : t.line?.to ? Math.min(1, t.line.brace / PLUNGE.brace) : t.charge;

// What is left of it. A keeper wears down, so it gets a bar (and the squirt gun's water another);
// a bang is a few goes, so it gets a pip for each.
export function marks(it, hold) {
  if (it.wear === undefined) return hold ? '▮'.repeat(Math.ceil(it.uses / it.max * 4)) : '●'.repeat(Math.ceil(it.uses));
  const left = Math.max(.06, 1 - it.wear), pc = v => Math.round(v * 20) * 5 + '%';
  return `<i class="left ${left < .3 ? 'low' : left < .6 ? 'mid' : ''}"><u style="width:${pc(left)}"></u></i>` + (it.tank === undefined ? '' : `<i class="tank"><u style="width:${pc(it.tank)}"></u></i>`);
}
