// The radio play over the flight, played straight. Control is professional and has no idea;
// Finland is calm and gets no answer; then control only apologises; and when it is over the
// next one is cleared. CUES is when each piece is said, so the words on the card keep up
// with the voice, with the sound off too.
export const CUES = {
  line: { who: 'ru', t: 12.66, cues: [[0.25, "Missile, confirm heading."], [2.83, "Oh darn."], [4.38, "It's not responding."], [6.61, "Oh well."], [7.97, "Inform Finland..."], [9.7, "...that there's another missile coming."]] },
  sorry1: { who: 'ru', t: 4.11, cues: [[0.25, "Finland, this is control."], [3.29, "Sorry."]] },
  sorry4: { who: 'ru', t: 3.8, cues: [[0.25, "We are very sorry."], [2.08, "This is a recording."]] },
  sorryammo: { who: 'ru', t: 5.47, cues: [[0.25, "That was our ammunition."], [2.7, "No. Sorry. Keep the flowers."]] },
  sorrynato: { who: 'ru', t: 3.92, cues: [[0.25, "NATO, this is control."], [3.1, "Sorry."]] },
  sorryfish: { who: 'ru', t: 2.26, cues: [[0.25, "Sorry to the fisherman."]] },
  sorryswe: { who: 'ru', t: 6.18, cues: [[0.25, "Sweden, this is control."], [2.99, "You will be sorry. No. We are sorry."]] },
  sorrytwo: { who: 'ru', t: 2.59, cues: [[0.25, "There is another one. Sorry."]] },
  fi1: { who: 'fi', t: 5.93, cues: [[0.25, "Control, this is Finland."], [2.34, "Good afternoon."], [3.59, "You have a missile over Ladoga."]] },
  fi2: { who: 'fi', t: 3.19, cues: [[0.25, "Control, Finland."], [2.04, "Are you there?"]] },
  fi3: { who: 'fi', t: 4.51, cues: [[0.25, "Control, Finland."], [1.99, "There is no hurry."], [3.39, "We have coffee."]] },
  firain: { who: 'fi', t: 3.5, cues: [[0.25, "Control, Finland."], [1.99, "It is also raining."]] },
  fisnow: { who: 'fi', t: 4.09, cues: [[0.25, "Control, Finland."], [1.99, "Please tell it to dress warmly."]] },
  fiok: { who: 'fi', t: 1.27, cues: [[0.25, "It is okay."]] },
  finoted: { who: 'fi', t: 1.18, cues: [[0.25, "Noted."]] },
  clear7: { who: 'ru', t: 5.07, cues: [[0.25, "Missile Seven, this is control."], [3.15, "You are cleared for Europe."]] },
  clear8: { who: 'ru', t: 4.85, cues: [[0.25, "Missile Eight, this is control."], [2.93, "You are cleared for Europe."]] },
  clear9: { who: 'ru', t: 4.91, cues: [[0.25, "Missile Nine, this is control."], [2.99, "You are cleared for Europe."]] },
  clear10: { who: 'ru', t: 4.88, cues: [[0.25, "Missile Ten, this is control."], [2.96, "You are cleared for Europe."]] },
  clear11: { who: 'ru', t: 5.12, cues: [[0.25, "Missile Eleven, this is control."], [3.2, "You are cleared for Europe."]] },
  clear12: { who: 'ru', t: 4.75, cues: [[0.25, "Missile Twelve, this is control."], [2.83, "You are cleared for Europe."]] },
  clearmany: { who: 'ru', t: 4.51, cues: [[0.25, "Missile... whichever number."], [2.6, "You are cleared for Europe."]] },
  sorryshort: { who: 'ru', t: 1.05, cues: [[0.25, "Sorry."]] },
  fifine: { who: 'fi', t: 4.59, cues: [[0.25, "It has landed."], [1.56, "Everyone is fine."], [3.52, "This time."]] },
};
/** the clearance for missile number n. After twelve they stop counting */
export const clearance = (n) => (n <= 12 ? `clear${n}` : 'clearmany');
/** Who speaks next, given what happened. `r` remembers the minute. null is silence. */
export const createRadio = (layer) => ({ layer, asked: 0, sorry: 0, said: {} });
const FOR = { depot: 'sorryammo', camp: 'sorrynato', fisher: 'sorryfish', friend: 'sorrytwo', sweden: 'sorryswe' };
export const APOLOGY = 15, RECORDING = 24;                     // seconds of flying before control finds the button, and before it leaves the tape running
export function nextLine(r, t, events = []) {
  if (t < APOLOGY) { const ask = ['fi1', r.layer === 'rain' ? 'firain' : r.layer === 'snow' ? 'fisnow' : 'fi2', 'fi3']; return r.asked < ask.length ? ask[r.asked++] : null; }
  if (!r.sorry) { r.sorry = 1; return 'sorry1'; }
  if (t >= RECORDING) { if (r.sorry > 1 || t > 28.5) return null; r.sorry = 2; return 'sorry4'; }
  for (const e of [...events].reverse()) if (FOR[e] && !r.said[e]) { r.said[e] = true; return FOR[e]; }
  return null;
}
