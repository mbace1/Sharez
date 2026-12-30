// The radio play over the flight. Control is professional and has no idea; Finland is calm
// and gets no answer; and after a while control only apologises. CUES is when each piece is
// said, so the words on the card keep up with the voice, with the sound off too.
export const CUES = {
  clear: { who: 'ru', t: 7.04, cues: [[0.25, "Missile Seven, this is control."], [3.26, "You are cleared for Europe."], [5.22, "Have a nice flight."]] },
  line: { who: 'ru', t: 16.03, cues: [[0.25, "Missile Seven, confirm heading."], [3.47, "Missile Seven?"], [5.62, "Oh darn."], [7.4, "It's not responding."], [9.82, "Oh well."], [11.21, "Inform Finland..."], [13.01, "...that there's another missile coming."]] },
  manual: { who: 'ru', t: 7.58, cues: [[0.25, "All stations, control."], [2.69, "Situation is professional."], [5.17, "We are looking for the manual."]] },
  sorry1: { who: 'ru', t: 4.11, cues: [[0.25, "Finland, this is control."], [3.29, "Sorry."]] },
  sorry2: { who: 'ru', t: 2.48, cues: [[0.25, "Control. Also sorry."]] },
  sorry3: { who: 'ru', t: 1.72, cues: [[0.25, "Sorry. Again."]] },
  sorry4: { who: 'ru', t: 3.8, cues: [[0.25, "We are very sorry."], [2.08, "This is a recording."]] },
  sorryammo: { who: 'ru', t: 5.47, cues: [[0.25, "That was our ammunition."], [2.7, "No. Sorry. Keep the flowers."]] },
  sorrynato: { who: 'ru', t: 3.92, cues: [[0.25, "NATO, this is control."], [3.1, "Sorry."]] },
  sorryfish: { who: 'ru', t: 2.26, cues: [[0.25, "Sorry to the fisherman."]] },
  sorryswe: { who: 'ru', t: 6.18, cues: [[0.25, "Sweden, this is control."], [2.99, "You will be sorry. No. We are sorry."]] },
  sorrytwo: { who: 'ru', t: 2.59, cues: [[0.25, "There is another one. Sorry."]] },
  sorryend: { who: 'ru', t: 5.63, cues: [[0.25, "It has landed."], [2.06, "Control apologises for the inconvenience."]] },
  sorryhome: { who: 'ru', t: 4.36, cues: [[0.25, "It is coming back."], [2.04, "This one, we deserve."]] },
  fi1: { who: 'fi', t: 5.93, cues: [[0.25, "Control, this is Finland."], [2.34, "Good afternoon."], [3.59, "You have a missile over Ladoga."]] },
  fi2: { who: 'fi', t: 3.19, cues: [[0.25, "Control, Finland."], [2.04, "Are you there?"]] },
  fi3: { who: 'fi', t: 4.51, cues: [[0.25, "Control, Finland."], [1.99, "There is no hurry."], [3.39, "We have coffee."]] },
  firain: { who: 'fi', t: 3.5, cues: [[0.25, "Control, Finland."], [1.99, "It is also raining."]] },
  fisnow: { who: 'fi', t: 4.09, cues: [[0.25, "Control, Finland."], [1.99, "Please tell it to dress warmly."]] },
  fiflowers: { who: 'fi', t: 4.29, cues: [[0.25, "Control, it is delivering flowers."], [3.02, "Is this intended?"]] },
  fiok: { who: 'fi', t: 1.27, cues: [[0.25, "It is okay."]] },
  finoted: { who: 'fi', t: 1.18, cues: [[0.25, "Noted."]] },
  fiagain: { who: 'fi', t: 2.34, cues: [[0.25, "Thank you. We noticed."]] },
  fiend: { who: 'fi', t: 4.47, cues: [[0.25, "This is Finland."], [1.45, "Everyone is fine."], [2.91, "The sauna is warm."]] },
};
/** Who speaks next, given what happened. `r` remembers the evening. An answer of null is silence. */
export const createRadio = (layer) => ({ layer, free: 0, asked: 0, sorry: 0, said: {}, quiet: 0 });
const SORRY = ['sorry1', 'sorry2', 'sorry3', 'sorry4'], FOR = { depot: 'sorryammo', camp: 'sorrynato', fisher: 'sorryfish', friend: 'sorrytwo', sweden: 'sorryswe' };
export const APOLOGY = 42;                                     // seconds of flying before anybody at control finds the button
export function nextLine(r, t, events = []) {
  if (t < APOLOGY) {                                           // Finland asks. Nobody answers.
    const ask = ['fi1', 'fi2', r.layer === 'rain' ? 'firain' : r.layer === 'snow' ? 'fisnow' : 'fiflowers', 'manual', 'fi3']; return r.asked < ask.length ? ask[r.asked++] : null;
  }
  for (const e of events) if (FOR[e] && !r.said[e]) { r.said[e] = true; return FOR[e]; }
  if (r.sorry === 0 || r.quiet > 11) { r.quiet = 0; return SORRY[Math.min(r.sorry++, SORRY.length - 1)] ; }
  return null;
}
